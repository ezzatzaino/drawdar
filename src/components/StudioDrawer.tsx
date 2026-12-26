import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FolderKanban,
  Frame,
  Layers,
  Lock,
  Play,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { Board, CanvasElement, Project, Workspace } from '../types';
import type { TranslationKey } from '../i18n/translations';

interface StudioDrawerProps {
  open: boolean;
  workspaces: Workspace[];
  projects: Project[];
  boards: Board[];
  activeWorkspaceId: string;
  activeBoard: Board;
  selectedIds: Set<string>;
  t: (key: TranslationKey) => string;
  onClose: () => void;
  onSwitchWorkspace: (id: string) => void;
  onSwitchBoard: (id: string) => void;
  onCreateBoard: () => void;
  onDuplicateBoard: (id: string) => void;
  onDeleteBoard: (id: string) => void;
  onOpenWorkspaces: () => void;
  onSelectElement: (id: string, focus?: boolean) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onDeleteElement: (id: string) => void;
  onFocusFrame: (frame: CanvasElement) => void;
  onStartPresent: () => void;
  onAddFrame: () => void;
}

type DrawerTab = 'layers' | 'frames' | 'boards';

export const StudioDrawer: React.FC<StudioDrawerProps> = ({
  open,
  workspaces,
  projects,
  boards,
  activeWorkspaceId,
  activeBoard,
  selectedIds,
  t,
  onClose,
  onSwitchWorkspace,
  onSwitchBoard,
  onCreateBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onOpenWorkspaces,
  onSelectElement,
  onToggleVisibility,
  onToggleLock,
  onMoveLayer,
  onDeleteElement,
  onFocusFrame,
  onStartPresent,
  onAddFrame,
}) => {
  const [tab, setTab] = useState<DrawerTab>('layers');
  const [filter, setFilter] = useState('');

  if (!open) return null;

  const elementLabel = (el: CanvasElement): string => {
    if (el.text && el.text.trim()) return el.text.replace(/\n/g, ' ').slice(0, 28);
    if (el.name) return el.name;
    const map: Record<CanvasElement['type'], TranslationKey> = {
      rectangle: 'rectangle',
      ellipse: 'ellipse',
      diamond: 'diamond',
      triangle: 'triangle',
      hexagon: 'hexagon',
      cylinder: 'database',
      cloud: 'cloud',
      star: 'star',
      callout: 'callout',
      sticky: 'stickyNote',
      frame: 'frame',
      text: 'text',
      arrow: 'arrow',
      line: 'line',
      draw: 'pen',
      highlighter: 'highlighter',
      image: 'image',
    };
    return t(map[el.type]);
  };

  const layers = [...activeBoard.elements]
    .reverse()
    .filter((el) => !filter || elementLabel(el).toLowerCase().includes(filter.toLowerCase()));
  const frames = activeBoard.elements.filter((el) => el.type === 'frame');
  const wsBoards = boards.filter((b) => b.workspaceId === activeWorkspaceId);

  return (
    <aside className="fixed bottom-20 end-3 top-16 z-30 flex w-[calc(100vw-24px)] max-w-[290px] flex-col overflow-hidden rounded-2xl studio-dock sm:bottom-4 sm:end-4 sm:top-[68px]">
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 px-3 py-2.5 dark:border-zinc-700/60">
        <div className="flex items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800/80">
          {([
            { id: 'layers', label: t('layers'), icon: Layers },
            { id: 'frames', label: t('frames'), icon: Frame },
            { id: 'boards', label: t('boards'), icon: FilePlus2 },
          ] as const).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <button
          onClick={onClose}
          aria-label={t('close')}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Layers Tab */}
      {tab === 'layers' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="p-2.5 pb-1.5">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('filterElements')}
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-[var(--accent)] dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100"
            />
          </div>
          <div className="flex-1 overflow-y-auto px-2 pb-2 studio-scroll">
            {layers.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-zinc-400">{t('noElements')}</div>
            ) : (
              layers.map((el) => {
                const isSel = selectedIds.has(el.id);
                return (
                  <div
                    key={el.id}
                    className={`group mb-0.5 flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                      isSel
                        ? 'bg-accent-soft text-accent'
                        : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/7'
                    }`}
                  >
                    <button
                      onClick={() => onSelectElement(el.id, true)}
                      className="min-w-0 flex-1 truncate text-start font-medium"
                    >
                      <span className={el.hidden ? 'line-through opacity-45' : ''}>{elementLabel(el)}</span>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                      <button onClick={() => onMoveLayer(el.id, 'up')} className="rounded p-1 hover:bg-zinc-900/10 dark:hover:bg-white/10">
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button onClick={() => onMoveLayer(el.id, 'down')} className="rounded p-1 hover:bg-zinc-900/10 dark:hover:bg-white/10">
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button onClick={() => onToggleVisibility(el.id)} className="rounded p-1 hover:bg-zinc-900/10 dark:hover:bg-white/10">
                        {el.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                      <button onClick={() => onToggleLock(el.id)} className="rounded p-1 hover:bg-zinc-900/10 dark:hover:bg-white/10">
                        {el.locked ? <Lock className="h-3 w-3 text-amber-500" /> : <Unlock className="h-3 w-3" />}
                      </button>
                      <button onClick={() => onDeleteElement(el.id)} className="rounded p-1 text-red-500 hover:bg-red-500/10">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="border-t border-zinc-200/80 px-3 py-2 text-[11px] text-zinc-500 dark:border-zinc-700/60 dark:text-zinc-400">
            <span className="font-mono-tabular">{activeBoard.elements.length}</span> {t('elementsCount')}
          </div>
        </div>
      )}

      {/* Frames Tab */}
      {tab === 'frames' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5 p-2.5">
            <button
              onClick={onAddFrame}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <Frame className="h-3.5 w-3.5" />
              {t('addFrame')}
            </button>
            {frames.length > 0 && (
              <button
                onClick={onStartPresent}
                className="btn-accent flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium"
              >
                <Play className="h-3 w-3 rtl:scale-x-[-1]" />
                {t('present')}
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-2 pb-2 studio-scroll">
            {frames.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-zinc-400">{t('noFramesHint')}</div>
            ) : (
              frames.map((frame, i) => (
                <button
                  key={frame.id}
                  onClick={() => onFocusFrame(frame)}
                  className="mb-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/8"
                >
                  <span className="font-mono-tabular text-[11px] font-medium text-zinc-400">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                      {frame.text || `${t('frame')} ${i + 1}`}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-zinc-400" dir="ltr">
                      {Math.round(frame.width)} × {Math.round(frame.height)}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Boards Tab (Workspace-scoped) */}
      {tab === 'boards' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-2 p-2.5">
            <select
              value={activeWorkspaceId}
              onChange={(e) => onSwitchWorkspace(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 outline-none focus:border-[var(--accent)] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
            <div className="flex gap-1.5">
              <button
                onClick={onCreateBoard}
                className="btn-accent flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                {t('newBoard')}
              </button>
              <button
                onClick={onOpenWorkspaces}
                title={t('workspacesAndProjects')}
                className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/8"
              >
                <FolderKanban className="h-3.5 w-3.5" />
                <span>{t('manageAll')}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-2 studio-scroll">
            {wsBoards.map((b) => {
              const isActive = b.id === activeBoard.id;
              const proj = projects.find((p) => p.id === b.projectId);
              return (
                <div
                  key={b.id}
                  className={`group mb-1 flex items-center gap-1 rounded-xl px-2.5 py-2 transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/7'
                  }`}
                >
                  <button onClick={() => onSwitchBoard(b.id)} className="min-w-0 flex-1 text-start">
                    <div className="truncate text-xs font-semibold">{b.name}</div>
                    <div className="truncate text-[11px] text-zinc-400">
                      {proj ? proj.name : t('unassigned')} · <span className="font-mono-tabular">{b.elements.length}</span>
                    </div>
                  </button>
                  <button
                    onClick={() => onDuplicateBoard(b.id)}
                    title={t('duplicate')}
                    className="rounded p-1 opacity-60 hover:bg-zinc-900/10 hover:opacity-100 dark:hover:bg-white/10"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  {boards.length > 1 && (
                    <button
                      onClick={() => onDeleteBoard(b.id)}
                      title={t('delete')}
                      className="rounded p-1 text-red-500 opacity-60 hover:bg-red-500/10 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
