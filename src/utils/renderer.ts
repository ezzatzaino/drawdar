import {
  THEMES,
  type AnchorSide,
  type BgPattern,
  type CanvasElement,
  type DirectionMode,
  type LaserPoint,
  type Point,
  type SnapGuide,
  type ThemeId,
  type ThemeMode,
  type Viewport,
} from '../types';
import { hasArabicChars } from '../i18n/translations';
import {
  getAllAnchors,
  getConnectorGeometry,
  getElementBounds,
  getFontCss,
  getHandlePositions,
  isBindable,
  isConnector,
  isFreehand,
  seededRandom,
} from './geometry';

const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(src: string, onLoad?: () => void): HTMLImageElement | null {
  if (!src) return null;
  const cached = imageCache.get(src);
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (onLoad) onLoad();
  };
  img.src = src;
  imageCache.set(src, img);
  return null;
}

function getPolygonPoints(type: CanvasElement['type'], x: number, y: number, w: number, h: number): Point[] {
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (type === 'diamond') {
    return [
      { x: cx, y },
      { x: x + w, y: cy },
      { x: cx, y: y + h },
      { x, y: cy },
    ];
  }
  if (type === 'triangle') {
    return [
      { x: cx, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];
  }
  if (type === 'hexagon') {
    const off = Math.min(w * 0.25, h * 0.5);
    return [
      { x: x + off, y },
      { x: x + w - off, y },
      { x: x + w, y: cy },
      { x: x + w - off, y: y + h },
      { x: x + off, y: y + h },
      { x, y: cy },
    ];
  }
  if (type === 'star') {
    const pts: Point[] = [];
    const outerRx = w / 2;
    const outerRy = h / 2;
    const innerRx = outerRx * 0.44;
    const innerRy = outerRy * 0.44;
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const rx = i % 2 === 0 ? outerRx : innerRx;
      const ry = i % 2 === 0 ? outerRy : innerRy;
      pts.push({ x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry });
    }
    return pts;
  }
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

function buildRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function buildCalloutPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const tailH = Math.min(20, h * 0.24);
  const bodyH = Math.max(12, h - tailH);
  const rad = Math.min(r, w / 2, bodyH / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + bodyH - rad);
  ctx.quadraticCurveTo(x + w, y + bodyH, x + w - rad, y + bodyH);
  const tailRight = Math.min(x + w - rad, x + w * 0.42);
  const tailLeft = Math.max(x + rad, x + w * 0.22);
  ctx.lineTo(tailRight, y + bodyH);
  ctx.lineTo(x + w * 0.16, y + h);
  ctx.lineTo(tailLeft, y + bodyH);
  ctx.lineTo(x + rad, y + bodyH);
  ctx.quadraticCurveTo(x, y + bodyH, x, y + bodyH - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function buildCloudPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, y + h * 0.78);
  ctx.bezierCurveTo(x - w * 0.04, y + h * 0.78, x - w * 0.04, y + h * 0.36, x + w * 0.22, y + h * 0.36);
  ctx.bezierCurveTo(x + w * 0.24, y + h * 0.04, x + w * 0.62, y + h * 0.02, x + w * 0.68, y + h * 0.28);
  ctx.bezierCurveTo(x + w * 0.96, y + h * 0.24, x + w * 1.04, y + h * 0.68, x + w * 0.78, y + h * 0.78);
  ctx.bezierCurveTo(cx + w * 0.15, y + h * 0.92, cx - w * 0.12, y + h * 0.92, x + w * 0.25, y + h * 0.78);
  ctx.closePath();
}

function strokeWobblyLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  roughness: number,
  rand: () => number
) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return;
  const amp = roughness * Math.min(2.6, len * 0.018);
  const mx = (x1 + x2) / 2 + (rand() - 0.5) * amp * 2;
  const my = (y1 + y2) / 2 + (rand() - 0.5) * amp * 2;
  const ox = (rand() - 0.5) * amp * 0.8;
  const oy = (rand() - 0.5) * amp * 0.8;
  ctx.beginPath();
  ctx.moveTo(x1 + ox, y1 + oy);
  ctx.quadraticCurveTo(mx, my, x2 - ox * 0.6, y2 - oy * 0.6);
  ctx.stroke();
}

function strokeWobblyPolygon(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  roughness: number,
  seed: number,
  closed = true
) {
  const rand = seededRandom(seed);
  const passes = roughness >= 1.5 ? 2 : 1;
  for (let p = 0; p < passes; p++) {
    const count = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      strokeWobblyLine(ctx, a.x, a.y, b.x, b.y, roughness * (p === 1 ? 0.6 : 1), rand);
    }
  }
}

function strokeWobblyEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  roughness: number,
  seed: number
) {
  const rand = seededRandom(seed);
  const steps = 28;
  const amp = roughness * Math.min(2.8, Math.min(rx, ry) * 0.06);
  const passes = roughness >= 1.4 ? 2 : 1;
  for (let p = 0; p < passes; p++) {
    ctx.beginPath();
    for (let i = 0; i <= steps + 1; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const wobble = 1 + (rand() - 0.5) * (amp / Math.max(8, Math.min(rx, ry))) * 2;
      const px = cx + Math.cos(theta) * rx * wobble;
      const py = cy + Math.sin(theta) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function buildElementClipPath(ctx: CanvasRenderingContext2D, el: CanvasElement, x: number, y: number, w: number, h: number) {
  if (el.type === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
  } else if (el.type === 'rectangle' || el.type === 'sticky') {
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 0);
  } else if (el.type === 'callout') {
    buildCalloutPath(ctx, x, y, w, h, el.cornerRadius || 12);
  } else if (el.type === 'cloud') {
    buildCloudPath(ctx, x, y, w, h);
  } else if (el.type === 'cylinder') {
    const ry = Math.min(18, h * 0.16);
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + ry, w / 2, ry, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(x + w, y + h - ry);
    ctx.ellipse(x + w / 2, y + h - ry, w / 2, ry, 0, 0, Math.PI);
    ctx.closePath();
  } else {
    const pts = getPolygonPoints(el.type, x, y, w, h);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  }
}

function applyFillStyle(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!el.fillColor || el.fillColor === 'transparent' || el.fillStyle === 'none') return;
  ctx.save();
  buildElementClipPath(ctx, el, x, y, w, h);

  if (el.fillStyle === 'solid') {
    ctx.fillStyle = el.fillColor;
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.clip();
  const rand = seededRandom(el.seed + 17);
  const spacing = el.fillStyle === 'dots' ? 11 : 9;
  ctx.strokeStyle = el.fillColor;
  ctx.fillStyle = el.fillColor;
  ctx.lineWidth = Math.max(1.2, el.strokeWidth * 0.72);
  ctx.globalAlpha *= 0.85;

  if (el.fillStyle === 'dots') {
    const dotR = Math.max(1.3, el.strokeWidth * 0.55);
    for (let dy = y; dy <= y + h + spacing; dy += spacing) {
      for (let dx = x; dx <= x + w + spacing; dx += spacing) {
        const jx = el.roughness > 0 ? (rand() - 0.5) * 1.5 : 0;
        const jy = el.roughness > 0 ? (rand() - 0.5) * 1.5 : 0;
        ctx.beginPath();
        ctx.arc(dx + jx, dy + jy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Hachure diagonal lines
    const diag = w + h;
    for (let d = -h; d < diag; d += spacing) {
      const x1 = x + d;
      const y1 = y;
      const x2 = x + d - h;
      const y2 = y + h;
      if (el.roughness > 0) {
        strokeWobblyLine(ctx, x1, y1, x2, y2, Math.min(0.8, el.roughness * 0.5), rand);
      } else {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    if (el.fillStyle === 'cross-hatch') {
      for (let d = -h; d < diag; d += spacing) {
        const x1 = x + d - h;
        const y1 = y;
        const x2 = x + d;
        const y2 = y + h;
        if (el.roughness > 0) {
          strokeWobblyLine(ctx, x1, y1, x2, y2, Math.min(0.8, el.roughness * 0.5), rand);
        } else {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
}

function setDash(ctx: CanvasRenderingContext2D, style: CanvasElement['strokeStyle'], width: number) {
  if (style === 'dashed') {
    ctx.setLineDash([Math.max(8, width * 4), Math.max(6, width * 2.5)]);
  } else if (style === 'dotted') {
    ctx.setLineDash([Math.max(2, width * 0.9), Math.max(5, width * 2.6)]);
  } else {
    ctx.setLineDash([]);
  }
}

export function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  const safeMax = Math.max(24, maxWidth);

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = words[0] ?? '';
    for (let i = 1; i < words.length; i++) {
      const test = current + ' ' + words[i];
      if (ctx.measureText(test).width <= safeMax) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawTextContent(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize: number,
  fontFamily: CanvasElement['fontFamily'],
  align: CanvasElement['textAlign'],
  color: string,
  padding = 12,
  verticalCenter = true,
  textDir: DirectionMode = 'auto'
) {
  if (!text) return;
  const isRtl = textDir === 'rtl' || (textDir === 'auto' && hasArabicChars(text));
  ctx.save();
  if ('direction' in ctx) {
    (ctx as CanvasRenderingContext2D & { direction: string }).direction = isRtl ? 'rtl' : 'ltr';
  }
  ctx.font = getFontCss(fontFamily, fontSize);
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  const effectiveAlign = align || (isRtl ? 'right' : 'center');
  ctx.textAlign = effectiveAlign;

  const maxW = Math.max(20, w - padding * 2);
  const lines = wrapTextLines(ctx, text, maxW);
  const lineH = fontSize * (isRtl ? 1.48 : 1.32);
  const totalH = lines.length * lineH;

  let startY = y + padding;
  if (verticalCenter) {
    startY = y + (h - totalH) / 2;
  }

  let textX = x + w / 2;
  if (effectiveAlign === 'left') textX = x + padding;
  else if (effectiveAlign === 'right') textX = x + w - padding;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], textX, startY + i * lineH);
  }
  ctx.restore();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  tip: Point,
  angle: number,
  head: CanvasElement['endHead'],
  strokeWidth: number,
  color: string
) {
  if (!head || head === 'none') return;
  const size = Math.max(10, strokeWidth * 4.2);
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(angle);
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (head === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, strokeWidth * 1.8), 0, Math.PI * 2);
    ctx.fill();
  } else if (head === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.48);
    ctx.lineTo(-size, size * 0.48);
    ctx.closePath();
    ctx.fill();
  } else {
    // Open crisp arrow chevron
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.48);
    ctx.lineTo(0, 0);
    ctx.lineTo(-size, size * 0.48);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  theme: ThemeMode,
  isEditingText = false,
  onImageLoad?: () => void
) {
  if (el.hidden) return;
  const b = getElementBounds(el);
  const { minX: x, minY: y, width: w, height: h, cx, cy } = b;

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, (el.opacity ?? 100) / 100));

  if (el.rotation && !isConnector(el.type) && !isFreehand(el.type)) {
    ctx.translate(cx, cy);
    ctx.rotate(el.rotation);
    ctx.translate(-cx, -cy);
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // FRAME
  if (el.type === 'frame') {
    const isDark = theme === 'dark';
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.72)';
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 10);
    ctx.fill();
    ctx.strokeStyle = el.strokeColor || (isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)');
    ctx.lineWidth = 1.5;
    setDash(ctx, el.strokeStyle || 'dashed', 1.5);
    ctx.stroke();
    ctx.restore();

    // Clean frame label above top-left/top-right corner
    if (!isEditingText) {
      const label = el.text || el.name || 'Frame';
      const isRtl = hasArabicChars(label);
      ctx.save();
      if ('direction' in ctx) {
        (ctx as CanvasRenderingContext2D & { direction: string }).direction = isRtl ? 'rtl' : 'ltr';
      }
      ctx.font = '600 13px "DM Sans", "IBM Plex Sans Arabic", "Cairo", system-ui, sans-serif';
      ctx.fillStyle = isDark ? '#A1A1AA' : '#52525B';
      ctx.textBaseline = 'bottom';
      ctx.textAlign = isRtl ? 'right' : 'left';
      ctx.fillText(label, isRtl ? x + w - 2 : x + 2, y - 7);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // STICKY NOTE
  if (el.type === 'sticky') {
    ctx.save();
    ctx.shadowColor = theme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.14)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : '#FEF08A';
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 6);
    ctx.fill();
    ctx.restore();

    // Subtle top fold tint strip
    ctx.save();
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 6);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, w, 12);
    ctx.restore();

    // Subtle crisp edge
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 6);
    ctx.stroke();

    if (!isEditingText && el.text) {
      drawTextContent(
        ctx,
        el.text,
        x,
        y + 8,
        w,
        h - 8,
        el.fontSize || 18,
        el.fontFamily || 'hand',
        el.textAlign || 'center',
        el.textColor || '#422006',
        16,
        true,
        el.textDir || 'auto'
      );
    }
    ctx.restore();
    return;
  }

  // IMAGE
  if (el.type === 'image') {
    const img = el.imageData ? getCachedImage(el.imageData, onImageLoad) : null;
    ctx.save();
    buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 4);
    ctx.clip();
    if (img) {
      ctx.drawImage(img, x, y, w, h);
    } else {
      ctx.fillStyle = theme === 'dark' ? '#27272A' : '#E4E4E7';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // FREEHAND DRAW / HIGHLIGHTER
  if (isFreehand(el.type)) {
    const pts = el.points || [];
    if (pts.length > 0) {
      ctx.save();
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      if (el.type === 'highlighter') {
        ctx.globalAlpha *= 0.36;
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
      } else {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
      ctx.beginPath();
      if (pts.length === 1) {
        ctx.fillStyle = el.strokeColor;
        ctx.arc(el.x + pts[0].x, el.y + pts[0].y, el.strokeWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(el.x + pts[0].x, el.y + pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = el.x + (pts[i].x + pts[i + 1].x) / 2;
          const yc = el.y + (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(el.x + pts[i].x, el.y + pts[i].y, xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(el.x + last.x, el.y + last.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // CONNECTOR (ARROW / LINE)
  if (isConnector(el.type)) {
    const geom = getConnectorGeometry(el);
    ctx.save();
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = el.strokeWidth;
    setDash(ctx, el.strokeStyle, el.strokeWidth);

    if (el.routing === 'curved') {
      ctx.beginPath();
      ctx.moveTo(geom.start.x, geom.start.y);
      ctx.bezierCurveTo(geom.cp1.x, geom.cp1.y, geom.cp2.x, geom.cp2.y, geom.end.x, geom.end.y);
      ctx.stroke();
    } else if (el.routing === 'elbow') {
      const pts = geom.elbowPoints;
      const rad = 10;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const next = pts[i + 1];
        const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
        const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
        const r = Math.min(rad, d1 / 2, d2 / 2);
        if (r > 1) {
          ctx.arcTo(cur.x, cur.y, next.x, next.y, r);
        } else {
          ctx.lineTo(cur.x, cur.y);
        }
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    } else {
      if (el.roughness > 0) {
        const rand = seededRandom(el.seed);
        strokeWobblyLine(ctx, geom.start.x, geom.start.y, geom.end.x, geom.end.y, el.roughness, rand);
      } else {
        ctx.beginPath();
        ctx.moveTo(geom.start.x, geom.start.y);
        ctx.lineTo(geom.end.x, geom.end.y);
        ctx.stroke();
      }
    }

    if (el.type === 'arrow') {
      drawArrowHead(ctx, geom.end, geom.endAngle, el.endHead || 'arrow', el.strokeWidth, el.strokeColor);
      if (el.startHead && el.startHead !== 'none') {
        drawArrowHead(ctx, geom.start, geom.startAngle, el.startHead, el.strokeWidth, el.strokeColor);
      }
    }

    // Optional label on connector midpoint
    if (!isEditingText && el.text) {
      const fSize = el.fontSize || 14;
      ctx.font = getFontCss(el.fontFamily || 'sans', fSize);
      const tw = ctx.measureText(el.text).width;
      const padX = 8;
      const padY = 4;
      ctx.fillStyle = theme === 'dark' ? '#181A1F' : '#F6F6F3';
      buildRoundedRectPath(ctx, geom.mid.x - tw / 2 - padX, geom.mid.y - fSize / 2 - padY, tw + padX * 2, fSize + padY * 2, 5);
      ctx.fill();
      ctx.fillStyle = el.textColor || el.strokeColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text, geom.mid.x, geom.mid.y + 0.5);
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // TEXT ELEMENT
  if (el.type === 'text') {
    if (!isEditingText) {
      drawTextContent(
        ctx,
        el.text || '',
        x,
        y,
        w,
        h,
        el.fontSize || 22,
        el.fontFamily || 'hand',
        el.textAlign,
        el.textColor || el.strokeColor,
        4,
        false,
        el.textDir || 'auto'
      );
    }
    ctx.restore();
    return;
  }

  // STANDARD VECTOR / SKETCH SHAPES
  applyFillStyle(ctx, el, x, y, w, h);

  ctx.strokeStyle = el.strokeColor;
  ctx.lineWidth = el.strokeWidth;
  setDash(ctx, el.strokeStyle, el.strokeWidth);

  if (el.type === 'rectangle') {
    if (el.roughness > 0 && (el.cornerRadius || 0) <= 2) {
      strokeWobblyPolygon(ctx, getPolygonPoints('rectangle', x, y, w, h), el.roughness, el.seed, true);
    } else if (el.roughness > 0) {
      const rand = seededRandom(el.seed);
      buildRoundedRectPath(ctx, x + (rand() - 0.5) * 0.6, y + (rand() - 0.5) * 0.6, w, h, el.cornerRadius || 10);
      ctx.stroke();
      if (el.roughness >= 1.4) {
        buildRoundedRectPath(
          ctx,
          x + (rand() - 0.5) * 1.8,
          y + (rand() - 0.5) * 1.8,
          w,
          h,
          el.cornerRadius || 10
        );
        ctx.stroke();
      }
    } else {
      buildRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 0);
      ctx.stroke();
    }
  } else if (el.type === 'ellipse') {
    if (el.roughness > 0) {
      strokeWobblyEllipse(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), el.roughness, el.seed);
    } else {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (el.type === 'cylinder') {
    const ry = Math.min(18, h * 0.16);
    ctx.beginPath();
    ctx.ellipse(cx, y + ry, w / 2, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + ry);
    ctx.lineTo(x, y + h - ry);
    ctx.ellipse(cx, y + h - ry, w / 2, ry, 0, Math.PI, 0, true);
    ctx.lineTo(x + w, y + ry);
    ctx.stroke();
  } else if (el.type === 'cloud') {
    buildCloudPath(ctx, x, y, w, h);
    ctx.stroke();
  } else if (el.type === 'callout') {
    buildCalloutPath(ctx, x, y, w, h, el.cornerRadius || 12);
    ctx.stroke();
  } else {
    const pts = getPolygonPoints(el.type, x, y, w, h);
    if (el.roughness > 0) {
      strokeWobblyPolygon(ctx, pts, el.roughness, el.seed, true);
    } else {
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Optional label inside shape
  if (!isEditingText && el.text) {
    const labelColor =
      el.textColor ||
      (theme === 'dark' && el.fillColor !== 'transparent' && isLightColor(el.fillColor)
        ? '#18181B'
        : el.strokeColor);
    const padY = el.type === 'callout' ? Math.min(20, h * 0.22) : 10;
    drawTextContent(
      ctx,
      el.text,
      x,
      y,
      w,
      el.type === 'callout' ? h - padY : h,
      el.fontSize || 16,
      el.fontFamily || 'sans',
      el.textAlign || 'center',
      labelColor,
      12,
      true,
      el.textDir || 'auto'
    );
  }

  ctx.restore();
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: Viewport,
  pattern: BgPattern,
  theme: ThemeMode,
  gridSize: number,
  themeId: ThemeId = theme === 'dark' ? 'slate' : 'paper'
) {
  const themeDef = THEMES.find((t) => t.id === themeId) || THEMES[0];
  ctx.fillStyle = themeDef.canvasBg;
  ctx.fillRect(0, 0, width, height);

  if (pattern === 'blank') return;

  const scaledStep = gridSize * viewport.zoom;
  let step = scaledStep;
  if (step < 14) step = scaledStep * 2;
  if (step < 14) step = scaledStep * 4;
  if (step < 10) return;

  const offX = ((viewport.x % step) + step) % step;
  const offY = ((viewport.y % step) + step) % step;

  ctx.save();
  if (pattern === 'dots') {
    ctx.fillStyle = themeDef.gridDot;
    const r = viewport.zoom < 0.5 ? 1 : 1.25;
    for (let x = offX; x < width; x += step) {
      for (let y = offY; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'grid') {
    ctx.strokeStyle = themeDef.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = offX; x < width; x += step) {
      ctx.moveTo(Math.floor(x) + 0.5, 0);
      ctx.lineTo(Math.floor(x) + 0.5, height);
    }
    for (let y = offY; y < height; y += step) {
      ctx.moveTo(0, Math.floor(y) + 0.5);
      ctx.lineTo(width, Math.floor(y) + 0.5);
    }
    ctx.stroke();
  } else if (pattern === 'lines') {
    ctx.strokeStyle = themeDef.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = offY; y < height; y += step) {
      ctx.moveTo(0, Math.floor(y) + 0.5);
      ctx.lineTo(width, Math.floor(y) + 0.5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSelectionOverlay(
  ctx: CanvasRenderingContext2D,
  elements: CanvasElement[],
  selectedIds: Set<string>,
  viewport: Viewport,
  theme: ThemeMode,
  showConnectorAnchorsFor?: string | null,
  hoveredAnchor?: { elementId: string; anchor: AnchorSide } | null,
  snapGuides?: SnapGuide[],
  marquee?: { start: Point; end: Point } | null,
  laserPoints?: LaserPoint[],
  showDimensions = true
) {
  const accent = theme === 'dark' ? '#60A5FA' : '#2563EB';
  const z = viewport.zoom;

  // Smart alignment guides
  if (snapGuides && snapGuides.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 1.2 / z;
    ctx.setLineDash([5 / z, 4 / z]);
    for (const g of snapGuides) {
      ctx.beginPath();
      if (g.axis === 'x') {
        ctx.moveTo(g.pos, g.start);
        ctx.lineTo(g.pos, g.end);
      } else {
        ctx.moveTo(g.start, g.pos);
        ctx.lineTo(g.end, g.pos);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hover connector anchors when using arrow/line tool
  if (showConnectorAnchorsFor) {
    const target = elements.find((e) => e.id === showConnectorAnchorsFor);
    if (target && isBindable(target.type)) {
      const anchors = getAllAnchors(target);
      ctx.save();
      for (const a of anchors) {
        const isActive = hoveredAnchor?.elementId === target.id && hoveredAnchor.anchor === a.anchor;
        ctx.beginPath();
        ctx.arc(a.point.x, a.point.y, (isActive ? 7.5 : 5.5) / z, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? accent : theme === 'dark' ? '#1E293B' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2 / z;
        ctx.strokeStyle = accent;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const selected = elements.filter((e) => selectedIds.has(e.id) && !e.hidden);
  if (selected.length === 1) {
    const el = selected[0];
    ctx.save();
    if (isConnector(el.type)) {
      const geom = getConnectorGeometry(el);
      const pts = [geom.start, geom.end];
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 / z, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2 / z;
        ctx.strokeStyle = accent;
        ctx.stroke();
      }
    } else {
      const b = getElementBounds(el);
      if (el.rotation) {
        ctx.translate(b.cx, b.cy);
        ctx.rotate(el.rotation);
        ctx.translate(-b.cx, -b.cy);
      }
      ctx.strokeStyle = el.locked ? '#94A3B8' : accent;
      ctx.lineWidth = 1.5 / z;
      ctx.strokeRect(b.minX, b.minY, b.width, b.height);

      if (!el.locked) {
        const handles = getHandlePositions(b);
        // Rotate stem & handle
        if (!isFreehand(el.type) && el.type !== 'frame') {
          ctx.beginPath();
          ctx.moveTo(b.cx, b.minY);
          ctx.lineTo(handles.rotate.x, handles.rotate.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(handles.rotate.x, handles.rotate.y, 5 / z, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 1.8 / z;
          ctx.strokeStyle = accent;
          ctx.stroke();
        }

        // Resize handles
        const keys: (keyof typeof handles)[] = ['nw', 'ne', 'se', 'sw', 'n', 's', 'e', 'w'];
        const hs = 7.5 / z;
        for (const k of keys) {
          const p = handles[k];
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.8 / z;
          ctx.fillRect(p.x - hs / 2, p.y - hs / 2, hs, hs);
          ctx.strokeRect(p.x - hs / 2, p.y - hs / 2, hs, hs);
        }
      }

      // Live dimensions badge under single selected shape
      if (showDimensions && el.type !== 'text') {
        const dimText = `${Math.round(b.width)} × ${Math.round(b.height)}`;
        ctx.font = `500 ${11 / z}px "JetBrains Mono", monospace`;
        const tw = ctx.measureText(dimText).width;
        const bx = b.cx - tw / 2 - 5 / z;
        const by = b.maxY + 10 / z;
        ctx.fillStyle = accent;
        buildRoundedRectPath(ctx, bx, by, tw + 10 / z, 18 / z, 4 / z);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dimText, b.cx, by + 9 / z);
      }
    }
    ctx.restore();
  } else if (selected.length > 1) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    ctx.save();
    for (const el of selected) {
      const b = getElementBounds(el);
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;
      ctx.strokeStyle = theme === 'dark' ? 'rgba(96,165,250,0.45)' : 'rgba(37,99,235,0.4)';
      ctx.lineWidth = 1 / z;
      ctx.strokeRect(b.minX, b.minY, b.width, b.height);
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5 / z;
    ctx.setLineDash([5 / z, 4 / z]);
    ctx.strokeRect(minX - 4 / z, minY - 4 / z, maxX - minX + 8 / z, maxY - minY + 8 / z);
    ctx.restore();
  }

  // Marquee selection rectangle
  if (marquee) {
    const mx = Math.min(marquee.start.x, marquee.end.x);
    const my = Math.min(marquee.start.y, marquee.end.y);
    const mw = Math.abs(marquee.end.x - marquee.start.x);
    const mh = Math.abs(marquee.end.y - marquee.start.y);
    ctx.save();
    ctx.fillStyle = theme === 'dark' ? 'rgba(96,165,250,0.12)' : 'rgba(37,99,235,0.09)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2 / z;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);
    ctx.restore();
  }

  // Fading laser pointer trail
  if (laserPoints && laserPoints.length > 1) {
    const now = performance.now();
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < laserPoints.length; i++) {
      const p0 = laserPoints[i - 1];
      const p1 = laserPoints[i];
      const age = now - p1.time;
      const life = Math.max(0, 1 - age / 900);
      if (life <= 0) continue;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(239, 68, 68, ${life * 0.92})`;
      ctx.lineWidth = (2 + life * 4.5) / z;
      ctx.stroke();
    }
    const head = laserPoints[laserPoints.length - 1];
    const headLife = Math.max(0, 1 - (now - head.time) / 900);
    if (headLife > 0) {
      ctx.beginPath();
      ctx.arc(head.x, head.y, 4.5 / z, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(254, 202, 202, ${headLife})`;
      ctx.fill();
    }
    ctx.restore();
  }
}
