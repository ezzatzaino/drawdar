import React from 'react';
import { X } from 'lucide-react';
import { TEMPLATES, type TemplateMeta } from '../utils/templates';

interface TemplatesModalProps {
  open: boolean;
  title?: string;
  description?: string;
  onClose: () => void;
  onSelectTemplate: (tpl: TemplateMeta) => void;
}

function TemplatePreview({ id }: { id: string }) {
  if (id === 'architecture') {
    return (
      <svg viewBox="0 0 220 120" className="h-full w-full">
        <rect x="14" y="42" width="46" height="32" rx="6" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.8" />
        <polygon points="94,40 126,40 136,58 126,76 94,76 84,58" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
        <rect x="160" y="20" width="46" height="28" rx="6" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.8" />
        <rect x="160" y="70" width="46" height="28" rx="6" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
        <path d="M60 58 L83 58 M136 58 L148 58 L148 34 L159 34 M148 58 L148 84 L159 84" stroke="#64748B" strokeWidth="1.6" fill="none" />
      </svg>
    );
  }
  if (id === 'flowchart') {
    return (
      <svg viewBox="0 0 220 120" className="h-full w-full">
        <ellipse cx="110" cy="20" rx="34" ry="12" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.8" />
        <polygon points="110,42 146,64 110,86 74,64" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
        <rect x="78" y="96" width="64" height="18" rx="4" fill="#CCFBF1" stroke="#0D9488" strokeWidth="1.6" />
        <rect x="164" y="52" width="40" height="24" rx="4" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.6" />
        <path d="M110 32 L110 42 M110 86 L110 96 M146 64 L164 64" stroke="#64748B" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'mindmap') {
    return (
      <svg viewBox="0 0 220 120" className="h-full w-full">
        <rect x="82" y="46" width="56" height="28" rx="8" fill="#2563EB" />
        <rect x="14" y="18" width="44" height="26" rx="4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
        <rect x="14" y="76" width="44" height="26" rx="4" fill="#BFDBFE" stroke="#2563EB" strokeWidth="1" />
        <rect x="162" y="18" width="44" height="26" rx="4" fill="#BBF7D0" stroke="#16A34A" strokeWidth="1" />
        <rect x="162" y="76" width="44" height="26" rx="4" fill="#FECDD3" stroke="#E11D48" strokeWidth="1" />
        <path d="M82 60 C68 60 72 31 58 31 M82 60 C68 60 72 89 58 89 M138 60 C152 60 148 31 162 31 M138 60 C152 60 148 89 162 89" fill="none" stroke="#64748B" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'kanban') {
    return (
      <svg viewBox="0 0 220 120" className="h-full w-full">
        <rect x="14" y="16" width="56" height="88" rx="5" fill="none" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="82" y="16" width="56" height="88" rx="5" fill="none" stroke="#2563EB" strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="150" y="16" width="56" height="88" rx="5" fill="none" stroke="#16A34A" strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="22" y="26" width="40" height="22" rx="3" fill="#FEF08A" />
        <rect x="22" y="54" width="40" height="22" rx="3" fill="#FED7AA" />
        <rect x="90" y="26" width="40" height="26" rx="3" fill="#BFDBFE" />
        <rect x="90" y="58" width="40" height="22" rx="3" fill="#E9D5FF" />
        <rect x="158" y="26" width="40" height="22" rx="3" fill="#BBF7D0" />
      </svg>
    );
  }
  if (id === 'wireframe') {
    return (
      <svg viewBox="0 0 220 120" className="h-full w-full">
        <rect x="16" y="14" width="188" height="16" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
        <rect x="16" y="38" width="112" height="36" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
        <rect x="136" y="38" width="68" height="36" rx="4" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.2" />
        <rect x="16" y="82" width="56" height="26" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
        <rect x="82" y="82" width="56" height="26" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
        <rect x="148" y="82" width="56" height="26" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 120" className="h-full w-full">
      <circle cx="70" cy="40" r="1.5" fill="#94A3B8" />
      <circle cx="110" cy="40" r="1.5" fill="#94A3B8" />
      <circle cx="150" cy="40" r="1.5" fill="#94A3B8" />
      <circle cx="70" cy="60" r="1.5" fill="#94A3B8" />
      <circle cx="110" cy="60" r="1.5" fill="#94A3B8" />
      <circle cx="150" cy="60" r="1.5" fill="#94A3B8" />
      <circle cx="70" cy="80" r="1.5" fill="#94A3B8" />
      <circle cx="110" cy="80" r="1.5" fill="#94A3B8" />
      <circle cx="150" cy="80" r="1.5" fill="#94A3B8" />
    </svg>
  );
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  open,
  title = 'Start from a template',
  description = 'Opens as a new editable board so your current work stays untouched.',
  onClose,
  onSelectTemplate,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-5 studio-dock studio-scroll">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close templates"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => {
                onSelectTemplate(tpl);
                onClose();
              }}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-start transition-all hover:border-accent hover:shadow-md dark:border-zinc-700/70 dark:bg-zinc-900/70 dark:hover:border-accent"
            >
              <div className="h-[116px] w-full border-b border-zinc-100 bg-[#F6F6F3] p-2 dark:border-zinc-800 dark:bg-[#14161B]">
                <TemplatePreview id={tpl.id} />
              </div>
              <div className="p-3">
                <div className="mb-0.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-900 group-hover:text-accent dark:text-zinc-100">
                    {tpl.name}
                  </span>
                </div>
                <div className="mb-1 text-[11px] text-zinc-400">{tpl.category}</div>
                <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{tpl.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
