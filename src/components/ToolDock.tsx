import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Cloud,
  Database,
  Diamond,
  Eraser,
  Frame,
  Hand,
  Hexagon,
  Highlighter,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Minus,
  MoreHorizontal,
  MousePointer2,
  PenTool,
  Square,
  Star,
  StickyNote,
  Triangle,
  Type,
  Unlock,
  Wand2,
} from 'lucide-react';
import type { DensityMode, DockPosition, ShapeElementType, ToolType } from '../types';
import type { TranslationKey } from '../i18n/translations';

interface ToolDockProps {
  activeTool: ToolType;
  keepToolActive: boolean;
  compactDock: boolean;
  dockPosition: DockPosition;
  density: DensityMode;
  t: (key: TranslationKey) => string;
  onToolChange: (tool: ToolType) => void;
  onToggleKeepTool: () => void;
  onInsertImage: () => void;
}

const SHAPES: { id: ShapeElementType; key: TranslationKey; icon: React.ReactNode }[] = [
  { id: 'rectangle', key: 'rectangle', icon: <Square className="h-4 w-4" /> },
  { id: 'ellipse', key: 'ellipse', icon: <Circle className="h-4 w-4" /> },
  { id: 'diamond', key: 'diamond', icon: <Diamond className="h-4 w-4" /> },
  { id: 'triangle', key: 'triangle', icon: <Triangle className="h-4 w-4" /> },
  { id: 'hexagon', key: 'hexagon', icon: <Hexagon className="h-4 w-4" /> },
  { id: 'cylinder', key: 'database', icon: <Database className="h-4 w-4" /> },
  { id: 'cloud', key: 'cloud', icon: <Cloud className="h-4 w-4" /> },
  { id: 'callout', key: 'callout', icon: <MessageSquare className="h-4 w-4" /> },
  { id: 'star', key: 'star', icon: <Star className="h-4 w-4" /> },
];

export const ToolDock: React.FC<ToolDockProps> = ({
  activeTool,
  keepToolActive,
  compactDock,
  dockPosition,
  density,
  t,
  onToolChange,
  onToggleKeepTool,
  onInsertImage,
}) => {
  const [shapesOpen, setShapesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [lastShape, setLastShape] = useState<ShapeElementType>('rectangle');
  const dockRef = useRef<HTMLDivElement>(null);

  const isShapeActive = SHAPES.some((s) => s.id === activeTool);
  const isSecondaryActive = ['line', 'highlighter', 'laser'].includes(activeTool);

  useEffect(() => {
    if (isShapeActive) setLastShape(activeTool as ShapeElementType);
  }, [activeTool, isShapeActive]);

  useEffect(() => {
    if (!shapesOpen && !moreOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setShapesOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [shapesOpen, moreOpen]);

  const currentShapeMeta = SHAPES.find((s) => s.id === lastShape) || SHAPES[0];
  const isVertical = dockPosition === 'left' || dockPosition === 'right';
  const sizeClass = density === 'compact' ? 'h-9 w-9' : 'h-10 w-10';

  const btnClass = (active: boolean) =>
    `relative flex ${sizeClass} shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
      active
        ? 'btn-accent shadow-sm'
        : 'text-zinc-700 hover:bg-zinc-900/7 dark:text-zinc-200 dark:hover:bg-white/10'
    }`;

  const positionWrap =
    dockPosition === 'left'
      ? 'fixed start-3 top-1/2 -translate-y-1/2 z-30 flex flex-row items-center'
      : dockPosition === 'right'
        ? 'fixed end-3 top-1/2 -translate-y-1/2 z-30 flex flex-row-reverse items-center'
        : 'fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-5';

  return (
    <div ref={dockRef} className={`pointer-events-none ${positionWrap}`}>
      <div
        className={`pointer-events-auto relative flex max-w-full ${
          isVertical ? 'flex-row items-center gap-2' : 'flex-col items-center gap-2'
        }`}
      >
        {/* Main Dock */}
        <div
          className={`no-scrollbar flex rounded-2xl p-1.5 studio-dock ${
            isVertical
              ? 'max-h-[80vh] flex-col gap-0.5 overflow-y-auto'
              : 'max-w-full items-center gap-0.5 overflow-x-auto sm:gap-1'
          }`}
        >
          <button
            onClick={() => onToolChange('select')}
            title={`${t('select')} (V)`}
            aria-label={t('select')}
            className={btnClass(activeTool === 'select')}
          >
            <MousePointer2 className="h-[18px] w-[18px]" />
          </button>

          <button
            onClick={() => onToolChange('hand')}
            title={`${t('hand')} (H / Space)`}
            aria-label={t('hand')}
            className={btnClass(activeTool === 'hand')}
          >
            <Hand className="h-[18px] w-[18px]" />
          </button>

          <div
            className={
              isVertical
                ? 'my-0.5 h-px w-5 self-center bg-zinc-200 dark:bg-zinc-700/70'
                : 'mx-0.5 h-5 w-px shrink-0 bg-zinc-200 dark:bg-zinc-700/70'
            }
          />

          <button
            onClick={() => {
              setMoreOpen(false);
              if (isShapeActive) setShapesOpen((o) => !o);
              else {
                onToolChange(lastShape);
                setShapesOpen(true);
              }
            }}
            title={`${t('shapes')} — ${t(currentShapeMeta.key)} (R / O / D)`}
            aria-label={t('shapes')}
            className={btnClass(isShapeActive)}
          >
            {currentShapeMeta.icon}
            <span className="absolute bottom-1 end-1 h-1 w-1 rounded-full bg-current opacity-60" />
          </button>

          <button
            onClick={() => onToolChange('sticky')}
            title={`${t('stickyNote')} (N)`}
            aria-label={t('stickyNote')}
            className={btnClass(activeTool === 'sticky')}
          >
            <StickyNote className="h-[18px] w-[18px]" />
          </button>

          <button
            onClick={() => onToolChange('arrow')}
            title={`${t('arrow')} (A)`}
            aria-label={t('arrow')}
            className={btnClass(activeTool === 'arrow')}
          >
            <ArrowRight className="h-[18px] w-[18px] rtl:scale-x-[-1]" />
          </button>

          {!compactDock && (
            <button
              onClick={() => onToolChange('line')}
              title={`${t('line')} (L)`}
              aria-label={t('line')}
              className={btnClass(activeTool === 'line')}
            >
              <Minus className="h-[18px] w-[18px] -rotate-45" />
            </button>
          )}

          <button
            onClick={() => onToolChange('draw')}
            title={`${t('pen')} (P)`}
            aria-label={t('pen')}
            className={btnClass(activeTool === 'draw')}
          >
            <PenTool className="h-[18px] w-[18px]" />
          </button>

          {!compactDock && (
            <button
              onClick={() => onToolChange('highlighter')}
              title={t('highlighter')}
              aria-label={t('highlighter')}
              className={btnClass(activeTool === 'highlighter')}
            >
              <Highlighter className="h-[18px] w-[18px]" />
            </button>
          )}

          <button
            onClick={() => onToolChange('text')}
            title={`${t('text')} (T)`}
            aria-label={t('text')}
            className={btnClass(activeTool === 'text')}
          >
            <Type className="h-[18px] w-[18px]" />
          </button>

          <button
            onClick={() => onToolChange('frame')}
            title={`${t('frame')} (F)`}
            aria-label={t('frame')}
            className={btnClass(activeTool === 'frame')}
          >
            <Frame className="h-[18px] w-[18px]" />
          </button>

          <button
            onClick={() => onToolChange('eraser')}
            title={`${t('eraser')} (E)`}
            aria-label={t('eraser')}
            className={btnClass(activeTool === 'eraser')}
          >
            <Eraser className="h-[18px] w-[18px]" />
          </button>

          {!compactDock && (
            <>
              <button
                onClick={onInsertImage}
                title={t('image')}
                aria-label={t('image')}
                className={btnClass(false)}
              >
                <ImageIcon className="h-[18px] w-[18px]" />
              </button>
              <button
                onClick={() => onToolChange('laser')}
                title={`${t('laser')} (K)`}
                aria-label={t('laser')}
                className={btnClass(activeTool === 'laser')}
              >
                <Wand2 className="h-[18px] w-[18px]" />
              </button>
            </>
          )}

          {compactDock && (
            <button
              onClick={() => {
                setShapesOpen(false);
                setMoreOpen((o) => !o);
              }}
              title={t('more')}
              aria-label={t('more')}
              className={btnClass(moreOpen || isSecondaryActive)}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>

        {/* Shape Popover */}
        {shapesOpen && (
          <div
            className={`absolute grid grid-cols-3 gap-1 rounded-2xl p-2 studio-dock ${
              dockPosition === 'left'
                ? 'start-full ms-2'
                : dockPosition === 'right'
                  ? 'end-full me-2'
                  : 'bottom-full mb-2'
            }`}
          >
            {SHAPES.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setLastShape(s.id);
                  onToolChange(s.id);
                  setShapesOpen(false);
                }}
                className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-start text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTool === s.id
                    ? 'btn-accent'
                    : 'text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10'
                }`}
              >
                {s.icon}
                <span>{t(s.key)}</span>
              </button>
            ))}
          </div>
        )}

        {/* Compact More Tools Popover */}
        {moreOpen && (
          <div
            className={`absolute flex min-w-[170px] flex-col gap-0.5 rounded-2xl p-1.5 studio-dock ${
              dockPosition === 'left'
                ? 'start-full ms-2'
                : dockPosition === 'right'
                  ? 'end-full me-2'
                  : 'bottom-full mb-2'
            }`}
          >
            <button
              onClick={() => {
                onToolChange('line');
                setMoreOpen(false);
              }}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                activeTool === 'line' ? 'bg-accent-soft text-accent' : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/8'
              }`}
            >
              <Minus className="h-4 w-4 -rotate-45" />
              <span>{t('line')}</span>
            </button>
            <button
              onClick={() => {
                onToolChange('highlighter');
                setMoreOpen(false);
              }}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                activeTool === 'highlighter' ? 'bg-accent-soft text-accent' : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/8'
              }`}
            >
              <Highlighter className="h-4 w-4" />
              <span>{t('highlighter')}</span>
            </button>
            <button
              onClick={() => {
                onInsertImage();
                setMoreOpen(false);
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/8"
            >
              <ImageIcon className="h-4 w-4" />
              <span>{t('image')}</span>
            </button>
            <button
              onClick={() => {
                onToolChange('laser');
                setMoreOpen(false);
              }}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                activeTool === 'laser' ? 'bg-accent-soft text-accent' : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/8'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              <span>{t('laser')}</span>
            </button>
            <div className="my-1 h-px bg-zinc-200 dark:bg-zinc-700/70" />
            <button
              onClick={() => {
                onToggleKeepTool();
                setMoreOpen(false);
              }}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/8"
            >
              <span className="flex items-center gap-2.5">
                {keepToolActive ? <Lock className="h-4 w-4 text-accent" /> : <Unlock className="h-4 w-4" />}
                <span>{t('lockTool')}</span>
              </span>
              <span className={`text-[11px] ${keepToolActive ? 'text-accent font-semibold' : 'text-zinc-400'}`}>
                {keepToolActive ? t('on') : t('off')}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
