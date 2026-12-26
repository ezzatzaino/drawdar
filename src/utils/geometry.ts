import type {
  AlignmentType,
  AnchorSide,
  Binding,
  Bounds,
  CanvasElement,
  ElementType,
  Point,
  SnapGuide,
  Viewport,
} from '../types';

export function createId(): string {
  return 'el_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function createSeed(): number {
  return Math.floor(Math.random() * 2147483647) || 1;
}

/** Deterministic PRNG (Mulberry32) so hand-drawn strokes never jitter */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isConnector(type: ElementType): boolean {
  return type === 'arrow' || type === 'line';
}

export function isFreehand(type: ElementType): boolean {
  return type === 'draw' || type === 'highlighter';
}

export function isBindable(type: ElementType): boolean {
  return (
    type !== 'arrow' &&
    type !== 'line' &&
    type !== 'draw' &&
    type !== 'highlighter' &&
    type !== 'frame'
  );
}

export function isShapeWithText(type: ElementType): boolean {
  return (
    type === 'rectangle' ||
    type === 'ellipse' ||
    type === 'diamond' ||
    type === 'triangle' ||
    type === 'hexagon' ||
    type === 'cylinder' ||
    type === 'cloud' ||
    type === 'star' ||
    type === 'callout' ||
    type === 'sticky'
  );
}

export function screenToWorld(sx: number, sy: number, viewport: Viewport): Point {
  return {
    x: (sx - viewport.x) / viewport.zoom,
    y: (sy - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(wx: number, wy: number, viewport: Viewport): Point {
  return {
    x: wx * viewport.zoom + viewport.x,
    y: wy * viewport.zoom + viewport.y,
  };
}

export function snapVal(v: number, gridSize: number, enabled: boolean): number {
  if (!enabled) return v;
  return Math.round(v / gridSize) * gridSize;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function getElementBounds(el: CanvasElement): Bounds {
  if (el.points && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of el.points) {
      const px = el.x + p.x;
      const py = el.y + p.y;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    if (!Number.isFinite(minX)) {
      return {
        minX: el.x,
        minY: el.y,
        maxX: el.x + el.width,
        maxY: el.y + el.height,
        width: el.width,
        height: el.height,
        cx: el.x + el.width / 2,
        cy: el.y + el.height / 2,
      };
    }
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    return { minX, minY, maxX, maxY, width, height, cx: minX + width / 2, cy: minY + height / 2 };
  }

  const x1 = Math.min(el.x, el.x + el.width);
  const y1 = Math.min(el.y, el.y + el.height);
  const x2 = Math.max(el.x, el.x + el.width);
  const y2 = Math.max(el.y, el.y + el.height);
  const width = x2 - x1;
  const height = y2 - y1;
  return { minX: x1, minY: y1, maxX: x2, maxY: y2, width, height, cx: x1 + width / 2, cy: y1 + height / 2 };
}

export function getMultiBounds(elements: CanvasElement[]): Bounds | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    const b = getElementBounds(el);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return { minX, minY, maxX, maxY, width, height, cx: minX + width / 2, cy: minY + height / 2 };
}

export function normalizeElementRect(el: CanvasElement): CanvasElement {
  if (isConnector(el.type) || isFreehand(el.type)) return el;
  const x = el.width < 0 ? el.x + el.width : el.x;
  const y = el.height < 0 ? el.y + el.height : el.y;
  return { ...el, x, y, width: Math.abs(el.width), height: Math.abs(el.height) };
}

export function getAnchorPoint(el: CanvasElement, anchor: AnchorSide): Point {
  const b = getElementBounds(el);
  let p: Point;
  switch (anchor) {
    case 'top':
      p = { x: b.cx, y: b.minY };
      break;
    case 'right':
      p = { x: b.maxX, y: b.cy };
      break;
    case 'bottom':
      p = { x: b.cx, y: b.maxY };
      break;
    case 'left':
      p = { x: b.minX, y: b.cy };
      break;
    default:
      p = { x: b.cx, y: b.cy };
      break;
  }
  if (el.rotation) {
    return rotatePoint(p, { x: b.cx, y: b.cy }, el.rotation);
  }
  return p;
}

export function getAllAnchors(el: CanvasElement): { anchor: AnchorSide; point: Point }[] {
  const sides: AnchorSide[] = ['top', 'right', 'bottom', 'left'];
  return sides.map((anchor) => ({ anchor, point: getAnchorPoint(el, anchor) }));
}

export function getAnchorNormal(anchor: AnchorSide): Point {
  switch (anchor) {
    case 'top':
      return { x: 0, y: -1 };
    case 'right':
      return { x: 1, y: 0 };
    case 'bottom':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
}

export function findNearestAnchor(
  worldPt: Point,
  elements: CanvasElement[],
  excludeIds: Set<string>,
  threshold = 22
): { binding: Binding; point: Point; element: CanvasElement } | null {
  let best: { binding: Binding; point: Point; element: CanvasElement; d: number } | null = null;
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.hidden || excludeIds.has(el.id) || !isBindable(el.type)) continue;
    const anchors = getAllAnchors(el);
    for (const a of anchors) {
      const d = dist(worldPt, a.point);
      if (d <= threshold && (!best || d < best.d)) {
        best = { binding: { elementId: el.id, anchor: a.anchor }, point: a.point, element: el, d };
      }
    }
    // Also snap to nearest edge anchor when cursor is inside the element
    if (hitTestElement(worldPt, el, 6)) {
      let nearest = anchors[0];
      let nd = dist(worldPt, nearest.point);
      for (const a of anchors.slice(1)) {
        const d2 = dist(worldPt, a.point);
        if (d2 < nd) {
          nd = d2;
          nearest = a;
        }
      }
      if (!best || nd < best.d) {
        best = {
          binding: { elementId: el.id, anchor: nearest.anchor },
          point: nearest.point,
          element: el,
          d: Math.min(nd, threshold),
        };
      }
    }
  }
  return best ? { binding: best.binding, point: best.point, element: best.element } : null;
}

export function getConnectorEndpoints(el: CanvasElement): { start: Point; end: Point } {
  const pts = el.points && el.points.length >= 2 ? el.points : [{ x: 0, y: 0 }, { x: el.width, y: el.height }];
  return {
    start: { x: el.x + pts[0].x, y: el.y + pts[0].y },
    end: { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y },
  };
}

export function getConnectorGeometry(el: CanvasElement): {
  start: Point;
  end: Point;
  cp1: Point;
  cp2: Point;
  elbowPoints: Point[];
  mid: Point;
  endAngle: number;
  startAngle: number;
} {
  const { start, end } = getConnectorEndpoints(el);
  const routing = el.routing || 'straight';
  const startAnchor = el.startBinding?.anchor;
  const endAnchor = el.endBinding?.anchor;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy) || 1;

  if (routing === 'curved') {
    const offset = Math.max(48, Math.min(180, distance * 0.42));
    const n1 = startAnchor ? getAnchorNormal(startAnchor) : Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    const n2 = endAnchor ? getAnchorNormal(endAnchor) : Math.abs(dx) >= Math.abs(dy) ? { x: -(Math.sign(dx) || 1), y: 0 } : { x: 0, y: -(Math.sign(dy) || 1) };
    const cp1 = { x: start.x + n1.x * offset, y: start.y + n1.y * offset };
    const cp2 = { x: end.x + n2.x * offset, y: end.y + n2.y * offset };
    const t = 0.5;
    const mid = cubicBezierPoint(start, cp1, cp2, end, t);
    const endAngle = Math.atan2(end.y - cp2.y, end.x - cp2.x);
    const startAngle = Math.atan2(start.y - cp1.y, start.x - cp1.x);
    return { start, end, cp1, cp2, elbowPoints: [], mid, endAngle, startAngle };
  }

  if (routing === 'elbow') {
    const stub = 24;
    const n1 = startAnchor ? getAnchorNormal(startAnchor) : Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    const n2 = endAnchor ? getAnchorNormal(endAnchor) : Math.abs(dx) >= Math.abs(dy) ? { x: -(Math.sign(dx) || 1), y: 0 } : { x: 0, y: -(Math.sign(dy) || 1) };

    const s1 = { x: start.x + n1.x * stub, y: start.y + n1.y * stub };
    const e1 = { x: end.x + n2.x * stub, y: end.y + n2.y * stub };
    const elbowPoints: Point[] = [start, s1];

    const startHoriz = Math.abs(n1.x) > 0;
    const endHoriz = Math.abs(n2.x) > 0;

    if (startHoriz && endHoriz) {
      const midX = (s1.x + e1.x) / 2;
      elbowPoints.push({ x: midX, y: s1.y }, { x: midX, y: e1.y });
    } else if (!startHoriz && !endHoriz) {
      const midY = (s1.y + e1.y) / 2;
      elbowPoints.push({ x: s1.x, y: midY }, { x: e1.x, y: midY });
    } else if (startHoriz && !endHoriz) {
      elbowPoints.push({ x: e1.x, y: s1.y });
    } else {
      elbowPoints.push({ x: s1.x, y: e1.y });
    }
    elbowPoints.push(e1, end);

    // Compute midpoint along polyline
    const mid = polylineMidpoint(elbowPoints);
    const pPrevEnd = elbowPoints[elbowPoints.length - 2];
    const pAfterStart = elbowPoints[1];
    const endAngle = Math.atan2(end.y - pPrevEnd.y, end.x - pPrevEnd.x);
    const startAngle = Math.atan2(start.y - pAfterStart.y, start.x - pAfterStart.x);
    return { start, end, cp1: s1, cp2: e1, elbowPoints, mid, endAngle, startAngle };
  }

  // straight
  const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const endAngle = Math.atan2(dy, dx);
  const startAngle = Math.atan2(-dy, -dx);
  return { start, end, cp1: start, cp2: end, elbowPoints: [start, end], mid, endAngle, startAngle };
}

export function cubicBezierPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
  };
}

function polylineMidpoint(pts: Point[]): Point {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
  const half = total / 2;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = dist(pts[i - 1], pts[i]);
    if (acc + seg >= half) {
      const t = seg === 0 ? 0 : (half - acc) / seg;
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t };
    }
    acc += seg;
  }
  return pts[0];
}

/** Update any connectors bound to any moved/resized elements */
export function updateBoundConnectors(elements: CanvasElement[], changedIds: Set<string>): CanvasElement[] {
  const byId = new Map<string, CanvasElement>();
  for (const el of elements) byId.set(el.id, el);

  return elements.map((el) => {
    if (!isConnector(el.type)) return el;
    const startBound = el.startBinding && changedIds.has(el.startBinding.elementId);
    const endBound = el.endBinding && changedIds.has(el.endBinding.elementId);
    if (!startBound && !endBound) return el;

    let { start, end } = getConnectorEndpoints(el);
    if (el.startBinding) {
      const target = byId.get(el.startBinding.elementId);
      if (target) start = getAnchorPoint(target, el.startBinding.anchor);
    }
    if (el.endBinding) {
      const target = byId.get(el.endBinding.elementId);
      if (target) end = getAnchorPoint(target, el.endBinding.anchor);
    }
    return {
      ...el,
      x: start.x,
      y: start.y,
      width: end.x - start.x,
      height: end.y - start.y,
      points: [
        { x: 0, y: 0 },
        { x: end.x - start.x, y: end.y - start.y },
      ],
    };
  });
}

export function rotatePoint(p: Point, center: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(p, a);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function hitTestElement(worldPt: Point, el: CanvasElement, tolerance = 8): boolean {
  if (el.hidden) return false;

  if (isConnector(el.type)) {
    const geom = getConnectorGeometry(el);
    if (el.routing === 'curved') {
      let prev = geom.start;
      for (let i = 1; i <= 18; i++) {
        const cur = cubicBezierPoint(geom.start, geom.cp1, geom.cp2, geom.end, i / 18);
        if (distToSegment(worldPt, prev, cur) <= tolerance + el.strokeWidth) return true;
        prev = cur;
      }
      return false;
    }
    if (el.routing === 'elbow') {
      for (let i = 1; i < geom.elbowPoints.length; i++) {
        if (distToSegment(worldPt, geom.elbowPoints[i - 1], geom.elbowPoints[i]) <= tolerance + el.strokeWidth) {
          return true;
        }
      }
      return false;
    }
    return distToSegment(worldPt, geom.start, geom.end) <= tolerance + el.strokeWidth;
  }

  if (isFreehand(el.type) && el.points && el.points.length > 0) {
    const hitDist = Math.max(tolerance, el.strokeWidth * 0.8 + 4);
    for (let i = 1; i < el.points.length; i++) {
      const a = { x: el.x + el.points[i - 1].x, y: el.y + el.points[i - 1].y };
      const b = { x: el.x + el.points[i].x, y: el.y + el.points[i].y };
      if (distToSegment(worldPt, a, b) <= hitDist) return true;
    }
    return dist(worldPt, { x: el.x + el.points[0].x, y: el.y + el.points[0].y }) <= hitDist;
  }

  const b = getElementBounds(el);
  const local = el.rotation ? rotatePoint(worldPt, { x: b.cx, y: b.cy }, -el.rotation) : worldPt;

  if (el.type === 'frame') {
    // Allow clicking frame header tab or frame border so users can click inside frames easily
    const headerHit =
      local.x >= b.minX &&
      local.x <= b.minX + Math.max(140, Math.min(b.width, 260)) &&
      local.y >= b.minY - 30 &&
      local.y <= b.minY + 4;
    if (headerHit) return true;
    const onBorder =
      local.x >= b.minX - tolerance &&
      local.x <= b.maxX + tolerance &&
      local.y >= b.minY - tolerance &&
      local.y <= b.maxY + tolerance &&
      !(
        local.x > b.minX + tolerance &&
        local.x < b.maxX - tolerance &&
        local.y > b.minY + tolerance &&
        local.y < b.maxY - tolerance
      );
    return onBorder;
  }

  if (el.type === 'ellipse') {
    const rx = Math.max(1, b.width / 2) + tolerance;
    const ry = Math.max(1, b.height / 2) + tolerance;
    const nx = (local.x - b.cx) / rx;
    const ny = (local.y - b.cy) / ry;
    return nx * nx + ny * ny <= 1;
  }

  if (el.type === 'diamond') {
    const hw = Math.max(1, b.width / 2) + tolerance;
    const hh = Math.max(1, b.height / 2) + tolerance;
    return Math.abs(local.x - b.cx) / hw + Math.abs(local.y - b.cy) / hh <= 1;
  }

  return (
    local.x >= b.minX - tolerance &&
    local.x <= b.maxX + tolerance &&
    local.y >= b.minY - tolerance &&
    local.y <= b.maxY + tolerance
  );
}

export function boundsIntersect(a: Bounds, b: Bounds): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate' | 'start' | 'end';

export function getHandlePositions(bounds: Bounds): Record<Exclude<HandleType, 'start' | 'end'>, Point> {
  return {
    nw: { x: bounds.minX, y: bounds.minY },
    n: { x: bounds.cx, y: bounds.minY },
    ne: { x: bounds.maxX, y: bounds.minY },
    e: { x: bounds.maxX, y: bounds.cy },
    se: { x: bounds.maxX, y: bounds.maxY },
    s: { x: bounds.cx, y: bounds.maxY },
    sw: { x: bounds.minX, y: bounds.maxY },
    w: { x: bounds.minX, y: bounds.cy },
    rotate: { x: bounds.cx, y: bounds.minY - 28 },
  };
}

/** Smart alignment snapping while dragging */
export function computeSnapGuides(
  movingBounds: Bounds,
  otherElements: CanvasElement[],
  threshold = 6
): { dx: number; dy: number; guides: SnapGuide[] } {
  let bestDx = 0;
  let bestDy = 0;
  let minDistX = threshold;
  let minDistY = threshold;
  let guideX: SnapGuide | null = null;
  let guideY: SnapGuide | null = null;

  const movingXs = [movingBounds.minX, movingBounds.cx, movingBounds.maxX];
  const movingYs = [movingBounds.minY, movingBounds.cy, movingBounds.maxY];

  for (const other of otherElements) {
    if (other.hidden || isConnector(other.type) || isFreehand(other.type)) continue;
    const ob = getElementBounds(other);
    const otherXs = [ob.minX, ob.cx, ob.maxX];
    const otherYs = [ob.minY, ob.cy, ob.maxY];

    for (const mx of movingXs) {
      for (const ox of otherXs) {
        const d = Math.abs(ox - mx);
        if (d < minDistX) {
          minDistX = d;
          bestDx = ox - mx;
          guideX = {
            axis: 'x',
            pos: ox,
            start: Math.min(movingBounds.minY, ob.minY) - 18,
            end: Math.max(movingBounds.maxY, ob.maxY) + 18,
          };
        }
      }
    }

    for (const my of movingYs) {
      for (const oy of otherYs) {
        const d = Math.abs(oy - my);
        if (d < minDistY) {
          minDistY = d;
          bestDy = oy - my;
          guideY = {
            axis: 'y',
            pos: oy,
            start: Math.min(movingBounds.minX, ob.minX) - 18,
            end: Math.max(movingBounds.maxX, ob.maxX) + 18,
          };
        }
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (guideX) guides.push(guideX);
  if (guideY) guides.push(guideY);
  return { dx: bestDx, dy: bestDy, guides };
}

export function alignElements(elements: CanvasElement[], selectedIds: Set<string>, type: AlignmentType): CanvasElement[] {
  const selected = elements.filter((e) => selectedIds.has(e.id) && !e.locked);
  if (selected.length < 2) return elements;
  const total = getMultiBounds(selected);
  if (!total) return elements;

  const deltas = new Map<string, { dx: number; dy: number }>();

  if (type === 'distribute-h' && selected.length >= 3) {
    const sorted = [...selected].sort((a, b) => getElementBounds(a).minX - getElementBounds(b).minX);
    const totalW = sorted.reduce((acc, el) => acc + getElementBounds(el).width, 0);
    const gap = (total.width - totalW) / (sorted.length - 1);
    let cursor = total.minX;
    for (const el of sorted) {
      const b = getElementBounds(el);
      deltas.set(el.id, { dx: cursor - b.minX, dy: 0 });
      cursor += b.width + gap;
    }
  } else if (type === 'distribute-v' && selected.length >= 3) {
    const sorted = [...selected].sort((a, b) => getElementBounds(a).minY - getElementBounds(b).minY);
    const totalH = sorted.reduce((acc, el) => acc + getElementBounds(el).height, 0);
    const gap = (total.height - totalH) / (sorted.length - 1);
    let cursor = total.minY;
    for (const el of sorted) {
      const b = getElementBounds(el);
      deltas.set(el.id, { dx: 0, dy: cursor - b.minY });
      cursor += b.height + gap;
    }
  } else {
    for (const el of selected) {
      const b = getElementBounds(el);
      let dx = 0;
      let dy = 0;
      if (type === 'left') dx = total.minX - b.minX;
      if (type === 'center-h') dx = total.cx - b.cx;
      if (type === 'right') dx = total.maxX - b.maxX;
      if (type === 'top') dy = total.minY - b.minY;
      if (type === 'center-v') dy = total.cy - b.cy;
      if (type === 'bottom') dy = total.maxY - b.maxY;
      deltas.set(el.id, { dx, dy });
    }
  }

  const changedIds = new Set(deltas.keys());
  const moved = elements.map((el) => {
    const d = deltas.get(el.id);
    if (!d) return el;
    return { ...el, x: el.x + d.dx, y: el.y + d.dy };
  });
  return updateBoundConnectors(moved, changedIds);
}

export function getFontCss(family: CanvasElement['fontFamily'], size: number): string {
  switch (family) {
    case 'hand':
      return `${size}px "Patrick Hand", "Reem Kufi", cursive, sans-serif`;
    case 'serif':
      return `${size}px "Lora", "Amiri", Georgia, serif`;
    case 'mono':
      return `${size}px "JetBrains Mono", "IBM Plex Sans Arabic", ui-monospace, monospace`;
    case 'cairo':
      return `500 ${size}px "Cairo", "DM Sans", system-ui, sans-serif`;
    case 'ibm-arabic':
      return `500 ${size}px "IBM Plex Sans Arabic", "DM Sans", system-ui, sans-serif`;
    case 'tajawal':
      return `500 ${size}px "Tajawal", "DM Sans", system-ui, sans-serif`;
    case 'readex':
      return `500 ${size}px "Readex Pro", "DM Sans", system-ui, sans-serif`;
    case 'amiri':
      return `${size}px "Amiri", "Lora", Georgia, serif`;
    case 'reem-kufi':
      return `500 ${size}px "Reem Kufi", "Patrick Hand", sans-serif`;
    default:
      return `500 ${size}px "DM Sans", "IBM Plex Sans Arabic", "Cairo", system-ui, sans-serif`;
  }
}

export function getFrameList(elements: CanvasElement[]): CanvasElement[] {
  return elements.filter((el) => el.type === 'frame' && !el.hidden);
}
