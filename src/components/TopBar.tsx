import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  EyeOff,
  FolderKanban,
  Keyboard,
  LayoutTemplate,
  Menu,
  PanelRight,
  Play,
  Redo2,
  Search,
  Settings2,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import type { Preferences } from '../types';
import type { TranslationKey } from '../i18n/translations';

interface TopBarProps {
  workspaceName: string;
  boardName: string;
  canUndo: boolean;
  canRedo: boolean;
  prefs: Preferences;
  drawerOpen: boolean;
  hasFrames: boolean;
  t: (key: TranslationKey) => string;
  onRenameBoard: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleDrawer: () => void;
  onOpenSettings: () => void;
  onOpenWorkspaces: () => void;
  onOpenExport: () => void;
  onOpenTemplates: () => void;
  onOpenShortcuts: () => void;
  onOpenCommand: () => void;
  onStartPresent: () => void;
  onImportJson: () => void;
  onClearBoard: () => void;
  onToggleFocus: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  workspaceName,
  boardName,
  canUndo,
  canRedo,
  prefs,
  drawerOpen,
  hasFrames,
  t,
  onRenameBoard,
  onUndo,
  onRedo,
  onToggleDrawer,
  onOpenSettings,
  onOpenWorkspaces,
  onOpenExport,
  onOpenTemplates,
  onOpenShortcuts,
  onOpenCommand,
  onStartPresent,
  onImportJson,
  onClearBoard,
  onToggleFocus,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(boardName);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(boardName);
  }, [boardName]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const commitName = () => {
    setEditingName(false);
    const cleaned = draftName.trim();
    if (cleaned && cleaned !== boardName) onRenameBoard(cleaned);
    else setDraftName(boardName);
  };

  const compact = prefs.density === 'compact';
  const btnH = compact ? 'h-8 w-8' : 'h-9 w-9';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-4">
      {/* Start Cluster: Menu + Workspace/Board Breadcrumb + Optional Undo/Redo */}
      <div className="pointer-events-auto relative flex items-center gap-0.5 rounded-xl p-1 studio-dock" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((o) => !o)}
          title={t('menu')}
          aria-label={t('menu')}
          className={`flex ${btnH} shrink-0 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10`}
        >
          <Menu className="h-[17px] w-[17px]" />
        </button>

        <div className="mx-0.5 h-5 w-px bg-zinc-200 dark:bg-zinc-700/70" />

        {/* Clean breadcrumb: Workspace / Board */}
        <div className="flex min-w-0 items-center gap-1 px-1">
          <button
            onClick={onOpenWorkspaces}
            title={t('workspacesAndProjects')}
            className="hidden max-w-[115px] truncate rounded px-1.5 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-900/5 hover:text-zinc-800 sm:inline dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100"
          >
            {workspaceName}
          </button>
          <span className="hidden text-xs text-zinc-300 sm:inline dark:text-zinc-600">/</span>
          {editingName ? (
            <input
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitName();
                if (e.key === 'Escape') {
                  setDraftName(boardName);
                  setEditingName(false);
                }
              }}
              className="w-32 rounded bg-zinc-100 px-1.5 py-0.5 text-sm font-medium text-zinc-900 outline-none ring-1 ring-[var(--accent)] sm:w-44 dark:bg-zinc-800 dark:text-zinc-100"
            />
          ) : (
            <button
              onClick={() => setEditingName(true)}
              title={t('rename')}
              className="max-w-[125px] truncate rounded px-1.5 py-1 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-900/5 sm:max-w-[180px] dark:text-zinc-100 dark:hover:bg-white/8"
            >
              {boardName}
            </button>
          )}
        </div>

        {prefs.ui.showUndoRedo && (
          <>
            <div className="mx-0.5 hidden h-5 w-px bg-zinc-200 sm:block dark:bg-zinc-700/70" />
            <div className="hidden items-center gap-0.5 sm:flex">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                title={t('undo')}
                aria-label={t('undo')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-900/6 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-white/10"
              >
                <Undo2 className="h-4 w-4 rtl:scale-x-[-1]" />
              </button>
              <button
                onClick={onRedo}
                disabled={!canRedo}
                title={t('redo')}
                aria-label={t('redo')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-900/6 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-white/10"
              >
                <Redo2 className="h-4 w-4 rtl:scale-x-[-1]" />
              </button>
            </div>
          </>
        )}

        {/* Simplified Studio Menu */}
        {menuOpen && (
          <div className="absolute start-0 top-12 w-60 rounded-xl p-1.5 studio-dock">
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenWorkspaces();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <FolderKanban className="h-4 w-4 text-zinc-500" />
              <span>{t('workspacesAndProjects')}</span>
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenTemplates();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <LayoutTemplate className="h-4 w-4 text-zinc-500" />
              <span>{t('browseTemplates')}</span>
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenCommand();
              }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <span className="flex items-center gap-2.5">
                <Search className="h-4 w-4 text-zinc-500" />
                <span>{t('commandPalette')}</span>
              </span>
              <span className="font-mono-tabular text-[11px] text-zinc-400">⌘K</span>
            </button>

            <div className="my-1 h-px bg-zinc-200 dark:bg-zinc-700/70" />

            <button
              onClick={() => {
                setMenuOpen(false);
                onImportJson();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <Upload className="h-4 w-4 text-zinc-500" />
              <span>{t('importJson')}</span>
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenExport();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <Download className="h-4 w-4 text-zinc-500" />
              <span>{t('exportFormats')}</span>
            </button>

            <div className="my-1 h-px bg-zinc-200 dark:bg-zinc-700/70" />

            <button
              onClick={() => {
                setMenuOpen(false);
                onToggleFocus();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <EyeOff className="h-4 w-4 text-zinc-500" />
              <span>{t('focusMode')}</span>
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenSettings();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <Settings2 className="h-4 w-4 text-zinc-500" />
              <span>{t('settings')}</span>
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onOpenShortcuts();
              }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-sm text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/8"
            >
              <span className="flex items-center gap-2.5">
                <Keyboard className="h-4 w-4 text-zinc-500" />
                <span>{t('shortcuts')}</span>
              </span>
              <span className="font-mono-tabular text-[11px] text-zinc-400">?</span>
            </button>

            <div className="my-1 h-px bg-zinc-200 dark:bg-zinc-700/70" />

            <button
              onClick={() => {
                setMenuOpen(false);
                onClearBoard();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-red-600 hover:bg-red-500/8 dark:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t('clearCanvas')}</span>
            </button>
          </div>
        )}
      </div>

      {/* End Cluster: Calm minimal actions */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl p-1 studio-dock">
        {prefs.ui.showCommandButton && (
          <button
            onClick={onOpenCommand}
            title={t('commandPalette')}
            className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-900/6 md:flex whitespace-nowrap shrink-0 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="font-mono-tabular text-[11px] text-zinc-400">⌘K</span>
          </button>
        )}

        {prefs.ui.showPresentButton && hasFrames && (
          <button
            onClick={onStartPresent}
            title={t('present')}
            className={`hidden ${compact ? 'h-8' : 'h-9'} items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-900/6 sm:flex whitespace-nowrap shrink-0 dark:text-zinc-200 dark:hover:bg-white/10`}
          >
            <Play className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
            <span>{t('present')}</span>
          </button>
        )}

        <button
          onClick={onOpenExport}
          className={`btn-accent flex ${compact ? 'h-8' : 'h-9'} items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0`}
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('export')}</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-zinc-200 dark:bg-zinc-700/70" />

        <button
          onClick={onOpenSettings}
          title={t('settings')}
          aria-label={t('settings')}
          className={`flex ${btnH} shrink-0 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10`}
        >
          <Settings2 className="h-[17px] w-[17px]" />
        </button>

        <button
          onClick={onToggleDrawer}
          title={t('layers')}
          aria-label={t('layers')}
          className={`flex ${btnH} shrink-0 items-center justify-center rounded-lg transition-colors ${
            drawerOpen
              ? 'bg-accent-soft text-accent'
              : 'text-zinc-700 hover:bg-zinc-900/6 dark:text-zinc-200 dark:hover:bg-white/10'
          }`}
        >
          <PanelRight className="h-[17px] w-[17px] rtl:scale-x-[-1]" />
        </button>
      </div>
    </div>
  );
};
