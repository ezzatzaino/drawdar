import type { Board, Preferences, Project, Workspace } from "../types";
import { createId } from "./geometry";
import { createArchitectureElements, createKanbanElements } from "./templates";

const WORKSPACES_KEY = "drawdar_workspaces_v2";
const PROJECTS_KEY = "drawdar_projects_v2";
const BOARDS_KEY = "drawdar_boards_v1";
const ACTIVE_WS_KEY = "drawdar_active_ws_v2";
const ACTIVE_BOARD_KEY = "drawdar_active_board_v1";
const PREFS_KEY = "drawdar_prefs_v2";

export const DEFAULT_PREFS: Preferences = {
    theme: "light",
    themeId: "paper",
    accentId: "cobalt",
    bgPattern: "dots",
    snapToGrid: false,
    gridSize: 24,
    showMinimap: true,
    smartGuides: true,
    keepToolActive: false,
    dockPosition: "bottom",
    density: "comfortable",
    language: "en",
    direction: "auto",
    uiFont: "dm-sans",
    defaultCanvasFont: "sans",
    canvasTextDir: "auto",
    ui: {
        showUndoRedo: true,
        showZoomControls: true,
        showMinimap: true,
        showCommandButton: false,
        showPresentButton: true,
        showDimensions: true,
        compactDock: true,
        focusMode: false,
    },
};

export interface StudioData {
    workspaces: Workspace[];
    projects: Project[];
    boards: Board[];
    activeWorkspaceId: string;
    activeBoardId: string;
}

export function createDefaultStudioData(): StudioData {
    const wsPersonal: Workspace = {
        id: "ws_personal",
        name: "Personal Studio",
        description: "Sketches, notes, and product architecture",
        color: "#2563EB",
        createdAt: Date.now(),
    };
    const projCore: Project = {
        id: "proj_core",
        workspaceId: wsPersonal.id,
        name: "Product Design",
        color: "#0D9488",
        createdAt: Date.now(),
    };
    const projPlanning: Project = {
        id: "proj_planning",
        workspaceId: wsPersonal.id,
        name: "Sprint Planning",
        color: "#D97706",
        createdAt: Date.now(),
    };
    const b1: Board = {
        id: createId(),
        workspaceId: wsPersonal.id,
        projectId: projCore.id,
        name: "System Architecture",
        elements: createArchitectureElements(),
        updatedAt: Date.now(),
        bgPattern: "dots",
    };
    const b2: Board = {
        id: createId(),
        workspaceId: wsPersonal.id,
        projectId: projPlanning.id,
        name: "Q1 Sprint Board",
        elements: createKanbanElements(),
        updatedAt: Date.now() - 3600 * 1000,
        bgPattern: "dots",
    };
    return {
        workspaces: [wsPersonal],
        projects: [projCore, projPlanning],
        boards: [b1, b2],
        activeWorkspaceId: wsPersonal.id,
        activeBoardId: b1.id,
    };
}

export function loadStudioData(): StudioData {
    try {
        const rawWs = localStorage.getItem(WORKSPACES_KEY);
        const rawProj = localStorage.getItem(PROJECTS_KEY);
        const rawBoards = localStorage.getItem(BOARDS_KEY);

        if (!rawBoards) return createDefaultStudioData();
        const parsedBoards = JSON.parse(rawBoards);
        if (!Array.isArray(parsedBoards) || parsedBoards.length === 0) {
            return createDefaultStudioData();
        }

        let workspaces: Workspace[] = rawWs ? JSON.parse(rawWs) : [];
        if (!Array.isArray(workspaces) || workspaces.length === 0) {
            workspaces = [
                {
                    id: "ws_personal",
                    name: "Personal Studio",
                    color: "#2563EB",
                    createdAt: Date.now(),
                },
            ];
        }

        let projects: Project[] = rawProj ? JSON.parse(rawProj) : [];
        if (!Array.isArray(projects)) projects = [];

        const fallbackWsId = workspaces[0].id;
        const boards: Board[] = parsedBoards.map((b: Partial<Board>) => ({
            id: b.id || createId(),
            name: b.name || "Untitled Board",
            elements: Array.isArray(b.elements) ? b.elements : [],
            updatedAt: b.updatedAt || Date.now(),
            bgPattern: b.bgPattern,
            workspaceId: b.workspaceId && workspaces.some((w) => w.id === b.workspaceId) ? b.workspaceId : fallbackWsId,
            projectId: b.projectId ?? null,
        }));

        const storedBoardId = localStorage.getItem(ACTIVE_BOARD_KEY);
        const activeBoard = boards.find((b) => b.id === storedBoardId) || boards[0];
        const storedWsId = localStorage.getItem(ACTIVE_WS_KEY);
        const activeWorkspaceId = storedWsId && workspaces.some((w) => w.id === storedWsId) ? storedWsId : activeBoard.workspaceId;

        return {
            workspaces,
            projects,
            boards,
            activeWorkspaceId,
            activeBoardId: activeBoard.id,
        };
    } catch {
        return createDefaultStudioData();
    }
}

export function saveWorkspaces(workspaces: Workspace[]) {
    try {
        localStorage.setItem(WORKSPACES_KEY, JSON.stringify(workspaces));
    } catch {
        // ignore
    }
}

export function saveProjects(projects: Project[]) {
    try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    } catch {
        // ignore
    }
}

export function saveBoards(boards: Board[]) {
    try {
        localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
    } catch {
        // ignore
    }
}

export function saveActiveIds(workspaceId: string, boardId: string) {
    try {
        localStorage.setItem(ACTIVE_WS_KEY, workspaceId);
        localStorage.setItem(ACTIVE_BOARD_KEY, boardId);
    } catch {
        // ignore
    }
}

export function loadPrefs(): Preferences {
    try {
        const raw = localStorage.getItem(PREFS_KEY);
        if (!raw) return DEFAULT_PREFS;
        const parsed = JSON.parse(raw);
        return {
            ...DEFAULT_PREFS,
            ...parsed,
            ui: {
                ...DEFAULT_PREFS.ui,
                ...(parsed.ui || {}),
            },
        };
    } catch {
        return DEFAULT_PREFS;
    }
}

export function savePrefs(prefs: Preferences) {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
        // ignore
    }
}
