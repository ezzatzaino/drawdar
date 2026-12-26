export type ElementType =
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'triangle'
  | 'hexagon'
  | 'cylinder'
  | 'cloud'
  | 'star'
  | 'callout'
  | 'sticky'
  | 'frame'
  | 'text'
  | 'arrow'
  | 'line'
  | 'draw'
  | 'highlighter'
  | 'image';

export type ShapeElementType =
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'triangle'
  | 'hexagon'
  | 'cylinder'
  | 'cloud'
  | 'star'
  | 'callout';

export type ToolType =
  | 'select'
  | 'hand'
  | ShapeElementType
  | 'sticky'
  | 'frame'
  | 'text'
  | 'arrow'
  | 'line'
  | 'draw'
  | 'highlighter'
  | 'image'
  | 'laser'
  | 'eraser';

export type FillStyle = 'none' | 'solid' | 'hachure' | 'cross-hatch' | 'dots';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type ArrowRouting = 'straight' | 'curved' | 'elbow';
export type ArrowHead = 'none' | 'arrow' | 'triangle' | 'dot';

export type FontFamily =
  | 'hand'
  | 'sans'
  | 'serif'
  | 'mono'
  | 'cairo'
  | 'ibm-arabic'
  | 'tajawal'
  | 'amiri'
  | 'reem-kufi'
  | 'readex';

export type UIFontFamily =
  | 'dm-sans'
  | 'cairo'
  | 'ibm-arabic'
  | 'tajawal'
  | 'readex'
  | 'bricolage'
  | 'system';

export type TextAlign = 'left' | 'center' | 'right';
export type BgPattern = 'dots' | 'grid' | 'lines' | 'blank';
export type AnchorSide = 'top' | 'right' | 'bottom' | 'left' | 'center';
export type ThemeMode = 'light' | 'dark';
export type ThemeId = 'paper' | 'blueprint' | 'sand' | 'slate' | 'midnight' | 'forest';
export type AccentId = 'cobalt' | 'teal' | 'emerald' | 'amber' | 'rose' | 'violet';
export type DockPosition = 'bottom' | 'left' | 'right';
export type DensityMode = 'comfortable' | 'compact';
export type LanguageCode = 'en' | 'ar' | 'fr' | 'es' | 'de' | 'tr' | 'ja' | 'zh';
export type DirectionMode = 'auto' | 'ltr' | 'rtl';

export interface Point {
  x: number;
  y: number;
}

export interface Binding {
  elementId: string;
  anchor: AnchorSide;
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  seed: number;
  // Style
  strokeColor: string;
  fillColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  opacity: number;
  cornerRadius: number;
  // Text
  text?: string;
  fontSize?: number;
  fontFamily?: FontFamily;
  textAlign?: TextAlign;
  textColor?: string;
  textDir?: DirectionMode;
  // Connectors & freehand
  points?: Point[];
  startBinding?: Binding | null;
  endBinding?: Binding | null;
  routing?: ArrowRouting;
  startHead?: ArrowHead;
  endHead?: ArrowHead;
  // Media
  imageData?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  // Meta
  name?: string;
  groupId?: string | null;
  locked?: boolean;
  hidden?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: number;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  color: string;
  createdAt: number;
}

export interface Board {
  id: string;
  workspaceId: string;
  projectId?: string | null;
  name: string;
  elements: CanvasElement[];
  updatedAt: number;
  bgPattern?: BgPattern;
  backgroundColor?: string;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
  start: number;
  end: number;
}

export interface LaserPoint {
  x: number;
  y: number;
  time: number;
}

export interface ToolDefaults {
  strokeColor: string;
  fillColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  opacity: number;
  cornerRadius: number;
  fontSize: number;
  fontFamily: FontFamily;
  textAlign: TextAlign;
  routing: ArrowRouting;
  endHead: ArrowHead;
  stickyColor: string;
}

export interface UIVisibility {
  showUndoRedo: boolean;
  showZoomControls: boolean;
  showMinimap: boolean;
  showCommandButton: boolean;
  showPresentButton: boolean;
  showDimensions: boolean;
  compactDock: boolean;
  focusMode: boolean;
}

export interface Preferences {
  theme: ThemeMode; // derived dark/light polarity
  themeId: ThemeId;
  accentId: AccentId;
  bgPattern: BgPattern;
  snapToGrid: boolean;
  gridSize: number;
  showMinimap: boolean;
  smartGuides: boolean;
  keepToolActive: boolean;
  dockPosition: DockPosition;
  density: DensityMode;
  language: LanguageCode;
  direction: DirectionMode;
  uiFont: UIFontFamily;
  defaultCanvasFont: FontFamily;
  canvasTextDir: DirectionMode;
  ui: UIVisibility;
}

export type AlignmentType =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'distribute-h'
  | 'distribute-v';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface ThemeDefinition {
  id: ThemeId;
  mode: ThemeMode;
  canvasBg: string;
  surfaceBg: string;
  gridDot: string;
  gridLine: string;
  defaultInk: string;
  accentPreview: string;
}

export const THEMES: ThemeDefinition[] = [
  { id: 'paper', mode: 'light', canvasBg: '#F6F6F3', surfaceBg: '#FFFFFF', gridDot: 'rgba(15,23,42,0.13)', gridLine: 'rgba(15,23,42,0.06)', defaultInk: '#18181B', accentPreview: '#2563EB' },
  { id: 'blueprint', mode: 'light', canvasBg: '#EEF4FA', surfaceBg: '#FFFFFF', gridDot: 'rgba(29,78,216,0.18)', gridLine: 'rgba(29,78,216,0.09)', defaultInk: '#0F2342', accentPreview: '#1D4ED8' },
  { id: 'sand', mode: 'light', canvasBg: '#F4EFE6', surfaceBg: '#FDFBF7', gridDot: 'rgba(92,69,44,0.16)', gridLine: 'rgba(92,69,44,0.075)', defaultInk: '#2D241C', accentPreview: '#D97706' },
  { id: 'slate', mode: 'dark', canvasBg: '#111215', surfaceBg: '#1B1D22', gridDot: 'rgba(255,255,255,0.11)', gridLine: 'rgba(255,255,255,0.055)', defaultInk: '#F4F4F5', accentPreview: '#3B82F6' },
  { id: 'midnight', mode: 'dark', canvasBg: '#0C111D', surfaceBg: '#141B2D', gridDot: 'rgba(148,163,184,0.16)', gridLine: 'rgba(148,163,184,0.07)', defaultInk: '#F1F5F9', accentPreview: '#38BDF8' },
  { id: 'forest', mode: 'dark', canvasBg: '#0F1714', surfaceBg: '#16221E', gridDot: 'rgba(167,243,208,0.14)', gridLine: 'rgba(167,243,208,0.06)', defaultInk: '#ECFDF5', accentPreview: '#10B981' },
];

export const ACCENTS: { id: AccentId; hex: string; label: string }[] = [
  { id: 'cobalt', hex: '#2563EB', label: 'Cobalt' },
  { id: 'teal', hex: '#0D9488', label: 'Teal' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'amber', hex: '#D97706', label: 'Amber' },
  { id: 'rose', hex: '#E11D48', label: 'Rose' },
  { id: 'violet', hex: '#7C3AED', label: 'Violet' },
];

export const WORKSPACE_COLORS = [
  '#2563EB',
  '#0D9488',
  '#16A34A',
  '#D97706',
  '#E11D48',
  '#7C3AED',
  '#475569',
];

export const STROKE_PALETTE_LIGHT = [
  '#18181B',
  '#475569',
  '#2563EB',
  '#0D9488',
  '#16A34A',
  '#D97706',
  '#DC2626',
  '#7C3AED',
];

export const STROKE_PALETTE_DARK = [
  '#F4F4F5',
  '#94A3B8',
  '#60A5FA',
  '#2DD4BF',
  '#4ADE80',
  '#FBBF24',
  '#F87171',
  '#A78BFA',
];

export const FILL_PALETTE = [
  'transparent',
  '#FFFFFF',
  '#F1F5F9',
  '#DBEAFE',
  '#CCFBF1',
  '#DCFCE7',
  '#FEF3C7',
  '#FEE2E2',
  '#EDE9FE',
];

export const STICKY_COLORS = [
  { bg: '#FEF08A', text: '#422006', label: 'Butter' },
  { bg: '#FED7AA', text: '#431407', label: 'Apricot' },
  { bg: '#FECDD3', text: '#4C0519', label: 'Rose' },
  { bg: '#BFDBFE', text: '#172554', label: 'Sky' },
  { bg: '#BBF7D0', text: '#052E16', label: 'Mint' },
  { bg: '#E9D5FF', text: '#3B0764', label: 'Lavender' },
];
