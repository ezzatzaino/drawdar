import React, { useMemo, useState } from 'react';
import {
  Copy,
  FilePlus2,
  Folder,
  FolderPlus,
  LayoutTemplate,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { WORKSPACE_COLORS, type Board, type Project, type Workspace } from '../types';
import { getElementBounds, getMultiBounds } from '../utils/geometry';
import type { TranslationKey } from '../i18n/translations';

interface WorkspacesModalProps {
  open: boolean;
  workspaces: Workspace[];
  projects: Project[];
  boards: Board[];
  activeWorkspaceId: string;
  activeBoardId: string;
  t: (key: TranslationKey) => string;
  onClose: () => void;
  onSelectWorkspace: (wsId: string) => void;
  onCreateWorkspace: (name: string, color: string) => void;
  onDeleteWorkspace: (wsId: string) => void;
  onCreateProject: (workspaceId: string, name: string, color: string) => void;
  onDeleteProject: (projId: string) => void;
  onOpenBoard: (boardId: string) => void;
  onCreateBoard: (workspaceId: string, projectId: string | null) => void;
  onDuplicateBoard: (boardId: string) => void;
  onDeleteBoard: (boardId: string) => void;
  onMoveBoard: (boardId: string, workspaceId: string, projectId: string | null) => void;
  onOpenTemplates: () => void;
}

function BoardMiniThumb({ board }: { board: Board }) {
  const b = getMultiBounds(board.elements.filter((e) => !e.hidden));
  if (!b || board.elements.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-50 text-[11px] text-zinc-400 dark:bg-zinc-900/60">
        —
      </div>
    );
  }
  const pad = 40;
  const vx = b.minX - pad;
  const vy = b.minY - pad;
  const vw = Math.max(80, b.width + pad * 2);
  const vh = Math.max(60, b.height + pad * 2);

  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className="h-full w-full bg-[#F6F6F3] dark:bg-[#14161B]">
      {board.elements.slice(0, 60).map((el) => {
        if (el.hidden) return null;
        const eb = getElementBounds(el);
        if (el.type === 'frame') {
          return (
            <rect
              key={el.id}
              x={eb.minX}
              y={eb.minY}
              width={eb.width}
              height={eb.height}
              rx={8}
              fill="none"
              stroke="rgba(100,116,139,0.45)"
              strokeWidth={Math.max(2, vw * 0.004)}
              strokeDasharray="10 6"
            />
          );
        }
        if (el.type === 'arrow' || el.type === 'line') {
          const sx = el.x + (el.points?.[0]?.x ?? 0);
          const sy = el.y + (el.points?.[0]?.y ?? 0);
          const ex = el.x + (el.points?.[el.points.length - 1]?.x ?? el.width);
          const ey = el.y + (el.points?.[el.points.length - 1]?.y ?? el.height);
          return (
            <line
              key={el.id}
              x1={sx}
              y1={sy}
              x2={ex}
              y2={ey}
              stroke={el.strokeColor || '#64748B'}
              strokeWidth={Math.max(2, vw * 0.0045)}
            />
          );
        }
        return (
          <rect
            key={el.id}
            x={eb.minX}
            y={eb.minY}
            width={Math.max(8, eb.width)}
            height={Math.max(8, eb.height)}
            rx={el.type === 'ellipse' ? eb.height / 2 : 6}
            fill={el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : 'rgba(148,163,184,0.22)'}
            stroke={el.strokeColor || '#475569'}
            strokeWidth={Math.max(1.5, vw * 0.003)}
          />
        );
      })}
    </svg>
  );
}

export const WorkspacesModal: React.FC<WorkspacesModalProps> = ({
  open,
  workspaces,
  projects,
  boards,
  activeWorkspaceId,
  activeBoardId,
  t,
  onClose,
  onSelectWorkspace,
  onCreateWorkspace,
  onDeleteWorkspace,
  onCreateProject,
  onDeleteProject,
  onOpenBoard,
  onCreateBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onMoveBoard,
  onOpenTemplates,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [addingWs, setAddingWs] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsColor, setNewWsColor] = useState(WORKSPACE_COLORS[0]);
  const [addingProj, setAddingProj] = useState(false);
  const [newProjName, setNewProjName] = useState('');

  const wsProjects = useMemo(
    () => projects.filter((p) => p.workspaceId === activeWorkspaceId),
    [projects, activeWorkspaceId]
  );

  const visibleBoards = useMemo(() => {
    return boards
      .filter((b) => b.workspaceId === activeWorkspaceId)
      .filter((b) => {
        if (selectedProjectId === 'all') return true;
        if (selectedProjectId === 'none') return !b.projectId;
        return b.projectId === selectedProjectId;
      })
      .filter((b) => !search.trim() || b.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [boards, activeWorkspaceId, selectedProjectId, search]);

  if (!open) return null;

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const handleWsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newWsName.trim();
    if (!cleaned) return;
    onCreateWorkspace(cleaned, newWsColor);
    setNewWsName('');
    setAddingWs(false);
  };

  const handleProjSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newProjName.trim();
    if (!cleaned) return;
    onCreateProject(activeWorkspaceId, cleaned, WORKSPACE_COLORS[wsProjects.length % WORKSPACE_COLORS.length]);
    setNewProjName('');
    setAddingProj(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[82vh] max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl studio-dock sm:flex-row">
        {/* Workspaces Sidebar */}
        <div className="flex w-full shrink-0 flex-col border-b border-zinc-200/80 bg-zinc-50/70 p-3 sm:w-56 sm:border-b-0 sm:border-e dark:border-zinc-700/60 dark:bg-zinc-900/50">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t('workspaces')}</span>
            <button
              onClick={() => setAddingWs((v) => !v)}
              title={t('newWorkspace')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-900/8 dark:text-zinc-300 dark:hover:bg-white/10"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {addingWs && (
            <form onSubmit={handleWsSubmit} className="mb-3 space-y-2 rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-700 dark:bg-zinc-800/80">
              <input
                autoFocus
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder={t('workspaceName')}
                className="w-full rounded-lg bg-zinc-100 px-2 py-1.5 text-xs text-zinc-900 outline-none focus:ring-1 focus:ring-blue-500 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <div className="flex items-center gap-1">
                {WORKSPACE_COLORS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewWsColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-4 w-4 rounded-full ${newWsColor === c ? 'ring-2 ring-zinc-900 ring-offset-1 dark:ring-white' : ''}`}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setAddingWs(false)}
                  className="rounded-lg px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="btn-accent rounded-lg px-2.5 py-1 text-[11px] font-semibold">
                  {t('create')}
                </button>
              </div>
            </form>
          )}

          <div className="flex gap-1 overflow-x-auto sm:flex-1 sm:flex-col sm:overflow-y-auto no-scrollbar studio-scroll">
            {workspaces.map((ws) => {
              const active = ws.id === activeWorkspaceId;
              const count = boards.filter((b) => b.workspaceId === ws.id).length;
              return (
                <div
                  key={ws.id}
                  className={`group flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${
                    active
                      ? 'bg-accent-soft text-accent font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/7'
                  }`}
                >
                  <button
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      setSelectedProjectId('all');
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-start"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ws.color }} />
                    <span className="truncate">{ws.name}</span>
                    <span className="font-mono-tabular ms-auto text-[11px] opacity-55">{count}</span>
                  </button>
                  {workspaces.length > 1 && (
                    <button
                      onClick={() => onDeleteWorkspace(ws.id)}
                      title={t('delete')}
                      className="rounded p-0.5 text-red-500 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Projects & Boards Area */}
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-5 py-3.5 dark:border-zinc-700/60">
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {activeWs.name}
              </h2>
              <div className="text-xs text-zinc-400">
                <span className="font-mono-tabular">{wsProjects.length}</span> {t('projects')} ·{' '}
                <span className="font-mono-tabular">
                  {boards.filter((b) => b.workspaceId === activeWorkspaceId).length}
                </span>{' '}
                {t('boards')}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  onClose();
                  onOpenTemplates();
                }}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/8"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('templates')}</span>
              </button>
              <button
                onClick={() => {
                  onCreateBoard(activeWorkspaceId, selectedProjectId === 'all' || selectedProjectId === 'none' ? null : selectedProjectId);
                  onClose();
                }}
                className="btn-accent flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                {t('newBoard')}
              </button>
              <button
                onClick={onClose}
                aria-label={t('close')}
                className="ms-1 flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Projects Bar & Search */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-5 py-2.5 dark:border-zinc-700/50">
            <div className="no-scrollbar flex max-w-full flex-wrap items-center gap-1 overflow-x-auto">
              <button
                onClick={() => setSelectedProjectId('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedProjectId === 'all'
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400'
                }`}
              >
                {t('allBoards')}
              </button>
              <button
                onClick={() => setSelectedProjectId('none')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedProjectId === 'none'
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400'
                }`}
              >
                {t('unassigned')}
              </button>
              {wsProjects.map((proj) => (
                <div
                  key={proj.id}
                  className={`group flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedProjectId === proj.id
                      ? 'bg-accent-soft text-accent font-semibold'
                      : 'text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400'
                  }`}
                >
                  <button
                    onClick={() => setSelectedProjectId(proj.id)}
                    className="flex items-center gap-1.5"
                  >
                    <Folder className="h-3 w-3" style={{ color: proj.color }} />
                    <span>{proj.name}</span>
                  </button>
                  <button
                    onClick={() => {
                      if (selectedProjectId === proj.id) setSelectedProjectId('all');
                      onDeleteProject(proj.id);
                    }}
                    title={t('delete')}
                    className="rounded p-0.5 text-red-500 opacity-0 group-hover:opacity-100"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
              {addingProj ? (
                <form onSubmit={handleProjSubmit} className="flex items-center gap-1">
                  <input
                    autoFocus
                    value={newProjName}
                    onChange={(e) => setNewProjName(e.target.value)}
                    placeholder={t('projectName')}
                    className="w-28 rounded-lg border border-zinc-300 bg-white px-2 py-0.5 text-xs outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  <button type="submit" className="btn-accent rounded-md px-2 py-0.5 text-[11px] font-semibold">
                    {t('add')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingProj(false)}
                    className="rounded-md px-1 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setAddingProj(true)}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-800 dark:hover:bg-white/8 dark:hover:text-zinc-200 whitespace-nowrap"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>{t('newProject')}</span>
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-44">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchBoards')}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pe-2.5 ps-8 text-xs text-zinc-800 outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Boards Grid */}
          <div className="flex-1 overflow-y-auto p-5 studio-scroll">
            {visibleBoards.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">{t('noBoardsMatch')}</p>
                <button
                  onClick={() => {
                    onCreateBoard(activeWorkspaceId, selectedProjectId === 'all' || selectedProjectId === 'none' ? null : selectedProjectId);
                    onClose();
                  }}
                  className="btn-accent flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {t('newBoard')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleBoards.map((board) => {
                  const isActive = board.id === activeBoardId;
                  const proj = projects.find((p) => p.id === board.projectId);
                  return (
                    <div
                      key={board.id}
                      className={`group flex flex-col overflow-hidden rounded-xl border transition-all ${
                        isActive
                          ? 'border-accent ring-1 ring-[var(--accent-soft)]'
                          : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700/70 dark:hover:border-zinc-600'
                      }`}
                    >
                      <button
                        onClick={() => {
                          onOpenBoard(board.id);
                          onClose();
                        }}
                        className="h-28 w-full overflow-hidden border-b border-zinc-100 dark:border-zinc-800"
                      >
                        <BoardMiniThumb board={board} />
                      </button>
                      <div className="flex flex-col gap-1.5 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => {
                              onOpenBoard(board.id);
                              onClose();
                            }}
                            className="min-w-0 flex-1 truncate text-start text-sm font-semibold text-zinc-900 hover:text-accent dark:text-zinc-100"
                          >
                            {board.name}
                          </button>
                          <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                            <button
                              onClick={() => onDuplicateBoard(board.id)}
                              title={t('duplicate')}
                              className="rounded p-1 hover:bg-zinc-900/10 dark:hover:bg-white/10"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            {boards.length > 1 && (
                              <button
                                onClick={() => onDeleteBoard(board.id)}
                                title={t('delete')}
                                className="rounded p-1 text-red-500 hover:bg-red-500/10"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span className="truncate">
                            {proj ? proj.name : t('unassigned')} ·{' '}
                            <span className="font-mono-tabular">{board.elements.length}</span>
                          </span>
                          <select
                            aria-label={t('moveTo')}
                            value={board.projectId || ''}
                            onChange={(e) =>
                              onMoveBoard(board.id, board.workspaceId, e.target.value || null)
                            }
                            className="max-w-[92px] truncate rounded bg-zinc-100 px-1 py-0.5 text-[11px] text-zinc-600 outline-none dark:bg-zinc-800 dark:text-zinc-300"
                          >
                            <option value="">{t('unassigned')}</option>
                            {wsProjects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
