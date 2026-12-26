import type { AnchorSide, ArrowRouting, Board, CanvasElement } from '../types';
import { createId, createSeed, getAnchorPoint, updateBoundConnectors } from './geometry';

function makeEl(partial: Partial<CanvasElement> & Pick<CanvasElement, 'type' | 'x' | 'y' | 'width' | 'height'>): CanvasElement {
  return {
    id: partial.id || createId(),
    rotation: 0,
    seed: createSeed(),
    strokeColor: '#18181B',
    fillColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 0,
    opacity: 100,
    cornerRadius: 10,
    fontSize: 15,
    fontFamily: 'sans',
    textAlign: 'center',
    ...partial,
  };
}

function connect(
  from: CanvasElement,
  fromAnchor: AnchorSide,
  to: CanvasElement,
  toAnchor: AnchorSide,
  opts?: { routing?: ArrowRouting; text?: string; color?: string; strokeStyle?: CanvasElement['strokeStyle'] }
): CanvasElement {
  const s = getAnchorPoint(from, fromAnchor);
  const e = getAnchorPoint(to, toAnchor);
  return makeEl({
    type: 'arrow',
    x: s.x,
    y: s.y,
    width: e.x - s.x,
    height: e.y - s.y,
    points: [
      { x: 0, y: 0 },
      { x: e.x - s.x, y: e.y - s.y },
    ],
    startBinding: { elementId: from.id, anchor: fromAnchor },
    endBinding: { elementId: to.id, anchor: toAnchor },
    routing: opts?.routing || 'curved',
    endHead: 'triangle',
    strokeColor: opts?.color || '#475569',
    strokeWidth: 2,
    strokeStyle: opts?.strokeStyle || 'solid',
    text: opts?.text,
    fontSize: 12,
    fontFamily: 'sans',
  });
}

export interface TemplateMeta {
  id: string;
  name: string;
  description: string;
  category: string;
  createElements: () => CanvasElement[];
}

export function createArchitectureElements(): CanvasElement[] {
  const frame = makeEl({
    id: 'arch_frame',
    type: 'frame',
    x: -440,
    y: -260,
    width: 880,
    height: 490,
    text: '01. Cloud Architecture Overview',
    strokeColor: 'rgba(15,23,42,0.2)',
    strokeStyle: 'dashed',
    cornerRadius: 14,
  });

  const client = makeEl({
    id: 'arch_client',
    type: 'rectangle',
    x: -390,
    y: -70,
    width: 150,
    height: 76,
    fillColor: '#DBEAFE',
    strokeColor: '#2563EB',
    text: 'Web & Mobile\nClients',
    textColor: '#1E3A8A',
    fontSize: 15,
    cornerRadius: 12,
  });

  const gateway = makeEl({
    id: 'arch_gw',
    type: 'hexagon',
    x: -170,
    y: -76,
    width: 156,
    height: 88,
    fillColor: '#FEF3C7',
    strokeColor: '#D97706',
    text: 'API Gateway\n& Auth',
    textColor: '#78350F',
    fontSize: 14,
  });

  const core = makeEl({
    id: 'arch_core',
    type: 'rectangle',
    x: 60,
    y: -170,
    width: 170,
    height: 76,
    fillColor: '#DCFCE7',
    strokeColor: '#16A34A',
    text: 'Core Service\nWorkers',
    textColor: '#14532D',
    cornerRadius: 12,
  });

  const realtime = makeEl({
    id: 'arch_rt',
    type: 'rectangle',
    x: 60,
    y: 12,
    width: 170,
    height: 76,
    fillColor: '#EDE9FE',
    strokeColor: '#7C3AED',
    text: 'Realtime Sync\nHub',
    textColor: '#4C1D95',
    cornerRadius: 12,
  });

  const db = makeEl({
    id: 'arch_db',
    type: 'cylinder',
    x: 292,
    y: -176,
    width: 112,
    height: 100,
    fillColor: '#CCFBF1',
    strokeColor: '#0D9488',
    text: 'Primary\nDatabase',
    textColor: '#134E4A',
    fontSize: 13,
  });

  const cache = makeEl({
    id: 'arch_cache',
    type: 'ellipse',
    x: 292,
    y: 8,
    width: 112,
    height: 84,
    fillColor: '#FEE2E2',
    strokeColor: '#DC2626',
    text: 'Redis\nCache',
    textColor: '#7F1D1D',
    fontSize: 13,
  });

  const note = makeEl({
    id: 'arch_note',
    type: 'sticky',
    x: -386,
    y: 78,
    width: 210,
    height: 118,
    fillColor: '#FEF08A',
    text: 'Try dragging any box!\nConnected arrows follow\nautomatically.',
    textColor: '#422006',
    fontFamily: 'hand',
    fontSize: 17,
  });

  const title = makeEl({
    id: 'arch_title',
    type: 'text',
    x: -390,
    y: -214,
    width: 420,
    height: 44,
    text: 'Production Request Flow',
    fontSize: 28,
    fontFamily: 'hand',
    textAlign: 'left',
    strokeColor: '#18181B',
  });

  const arrows = [
    connect(client, 'right', gateway, 'left', { routing: 'straight', text: 'HTTPS', color: '#2563EB' }),
    connect(gateway, 'right', core, 'left', { routing: 'elbow', text: 'REST', color: '#16A34A' }),
    connect(gateway, 'right', realtime, 'left', { routing: 'elbow', text: 'WS', color: '#7C3AED' }),
    connect(core, 'right', db, 'left', { routing: 'straight', color: '#0D9488' }),
    connect(realtime, 'right', cache, 'left', { routing: 'straight', color: '#DC2626' }),
    connect(core, 'bottom', realtime, 'top', { routing: 'straight', text: 'Events', strokeStyle: 'dashed', color: '#64748B' }),
  ];

  return updateBoundConnectors([frame, title, client, gateway, core, realtime, db, cache, note, ...arrows], new Set());
}

export function createFlowchartElements(): CanvasElement[] {
  const frame = makeEl({
    type: 'frame',
    x: -340,
    y: -270,
    width: 680,
    height: 540,
    text: '01. Checkout Flowchart',
    strokeColor: 'rgba(15,23,42,0.2)',
    strokeStyle: 'dashed',
  });

  const start = makeEl({
    type: 'ellipse',
    x: -90,
    y: -220,
    width: 180,
    height: 60,
    fillColor: '#DCFCE7',
    strokeColor: '#16A34A',
    text: 'Cart Ready',
    textColor: '#14532D',
  });

  const review = makeEl({
    type: 'rectangle',
    x: -100,
    y: -115,
    width: 200,
    height: 64,
    fillColor: '#DBEAFE',
    strokeColor: '#2563EB',
    text: 'Validate Address\n& Payment',
    textColor: '#1E3A8A',
  });

  const decision = makeEl({
    type: 'diamond',
    x: -95,
    y: -10,
    width: 190,
    height: 112,
    fillColor: '#FEF3C7',
    strokeColor: '#D97706',
    text: 'Payment\nApproved?',
    textColor: '#78350F',
    fontSize: 14,
  });

  const retry = makeEl({
    type: 'rectangle',
    x: 150,
    y: 14,
    width: 150,
    height: 64,
    fillColor: '#FEE2E2',
    strokeColor: '#DC2626',
    text: 'Show Retry\nPrompt',
    textColor: '#7F1D1D',
  });

  const confirm = makeEl({
    type: 'rectangle',
    x: -100,
    y: 158,
    width: 200,
    height: 68,
    fillColor: '#CCFBF1',
    strokeColor: '#0D9488',
    text: 'Send Receipt &\nDispatch Order',
    textColor: '#134E4A',
  });

  const arrows = [
    connect(start, 'bottom', review, 'top', { routing: 'straight', color: '#475569' }),
    connect(review, 'bottom', decision, 'top', { routing: 'straight', color: '#475569' }),
    connect(decision, 'bottom', confirm, 'top', { routing: 'straight', text: 'Yes', color: '#16A34A' }),
    connect(decision, 'right', retry, 'left', { routing: 'straight', text: 'No', color: '#DC2626' }),
    connect(retry, 'top', review, 'right', { routing: 'elbow', color: '#94A3B8', strokeStyle: 'dashed' }),
  ];

  return [frame, start, review, decision, retry, confirm, ...arrows];
}

export function createMindMapElements(): CanvasElement[] {
  const center = makeEl({
    type: 'rectangle',
    x: -105,
    y: -44,
    width: 210,
    height: 88,
    fillColor: '#2563EB',
    strokeColor: '#1D4ED8',
    text: 'Product Launch\nRoadmap',
    textColor: '#FFFFFF',
    fontSize: 18,
    cornerRadius: 20,
  });

  const n1 = makeEl({
    type: 'sticky',
    x: -360,
    y: -185,
    width: 170,
    height: 92,
    fillColor: '#FEF08A',
    text: 'Beta Testing\n20 power users',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#422006',
  });

  const n2 = makeEl({
    type: 'sticky',
    x: -360,
    y: 80,
    width: 170,
    height: 92,
    fillColor: '#BFDBFE',
    text: 'Docs & Guides\nShort video tour',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#172554',
  });

  const n3 = makeEl({
    type: 'sticky',
    x: 195,
    y: -185,
    width: 175,
    height: 92,
    fillColor: '#BBF7D0',
    text: 'Performance\nSub-50ms render',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#052E16',
  });

  const n4 = makeEl({
    type: 'sticky',
    x: 195,
    y: 80,
    width: 175,
    height: 92,
    fillColor: '#FECDD3',
    text: 'Launch Day\nCommunity post',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#4C0519',
  });

  const arrows = [
    connect(center, 'left', n1, 'right', { routing: 'curved', color: '#D97706' }),
    connect(center, 'left', n2, 'right', { routing: 'curved', color: '#2563EB' }),
    connect(center, 'right', n3, 'left', { routing: 'curved', color: '#16A34A' }),
    connect(center, 'right', n4, 'left', { routing: 'curved', color: '#E11D48' }),
  ];

  return [center, n1, n2, n3, n4, ...arrows];
}

export function createKanbanElements(): CanvasElement[] {
  const f1 = makeEl({
    type: 'frame',
    x: -440,
    y: -230,
    width: 270,
    height: 450,
    text: 'Backlog',
    strokeColor: '#94A3B8',
    strokeStyle: 'solid',
    cornerRadius: 12,
  });
  const f2 = makeEl({
    type: 'frame',
    x: -135,
    y: -230,
    width: 270,
    height: 450,
    text: 'In Progress',
    strokeColor: '#2563EB',
    strokeStyle: 'solid',
    cornerRadius: 12,
  });
  const f3 = makeEl({
    type: 'frame',
    x: 170,
    y: -230,
    width: 270,
    height: 450,
    text: 'Shipped',
    strokeColor: '#16A34A',
    strokeStyle: 'solid',
    cornerRadius: 12,
  });

  const s1 = makeEl({
    type: 'sticky',
    x: -412,
    y: -195,
    width: 214,
    height: 108,
    fillColor: '#FEF08A',
    text: 'Keyboard shortcut\ncheat sheet updates',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#422006',
  });
  const s2 = makeEl({
    type: 'sticky',
    x: -412,
    y: -62,
    width: 214,
    height: 108,
    fillColor: '#FED7AA',
    text: 'Mobile pinch zoom\nfeel tuning',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#431407',
  });
  const s3 = makeEl({
    type: 'sticky',
    x: -107,
    y: -195,
    width: 214,
    height: 118,
    fillColor: '#BFDBFE',
    text: 'Elbow arrow routing\naround tight corners',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#172554',
  });
  const s4 = makeEl({
    type: 'sticky',
    x: -107,
    y: -52,
    width: 214,
    height: 108,
    fillColor: '#E9D5FF',
    text: 'Dark mode palette\ncontrast polish',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#3B0764',
  });
  const s5 = makeEl({
    type: 'sticky',
    x: 198,
    y: -195,
    width: 214,
    height: 108,
    fillColor: '#BBF7D0',
    text: 'Presentation mode\nwith laser pointer',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#052E16',
  });
  const s6 = makeEl({
    type: 'sticky',
    x: 198,
    y: -62,
    width: 214,
    height: 108,
    fillColor: '#BBF7D0',
    text: 'SVG & high-DPI PNG\ninstant export',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#052E16',
  });

  return [f1, f2, f3, s1, s2, s3, s4, s5, s6];
}

export function createWireframeElements(): CanvasElement[] {
  const f = makeEl({
    type: 'frame',
    x: -360,
    y: -240,
    width: 720,
    height: 480,
    text: 'App Screen Wireframe',
    strokeColor: '#475569',
    strokeStyle: 'solid',
    cornerRadius: 12,
  });

  const nav = makeEl({
    type: 'rectangle',
    x: -340,
    y: -220,
    width: 680,
    height: 52,
    fillColor: '#F1F5F9',
    strokeColor: '#334155',
    roughness: 1,
    cornerRadius: 6,
    text: 'Brand          Features     Pricing     Docs          [ Get Started ]',
    fontFamily: 'hand',
    fontSize: 17,
    textColor: '#0F172A',
  });

  const hero = makeEl({
    type: 'rectangle',
    x: -340,
    y: -150,
    width: 400,
    height: 180,
    fillColor: '#FFFFFF',
    strokeColor: '#334155',
    roughness: 1,
    cornerRadius: 8,
    text: 'Headline & Value Prop\n\nShort supporting copy explaining\nwhy users love the product.',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#1E293B',
  });

  const media = makeEl({
    type: 'rectangle',
    x: 80,
    y: -150,
    width: 260,
    height: 180,
    fillColor: '#DBEAFE',
    fillStyle: 'hachure',
    strokeColor: '#2563EB',
    roughness: 1,
    cornerRadius: 8,
    text: 'Preview Visual',
    fontFamily: 'hand',
    fontSize: 18,
    textColor: '#1E3A8A',
  });

  const c1 = makeEl({
    type: 'rectangle',
    x: -340,
    y: 52,
    width: 214,
    height: 162,
    fillColor: '#FFFFFF',
    strokeColor: '#475569',
    roughness: 1,
    cornerRadius: 8,
    text: 'Card 01\nFast workflow',
    fontFamily: 'hand',
    fontSize: 17,
  });

  const c2 = makeEl({
    type: 'rectangle',
    x: -107,
    y: 52,
    width: 214,
    height: 162,
    fillColor: '#FFFFFF',
    strokeColor: '#475569',
    roughness: 1,
    cornerRadius: 8,
    text: 'Card 02\nZero friction',
    fontFamily: 'hand',
    fontSize: 17,
  });

  const c3 = makeEl({
    type: 'rectangle',
    x: 126,
    y: 52,
    width: 214,
    height: 162,
    fillColor: '#FFFFFF',
    strokeColor: '#475569',
    roughness: 1,
    cornerRadius: 8,
    text: 'Card 03\nClean export',
    fontFamily: 'hand',
    fontSize: 17,
  });

  return [f, nav, hero, media, c1, c2, c3];
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: 'blank',
    name: 'Blank Canvas',
    description: 'Start fresh on an open infinite drafting surface.',
    category: 'Starter',
    createElements: () => [],
  },
  {
    id: 'architecture',
    name: 'System Architecture',
    description: 'Connected services, gateway, database, and cache with smart arrows.',
    category: 'Engineering',
    createElements: createArchitectureElements,
  },
  {
    id: 'flowchart',
    name: 'Decision Flowchart',
    description: 'Process steps with diamond branch logic and retry loops.',
    category: 'Product',
    createElements: createFlowchartElements,
  },
  {
    id: 'mindmap',
    name: 'Launch Mind Map',
    description: 'Central idea connected with smooth curved branches to sticky notes.',
    category: 'Brainstorm',
    createElements: createMindMapElements,
  },
  {
    id: 'kanban',
    name: 'Sprint Board',
    description: 'Three slide frames organized with color-coded sticky notes.',
    category: 'Planning',
    createElements: createKanbanElements,
  },
  {
    id: 'wireframe',
    name: 'UI Wireframe Sketch',
    description: 'Low-fidelity hand-drawn web layout with hatched preview card.',
    category: 'Design',
    createElements: createWireframeElements,
  },
];

export function createStarterBoard(workspaceId = 'ws_personal'): Board {
  return {
    id: createId(),
    workspaceId,
    projectId: null,
    name: 'System Architecture',
    elements: createArchitectureElements(),
    updatedAt: Date.now(),
    bgPattern: 'dots',
  };
}
