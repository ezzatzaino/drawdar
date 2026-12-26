import React, { useEffect, useRef } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type { CanvasElement, ThemeMode, Viewport } from '../types';
import { getElementBounds, getMultiBounds } from '../utils/geometry';

interface MinimapProps {
  elements: CanvasElement[];
  viewport: Viewport;
  theme: ThemeMode;
  showMinimap: boolean;
  showZoomControls: boolean;
  onViewportChange: (vp: Viewport) => void;
  onZoomStep: (delta: number) => void;
  onResetZoom: () => void;
  onFitToContent: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  elements,
  viewport,
  theme,
  showMinimap,
  showZoomControls,
  onViewportChange,
  onZoomStep,
  onResetZoom,
  onFitToContent,
}) => {
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);

  const mw = 148;
  const mh = 94;

  const getMapTransform = () => {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const viewWorldX = -viewport.x / viewport.zoom;
    const viewWorldY = -viewport.y / viewport.zoom;
    const viewWorldW = screenW / viewport.zoom;
    const viewWorldH = screenH / viewport.zoom;

    const eb = getMultiBounds(elements.filter((e) => !e.hidden));
    const minX = Math.min(viewWorldX, eb ? eb.minX : -400) - 120;
    const minY = Math.min(viewWorldY, eb ? eb.minY : -260) - 120;
    const maxX = Math.max(viewWorldX + viewWorldW, eb ? eb.maxX : 400) + 120;
    const maxY = Math.max(viewWorldY + viewWorldH, eb ? eb.maxY : 260) + 120;

    const scale = Math.min(mw / Math.max(1, maxX - minX), mh / Math.max(1, maxY - minY));
    const offX = (mw - (maxX - minX) * scale) / 2 - minX * scale;
    const offY = (mh - (maxY - minY) * scale) / 2 - minY * scale;
    return { scale, offX, offY, viewWorldX, viewWorldY, viewWorldW, viewWorldH };
  };

  useEffect(() => {
    if (!showMinimap) return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = mw * dpr;
    canvas.height = mh * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, mw, mh);

    const { scale, offX, offY, viewWorldX, viewWorldY, viewWorldW, viewWorldH } = getMapTransform();

    for (const el of elements) {
      if (el.hidden) continue;
      const b = getElementBounds(el);
      const x = b.minX * scale + offX;
      const y = b.minY * scale + offY;
      const w = Math.max(2, b.width * scale);
      const h = Math.max(2, b.height * scale);
      if (el.type === 'frame') {
        ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.2)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, h);
      } else {
        ctx.fillStyle =
          el.fillColor && el.fillColor !== 'transparent'
            ? el.fillColor
            : el.strokeColor || (theme === 'dark' ? '#94A3B8' : '#475569');
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
      }
    }

    ctx.strokeStyle = theme === 'dark' ? '#60A5FA' : '#2563EB';
    ctx.fillStyle = theme === 'dark' ? 'rgba(96,165,250,0.12)' : 'rgba(37,99,235,0.08)';
    ctx.lineWidth = 1.25;
    ctx.fillRect(viewWorldX * scale + offX, viewWorldY * scale + offY, viewWorldW * scale, viewWorldH * scale);
    ctx.strokeRect(viewWorldX * scale + offX, viewWorldY * scale + offY, viewWorldW * scale, viewWorldH * scale);
  });

  const panToMiniPoint = (e: React.PointerEvent) => {
    const rect = miniCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { scale, offX, offY } = getMapTransform();
    const wx = (mx - offX) / scale;
    const wy = (my - offY) / scale;
    onViewportChange({
      ...viewport,
      x: window.innerWidth / 2 - wx * viewport.zoom,
      y: window.innerHeight / 2 - wy * viewport.zoom,
    });
  };

  return (
    <>
      {showZoomControls && (
        <div className="pointer-events-auto fixed bottom-4 start-4 z-20 hidden items-center gap-0.5 rounded-xl p-1 studio-dock md:flex" dir="ltr">
          <button
            onClick={() => onZoomStep(-0.15)}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onResetZoom}
            className="font-mono-tabular h-8 min-w-[46px] rounded-lg px-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            onClick={() => onZoomStep(0.15)}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-700/70" />
          <button
            onClick={onFitToContent}
            aria-label="Fit to content"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showMinimap && (
        <div className="pointer-events-auto fixed bottom-4 end-4 z-20 hidden overflow-hidden rounded-xl p-1.5 studio-dock lg:block">
          <canvas
            ref={miniCanvasRef}
            style={{ width: mw, height: mh }}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
              panToMiniPoint(e);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) panToMiniPoint(e);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            className="block cursor-pointer rounded-lg"
          />
        </div>
      )}
    </>
  );
};
