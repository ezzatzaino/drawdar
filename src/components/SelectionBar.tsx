import React, { useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Group,
  Lock,
  SlidersHorizontal,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import {
  FILL_PALETTE,
  STICKY_COLORS,
  STROKE_PALETTE_DARK,
  STROKE_PALETTE_LIGHT,
  type AlignmentType,
  type ArrowHead,
  type ArrowRouting,
  type CanvasElement,
  type DirectionMode,
  type FillStyle,
  type FontFamily,
  type StrokeStyle,
  type ThemeMode,
} from '../types';
import { CANVAS_FONTS, type TranslationKey } from '../i18n/translations';
import { isConnector, isFreehand } from '../utils/geometry';

interface SelectionBarProps {
  selectedElements: CanvasElement[];
  theme: ThemeMode;
  t: (key: TranslationKey) => string;
  onUpdateSelected: (patch: Partial<CanvasElement>) => void;
  onAlign: (type: AlignmentType) => void;
  onReorder: (action: 'front' | 'back') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onToggleGroup: () => void;
}

export const SelectionBar: React.FC<SelectionBarProps> = ({
  selectedElements,
  theme,
  t,
  onUpdateSelected,
  onAlign,
  onReorder,
  onDuplicate,
  onDelete,
  onToggleLock,
  onToggleGroup,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (selectedElements.length === 0) return null;

  const first = selectedElements[0];
  const count = selectedElements.length;
  const allLocked = selectedElements.every((e) => e.locked);
  const allGrouped = count > 1 && Boolean(first.groupId) && selectedElements.every((e) => e.groupId === first.groupId);
  const hasConnector = selectedElements.some((e) => isConnector(e.type));
  const hasSticky = selectedElements.every((e) => e.type === 'sticky');
  const hasTextCapable = selectedElements.some((e) => e.type === 'text' || e.type === 'sticky' || (!isFreehand(e.type) && e.type !== 'image' && e.type !== 'frame'));
  const strokePalette = theme === 'dark' ? STROKE_PALETTE_DARK : STROKE_PALETTE_LIGHT;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[68px] z-20 flex flex-col items-center px-3">
      {/* Compact Primary Contextual Strip */}
      <div className="no-scrollbar pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-1 overflow-x-auto rounded-xl p-1 studio-dock">
        {hasSticky ? (
          <div className="flex items-center gap-1 px-1">
            {STICKY_COLORS.map((c) => (
              <button
                key={c.bg}
                onClick={() => onUpdateSelected({ fillColor: c.bg, textColor: c.text })}
                title={c.label}
                style={{ backgroundColor: c.bg }}
                className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                  first.fillColor === c.bg ? 'border-accent ring-2 ring-[var(--accent-soft)]' : 'border-black/15'
                }`}
              />
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1 px-1">
            <span
              className="h-5 w-5 rounded-full border border-black/15 dark:border-white/20"
              style={{ backgroundColor: first.strokeColor }}
              title={t('stroke')}
            />
            {first.type !== 'text' && !isConnector(first.type) && !isFreehand(first.type) && (
              <span
                className="h-5 w-5 rounded-md border border-black/15 dark:border-white/20"
                style={{
                  backgroundColor: first.fillColor === 'transparent' ? 'transparent' : first.fillColor,
                }}
                title={t('fill')}
              />
            )}
          </div>
        )}

        <button
          onClick={() => setExpanded((o) => !o)}
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            expanded
              ? 'bg-accent-soft text-accent'
              : 'text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{t('style')}</span>
        </button>

        {hasConnector && (
          <>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700/70" />
            {(['straight', 'curved', 'elbow'] as ArrowRouting[]).map((r) => (
              <button
                key={r}
                onClick={() => onUpdateSelected({ routing: r })}
                className={`h-8 rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  (first.routing || 'straight') === r
                    ? 'btn-accent'
                    : 'text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10'
                }`}
              >
                {t(r)}
              </button>
            ))}
          </>
        )}

        {count > 1 && (
          <>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700/70" />
            <button onClick={() => onAlign('left')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignStartVertical className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onAlign('center-h')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignCenterVertical className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onAlign('right')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignEndVertical className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onAlign('top')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignStartHorizontal className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onAlign('center-v')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignCenterHorizontal className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onAlign('bottom')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
              <AlignEndHorizontal className="h-3.5 w-3.5" />
            </button>
            {count >= 3 && (
              <>
                <button onClick={() => onAlign('distribute-h')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
                  <AlignHorizontalDistributeCenter className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => onAlign('distribute-v')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
                  <AlignVerticalDistributeCenter className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              onClick={onToggleGroup}
              title={allGrouped ? t('ungroup') : t('group')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10"
            >
              {allGrouped ? <Ungroup className="h-3.5 w-3.5" /> : <Group className="h-3.5 w-3.5" />}
            </button>
          </>
        )}

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-700/70" />

        <button onClick={() => onReorder('front')} title={t('front')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
          <ArrowUpToLine className="h-3.5 w-3.5" />
        </button>
        <button onClick={() => onReorder('back')} title={t('back')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
          <ArrowDownToLine className="h-3.5 w-3.5" />
        </button>
        <button onClick={onDuplicate} title={t('duplicate')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10">
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button onClick={onToggleLock} title={allLocked ? t('unlock') : t('lock')} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${allLocked ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-600 hover:bg-zinc-900/6 dark:text-zinc-300 dark:hover:bg-white/10'}`}>
          {allLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
        </button>
        <button onClick={onDelete} title={t('delete')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-500/10 dark:text-red-400">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Expandable Precision Style Popover */}
      {expanded && (
        <div className="pointer-events-auto mt-2 max-h-[62vh] w-[310px] overflow-y-auto rounded-2xl p-3.5 studio-dock studio-scroll">
          {!hasSticky && (
            <div className="mb-3">
              <div className="mb-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('stroke')}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {strokePalette.map((color) => (
                  <button
                    key={color}
                    onClick={() => onUpdateSelected({ strokeColor: color })}
                    style={{ backgroundColor: color }}
                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                      first.strokeColor === color ? 'border-accent ring-2 ring-[var(--accent-soft)]' : 'border-black/10 dark:border-white/15'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={first.strokeColor.startsWith('#') ? first.strokeColor : '#18181b'}
                  onChange={(e) => onUpdateSelected({ strokeColor: e.target.value })}
                  className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                />
              </div>
            </div>
          )}

          {!isConnector(first.type) && !isFreehand(first.type) && first.type !== 'text' && first.type !== 'image' && (
            <div className="mb-3">
              <div className="mb-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('fill')}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(hasSticky ? STICKY_COLORS.map((c) => c.bg) : FILL_PALETTE).map((color) => (
                  <button
                    key={color}
                    onClick={() =>
                      onUpdateSelected(
                        hasSticky
                          ? { fillColor: color, textColor: STICKY_COLORS.find((s) => s.bg === color)?.text || '#422006' }
                          : { fillColor: color, fillStyle: color === 'transparent' ? 'none' : first.fillStyle === 'none' ? 'solid' : first.fillStyle }
                      )
                    }
                    style={{ backgroundColor: color === 'transparent' ? undefined : color }}
                    className={`relative h-6 w-6 rounded-md border transition-transform hover:scale-110 ${
                      color === 'transparent' ? 'bg-white dark:bg-zinc-800' : ''
                    } ${first.fillColor === color ? 'border-accent ring-2 ring-[var(--accent-soft)]' : 'border-black/15 dark:border-white/15'}`}
                  >
                    {color === 'transparent' && (
                      <span className="absolute inset-x-0.5 top-1/2 h-px -rotate-45 bg-red-500" />
                    )}
                  </button>
                ))}
              </div>
              {!hasSticky && first.fillColor !== 'transparent' && (
                <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                  {(['solid', 'hachure', 'cross-hatch', 'dots'] as FillStyle[]).map((fs) => (
                    <button
                      key={fs}
                      onClick={() => onUpdateSelected({ fillStyle: fs })}
                      className={`rounded-md py-1 text-[11px] font-medium transition-colors ${
                        first.fillStyle === fs
                          ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {fs === 'solid' ? t('solid') : fs === 'hachure' ? t('hachure') : fs === 'cross-hatch' ? t('crossHatch') : t('dots')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!hasSticky && first.type !== 'text' && first.type !== 'image' && (
            <div className="mb-3 grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('weight')}</div>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                  {[1.5, 2.5, 4.5].map((w) => (
                    <button
                      key={w}
                      onClick={() => onUpdateSelected({ strokeWidth: w })}
                      className={`flex h-7 items-center justify-center rounded-md ${
                        Math.abs(first.strokeWidth - w) < 0.6 ? 'bg-white shadow-xs dark:bg-zinc-700' : ''
                      }`}
                    >
                      <span className="w-4 rounded-full bg-zinc-800 dark:bg-zinc-100" style={{ height: Math.max(1.5, w) }} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('lineStyle')}</div>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                  {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => onUpdateSelected({ strokeStyle: st })}
                      className={`rounded-md py-1 text-[11px] font-medium ${
                        first.strokeStyle === st
                          ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {st === 'solid' ? '—' : st === 'dashed' ? '- -' : '···'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!hasSticky && first.type !== 'text' && first.type !== 'image' && !isFreehand(first.type) && (
            <div className="mb-3">
              <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('edgeStyle')}</div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                {[
                  { val: 0, label: t('crisp') },
                  { val: 1, label: t('sketch') },
                  { val: 2, label: t('loose') },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => onUpdateSelected({ roughness: opt.val })}
                    className={`rounded-md py-1 text-xs font-medium transition-colors ${
                      first.roughness === opt.val
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasConnector && (
            <div className="mb-3">
              <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('arrowhead')}</div>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                {(['none', 'arrow', 'triangle', 'dot'] as ArrowHead[]).map((h) => (
                  <button
                    key={h}
                    onClick={() => onUpdateSelected({ endHead: h })}
                    className={`rounded-md py-1 text-[11px] font-medium capitalize ${
                      (first.endHead || 'arrow') === h
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {h === 'none' ? t('none') : h}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasTextCapable && (
            <div className="mb-3 space-y-2">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('typography')}</div>
              <select
                value={first.fontFamily || 'sans'}
                onChange={(e) => onUpdateSelected({ fontFamily: e.target.value as FontFamily })}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-[var(--accent)] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <optgroup label="General">
                  {CANVAS_FONTS.filter((f) => f.group === 'general').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="العربية / Arabic">
                  {CANVAS_FONTS.filter((f) => f.group === 'arabic').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
              </select>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      onClick={() => onUpdateSelected({ textAlign: al })}
                      className={`flex h-7 w-7 items-center justify-center rounded-md ${
                        (first.textAlign || 'center') === al ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100' : 'text-zinc-500'
                      }`}
                    >
                      {al === 'left' ? <AlignLeft className="h-3.5 w-3.5" /> : al === 'center' ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
                  {(['auto', 'ltr', 'rtl'] as DirectionMode[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => onUpdateSelected({ textDir: d })}
                      className={`h-7 rounded-md px-2 text-[10px] font-semibold uppercase ${
                        (first.textDir || 'auto') === d ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100' : 'text-zinc-500'
                      }`}
                    >
                      {d === 'auto' ? t('auto') : d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1">
                {[13, 16, 20, 26, 34].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => onUpdateSelected({ fontSize: sz })}
                    className={`font-mono-tabular h-7 flex-1 rounded-md text-xs font-medium ${
                      (first.fontSize || 16) === sz
                        ? 'btn-accent'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(first.type === 'rectangle' || first.type === 'callout' || first.type === 'frame') && (
            <div className="mb-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-500 dark:text-zinc-400">{t('cornerRadius')}</span>
                <span className="font-mono-tabular text-zinc-500">{first.cornerRadius || 0}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                value={first.cornerRadius || 0}
                onChange={(e) => onUpdateSelected({ cornerRadius: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-[var(--accent)] dark:bg-zinc-700"
              />
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-500 dark:text-zinc-400">{t('opacity')}</span>
              <span className="font-mono-tabular text-zinc-500">{first.opacity ?? 100}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              step={5}
              value={first.opacity ?? 100}
              onChange={(e) => onUpdateSelected({ opacity: Number(e.target.value) })}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-[var(--accent)] dark:bg-zinc-700"
            />
          </div>
        </div>
      )}
    </div>
  );
};
