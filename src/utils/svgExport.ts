import type { CanvasElement, ThemeMode } from '../types';
import { getConnectorGeometry, getElementBounds, getMultiBounds, isConnector, isFreehand } from './geometry';
import { drawElement } from './renderer';

export interface ExportOptions {
  format: 'png' | 'svg';
  scale: number;
  transparent: boolean;
  padding: number;
  theme: ThemeMode;
  selectedOnly: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fontStack(family: CanvasElement['fontFamily']): string {
  switch (family) {
    case 'hand':
      return "'Patrick Hand', 'Reem Kufi', cursive, sans-serif";
    case 'serif':
      return "'Lora', 'Amiri', Georgia, serif";
    case 'mono':
      return "'JetBrains Mono', 'IBM Plex Sans Arabic', monospace";
    case 'cairo':
      return "'Cairo', 'DM Sans', sans-serif";
    case 'ibm-arabic':
      return "'IBM Plex Sans Arabic', 'DM Sans', sans-serif";
    case 'tajawal':
      return "'Tajawal', 'DM Sans', sans-serif";
    case 'readex':
      return "'Readex Pro', 'DM Sans', sans-serif";
    case 'amiri':
      return "'Amiri', 'Lora', serif";
    case 'reem-kufi':
      return "'Reem Kufi', 'Patrick Hand', sans-serif";
    default:
      return "'DM Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif";
  }
}

function dashAttr(style: CanvasElement['strokeStyle'], width: number): string {
  if (style === 'dashed') return `stroke-dasharray="${Math.max(8, width * 4)} ${Math.max(6, width * 2.5)}"`;
  if (style === 'dotted') return `stroke-dasharray="${Math.max(2, width)} ${Math.max(5, width * 2.5)}"`;
  return '';
}

function elementToSvg(el: CanvasElement, theme: ThemeMode): string {
  if (el.hidden) return '';
  const b = getElementBounds(el);
  const { minX: x, minY: y, width: w, height: h, cx, cy } = b;
  const opacity = (el.opacity ?? 100) / 100;
  const rot = el.rotation ? `transform="rotate(${(el.rotation * 180) / Math.PI} ${cx} ${cy})"` : '';
  const fill = el.fillColor && el.fillColor !== 'transparent' && el.fillStyle !== 'none' ? el.fillColor : 'none';
  const stroke = el.strokeColor || '#18181B';
  const sw = el.strokeWidth || 2;
  const dash = dashAttr(el.strokeStyle, sw);

  if (el.type === 'frame') {
    const labelColor = theme === 'dark' ? '#A1A1AA' : '#52525B';
    const bg = theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.75)';
    return `<g opacity="${opacity}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.cornerRadius || 10}" fill="${bg}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="6 4" />
      <text x="${x + 2}" y="${y - 7}" font-family="'DM Sans', sans-serif" font-size="13" font-weight="600" fill="${labelColor}">${escapeXml(el.text || el.name || 'Frame')}</text>
    </g>`;
  }

  if (isConnector(el.type)) {
    const geom = getConnectorGeometry(el);
    let d = '';
    if (el.routing === 'curved') {
      d = `M ${geom.start.x} ${geom.start.y} C ${geom.cp1.x} ${geom.cp1.y}, ${geom.cp2.x} ${geom.cp2.y}, ${geom.end.x} ${geom.end.y}`;
    } else if (el.routing === 'elbow') {
      d = geom.elbowPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    } else {
      d = `M ${geom.start.x} ${geom.start.y} L ${geom.end.x} ${geom.end.y}`;
    }
    const markerSize = Math.max(10, sw * 4.2);
    let heads = '';
    if (el.type === 'arrow') {
      const deg = (geom.endAngle * 180) / Math.PI;
      if (el.endHead === 'dot') {
        heads += `<circle cx="${geom.end.x}" cy="${geom.end.y}" r="${Math.max(4, sw * 1.8)}" fill="${stroke}" />`;
      } else if (el.endHead === 'triangle') {
        heads += `<polygon points="0,0 ${-markerSize},${-markerSize * 0.48} ${-markerSize},${markerSize * 0.48}" fill="${stroke}" transform="translate(${geom.end.x} ${geom.end.y}) rotate(${deg})" />`;
      } else {
        heads += `<path d="M ${-markerSize} ${-markerSize * 0.48} L 0 0 L ${-markerSize} ${markerSize * 0.48}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${geom.end.x} ${geom.end.y}) rotate(${deg})" />`;
      }
    }
    const label = el.text
      ? `<text x="${geom.mid.x}" y="${geom.mid.y}" text-anchor="middle" dominant-baseline="central" font-family="${fontStack(el.fontFamily || 'sans')}" font-size="${el.fontSize || 14}" fill="${el.textColor || stroke}">${escapeXml(el.text)}</text>`
      : '';
    return `<g opacity="${opacity}">
      <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${dash} />
      ${heads}
      ${label}
    </g>`;
  }

  if (isFreehand(el.type) && el.points && el.points.length > 1) {
    const d = el.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${el.x + p.x} ${el.y + p.y}`).join(' ');
    const op = el.type === 'highlighter' ? opacity * 0.36 : opacity;
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}" />`;
  }

  if (el.type === 'image' && el.imageData) {
    return `<image href="${escapeXml(el.imageData)}" x="${x}" y="${y}" width="${w}" height="${h}" opacity="${opacity}" ${rot} />`;
  }

  if (el.type === 'text') {
    const lines = (el.text || '').split('\n');
    const fs = el.fontSize || 22;
    const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start';
    const tx = el.textAlign === 'center' ? cx : el.textAlign === 'right' ? x + w - 4 : x + 4;
    const tspans = lines
      .map((line, i) => `<tspan x="${tx}" dy="${i === 0 ? fs : fs * 1.32}">${escapeXml(line)}</tspan>`)
      .join('');
    return `<text x="${tx}" y="${y + 4}" text-anchor="${anchor}" font-family="${fontStack(el.fontFamily || 'hand')}" font-size="${fs}" fill="${el.textColor || stroke}" opacity="${opacity}" ${rot}>${tspans}</text>`;
  }

  let shape = '';
  if (el.type === 'rectangle' || el.type === 'sticky') {
    const sFill = el.type === 'sticky' ? el.fillColor || '#FEF08A' : fill;
    const sStroke = el.type === 'sticky' ? 'rgba(0,0,0,0.08)' : stroke;
    const sWidth = el.type === 'sticky' ? 1 : sw;
    shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.cornerRadius || (el.type === 'sticky' ? 6 : 0)}" fill="${sFill}" stroke="${sStroke}" stroke-width="${sWidth}" ${dash} />`;
  } else if (el.type === 'ellipse') {
    shape = `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
  } else if (el.type === 'diamond') {
    shape = `<polygon points="${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
  } else if (el.type === 'triangle') {
    shape = `<polygon points="${cx},${y} ${x + w},${y + h} ${x},${y + h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
  } else if (el.type === 'hexagon') {
    const off = Math.min(w * 0.25, h * 0.5);
    shape = `<polygon points="${x + off},${y} ${x + w - off},${y} ${x + w},${cy} ${x + w - off},${y + h} ${x + off},${y + h} ${x},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
  } else if (el.type === 'cylinder') {
    const ry = Math.min(18, h * 0.16);
    shape = `<path d="M ${x} ${y + ry} L ${x} ${y + h - ry} A ${w / 2} ${ry} 0 0 0 ${x + w} ${y + h - ry} L ${x + w} ${y + ry} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />
      <ellipse cx="${cx}" cy="${y + ry}" rx="${w / 2}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
  } else {
    shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${el.cornerRadius || 10}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
  }

  let label = '';
  if (el.text) {
    const fs = el.fontSize || (el.type === 'sticky' ? 18 : 16);
    const lines = el.text.split('\n');
    const totalH = lines.length * fs * 1.3;
    const startY = cy - totalH / 2 + fs * 0.85;
    const tc = el.textColor || (el.type === 'sticky' ? '#422006' : stroke);
    const tspans = lines
      .map((line, i) => `<tspan x="${cx}" y="${startY + i * fs * 1.3}">${escapeXml(line)}</tspan>`)
      .join('');
    label = `<text text-anchor="middle" font-family="${fontStack(el.fontFamily || (el.type === 'sticky' ? 'hand' : 'sans'))}" font-size="${fs}" fill="${tc}">${tspans}</text>`;
  }

  return `<g opacity="${opacity}" ${rot}>${shape}${label}</g>`;
}

export function generateSvg(elements: CanvasElement[], options: ExportOptions): string {
  const b = getMultiBounds(elements);
  const pad = options.padding;
  const vx = b ? b.minX - pad : 0;
  const vy = b ? b.minY - pad : 0;
  const vw = b ? b.width + pad * 2 : 800;
  const vh = b ? b.height + pad * 2 : 600;
  const bg = options.transparent
    ? ''
    : `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${options.theme === 'dark' ? '#111215' : '#F6F6F3'}" />`;

  const body = elements.map((el) => elementToSvg(el, options.theme)).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.round(vw)}" height="${Math.round(vh)}">
  ${bg}
  ${body}
</svg>`;
}

export function renderToCanvasBlob(elements: CanvasElement[], options: ExportOptions): Promise<Blob | null> {
  return new Promise((resolve) => {
    const b = getMultiBounds(elements);
    const pad = options.padding;
    const w = b ? Math.max(100, b.width + pad * 2) : 800;
    const h = b ? Math.max(100, b.height + pad * 2) : 600;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * options.scale);
    canvas.height = Math.round(h * options.scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }
    ctx.scale(options.scale, options.scale);
    if (!options.transparent) {
      ctx.fillStyle = options.theme === 'dark' ? '#111215' : '#F6F6F3';
      ctx.fillRect(0, 0, w, h);
    }
    if (b) {
      ctx.translate(-b.minX + pad, -b.minY + pad);
    }
    for (const el of elements) {
      drawElement(ctx, el, options.theme, false);
    }
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
