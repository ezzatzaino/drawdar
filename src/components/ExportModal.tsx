import React, { useEffect, useRef, useState } from 'react';
import { Check, ClipboardCopy, Download, FileJson, Image as ImageIcon, X } from 'lucide-react';
import type { Board, CanvasElement, ThemeMode } from '../types';
import { getMultiBounds } from '../utils/geometry';
import { drawElement } from '../utils/renderer';
import { downloadBlob, generateSvg, renderToCanvasBlob } from '../utils/svgExport';

import type { TranslationKey } from '../i18n/translations';

interface ExportModalProps {
  open: boolean;
  board: Board;
  selectedElements: CanvasElement[];
  defaultTheme: ThemeMode;
  t: (key: TranslationKey) => string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  board,
  selectedElements,
  defaultTheme,
  t,
  onClose,
  onNotify,
}) => {
  const [scale, setScale] = useState(2);
  const [transparent, setTransparent] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(defaultTheme);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setTheme(defaultTheme);
  }, [defaultTheme, open]);

  const targetElements = selectedOnly && selectedElements.length > 0 ? selectedElements : board.elements;

  useEffect(() => {
    if (!open || !previewRef.current) return;
    const canvas = previewRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cw = 420;
    const ch = 220;
    canvas.width = cw * 2;
    canvas.height = ch * 2;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    if (!transparent) {
      ctx.fillStyle = theme === 'dark' ? '#111215' : '#F6F6F3';
      ctx.fillRect(0, 0, cw, ch);
    }

    const visible = targetElements.filter((e) => !e.hidden);
    const b = getMultiBounds(visible);
    if (!b) return;
    const pad = 24;
    const s = Math.min((cw - pad * 2) / Math.max(1, b.width), (ch - pad * 2) / Math.max(1, b.height));
    ctx.save();
    ctx.translate(cw / 2 - b.cx * s, ch / 2 - b.cy * s);
    ctx.scale(s, s);
    for (const el of visible) {
      drawElement(ctx, el, theme, false);
    }
    ctx.restore();
  }, [open, targetElements, transparent, theme]);

  if (!open) return null;

  const safeFile = board.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sketchframe';

  const handleDownloadPng = async () => {
    const blob = await renderToCanvasBlob(targetElements, {
      format: 'png',
      scale,
      transparent,
      padding: 40,
      theme,
      selectedOnly,
    });
    if (blob) {
      downloadBlob(blob, `${safeFile}.png`);
      onNotify(`Exported ${safeFile}.png`);
    }
  };

  const handleCopyPng = async () => {
    const blob = await renderToCanvasBlob(targetElements, {
      format: 'png',
      scale,
      transparent,
      padding: 40,
      theme,
      selectedOnly,
    });
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      onNotify('Copied PNG image to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard copy not permitted in this browser');
    }
  };

  const handleDownloadSvg = () => {
    const svg = generateSvg(targetElements, {
      format: 'svg',
      scale: 1,
      transparent,
      padding: 40,
      theme,
      selectedOnly,
    });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${safeFile}.svg`);
    onNotify(`Exported ${safeFile}.svg`);
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(board, null, 2);
    downloadBlob(new Blob([json], { type: 'application/json' }), `${safeFile}.sketchframe.json`);
    onNotify(`Saved ${safeFile}.sketchframe.json`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl p-5 studio-dock">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t('exportTitle')}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('exportDesc')}</p>
          </div>
          <button
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Preview */}
        <div
          className="mb-4 overflow-hidden rounded-xl border border-zinc-200/80 dark:border-zinc-700/70"
          style={
            transparent
              ? {
                  backgroundImage:
                    'linear-gradient(45deg, #e4e4e7 25%, transparent 25%), linear-gradient(-45deg, #e4e4e7 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e4e4e7 75%), linear-gradient(-45deg, transparent 75%, #e4e4e7 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }
              : undefined
          }
        >
          <canvas ref={previewRef} className="block h-[220px] w-full object-contain" />
        </div>

        {/* Options */}
        <div className="mb-5 grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800/80">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{t('theme')}</span>
            <div className="flex gap-1">
              {(['light', 'dark'] as const).map((tm) => (
                <button
                  key={tm}
                  onClick={() => setTheme(tm)}
                  className={`rounded px-2 py-0.5 ${
                    theme === tm ? 'bg-white font-semibold text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100' : 'text-zinc-500'
                  }`}
                >
                  {t(tm)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800/80">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{t('scale')}</span>
            <div className="flex gap-1" dir="ltr">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  onClick={() => setScale(s)}
                  className={`font-mono-tabular rounded px-2 py-0.5 ${
                    scale === s ? 'bg-white font-semibold text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100' : 'text-zinc-500'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800/80">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{t('transparentBg')}</span>
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
          </label>

          <label
            className={`flex items-center justify-between rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800/80 ${
              selectedElements.length > 0 ? 'cursor-pointer' : 'opacity-45'
            }`}
          >
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{t('selectionOnly')}</span>
            <input
              type="checkbox"
              disabled={selectedElements.length === 0}
              checked={selectedOnly && selectedElements.length > 0}
              onChange={(e) => setSelectedOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
          </label>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            onClick={handleDownloadPng}
            className="btn-accent flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            PNG
          </button>
          <button
            onClick={handleDownloadSvg}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Download className="h-3.5 w-3.5" />
            SVG
          </button>
          <button
            onClick={handleCopyPng}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copied ? t('copied') : t('copy')}
          </button>
          <button
            onClick={handleDownloadJson}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>
      </div>
    </div>
  );
};
