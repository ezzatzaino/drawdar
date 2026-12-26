import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AnchorSide,
  CanvasElement,
  LaserPoint,
  Point,
  Preferences,
  SnapGuide,
  ToolDefaults,
  ToolType,
  Viewport,
} from '../types';
import {
  boundsIntersect,
  clamp,
  computeSnapGuides,
  createId,
  createSeed,
  dist,
  findNearestAnchor,
  getConnectorGeometry,
  getElementBounds,
  getFontCss,
  getHandlePositions,
  hitTestElement,
  isConnector,
  isFreehand,
  isShapeWithText,
  normalizeElementRect,
  rotatePoint,
  screenToWorld,
  snapVal,
  updateBoundConnectors,
  type HandleType,
} from '../utils/geometry';
import { drawBackground, drawElement, drawSelectionOverlay } from '../utils/renderer';

interface CanvasViewProps {
  elements: CanvasElement[];
  selectedIds: Set<string>;
  activeTool: ToolType;
  defaults: ToolDefaults;
  viewport: Viewport;
  prefs: Preferences;
  isPresenting: boolean;
  onViewportChange: (vp: Viewport) => void;
  onSelect: (ids: Set<string>) => void;
  onElementsChange: (next: CanvasElement[], commitHistory?: boolean) => void;
  onCommitHistory: (snapshot: CanvasElement[]) => void;
  onToolChange: (tool: ToolType) => void;
  onImageDrop: (file: File, worldPos: Point) => void;
}

type InteractionState =
  | { kind: 'none' }
  | { kind: 'pan'; startScreen: Point; startVp: Viewport }
  | { kind: 'marquee'; startWorld: Point; endWorld: Point; additive: boolean }
  | {
      kind: 'drag';
      startWorld: Point;
      initialElements: CanvasElement[];
      ids: Set<string>;
      moved: boolean;
    }
  | {
      kind: 'resize';
      handle: HandleType;
      startWorld: Point;
      initialEl: CanvasElement;
      initialBounds: ReturnType<typeof getElementBounds>;
      initialElements: CanvasElement[];
      moved: boolean;
    }
  | {
      kind: 'rotate';
      elementId: string;
      center: Point;
      initialAngle: number;
      initialRotation: number;
      initialElements: CanvasElement[];
      moved: boolean;
    }
  | {
      kind: 'create';
      elementId: string;
      startWorld: Point;
      moved: boolean;
    }
  | {
      kind: 'draw';
      elementId: string;
      origin: Point;
    }
  | {
      kind: 'erase';
      erasedIds: Set<string>;
      snapshot: CanvasElement[];
    }
  | { kind: 'laser' };

export const CanvasView: React.FC<CanvasViewProps> = ({
  elements,
  selectedIds,
  activeTool,
  defaults,
  viewport,
  prefs,
  isPresenting,
  onViewportChange,
  onSelect,
  onElementsChange,
  onCommitHistory,
  onToolChange,
  onImageDrop,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

  const interactionRef = useRef<InteractionState>({ kind: 'none' });
  const spacePressedRef = useRef(false);
  const touchPointersRef = useRef<Map<number, Point>>(new Map());
  const pinchRef = useRef<{ dist: number; mid: Point; vp: Viewport } | null>(null);
  const laserPointsRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [marquee, setMarquee] = useState<{ start: Point; end: Point } | null>(null);
  const [hoverAnchorTarget, setHoverAnchorTarget] = useState<string | null>(null);
  const [hoveredAnchor, setHoveredAnchor] = useState<{ elementId: string; anchor: AnchorSide } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [cursorStyle, setCursorStyle] = useState('default');
  const [renderTick, setRenderTick] = useState(0);
  const [isDragFile, setIsDragFile] = useState(false);

  const forceRender = useCallback(() => setRenderTick((t) => t + 1), []);

  // Track Spacebar for quick hand pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !editingId && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        if (!spacePressedRef.current) {
          spacePressedRef.current = true;
          setCursorStyle('grab');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressedRef.current = false;
        setCursorStyle('default');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [editingId]);

  // Resize observer to keep canvas crisp at full DPR
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => forceRender());
    ro.observe(container);
    return () => ro.disconnect();
  }, [forceRender]);

  // Main render pass
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawBackground(ctx, rect.width, rect.height, viewport, prefs.bgPattern, prefs.theme, prefs.gridSize, prefs.themeId);

    ctx.save();
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.zoom, viewport.zoom);

    // Draw frames first so elements sit cleanly inside them
    for (const el of elements) {
      if (el.type === 'frame') {
        drawElement(ctx, el, prefs.theme, el.id === editingId, forceRender);
      }
    }
    // Draw non-frames in z-order
    for (const el of elements) {
      if (el.type !== 'frame') {
        drawElement(ctx, el, prefs.theme, el.id === editingId, forceRender);
      }
    }

    drawSelectionOverlay(
      ctx,
      elements,
      isPresenting ? new Set() : selectedIds,
      viewport,
      prefs.theme,
      hoverAnchorTarget,
      hoveredAnchor,
      snapGuides,
      marquee,
      laserPointsRef.current,
      prefs.ui.showDimensions
    );

    ctx.restore();
  }, [
    elements,
    selectedIds,
    viewport,
    prefs,
    editingId,
    hoverAnchorTarget,
    hoveredAnchor,
    snapGuides,
    marquee,
    isPresenting,
    renderTick,
    forceRender,
  ]);

  // Animate fading laser pointer trail
  const startLaserLoop = useCallback(() => {
    if (laserRafRef.current != null) return;
    const step = () => {
      const now = performance.now();
      laserPointsRef.current = laserPointsRef.current.filter((p) => now - p.time < 920);
      forceRender();
      if (laserPointsRef.current.length > 0 || interactionRef.current.kind === 'laser') {
        laserRafRef.current = requestAnimationFrame(step);
      } else {
        laserRafRef.current = null;
      }
    };
    laserRafRef.current = requestAnimationFrame(step);
  }, [forceRender]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current != null) cancelAnimationFrame(laserRafRef.current);
    };
  }, []);

  // Commit inline text editor
  const commitEditing = useCallback(() => {
    if (!editingId) return;
    const el = elementsRef.current.find((e) => e.id === editingId);
    if (el) {
      const trimmed = editingText;
      if (el.type === 'text' && trimmed.trim() === '') {
        onElementsChange(
          elementsRef.current.filter((e) => e.id !== editingId),
          true
        );
        onSelect(new Set());
      } else {
        // Auto-fit text box bounds roughly
        let nextW = el.width;
        let nextH = el.height;
        if (el.type === 'text') {
          const lines = trimmed.split('\n');
          const fs = el.fontSize || 22;
          const longest = Math.max(4, ...lines.map((l) => l.length));
          nextW = Math.max(80, Math.round(longest * fs * 0.6 + 20));
          nextH = Math.max(fs * 1.4, Math.round(lines.length * fs * 1.35 + 10));
        }
        onElementsChange(
          elementsRef.current.map((e) =>
            e.id === editingId ? { ...e, text: trimmed, width: nextW, height: nextH } : e
          ),
          true
        );
      }
    }
    setEditingId(null);
    setEditingText('');
  }, [editingId, editingText, onElementsChange, onSelect]);

  // Focus textarea when editing begins
  useEffect(() => {
    if (editingId && textareaRef.current) {
      const ta = textareaRef.current;
      requestAnimationFrame(() => {
        ta.focus();
        ta.select();
      });
    }
  }, [editingId]);

  const getLocalPoint = (e: React.PointerEvent | React.WheelEvent | React.DragEvent): Point => {
    const rect = containerRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const findHitHandle = (worldPt: Point, el: CanvasElement): HandleType | null => {
    if (el.locked) return null;
    const tol = 10 / viewportRef.current.zoom;
    if (isConnector(el.type)) {
      const geom = getConnectorGeometry(el);
      if (dist(worldPt, geom.start) <= tol) return 'start';
      if (dist(worldPt, geom.end) <= tol) return 'end';
      return null;
    }
    const b = getElementBounds(el);
    const local = el.rotation ? rotatePoint(worldPt, { x: b.cx, y: b.cy }, -el.rotation) : worldPt;
    const handles = getHandlePositions(b);
    if (!isFreehand(el.type) && el.type !== 'frame' && dist(local, handles.rotate) <= tol) {
      return 'rotate';
    }
    const keys: (keyof typeof handles)[] = ['nw', 'ne', 'se', 'sw', 'n', 's', 'e', 'w'];
    for (const k of keys) {
      if (dist(local, handles[k]) <= tol) return k;
    }
    return null;
  };

  const findTopElement = (worldPt: Point): CanvasElement | null => {
    const list = elementsRef.current;
    const tol = 7 / viewportRef.current.zoom;
    // Check non-frames top-down first
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].type === 'frame') continue;
      if (hitTestElement(worldPt, list[i], tol)) return list[i];
    }
    // Check frames last
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].type !== 'frame') continue;
      if (hitTestElement(worldPt, list[i], tol)) return list[i];
    }
    return null;
  };

  const startEditing = useCallback((el: CanvasElement) => {
    setEditingId(el.id);
    setEditingText(el.text || '');
  }, []);

  // Pointer down handler
  const handlePointerDown = (e: React.PointerEvent) => {
    if (editingId) {
      commitEditing();
    }
    containerRef.current?.setPointerCapture(e.pointerId);

    const screenPt = getLocalPoint(e);
    touchPointersRef.current.set(e.pointerId, screenPt);

    // Two-finger touch pinch/pan
    if (e.pointerType === 'touch' && touchPointersRef.current.size === 2) {
      const pts = Array.from(touchPointersRef.current.values());
      const d = dist(pts[0], pts[1]);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      pinchRef.current = { dist: d, mid, vp: { ...viewportRef.current } };
      interactionRef.current = { kind: 'none' };
      return;
    }

    const worldPt = screenToWorld(screenPt.x, screenPt.y, viewportRef.current);

    // Middle mouse, Space held, or Hand tool => Pan
    if (e.button === 1 || spacePressedRef.current || activeTool === 'hand') {
      interactionRef.current = { kind: 'pan', startScreen: screenPt, startVp: { ...viewportRef.current } };
      setCursorStyle('grabbing');
      return;
    }

    if (e.button !== 0) return;

    // Laser pointer (also allowed during presentation)
    if (activeTool === 'laser' || isPresenting) {
      interactionRef.current = { kind: 'laser' };
      laserPointsRef.current.push({ x: worldPt.x, y: worldPt.y, time: performance.now() });
      startLaserLoop();
      return;
    }

    // Eraser
    if (activeTool === 'eraser') {
      const snapshot = [...elementsRef.current];
      const hit = findTopElement(worldPt);
      const erasedIds = new Set<string>();
      if (hit && !hit.locked) {
        erasedIds.add(hit.id);
        onElementsChange(
          elementsRef.current.filter((el) => el.id !== hit.id),
          false
        );
      }
      interactionRef.current = { kind: 'erase', erasedIds, snapshot };
      return;
    }

    // Freehand draw / highlighter
    if (activeTool === 'draw' || activeTool === 'highlighter') {
      const id = createId();
      const newEl: CanvasElement = {
        id,
        type: activeTool,
        x: worldPt.x,
        y: worldPt.y,
        width: 1,
        height: 1,
        rotation: 0,
        seed: createSeed(),
        strokeColor: activeTool === 'highlighter' ? '#FACC15' : defaults.strokeColor,
        fillColor: 'transparent',
        fillStyle: 'none',
        strokeWidth: activeTool === 'highlighter' ? 18 : Math.max(2, defaults.strokeWidth),
        strokeStyle: 'solid',
        roughness: 0,
        opacity: activeTool === 'highlighter' ? 90 : defaults.opacity,
        cornerRadius: 0,
        points: [{ x: 0, y: 0 }],
      };
      onElementsChange([...elementsRef.current, newEl], false);
      onSelect(new Set());
      interactionRef.current = { kind: 'draw', elementId: id, origin: worldPt };
      return;
    }

    // Text tool
    if (activeTool === 'text') {
      const id = createId();
      const x = snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
      const y = snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);
      const newEl: CanvasElement = {
        id,
        type: 'text',
        x,
        y,
        width: 180,
        height: defaults.fontSize * 1.6,
        rotation: 0,
        seed: createSeed(),
        strokeColor: defaults.strokeColor,
        fillColor: 'transparent',
        fillStyle: 'none',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 0,
        opacity: defaults.opacity,
        cornerRadius: 0,
        text: '',
        fontSize: defaults.fontSize,
        fontFamily: defaults.fontFamily,
        textAlign: prefs.canvasTextDir === 'rtl' ? 'right' : defaults.textAlign,
        textDir: prefs.canvasTextDir,
      };
      onElementsChange([...elementsRef.current, newEl], true);
      onSelect(new Set([id]));
      startEditing(newEl);
      if (!prefs.keepToolActive) onToolChange('select');
      return;
    }

    // Select tool
    if (activeTool === 'select') {
      // First check handles of single selected element
      if (selectedIdsRef.current.size === 1) {
        const onlyId = Array.from(selectedIdsRef.current)[0];
        const onlyEl = elementsRef.current.find((el) => el.id === onlyId);
        if (onlyEl) {
          const handle = findHitHandle(worldPt, onlyEl);
          if (handle === 'rotate') {
            const b = getElementBounds(onlyEl);
            interactionRef.current = {
              kind: 'rotate',
              elementId: onlyEl.id,
              center: { x: b.cx, y: b.cy },
              initialAngle: Math.atan2(worldPt.y - b.cy, worldPt.x - b.cx),
              initialRotation: onlyEl.rotation || 0,
              initialElements: [...elementsRef.current],
              moved: false,
            };
            return;
          }
          if (handle) {
            interactionRef.current = {
              kind: 'resize',
              handle,
              startWorld: worldPt,
              initialEl: { ...onlyEl, points: onlyEl.points ? [...onlyEl.points] : undefined },
              initialBounds: getElementBounds(onlyEl),
              initialElements: [...elementsRef.current],
              moved: false,
            };
            return;
          }
        }
      }

      const hit = findTopElement(worldPt);
      if (hit) {
        let nextSel = new Set(selectedIdsRef.current);
        if (e.shiftKey) {
          if (nextSel.has(hit.id)) nextSel.delete(hit.id);
          else nextSel.add(hit.id);
          onSelect(nextSel);
          return;
        }
        if (!nextSel.has(hit.id)) {
          nextSel = new Set([hit.id]);
          // Expand selection to include group members
          if (hit.groupId) {
            for (const other of elementsRef.current) {
              if (other.groupId === hit.groupId) nextSel.add(other.id);
            }
          }
          onSelect(nextSel);
        }

        // If any selected item is locked, do not drag
        const draggable = Array.from(nextSel).filter((id) => !elementsRef.current.find((el) => el.id === id)?.locked);
        if (draggable.length > 0) {
          // If dragging a frame, bring its interior elements along!
          const dragIds = new Set(draggable);
          for (const id of draggable) {
            const candidate = elementsRef.current.find((el) => el.id === id);
            if (candidate?.type === 'frame') {
              const fb = getElementBounds(candidate);
              for (const child of elementsRef.current) {
                if (child.id === candidate.id || child.locked) continue;
                const cb = getElementBounds(child);
                if (cb.minX >= fb.minX && cb.maxX <= fb.maxX && cb.minY >= fb.minY && cb.maxY <= fb.maxY) {
                  dragIds.add(child.id);
                }
              }
            }
          }
          interactionRef.current = {
            kind: 'drag',
            startWorld: worldPt,
            initialElements: [...elementsRef.current],
            ids: dragIds,
            moved: false,
          };
        }
      } else {
        if (!e.shiftKey) onSelect(new Set());
        interactionRef.current = {
          kind: 'marquee',
          startWorld: worldPt,
          endWorld: worldPt,
          additive: e.shiftKey,
        };
        setMarquee({ start: worldPt, end: worldPt });
      }
      return;
    }

    // Creating a shape, sticky, frame, arrow, or line
    const id = createId();
    const snappedX = snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
    const snappedY = snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);

    if (activeTool === 'arrow' || activeTool === 'line') {
      const snap = findNearestAnchor(worldPt, elementsRef.current, new Set(), 26 / viewportRef.current.zoom);
      const sx = snap ? snap.point.x : snappedX;
      const sy = snap ? snap.point.y : snappedY;
      const newEl: CanvasElement = {
        id,
        type: activeTool,
        x: sx,
        y: sy,
        width: 0,
        height: 0,
        rotation: 0,
        seed: createSeed(),
        strokeColor: defaults.strokeColor,
        fillColor: 'transparent',
        fillStyle: 'none',
        strokeWidth: defaults.strokeWidth,
        strokeStyle: defaults.strokeStyle,
        roughness: defaults.roughness,
        opacity: defaults.opacity,
        cornerRadius: 0,
        points: [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ],
        startBinding: snap ? snap.binding : null,
        endBinding: null,
        routing: activeTool === 'arrow' ? defaults.routing : 'straight',
        endHead: activeTool === 'arrow' ? defaults.endHead : 'none',
        startHead: 'none',
      };
      onElementsChange([...elementsRef.current, newEl], false);
      onSelect(new Set([id]));
      interactionRef.current = { kind: 'create', elementId: id, startWorld: { x: sx, y: sy }, moved: false };
      return;
    }

    if (activeTool !== 'image') {
      const isSticky = activeTool === 'sticky';
      const isFrame = activeTool === 'frame';
      const newEl: CanvasElement = {
        id,
        type: activeTool,
        x: snappedX,
        y: snappedY,
        width: 1,
        height: 1,
        rotation: 0,
        seed: createSeed(),
        strokeColor: isFrame ? (prefs.theme === 'dark' ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.25)') : defaults.strokeColor,
        fillColor: isSticky ? defaults.stickyColor : isFrame ? 'transparent' : defaults.fillColor,
        fillStyle: isSticky ? 'solid' : isFrame ? 'none' : defaults.fillStyle,
        strokeWidth: isFrame ? 1.5 : defaults.strokeWidth,
        strokeStyle: isFrame ? 'dashed' : defaults.strokeStyle,
        roughness: isSticky || isFrame ? 0 : defaults.roughness,
        opacity: defaults.opacity,
        cornerRadius: isFrame ? 12 : isSticky ? 6 : defaults.cornerRadius,
        text: isFrame ? 'New Frame' : undefined,
        textColor: isSticky ? '#422006' : undefined,
        fontFamily: isSticky ? 'hand' : defaults.fontFamily,
        fontSize: isSticky ? 18 : defaults.fontSize,
        textAlign: 'center',
      };
      onElementsChange([...elementsRef.current, newEl], false);
      onSelect(new Set([id]));
      interactionRef.current = { kind: 'create', elementId: id, startWorld: { x: snappedX, y: snappedY }, moved: false };
    }
  };

  // Pointer move handler
  const handlePointerMove = (e: React.PointerEvent) => {
    const screenPt = getLocalPoint(e);
    if (touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, screenPt);
    }

    // Pinch zoom
    if (e.pointerType === 'touch' && touchPointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(touchPointersRef.current.values());
      const newDist = dist(pts[0], pts[1]);
      const newMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const scaleRatio = newDist / Math.max(10, pinchRef.current.dist);
      const nextZoom = clamp(pinchRef.current.vp.zoom * scaleRatio, 0.1, 4);
      const worldMid = screenToWorld(pinchRef.current.mid.x, pinchRef.current.mid.y, pinchRef.current.vp);
      onViewportChange({
        zoom: nextZoom,
        x: newMid.x - worldMid.x * nextZoom,
        y: newMid.y - worldMid.y * nextZoom,
      });
      return;
    }

    const worldPt = screenToWorld(screenPt.x, screenPt.y, viewportRef.current);
    const inter = interactionRef.current;

    // Hover anchor feedback when using arrow/line tool
    if (inter.kind === 'none' && (activeTool === 'arrow' || activeTool === 'line')) {
      const near = findNearestAnchor(worldPt, elementsRef.current, new Set(), 28 / viewportRef.current.zoom);
      setHoverAnchorTarget(near ? near.element.id : null);
      setHoveredAnchor(near ? near.binding : null);
    } else if (inter.kind === 'none' && hoverAnchorTarget) {
      setHoverAnchorTarget(null);
      setHoveredAnchor(null);
    }

    if (inter.kind === 'pan') {
      onViewportChange({
        ...inter.startVp,
        x: inter.startVp.x + (screenPt.x - inter.startScreen.x),
        y: inter.startVp.y + (screenPt.y - inter.startScreen.y),
      });
      return;
    }

    if (inter.kind === 'laser') {
      laserPointsRef.current.push({ x: worldPt.x, y: worldPt.y, time: performance.now() });
      return;
    }

    if (inter.kind === 'erase') {
      const hit = findTopElement(worldPt);
      if (hit && !hit.locked && !inter.erasedIds.has(hit.id)) {
        inter.erasedIds.add(hit.id);
        onElementsChange(
          elementsRef.current.filter((el) => el.id !== hit.id),
          false
        );
      }
      return;
    }

    if (inter.kind === 'marquee') {
      inter.endWorld = worldPt;
      setMarquee({ start: inter.startWorld, end: worldPt });
      return;
    }

    if (inter.kind === 'draw') {
      const dx = worldPt.x - inter.origin.x;
      const dy = worldPt.y - inter.origin.y;
      onElementsChange(
        elementsRef.current.map((el) => {
          if (el.id !== inter.elementId) return el;
          const pts = el.points ? [...el.points] : [];
          const last = pts[pts.length - 1];
          if (!last || Math.hypot(dx - last.x, dy - last.y) >= 2 / viewportRef.current.zoom) {
            pts.push({ x: dx, y: dy });
          }
          return { ...el, points: pts };
        }),
        false
      );
      return;
    }

    if (inter.kind === 'create') {
      const targetEl = elementsRef.current.find((el) => el.id === inter.elementId);
      if (!targetEl) return;
      if (Math.hypot(worldPt.x - inter.startWorld.x, worldPt.y - inter.startWorld.y) > 4) {
        inter.moved = true;
      }

      if (isConnector(targetEl.type)) {
        const snap = findNearestAnchor(
          worldPt,
          elementsRef.current,
          new Set([targetEl.id]),
          26 / viewportRef.current.zoom
        );
        const ex = snap ? snap.point.x : snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
        const ey = snap ? snap.point.y : snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);
        setHoverAnchorTarget(snap ? snap.element.id : null);
        setHoveredAnchor(snap ? snap.binding : null);
        onElementsChange(
          elementsRef.current.map((el) =>
            el.id === inter.elementId
              ? {
                  ...el,
                  width: ex - el.x,
                  height: ey - el.y,
                  points: [
                    { x: 0, y: 0 },
                    { x: ex - el.x, y: ey - el.y },
                  ],
                  endBinding: snap ? snap.binding : null,
                }
              : el
          ),
          false
        );
      } else {
        const ex = snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
        const ey = snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);
        let w = ex - inter.startWorld.x;
        let h = ey - inter.startWorld.y;
        if (e.shiftKey) {
          const s = Math.max(Math.abs(w), Math.abs(h));
          w = Math.sign(w || 1) * s;
          h = Math.sign(h || 1) * s;
        }
        onElementsChange(
          elementsRef.current.map((el) => (el.id === inter.elementId ? { ...el, width: w, height: h } : el)),
          false
        );
      }
      return;
    }

    if (inter.kind === 'drag') {
      let dx = worldPt.x - inter.startWorld.x;
      let dy = worldPt.y - inter.startWorld.y;
      if (Math.hypot(dx, dy) > 2) inter.moved = true;

      if (prefs.snapToGrid) {
        dx = snapVal(dx, prefs.gridSize, true);
        dy = snapVal(dy, prefs.gridSize, true);
      } else if (prefs.smartGuides && !e.altKey) {
        const moving = inter.initialElements.filter((el) => inter.ids.has(el.id));
        if (moving.length > 0) {
          const b0 = getElementBounds(moving[0]);
          const movingBounds = {
            minX: b0.minX + dx,
            minY: b0.minY + dy,
            maxX: b0.maxX + dx,
            maxY: b0.maxY + dy,
            width: b0.width,
            height: b0.height,
            cx: b0.cx + dx,
            cy: b0.cy + dy,
          };
          const others = inter.initialElements.filter((el) => !inter.ids.has(el.id));
          const snap = computeSnapGuides(movingBounds, others, 7 / viewportRef.current.zoom);
          dx += snap.dx;
          dy += snap.dy;
          setSnapGuides(snap.guides);
        }
      } else {
        setSnapGuides([]);
      }

      const moved = inter.initialElements.map((el) => {
        if (!inter.ids.has(el.id)) return el;
        // Disconnect bindings if dragging a connector itself
        if (isConnector(el.type) && !inter.ids.has(el.startBinding?.elementId || '') && !inter.ids.has(el.endBinding?.elementId || '')) {
          return { ...el, x: el.x + dx, y: el.y + dy, startBinding: null, endBinding: null };
        }
        return { ...el, x: el.x + dx, y: el.y + dy };
      });
      onElementsChange(updateBoundConnectors(moved, inter.ids), false);
      return;
    }

    if (inter.kind === 'rotate') {
      inter.moved = true;
      const curAngle = Math.atan2(worldPt.y - inter.center.y, worldPt.x - inter.center.x);
      let nextRot = inter.initialRotation + (curAngle - inter.initialAngle);
      if (e.shiftKey) {
        const step = Math.PI / 12;
        nextRot = Math.round(nextRot / step) * step;
      }
      const next = inter.initialElements.map((el) =>
        el.id === inter.elementId ? { ...el, rotation: nextRot } : el
      );
      onElementsChange(updateBoundConnectors(next, new Set([inter.elementId])), false);
      return;
    }

    if (inter.kind === 'resize') {
      inter.moved = true;
      const { handle, initialEl, initialBounds: ib } = inter;
      if (isConnector(initialEl.type) && (handle === 'start' || handle === 'end')) {
        const snap = findNearestAnchor(
          worldPt,
          elementsRef.current,
          new Set([initialEl.id]),
          26 / viewportRef.current.zoom
        );
        const px = snap ? snap.point.x : snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
        const py = snap ? snap.point.y : snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);
        setHoverAnchorTarget(snap ? snap.element.id : null);
        setHoveredAnchor(snap ? snap.binding : null);
        const geom = getConnectorGeometry(initialEl);
        const start = handle === 'start' ? { x: px, y: py } : geom.start;
        const end = handle === 'end' ? { x: px, y: py } : geom.end;
        const next = inter.initialElements.map((el) =>
          el.id === initialEl.id
            ? {
                ...el,
                x: start.x,
                y: start.y,
                width: end.x - start.x,
                height: end.y - start.y,
                points: [
                  { x: 0, y: 0 },
                  { x: end.x - start.x, y: end.y - start.y },
                ],
                startBinding: handle === 'start' ? (snap ? snap.binding : null) : el.startBinding,
                endBinding: handle === 'end' ? (snap ? snap.binding : null) : el.endBinding,
              }
            : el
        );
        onElementsChange(next, false);
        return;
      }

      const sx = snapVal(worldPt.x, prefs.gridSize, prefs.snapToGrid);
      const sy = snapVal(worldPt.y, prefs.gridSize, prefs.snapToGrid);
      let left = ib.minX;
      let right = ib.maxX;
      let top = ib.minY;
      let bottom = ib.maxY;
      const minSize = 24;

      if (handle.includes('w')) left = Math.min(sx, right - minSize);
      if (handle.includes('e')) right = Math.max(sx, left + minSize);
      if (handle.includes('n')) top = Math.min(sy, bottom - minSize);
      if (handle.includes('s')) bottom = Math.max(sy, top + minSize);

      const nw = right - left;
      const nh = bottom - top;

      const next = inter.initialElements.map((el) => {
        if (el.id !== initialEl.id) return el;
        if (isFreehand(el.type) && initialEl.points) {
          const rx = nw / Math.max(1, ib.width);
          const ry = nh / Math.max(1, ib.height);
          return {
            ...el,
            x: left,
            y: top,
            width: nw,
            height: nh,
            points: initialEl.points.map((p) => ({
              x: (initialEl.x + p.x - ib.minX) * rx,
              y: (initialEl.y + p.y - ib.minY) * ry,
            })),
          };
        }
        return { ...el, x: left, y: top, width: nw, height: nh };
      });
      onElementsChange(updateBoundConnectors(next, new Set([initialEl.id])), false);
    }
  };

  // Pointer up handler
  const handlePointerUp = (e: React.PointerEvent) => {
    touchPointersRef.current.delete(e.pointerId);
    if (touchPointersRef.current.size < 2) pinchRef.current = null;
    try {
      containerRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const inter = interactionRef.current;
    interactionRef.current = { kind: 'none' };
    setSnapGuides([]);
    setHoverAnchorTarget(null);
    setHoveredAnchor(null);
    if (spacePressedRef.current) setCursorStyle('grab');
    else setCursorStyle('default');

    if (inter.kind === 'marquee') {
      const mb = {
        minX: Math.min(inter.startWorld.x, inter.endWorld.x),
        minY: Math.min(inter.startWorld.y, inter.endWorld.y),
        maxX: Math.max(inter.startWorld.x, inter.endWorld.x),
        maxY: Math.max(inter.startWorld.y, inter.endWorld.y),
        width: Math.abs(inter.endWorld.x - inter.startWorld.x),
        height: Math.abs(inter.endWorld.y - inter.startWorld.y),
        cx: (inter.startWorld.x + inter.endWorld.x) / 2,
        cy: (inter.startWorld.y + inter.endWorld.y) / 2,
      };
      if (mb.width > 4 || mb.height > 4) {
        const nextSel = new Set(inter.additive ? selectedIdsRef.current : []);
        for (const el of elementsRef.current) {
          if (el.hidden || el.type === 'frame') continue;
          if (boundsIntersect(mb, getElementBounds(el))) {
            nextSel.add(el.id);
          }
        }
        onSelect(nextSel);
      }
      setMarquee(null);
      return;
    }

    if (inter.kind === 'create') {
      const current = elementsRef.current.find((el) => el.id === inter.elementId);
      if (current) {
        if (!inter.moved && !isConnector(current.type)) {
          // Single click drops a default proportioned element
          const dw = current.type === 'sticky' ? 190 : current.type === 'frame' ? 520 : 160;
          const dh = current.type === 'sticky' ? 140 : current.type === 'frame' ? 340 : current.type === 'ellipse' ? 110 : 88;
          const next = elementsRef.current.map((el) =>
            el.id === inter.elementId ? { ...el, x: el.x - dw / 2, y: el.y - dh / 2, width: dw, height: dh } : el
          );
          onElementsChange(next, true);
          if (current.type === 'sticky') {
            startEditing({ ...current, x: current.x - dw / 2, y: current.y - dh / 2, width: dw, height: dh });
          }
        } else if (!inter.moved && isConnector(current.type)) {
          // Discard accidental zero-length click arrow
          onElementsChange(
            elementsRef.current.filter((el) => el.id !== inter.elementId),
            false
          );
          onSelect(new Set());
          return;
        } else {
          const normalized = elementsRef.current.map((el) =>
            el.id === inter.elementId ? normalizeElementRect(el) : el
          );
          onElementsChange(normalized, true);
        }
      }
      if (!prefs.keepToolActive && activeTool !== 'draw' && activeTool !== 'highlighter') {
        onToolChange('select');
      }
      return;
    }

    if (inter.kind === 'draw') {
      onCommitHistory(elementsRef.current);
      return;
    }

    if (inter.kind === 'erase' && inter.erasedIds.size > 0) {
      onCommitHistory(elementsRef.current);
      return;
    }

    if ((inter.kind === 'drag' || inter.kind === 'resize' || inter.kind === 'rotate') && inter.moved) {
      onCommitHistory(elementsRef.current);
    }
  };

  // Double-click to edit text on shapes/sticky/arrows/frames OR create new text
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (isPresenting) return;
    const rect = containerRef.current!.getBoundingClientRect();
    const worldPt = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, viewportRef.current);
    const hit = findTopElement(worldPt);
    if (hit && (hit.type === 'text' || isShapeWithText(hit.type) || hit.type === 'frame' || isConnector(hit.type))) {
      onSelect(new Set([hit.id]));
      startEditing(hit);
      return;
    }
    // Empty canvas double-click -> instant text node
    const id = createId();
    const newEl: CanvasElement = {
      id,
      type: 'text',
      x: worldPt.x,
      y: worldPt.y - 12,
      width: 180,
      height: 36,
      rotation: 0,
      seed: createSeed(),
      strokeColor: defaults.strokeColor,
      fillColor: 'transparent',
      fillStyle: 'none',
      strokeWidth: 1,
      strokeStyle: 'solid',
      roughness: 0,
      opacity: 100,
      cornerRadius: 0,
      text: '',
      fontSize: defaults.fontSize,
      fontFamily: defaults.fontFamily,
      textAlign: 'left',
    };
    onElementsChange([...elementsRef.current, newEl], true);
    onSelect(new Set([id]));
    startEditing(newEl);
  };

  // Wheel pan & zoom
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const rect = containerRef.current!.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const vp = viewportRef.current;

      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * 0.0022);
        const nextZoom = clamp(vp.zoom * factor, 0.1, 4);
        const worldPt = screenToWorld(sx, sy, vp);
        onViewportChange({
          zoom: nextZoom,
          x: sx - worldPt.x * nextZoom,
          y: sy - worldPt.y * nextZoom,
        });
      } else {
        onViewportChange({
          ...vp,
          x: vp.x - e.deltaX,
          y: vp.y - e.deltaY,
        });
      }
    },
    [onViewportChange]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // Drag & drop image files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) setIsDragFile(true);
  };
  const handleDragLeave = () => setIsDragFile(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const pt = getLocalPoint(e);
      onImageDrop(file, screenToWorld(pt.x, pt.y, viewportRef.current));
    }
  };

  // Determine canvas cursor
  const resolvedCursor = (() => {
    if (cursorStyle === 'grabbing') return 'grabbing';
    if (cursorStyle === 'grab' || activeTool === 'hand') return 'grab';
    if (activeTool === 'text') return 'text';
    if (activeTool === 'laser' || isPresenting) return 'crosshair';
    if (activeTool === 'eraser') return 'cell';
    if (activeTool !== 'select') return 'crosshair';
    return 'default';
  })();

  // Position inline text editor overlay accurately
  const editingEl = editingId ? elements.find((el) => el.id === editingId) : null;
  let editorStyle: React.CSSProperties | null = null;
  if (editingEl) {
    const b = getElementBounds(editingEl);
    const z = viewport.zoom;
    if (isConnector(editingEl.type)) {
      const geom = getConnectorGeometry(editingEl);
      editorStyle = {
        left: geom.mid.x * z + viewport.x - 90,
        top: geom.mid.y * z + viewport.y - 18,
        width: 180,
        height: 36,
        font: getFontCss(editingEl.fontFamily || 'sans', Math.max(12, (editingEl.fontSize || 14) * z)),
        textAlign: 'center',
        color: editingEl.textColor || editingEl.strokeColor,
        background: prefs.theme === 'dark' ? '#1E2028' : '#FFFFFF',
      };
    } else if (editingEl.type === 'frame') {
      editorStyle = {
        left: b.minX * z + viewport.x,
        top: b.minY * z + viewport.y - 28,
        width: Math.max(160, Math.min(360, b.width * z)),
        height: 26,
        font: `600 ${Math.max(12, 13 * z)}px "DM Sans", sans-serif`,
        textAlign: 'left',
        color: prefs.theme === 'dark' ? '#E4E4E7' : '#27272A',
        background: prefs.theme === 'dark' ? '#1E2028' : '#FFFFFF',
      };
    } else {
      const fs = (editingEl.fontSize || (editingEl.type === 'sticky' ? 18 : editingEl.type === 'text' ? 22 : 16)) * z;
      editorStyle = {
        left: b.minX * z + viewport.x,
        top: b.minY * z + viewport.y,
        width: Math.max(80, b.width * z),
        height: Math.max(36, b.height * z),
        font: getFontCss(editingEl.fontFamily || (editingEl.type === 'sticky' ? 'hand' : 'sans'), fs),
        textAlign: editingEl.textAlign || (editingEl.type === 'text' ? 'left' : 'center'),
        color:
          editingEl.textColor ||
          (editingEl.type === 'sticky' ? '#422006' : editingEl.strokeColor),
        padding: editingEl.type === 'sticky' ? `${16 * z}px` : `${8 * z}px`,
        background: editingEl.type === 'text' ? 'transparent' : 'rgba(255,255,255,0.02)',
      };
    }
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{ cursor: resolvedCursor }}
      className="relative h-full w-full overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {editingEl && editorStyle && (
        <textarea
          ref={textareaRef}
          dir={editingEl.textDir && editingEl.textDir !== 'auto' ? editingEl.textDir : 'auto'}
          value={editingText}
          onChange={(e) => setEditingText(e.target.value)}
          onBlur={commitEditing}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              commitEditing();
            }
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || editingEl.type === 'frame' || isConnector(editingEl.type))) {
              e.preventDefault();
              commitEditing();
            }
            e.stopPropagation();
          }}
          style={editorStyle}
          className="absolute z-40 resize-none rounded border border-blue-500/70 outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      )}

      {isDragFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-blue-600/10 backdrop-blur-[2px]">
          <div className="rounded-xl border-2 border-dashed border-blue-500 bg-white/95 px-8 py-5 text-sm font-medium text-blue-700 shadow-lg dark:bg-zinc-900/95 dark:text-blue-300">
            Drop image to place on canvas
          </div>
        </div>
      )}
    </div>
  );
};
