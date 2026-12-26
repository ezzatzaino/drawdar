import React from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: 'Tools',
    items: [
      ['Select', 'V'],
      ['Hand / Pan', 'H or Space'],
      ['Rectangle / Ellipse / Diamond', 'R / O / D'],
      ['Sticky Note', 'N'],
      ['Smart Arrow / Line', 'A / L'],
      ['Freehand Pen', 'P'],
      ['Text', 'T'],
      ['Frame / Slide', 'F'],
      ['Laser Pointer', 'K'],
      ['Eraser', 'E'],
    ],
  },
  {
    title: 'Editing & View',
    items: [
      ['Command Palette', 'Ctrl/⌘ + K'],
      ['Undo / Redo', 'Ctrl/⌘ + Z / Shift+Z'],
      ['Copy / Paste / Duplicate', 'Ctrl/⌘ + C / V / D'],
      ['Group / Ungroup', 'Ctrl/⌘ + G / Shift+G'],
      ['Select All', 'Ctrl/⌘ + A'],
      ['Fit to Content', 'Shift + 1'],
      ['Zoom In / Out', 'Ctrl/⌘ + Scroll'],
      ['Edit Text in Shape', 'Double Click'],
      ['Delete Selected', 'Delete / Backspace'],
      ['Toggle Snap to Grid', 'G'],
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl p-5 studio-dock">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">Keyboard shortcuts</h2>
          <button
            onClick={onClose}
            aria-label="Close shortcuts"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{group.title}</div>
              <div className="divide-y divide-zinc-200/70 dark:divide-zinc-700/60">
                {group.items.map(([label, key]) => (
                  <div key={label} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-zinc-700 dark:text-zinc-300">{label}</span>
                    <span className="font-mono-tabular text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {key}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
