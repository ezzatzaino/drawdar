import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, LayoutTemplate } from "lucide-react";
import {
    THEMES,
    type AlignmentType,
    type Board,
    type CanvasElement,
    type Point,
    type Preferences,
    type Project,
    type ThemeId,
    type ToolDefaults,
    type ToolType,
    type UIVisibility,
    type Viewport,
    type Workspace,
} from "./types";
import { getResolvedDirection, translate, UI_FONTS, type TranslationKey } from "./i18n/translations";
import { CanvasView } from "./components/CanvasView";
import { CommandPalette, type CommandItem } from "./components/CommandPalette";
import { ExportModal } from "./components/ExportModal";
import { LegalModal } from "./components/LegalModal";
import { Minimap } from "./components/Minimap";
import { PresentOverlay } from "./components/PresentOverlay";
import { SelectionBar } from "./components/SelectionBar";
import { SettingsModal } from "./components/SettingsModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { StudioDrawer } from "./components/StudioDrawer";
import { TemplatesModal } from "./components/TemplatesModal";
import { ToolDock } from "./components/ToolDock";
import { TopBar } from "./components/TopBar";
import { WorkspacesModal } from "./components/WorkspacesModal";
import { alignElements, clamp, createId, createSeed, getElementBounds, getFrameList, getMultiBounds, updateBoundConnectors } from "./utils/geometry";
import { DEFAULT_PREFS, loadPrefs, loadStudioData, saveActiveIds, saveBoards, savePrefs, saveProjects, saveWorkspaces } from "./utils/storage";
import { TEMPLATES, type TemplateMeta } from "./utils/templates";

function fitBoundsToViewport(bounds: ReturnType<typeof getMultiBounds>, padding = 84): Viewport {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!bounds) {
        return { x: vw / 2, y: vh / 2, zoom: 1 };
    }
    const zoom = clamp(Math.min((vw - padding * 2) / Math.max(1, bounds.width), (vh - padding * 2) / Math.max(1, bounds.height)), 0.15, 1.5);
    return {
        zoom,
        x: vw / 2 - bounds.cx * zoom,
        y: vh / 2 - bounds.cy * zoom,
    };
}

export default function App() {
    const initialData = useMemo(() => loadStudioData(), []);
    const [workspaces, setWorkspaces] = useState<Workspace[]>(initialData.workspaces);
    const [projects, setProjects] = useState<Project[]>(initialData.projects);
    const [boards, setBoards] = useState<Board[]>(initialData.boards);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(initialData.activeWorkspaceId);
    const [activeBoardId, setActiveBoardId] = useState<string>(initialData.activeBoardId);
    const [prefs, setPrefs] = useState<Preferences>(() => loadPrefs());

    const [activeTool, setActiveTool] = useState<ToolType>("select");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [viewport, setViewport] = useState<Viewport>(() => {
        const startBoard = initialData.boards.find((b) => b.id === initialData.activeBoardId) || initialData.boards[0];
        return fitBoundsToViewport(getMultiBounds(startBoard.elements));
    });

    const [defaults, setDefaults] = useState<ToolDefaults>(() => ({
        strokeColor: prefs.theme === "dark" ? "#F4F4F5" : "#18181B",
        fillColor: "#DBEAFE",
        fillStyle: "solid",
        strokeWidth: 2,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        cornerRadius: 10,
        fontSize: 16,
        fontFamily: prefs.defaultCanvasFont,
        textAlign: "center",
        routing: "curved",
        endHead: "triangle",
        stickyColor: "#FEF08A",
    }));

    const [historyPast, setHistoryPast] = useState<CanvasElement[][]>([]);
    const [historyFuture, setHistoryFuture] = useState<CanvasElement[][]>([]);

    // Overlays & Modals
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [legalOpen, setLegalOpen] = useState(false);
    const [workspacesOpen, setWorkspacesOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [templatesOpen, setTemplatesOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [presentIndex, setPresentIndex] = useState<number | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    const clipboardRef = useRef<CanvasElement[]>([]);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const jsonInputRef = useRef<HTMLInputElement>(null);
    const toastTimerRef = useRef<number | null>(null);

    const t = useCallback((key: TranslationKey) => translate(prefs.language, key), [prefs.language]);

    const activeWorkspace = useMemo(() => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0], [workspaces, activeWorkspaceId]);

    const activeBoard = useMemo(() => boards.find((b) => b.id === activeBoardId) || boards[0], [boards, activeBoardId]);

    const elements = activeBoard.elements;
    const frames = useMemo(() => getFrameList(elements), [elements]);
    const selectedElements = useMemo(() => elements.filter((e) => selectedIds.has(e.id)), [elements, selectedIds]);

    const notify = useCallback((msg: string) => {
        setToast(msg);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
    }, []);

    // Apply theme, accent, language, direction, and UI font dynamically
    useEffect(() => {
        const root = document.documentElement;
        const themeDef = THEMES.find((tm) => tm.id === prefs.themeId) || THEMES[0];
        root.classList.toggle("dark", themeDef.mode === "dark");
        root.setAttribute("data-theme", themeDef.id);
        root.setAttribute("data-accent", prefs.accentId);
        root.setAttribute("lang", prefs.language);
        root.setAttribute("dir", getResolvedDirection(prefs.language, prefs.direction));

        const uiFontDef = UI_FONTS.find((f) => f.id === prefs.uiFont) || UI_FONTS[0];
        root.style.setProperty("--font-ui", uiFontDef.css);

        savePrefs(prefs);
    }, [prefs]);

    // Keep tool defaults synced when defaultCanvasFont changes
    useEffect(() => {
        setDefaults((d) => ({ ...d, fontFamily: prefs.defaultCanvasFont }));
    }, [prefs.defaultCanvasFont]);

    // Persist Studio data
    useEffect(() => {
        saveWorkspaces(workspaces);
    }, [workspaces]);

    useEffect(() => {
        saveProjects(projects);
    }, [projects]);

    useEffect(() => {
        saveBoards(boards);
    }, [boards]);

    useEffect(() => {
        saveActiveIds(activeWorkspaceId, activeBoardId);
    }, [activeWorkspaceId, activeBoardId]);

    const handleChangePrefs = useCallback((patch: Partial<Preferences>) => {
        setPrefs((prev) => ({ ...prev, ...patch }));
    }, []);

    const handleChangeUI = useCallback((patch: Partial<UIVisibility>) => {
        setPrefs((prev) => ({ ...prev, ui: { ...prev.ui, ...patch } }));
    }, []);

    const handleSelectTheme = useCallback((themeId: ThemeId) => {
        const def = THEMES.find((tm) => tm.id === themeId) || THEMES[0];
        setPrefs((prev) => ({ ...prev, themeId, theme: def.mode }));
        setDefaults((d) => ({
            ...d,
            strokeColor:
                def.mode === "dark" && (d.strokeColor === "#18181B" || d.strokeColor === "#0F2342" || d.strokeColor === "#2D241C")
                    ? def.defaultInk
                    : def.mode === "light" && (d.strokeColor === "#F4F4F5" || d.strokeColor === "#F1F5F9" || d.strokeColor === "#ECFDF5")
                      ? def.defaultInk
                      : d.strokeColor,
        }));
    }, []);

    const handleResetDefaults = useCallback(() => {
        setPrefs(DEFAULT_PREFS);
        notify(translate(DEFAULT_PREFS.language, "resetToast"));
    }, [notify]);

    const commitHistory = useCallback((prevElements: CanvasElement[]) => {
        setHistoryPast((past) => [...past.slice(-59), prevElements]);
        setHistoryFuture([]);
    }, []);

    const updateElements = useCallback(
        (next: CanvasElement[], commit = false) => {
            setBoards((prev) =>
                prev.map((b) => {
                    if (b.id !== activeBoardId) return b;
                    if (commit) {
                        setHistoryPast((p) => [...p.slice(-59), b.elements]);
                        setHistoryFuture([]);
                    }
                    return { ...b, elements: next, updatedAt: Date.now() };
                }),
            );
        },
        [activeBoardId],
    );

    const handleUndo = useCallback(() => {
        setHistoryPast((past) => {
            if (past.length === 0) return past;
            const previous = past[past.length - 1];
            setBoards((prevBoards) =>
                prevBoards.map((b) => {
                    if (b.id !== activeBoardId) return b;
                    setHistoryFuture((fut) => [b.elements, ...fut.slice(0, 59)]);
                    return { ...b, elements: previous, updatedAt: Date.now() };
                }),
            );
            setSelectedIds(new Set());
            return past.slice(0, -1);
        });
    }, [activeBoardId]);

    const handleRedo = useCallback(() => {
        setHistoryFuture((fut) => {
            if (fut.length === 0) return fut;
            const next = fut[0];
            setBoards((prevBoards) =>
                prevBoards.map((b) => {
                    if (b.id !== activeBoardId) return b;
                    setHistoryPast((past) => [...past.slice(-59), b.elements]);
                    return { ...b, elements: next, updatedAt: Date.now() };
                }),
            );
            setSelectedIds(new Set());
            return fut.slice(1);
        });
    }, [activeBoardId]);

    const fitToContent = useCallback(() => {
        const visible = elements.filter((e) => !e.hidden);
        setViewport(fitBoundsToViewport(getMultiBounds(visible)));
    }, [elements]);

    const focusFrame = useCallback((frame: CanvasElement) => {
        setViewport(fitBoundsToViewport(getElementBounds(frame), 56));
    }, []);

    const handleZoomStep = useCallback((delta: number) => {
        setViewport((vp) => {
            const nextZoom = clamp(vp.zoom + delta, 0.1, 4);
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            const wx = (cx - vp.x) / vp.zoom;
            const wy = (cy - vp.y) / vp.zoom;
            return { zoom: nextZoom, x: cx - wx * nextZoom, y: cy - wy * nextZoom };
        });
    }, []);

    const handleResetZoom = useCallback(() => {
        setViewport((vp) => {
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            const wx = (cx - vp.x) / vp.zoom;
            const wy = (cy - vp.y) / vp.zoom;
            return { zoom: 1, x: cx - wx, y: cy - wy };
        });
    }, []);

    const handleUpdateSelected = useCallback(
        (patch: Partial<CanvasElement>) => {
            setDefaults((d) => ({
                ...d,
                ...(patch.strokeColor !== undefined ? { strokeColor: patch.strokeColor } : {}),
                ...(patch.fillColor !== undefined && !selectedElements.every((e) => e.type === "sticky") ? { fillColor: patch.fillColor } : {}),
                ...(patch.fillStyle !== undefined ? { fillStyle: patch.fillStyle } : {}),
                ...(patch.strokeWidth !== undefined ? { strokeWidth: patch.strokeWidth } : {}),
                ...(patch.strokeStyle !== undefined ? { strokeStyle: patch.strokeStyle } : {}),
                ...(patch.roughness !== undefined ? { roughness: patch.roughness } : {}),
                ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
                ...(patch.cornerRadius !== undefined ? { cornerRadius: patch.cornerRadius } : {}),
                ...(patch.fontFamily !== undefined ? { fontFamily: patch.fontFamily } : {}),
                ...(patch.fontSize !== undefined ? { fontSize: patch.fontSize } : {}),
                ...(patch.routing !== undefined ? { routing: patch.routing } : {}),
                ...(patch.endHead !== undefined ? { endHead: patch.endHead } : {}),
            }));
            if (selectedIds.size === 0) return;
            updateElements(
                elements.map((el) => (selectedIds.has(el.id) ? { ...el, ...patch } : el)),
                true,
            );
        },
        [elements, selectedIds, selectedElements, updateElements],
    );

    const handleAlign = useCallback(
        (type: AlignmentType) => {
            updateElements(alignElements(elements, selectedIds, type), true);
        },
        [elements, selectedIds, updateElements],
    );

    const handleReorder = useCallback(
        (action: "front" | "back") => {
            if (selectedIds.size === 0) return;
            const sel = elements.filter((e) => selectedIds.has(e.id));
            const rest = elements.filter((e) => !selectedIds.has(e.id));
            updateElements(action === "front" ? [...rest, ...sel] : [...sel, ...rest], true);
        },
        [elements, selectedIds, updateElements],
    );

    const handleDuplicate = useCallback(() => {
        if (selectedIds.size === 0) return;
        const idMap = new Map<string, string>();
        const groupMap = new Map<string, string>();
        const clones: CanvasElement[] = [];
        for (const el of elements) {
            if (!selectedIds.has(el.id)) continue;
            const newId = createId();
            idMap.set(el.id, newId);
            let nextGroupId = el.groupId;
            if (el.groupId) {
                if (!groupMap.has(el.groupId)) groupMap.set(el.groupId, createId());
                nextGroupId = groupMap.get(el.groupId)!;
            }
            clones.push({
                ...el,
                id: newId,
                groupId: nextGroupId,
                x: el.x + 28,
                y: el.y + 28,
                seed: createSeed(),
                points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
            });
        }
        const fixedClones = clones.map((el) => ({
            ...el,
            startBinding: el.startBinding && idMap.has(el.startBinding.elementId) ? { ...el.startBinding, elementId: idMap.get(el.startBinding.elementId)! } : el.startBinding,
            endBinding: el.endBinding && idMap.has(el.endBinding.elementId) ? { ...el.endBinding, elementId: idMap.get(el.endBinding.elementId)! } : el.endBinding,
        }));
        updateElements([...elements, ...fixedClones], true);
        setSelectedIds(new Set(fixedClones.map((c) => c.id)));
    }, [elements, selectedIds, updateElements]);

    const handleDelete = useCallback(() => {
        if (selectedIds.size === 0) return;
        updateElements(
            elements.filter((e) => !selectedIds.has(e.id) || e.locked),
            true,
        );
        setSelectedIds(new Set());
    }, [elements, selectedIds, updateElements]);

    const handleToggleLock = useCallback(() => {
        if (selectedIds.size === 0) return;
        const allLocked = selectedElements.every((e) => e.locked);
        updateElements(
            elements.map((e) => (selectedIds.has(e.id) ? { ...e, locked: !allLocked } : e)),
            true,
        );
    }, [elements, selectedIds, selectedElements, updateElements]);

    const handleToggleGroup = useCallback(() => {
        if (selectedIds.size < 2) return;
        const first = selectedElements[0];
        const allGrouped = Boolean(first?.groupId) && selectedElements.every((e) => e.groupId === first.groupId);
        const gid = allGrouped ? null : createId();
        updateElements(
            elements.map((e) => (selectedIds.has(e.id) ? { ...e, groupId: gid } : e)),
            true,
        );
    }, [elements, selectedIds, selectedElements, updateElements]);

    const placeImageFile = useCallback(
        (file: File, worldPos?: Point) => {
            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = reader.result as string;
                const img = new Image();
                img.onload = () => {
                    const maxDim = 420;
                    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
                    const w = Math.round(img.naturalWidth * scale);
                    const h = Math.round(img.naturalHeight * scale);
                    const cx = worldPos ? worldPos.x : (window.innerWidth / 2 - viewport.x) / viewport.zoom;
                    const cy = worldPos ? worldPos.y : (window.innerHeight / 2 - viewport.y) / viewport.zoom;
                    const el: CanvasElement = {
                        id: createId(),
                        type: "image",
                        x: cx - w / 2,
                        y: cy - h / 2,
                        width: w,
                        height: h,
                        rotation: 0,
                        seed: createSeed(),
                        strokeColor: "transparent",
                        fillColor: "transparent",
                        fillStyle: "none",
                        strokeWidth: 0,
                        strokeStyle: "solid",
                        roughness: 0,
                        opacity: 100,
                        cornerRadius: 6,
                        imageData: dataUrl,
                        naturalWidth: img.naturalWidth,
                        naturalHeight: img.naturalHeight,
                        name: file.name,
                    };
                    updateElements([...elements, el], true);
                    setSelectedIds(new Set([el.id]));
                    notify(t("imageInserted"));
                };
                img.src = dataUrl;
            };
            reader.readAsDataURL(file);
        },
        [elements, viewport, updateElements, notify, t],
    );

    // Workspaces, Projects & Boards CRUD
    const handleCreateWorkspace = useCallback(
        (name: string, color: string) => {
            const ws: Workspace = { id: createId(), name, color, createdAt: Date.now() };
            const starter: Board = {
                id: createId(),
                workspaceId: ws.id,
                projectId: null,
                name: t("newBoard"),
                elements: [],
                updatedAt: Date.now(),
            };
            setWorkspaces((prev) => [...prev, ws]);
            setBoards((prev) => [starter, ...prev]);
            setActiveWorkspaceId(ws.id);
            setActiveBoardId(starter.id);
            setSelectedIds(new Set());
            setViewport(fitBoundsToViewport(null));
        },
        [t],
    );

    const handleDeleteWorkspace = useCallback(
        (wsId: string) => {
            if (workspaces.length <= 1) return;
            const nextWs = workspaces.filter((w) => w.id !== wsId);
            const nextProj = projects.filter((p) => p.workspaceId !== wsId);
            const remainingBoards = boards.filter((b) => b.workspaceId !== wsId);
            let nextBoards = remainingBoards;
            if (nextBoards.length === 0) {
                nextBoards = [
                    {
                        id: createId(),
                        workspaceId: nextWs[0].id,
                        projectId: null,
                        name: t("newBoard"),
                        elements: [],
                        updatedAt: Date.now(),
                    },
                ];
            }
            setWorkspaces(nextWs);
            setProjects(nextProj);
            setBoards(nextBoards);
            if (activeWorkspaceId === wsId) {
                setActiveWorkspaceId(nextWs[0].id);
                const firstBoard = nextBoards.find((b) => b.workspaceId === nextWs[0].id) || nextBoards[0];
                setActiveBoardId(firstBoard.id);
                setViewport(fitBoundsToViewport(getMultiBounds(firstBoard.elements)));
            }
            notify(t("deleteWorkspaceConfirm"));
        },
        [workspaces, projects, boards, activeWorkspaceId, notify, t],
    );

    const handleSwitchWorkspace = useCallback(
        (wsId: string) => {
            setActiveWorkspaceId(wsId);
            const wsBoards = boards.filter((b) => b.workspaceId === wsId);
            if (wsBoards.length > 0 && !wsBoards.some((b) => b.id === activeBoardId)) {
                setActiveBoardId(wsBoards[0].id);
                setSelectedIds(new Set());
                setHistoryPast([]);
                setHistoryFuture([]);
                setViewport(fitBoundsToViewport(getMultiBounds(wsBoards[0].elements)));
            }
        },
        [boards, activeBoardId],
    );

    const handleCreateProject = useCallback((workspaceId: string, name: string, color: string) => {
        setProjects((prev) => [...prev, { id: createId(), workspaceId, name, color, createdAt: Date.now() }]);
    }, []);

    const handleDeleteProject = useCallback((projId: string) => {
        setProjects((prev) => prev.filter((p) => p.id !== projId));
        setBoards((prev) => prev.map((b) => (b.projectId === projId ? { ...b, projectId: null } : b)));
    }, []);

    const handleCreateBoard = useCallback(
        (tplOrWsId?: TemplateMeta | string, projectId: string | null = null) => {
            const isTpl = typeof tplOrWsId === "object" && tplOrWsId !== null;
            const wsId = isTpl ? activeWorkspaceId : tplOrWsId || activeWorkspaceId;
            const newEls = isTpl ? tplOrWsId.createElements() : [];
            const newBoard: Board = {
                id: createId(),
                workspaceId: wsId,
                projectId: isTpl ? (activeBoard.projectId ?? null) : projectId,
                name: isTpl ? tplOrWsId.name : `${t("newBoard")} ${boards.filter((b) => b.workspaceId === wsId).length + 1}`,
                elements: newEls,
                updatedAt: Date.now(),
            };
            setBoards((prev) => [newBoard, ...prev]);
            setActiveWorkspaceId(wsId);
            setActiveBoardId(newBoard.id);
            setSelectedIds(new Set());
            setHistoryPast([]);
            setHistoryFuture([]);
            setViewport(fitBoundsToViewport(getMultiBounds(newEls)));
            notify(t("boardCreated"));
        },
        [activeWorkspaceId, activeBoard.projectId, boards, notify, t],
    );

    const handleSwitchBoard = useCallback(
        (id: string) => {
            const target = boards.find((b) => b.id === id);
            if (!target) return;
            setActiveWorkspaceId(target.workspaceId);
            setActiveBoardId(id);
            setSelectedIds(new Set());
            setHistoryPast([]);
            setHistoryFuture([]);
            setViewport(fitBoundsToViewport(getMultiBounds(target.elements)));
        },
        [boards],
    );

    const handleDuplicateBoard = useCallback(
        (id: string) => {
            const src = boards.find((b) => b.id === id);
            if (!src) return;
            const copy: Board = {
                ...src,
                id: createId(),
                name: `${src.name} (2)`,
                elements: src.elements.map((e) => ({ ...e, id: createId() })),
                updatedAt: Date.now(),
            };
            setBoards((prev) => [copy, ...prev]);
            setActiveBoardId(copy.id);
            notify(t("boardDuplicated"));
        },
        [boards, notify, t],
    );

    const handleDeleteBoard = useCallback(
        (id: string) => {
            if (boards.length <= 1) return;
            const next = boards.filter((b) => b.id !== id);
            setBoards(next);
            if (activeBoardId === id) {
                const fallback = next.find((b) => b.workspaceId === activeWorkspaceId) || next[0];
                setActiveWorkspaceId(fallback.workspaceId);
                setActiveBoardId(fallback.id);
                setViewport(fitBoundsToViewport(getMultiBounds(fallback.elements)));
            }
            notify(t("boardDeleted"));
        },
        [boards, activeBoardId, activeWorkspaceId, notify, t],
    );

    const handleMoveBoard = useCallback(
        (boardId: string, workspaceId: string, projectId: string | null) => {
            setBoards((prev) => prev.map((b) => (b.id === boardId ? { ...b, workspaceId, projectId, updatedAt: Date.now() } : b)));
            notify(t("boardMoved"));
        },
        [notify, t],
    );

    const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result));
                if (parsed && Array.isArray(parsed.elements)) {
                    const imported: Board = {
                        id: createId(),
                        workspaceId: activeWorkspaceId,
                        projectId: activeBoard.projectId ?? null,
                        name: typeof parsed.name === "string" ? parsed.name : file.name.replace(/\.json$/i, ""),
                        elements: parsed.elements,
                        updatedAt: Date.now(),
                    };
                    setBoards((prev) => [imported, ...prev]);
                    setActiveBoardId(imported.id);
                    setViewport(fitBoundsToViewport(getMultiBounds(imported.elements)));
                    notify(`Imported ${imported.name}`);
                }
            } catch {
                notify("Invalid JSON file");
            }
        };
        reader.readAsText(file);
        e.target.value = "";
    };

    const handleStartPresent = useCallback(() => {
        if (frames.length === 0) return;
        setSelectedIds(new Set());
        setDrawerOpen(false);
        setPresentIndex(0);
        focusFrame(frames[0]);
    }, [frames, focusFrame]);

    const goPresentSlide = useCallback(
        (idx: number) => {
            const clamped = clamp(idx, 0, frames.length - 1);
            setPresentIndex(clamped);
            focusFrame(frames[clamped]);
        },
        [frames, focusFrame],
    );

    const handleAddFrame = useCallback(() => {
        const cx = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
        const cy = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
        const f: CanvasElement = {
            id: createId(),
            type: "frame",
            x: cx - 320,
            y: cy - 200,
            width: 640,
            height: 400,
            rotation: 0,
            seed: createSeed(),
            strokeColor: prefs.theme === "dark" ? "rgba(255,255,255,0.28)" : "rgba(15,23,42,0.25)",
            fillColor: "transparent",
            fillStyle: "none",
            strokeWidth: 1.5,
            strokeStyle: "dashed",
            roughness: 0,
            opacity: 100,
            cornerRadius: 12,
            text: `${t("frame")} ${frames.length + 1}`,
        };
        updateElements([...elements, f], true);
        setSelectedIds(new Set([f.id]));
        focusFrame(f);
    }, [elements, frames.length, viewport, prefs.theme, updateElements, focusFrame, t]);

    // Global keyboard shortcuts & clipboard paste
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const tag = document.activeElement?.tagName;
            const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

            if (presentIndex !== null) {
                if (e.key === "Escape") setPresentIndex(null);
                if (e.key === "ArrowRight" || e.key === " ") goPresentSlide(presentIndex + 1);
                if (e.key === "ArrowLeft") goPresentSlide(presentIndex - 1);
                return;
            }

            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setCommandOpen((o) => !o);
                return;
            }

            if (isInput) return;

            const mod = e.metaKey || e.ctrlKey;

            if (mod && e.key.toLowerCase() === "z") {
                e.preventDefault();
                if (e.shiftKey) handleRedo();
                else handleUndo();
                return;
            }
            if (mod && e.key.toLowerCase() === "y") {
                e.preventDefault();
                handleRedo();
                return;
            }
            if (mod && e.key.toLowerCase() === "d") {
                e.preventDefault();
                handleDuplicate();
                return;
            }
            if (mod && e.key.toLowerCase() === "a") {
                e.preventDefault();
                setSelectedIds(new Set(elements.filter((el) => !el.hidden).map((el) => el.id)));
                return;
            }
            if (mod && e.key.toLowerCase() === "g") {
                e.preventDefault();
                handleToggleGroup();
                return;
            }
            if (mod && e.key.toLowerCase() === "c" && selectedIds.size > 0) {
                clipboardRef.current = elements.filter((el) => selectedIds.has(el.id));
                notify(t("copiedSelection"));
                return;
            }
            if (mod && e.key.toLowerCase() === "v" && clipboardRef.current.length > 0) {
                const clones = clipboardRef.current.map((el) => ({
                    ...el,
                    id: createId(),
                    x: el.x + 28,
                    y: el.y + 28,
                    seed: createSeed(),
                }));
                updateElements([...elements, ...clones], true);
                setSelectedIds(new Set(clones.map((c) => c.id)));
                return;
            }

            if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                handleDelete();
                return;
            }
            if (e.key === "Escape") {
                setSelectedIds(new Set());
                setActiveTool("select");
                setCommandOpen(false);
                setExportOpen(false);
                setTemplatesOpen(false);
                setShortcutsOpen(false);
                setSettingsOpen(false);
                setLegalOpen(false);
                setWorkspacesOpen(false);
                if (prefs.ui.focusMode) handleChangeUI({ focusMode: false });
                return;
            }

            if (selectedIds.size > 0 && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
                e.preventDefault();
                const step = e.shiftKey ? 10 : 1;
                const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
                const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
                const moved = elements.map((el) => (selectedIds.has(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el));
                updateElements(updateBoundConnectors(moved, selectedIds), true);
                return;
            }

            if (e.shiftKey && e.key === "!") {
                fitToContent();
                return;
            }

            if (e.key === "?") {
                setShortcutsOpen((o) => !o);
                return;
            }

            if (mod) return;

            switch (e.key.toLowerCase()) {
                case "v":
                    setActiveTool("select");
                    break;
                case "h":
                    setActiveTool("hand");
                    break;
                case "r":
                    setActiveTool("rectangle");
                    break;
                case "o":
                    setActiveTool("ellipse");
                    break;
                case "d":
                    setActiveTool("diamond");
                    break;
                case "n":
                    setActiveTool("sticky");
                    break;
                case "a":
                    setActiveTool("arrow");
                    break;
                case "l":
                    setActiveTool("line");
                    break;
                case "p":
                    setActiveTool("draw");
                    break;
                case "t":
                    setActiveTool("text");
                    break;
                case "f":
                    setActiveTool("frame");
                    break;
                case "k":
                    setActiveTool("laser");
                    break;
                case "e":
                    setActiveTool("eraser");
                    break;
                case "g":
                    setPrefs((p) => ({ ...p, snapToGrid: !p.snapToGrid }));
                    break;
                case "z":
                    if (e.shiftKey) handleChangeUI({ focusMode: !prefs.ui.focusMode });
                    break;
            }
        };

        const onPaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.startsWith("image/")) {
                    const file = items[i].getAsFile();
                    if (file) {
                        e.preventDefault();
                        placeImageFile(file);
                        return;
                    }
                }
            }
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("paste", onPaste);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("paste", onPaste);
        };
    }, [
        presentIndex,
        goPresentSlide,
        handleUndo,
        handleRedo,
        handleDuplicate,
        handleDelete,
        handleToggleGroup,
        fitToContent,
        elements,
        selectedIds,
        updateElements,
        placeImageFile,
        prefs.ui.focusMode,
        handleChangeUI,
        notify,
        t,
    ]);

    const commandItems = useMemo<CommandItem[]>(() => {
        const base: CommandItem[] = [
            { id: "ws-hub", label: t("workspacesAndProjects"), group: t("workspaces"), action: () => setWorkspacesOpen(true) },
            { id: "settings", label: t("settingsTitle"), group: t("settings"), action: () => setSettingsOpen(true) },
            { id: "focus", label: t("focusMode"), group: t("settings"), shortcut: "Shift+Z", action: () => handleChangeUI({ focusMode: !prefs.ui.focusMode }) },
            {
                id: "lang-ar",
                label: "العربية (Arabic RTL)",
                group: t("languageLabel"),
                action: () => handleChangePrefs({ language: "ar", uiFont: "ibm-arabic", defaultCanvasFont: "cairo", direction: "auto" }),
            },
            {
                id: "lang-en",
                label: "English (LTR)",
                group: t("languageLabel"),
                action: () => handleChangePrefs({ language: "en", uiFont: "dm-sans", defaultCanvasFont: "sans", direction: "auto" }),
            },
            { id: "new-board", label: t("newBoard"), group: t("boards"), action: () => handleCreateBoard() },
            { id: "templates", label: t("browseTemplates"), group: t("templates"), action: () => setTemplatesOpen(true) },
            { id: "export", label: t("exportFormats"), group: t("export"), action: () => setExportOpen(true) },
            { id: "present", label: t("present"), group: t("frames"), action: handleStartPresent },
            { id: "shortcuts", label: t("shortcuts"), group: "Help", shortcut: "?", action: () => setShortcutsOpen(true) },
        ];
        for (const tm of THEMES) {
            base.push({
                id: `theme-${tm.id}`,
                label: `${t("themeLabel")}: ${t(`theme_${tm.id}` as TranslationKey)}`,
                group: t("themeLabel"),
                action: () => handleSelectTheme(tm.id),
            });
        }
        for (const tpl of TEMPLATES.filter((item) => item.id !== "blank")) {
            base.push({
                id: `tpl-${tpl.id}`,
                label: tpl.name,
                group: t("templates"),
                action: () => handleCreateBoard(tpl),
            });
        }
        return base;
    }, [t, prefs.ui.focusMode, handleChangeUI, handleChangePrefs, handleCreateBoard, handleStartPresent, handleSelectTheme]);

    const showChrome = presentIndex === null && !prefs.ui.focusMode;

    return (
        <div className="relative h-screen w-screen overflow-hidden" style={{ backgroundColor: "var(--canvas-bg)" }}>
            {/* Infinite Canvas */}
            <CanvasView
                elements={elements}
                selectedIds={selectedIds}
                activeTool={activeTool}
                defaults={defaults}
                viewport={viewport}
                prefs={prefs}
                isPresenting={presentIndex !== null}
                onViewportChange={setViewport}
                onSelect={setSelectedIds}
                onElementsChange={updateElements}
                onCommitHistory={commitHistory}
                onToolChange={setActiveTool}
                onImageDrop={(file, pos) => placeImageFile(file, pos)}
            />

            {/* Quiet Empty Board Prompt */}
            {elements.length === 0 && presentIndex === null && (
                <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center p-6">
                    <div className="pointer-events-auto flex flex-col items-center text-center">
                        <h1 className="font-display mb-1.5 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">{t("emptyTitle")}</h1>
                        <p className="mb-5 max-w-xs text-sm text-zinc-500 dark:text-zinc-400">{t("emptyDesc")}</p>
                        <button onClick={() => setTemplatesOpen(true)} className="btn-accent flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm">
                            <LayoutTemplate className="h-4 w-4" />
                            {t("browseTemplates")}
                        </button>
                    </div>
                </div>
            )}

            {/* Minimal Focus Mode Exit Chip */}
            {prefs.ui.focusMode && presentIndex === null && (
                <button
                    onClick={() => handleChangeUI({ focusMode: false })}
                    className="fixed end-4 top-4 z-40 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-700 studio-dock hover:opacity-100 opacity-75 transition-opacity dark:text-zinc-200"
                >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{t("exitFocusMode")}</span>
                </button>
            )}

            {showChrome ? (
                <>
                    <TopBar
                        workspaceName={activeWorkspace.name}
                        boardName={activeBoard.name}
                        canUndo={historyPast.length > 0}
                        canRedo={historyFuture.length > 0}
                        prefs={prefs}
                        drawerOpen={drawerOpen}
                        hasFrames={frames.length > 0}
                        t={t}
                        onRenameBoard={(name) => setBoards((prev) => prev.map((b) => (b.id === activeBoardId ? { ...b, name, updatedAt: Date.now() } : b)))}
                        onUndo={handleUndo}
                        onRedo={handleRedo}
                        onToggleDrawer={() => setDrawerOpen((o) => !o)}
                        onOpenSettings={() => setSettingsOpen(true)}
                        onOpenWorkspaces={() => setWorkspacesOpen(true)}
                        onOpenExport={() => setExportOpen(true)}
                        onOpenTemplates={() => setTemplatesOpen(true)}
                        onOpenShortcuts={() => setShortcutsOpen(true)}
                        onOpenCommand={() => setCommandOpen(true)}
                        onStartPresent={handleStartPresent}
                        onImportJson={() => jsonInputRef.current?.click()}
                        onClearBoard={() => {
                            if (elements.length === 0) return;
                            updateElements([], true);
                            setSelectedIds(new Set());
                            notify(t("canvasCleared"));
                        }}
                        onToggleFocus={() => handleChangeUI({ focusMode: true })}
                    />

                    <SelectionBar
                        selectedElements={selectedElements}
                        theme={prefs.theme}
                        t={t}
                        onUpdateSelected={handleUpdateSelected}
                        onAlign={handleAlign}
                        onReorder={handleReorder}
                        onDuplicate={handleDuplicate}
                        onDelete={handleDelete}
                        onToggleLock={handleToggleLock}
                        onToggleGroup={handleToggleGroup}
                    />

                    <ToolDock
                        activeTool={activeTool}
                        keepToolActive={prefs.keepToolActive}
                        compactDock={prefs.ui.compactDock}
                        dockPosition={prefs.dockPosition}
                        density={prefs.density}
                        t={t}
                        onToolChange={setActiveTool}
                        onToggleKeepTool={() => setPrefs((p) => ({ ...p, keepToolActive: !p.keepToolActive }))}
                        onInsertImage={() => imageInputRef.current?.click()}
                    />

                    <Minimap
                        elements={elements}
                        viewport={viewport}
                        theme={prefs.theme}
                        showMinimap={prefs.showMinimap && !drawerOpen}
                        showZoomControls={prefs.ui.showZoomControls}
                        onViewportChange={setViewport}
                        onZoomStep={handleZoomStep}
                        onResetZoom={handleResetZoom}
                        onFitToContent={fitToContent}
                    />

                    <StudioDrawer
                        open={drawerOpen}
                        workspaces={workspaces}
                        projects={projects}
                        boards={boards}
                        activeWorkspaceId={activeWorkspaceId}
                        activeBoard={activeBoard}
                        selectedIds={selectedIds}
                        t={t}
                        onClose={() => setDrawerOpen(false)}
                        onSwitchWorkspace={handleSwitchWorkspace}
                        onSwitchBoard={handleSwitchBoard}
                        onCreateBoard={() => handleCreateBoard()}
                        onDuplicateBoard={handleDuplicateBoard}
                        onDeleteBoard={handleDeleteBoard}
                        onOpenWorkspaces={() => {
                            setDrawerOpen(false);
                            setWorkspacesOpen(true);
                        }}
                        onSelectElement={(id, focus) => {
                            setSelectedIds(new Set([id]));
                            if (focus) {
                                const el = elements.find((e) => e.id === id);
                                if (el) {
                                    const b = getElementBounds(el);
                                    setViewport((vp) => ({
                                        ...vp,
                                        x: window.innerWidth / 2 - b.cx * vp.zoom,
                                        y: window.innerHeight / 2 - b.cy * vp.zoom,
                                    }));
                                }
                            }
                        }}
                        onToggleVisibility={(id) =>
                            updateElements(
                                elements.map((e) => (e.id === id ? { ...e, hidden: !e.hidden } : e)),
                                true,
                            )
                        }
                        onToggleLock={(id) =>
                            updateElements(
                                elements.map((e) => (e.id === id ? { ...e, locked: !e.locked } : e)),
                                true,
                            )
                        }
                        onMoveLayer={(id, dir) => {
                            const idx = elements.findIndex((e) => e.id === id);
                            if (idx === -1) return;
                            const target = dir === "up" ? idx + 1 : idx - 1;
                            if (target < 0 || target >= elements.length) return;
                            const next = [...elements];
                            const [moved] = next.splice(idx, 1);
                            next.splice(target, 0, moved);
                            updateElements(next, true);
                        }}
                        onDeleteElement={(id) => {
                            updateElements(
                                elements.filter((e) => e.id !== id),
                                true,
                            );
                            setSelectedIds((prev) => {
                                const n = new Set(prev);
                                n.delete(id);
                                return n;
                            });
                        }}
                        onFocusFrame={focusFrame}
                        onStartPresent={handleStartPresent}
                        onAddFrame={handleAddFrame}
                    />
                </>
            ) : presentIndex !== null ? (
                <PresentOverlay
                    frames={frames}
                    currentIndex={presentIndex}
                    t={t}
                    onPrev={() => goPresentSlide(presentIndex - 1)}
                    onNext={() => goPresentSlide(presentIndex + 1)}
                    onExit={() => setPresentIndex(null)}
                />
            ) : null}

            {/* Studio Modals */}
            <SettingsModal
                open={settingsOpen}
                prefs={prefs}
                t={t}
                onClose={() => setSettingsOpen(false)}
                onChangePrefs={handleChangePrefs}
                onChangeUI={handleChangeUI}
                onSelectTheme={handleSelectTheme}
                onResetDefaults={handleResetDefaults}
                onOpenLegal={() => setLegalOpen(true)}
            />
            <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
            <WorkspacesModal
                open={workspacesOpen}
                workspaces={workspaces}
                projects={projects}
                boards={boards}
                activeWorkspaceId={activeWorkspaceId}
                activeBoardId={activeBoardId}
                t={t}
                onClose={() => setWorkspacesOpen(false)}
                onSelectWorkspace={handleSwitchWorkspace}
                onCreateWorkspace={handleCreateWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
                onCreateProject={handleCreateProject}
                onDeleteProject={handleDeleteProject}
                onOpenBoard={handleSwitchBoard}
                onCreateBoard={(wsId, projId) => handleCreateBoard(wsId, projId)}
                onDuplicateBoard={handleDuplicateBoard}
                onDeleteBoard={handleDeleteBoard}
                onMoveBoard={handleMoveBoard}
                onOpenTemplates={() => setTemplatesOpen(true)}
            />
            <ExportModal
                open={exportOpen}
                board={activeBoard}
                selectedElements={selectedElements}
                defaultTheme={prefs.theme}
                t={t}
                onClose={() => setExportOpen(false)}
                onNotify={notify}
            />
            <TemplatesModal
                open={templatesOpen}
                title={t("templatesTitle")}
                description={t("templatesDesc")}
                onClose={() => setTemplatesOpen(false)}
                onSelectTemplate={(tpl) => handleCreateBoard(tpl)}
            />
            <CommandPalette open={commandOpen} items={commandItems} placeholder={t("commandPlaceholder")} emptyText={t("noCommands")} onClose={() => setCommandOpen(false)} />
            <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

            {/* Transient toast */}
            {toast && (
                <div className="pointer-events-none fixed start-1/2 top-16 z-50 -translate-x-1/2 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg rtl:translate-x-1/2 dark:bg-zinc-100 dark:text-zinc-900">
                    {toast}
                </div>
            )}

            {/* Hidden inputs */}
            <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) placeImageFile(f);
                    e.target.value = "";
                }}
            />
            <input ref={jsonInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportJson} />
        </div>
    );
}
