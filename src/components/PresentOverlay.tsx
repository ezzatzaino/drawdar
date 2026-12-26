import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CanvasElement } from '../types';

import type { TranslationKey } from '../i18n/translations';

interface PresentOverlayProps {
  frames: CanvasElement[];
  currentIndex: number;
  t: (key: TranslationKey) => string;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

export const PresentOverlay: React.FC<PresentOverlayProps> = ({
  frames,
  currentIndex,
  t,
  onPrev,
  onNext,
  onExit,
}) => {
  const current = frames[currentIndex];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl px-2 py-1.5 studio-dock">
        <button
          onClick={onPrev}
          disabled={currentIndex <= 0}
          aria-label="Previous slide"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-900/6 disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-white/10"
        >
          <ChevronLeft className="h-4 w-4 rtl:scale-x-[-1]" />
        </button>

        <div className="min-w-[140px] max-w-[240px] px-2 text-center">
          <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {current?.text || `${t('frame')} ${currentIndex + 1}`}
          </div>
          <div className="font-mono-tabular text-[11px] text-zinc-400">
            {currentIndex + 1} / {frames.length} · {t('slideHint')}
          </div>
        </div>

        <button
          onClick={onNext}
          disabled={currentIndex >= frames.length - 1}
          aria-label="Next slide"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-900/6 disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-white/10"
        >
          <ChevronRight className="h-4 w-4 rtl:scale-x-[-1]" />
        </button>

        <div className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700/70" />

        <button
          onClick={onExit}
          className="flex h-9 items-center gap-1 rounded-xl bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
        >
          <X className="h-3.5 w-3.5" />
          {t('exit')}
        </button>
      </div>
    </div>
  );
};
