import { create } from 'zustand';
import type {
  ToolType,
  SceneNode,
  Layer,
  Artboard,
  Paint,
  StrokeStyle,
  ViewState,
  Command,
  Point,
  AnchorPoint,
} from '@/types';
import { generateId } from '@/utils/id';

// ── Helpers ──────────────────────────────────────────────
function defaultLayer(): Layer {
  return {
    id: generateId('layer'),
    name: 'Layer 1',
    visible: true,
    locked: false,
    color: '#4A90D9',
    children: [],
  };
}

function defaultArtboard(): Artboard {
  return {
    id: generateId('artboard'),
    name: 'Artboard 1',
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
  };
}

// ── Store shape ──────────────────────────────────────────
export interface EditorState {
  // Document
  documentName: string;
  artboards: Artboard[];
  layers: Layer[];
  nodes: Record<string, SceneNode>;

  // Active state
  activeTool: ToolType;
  activeLayerId: string;
  selectedIds: string[];
  hoveredId: string | null;

  // Default styles
  defaultFill: Paint;
  defaultStroke: StrokeStyle | null;

  // View
  view: ViewState;

  // Undo / Redo
  undoStack: Command[];
  redoStack: Command[];

  // Pen tool state
  penPoints: AnchorPoint[];
  penIsDrawing: boolean;

  // Drag state
  isDragging: boolean;
  dragStart: Point | null;
  dragCurrent: Point | null;

  // Actions
  setTool: (tool: ToolType) => void;
  setView: (view: Partial<ViewState>) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomToFit: () => void;
  resetZoom: () => void;

  select: (id: string, additive?: boolean) => void;
  selectAll: () => void;
  deselect: () => void;
  setHovered: (id: string | null) => void;

  addNode: (node: SceneNode) => void;
  updateNode: (id: string, updates: Partial<SceneNode>) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;

  bringForward: () => void;
  sendBackward: () => void;
  bringToFront: () => void;
  sendToBack: () => void;

  groupSelected: () => void;
  ungroupSelected: () => void;

  addLayer: () => void;
  deleteLayer: (id: string) => void;
  setActiveLayer: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  renameLayer: (id: string, name: string) => void;

  setDefaultFill: (fill: Paint) => void;
  setDefaultStroke: (stroke: StrokeStyle | null) => void;

  executeCommand: (cmd: Command) => void;
  undo: () => void;
  redo: () => void;

  // Pen tool
  addPenPoint: (anchor: AnchorPoint) => void;
  updateLastPenHandle: (handle: Point) => void;
  finishPenPath: (closed: boolean) => void;
  cancelPen: () => void;

  // Drag
  startDrag: (point: Point) => void;
  updateDrag: (point: Point) => void;
  endDrag: () => void;

  // SVG export
  exportSVG: () => string;
}

const initialLayer = defaultLayer();

export const useEditorStore = create<EditorState>((set, get) => ({
  // ── Initial state ──────────────────────────────────────
  documentName: 'Untitled',
  artboards: [defaultArtboard()],
  layers: [initialLayer],
  nodes: {},

  activeTool: 'selection',
  activeLayerId: initialLayer.id,
  selectedIds: [],
  hoveredId: null,

  defaultFill: { type: 'solid', color: '#D9D9D9' },
  defaultStroke: { color: '#333333', width: 1, linecap: 'round', linejoin: 'round' },

  view: { zoom: 1, panX: 0, panY: 0 },

  undoStack: [],
  redoStack: [],

  penPoints: [],
  penIsDrawing: false,

  isDragging: false,
  dragStart: null,
  dragCurrent: null,

  // ── Tool ───────────────────────────────────────────────
  setTool: (tool) => {
    const state = get();
    if (state.penIsDrawing) {
      state.finishPenPath(false);
    }
    set({ activeTool: tool });
  },

  // ── View ───────────────────────────────────────────────
  setView: (partial) => set((s) => ({ view: { ...s.view, ...partial } })),
  zoomIn: () => set((s) => ({ view: { ...s.view, zoom: Math.min(s.view.zoom * 1.25, 64) } })),
  zoomOut: () => set((s) => ({ view: { ...s.view, zoom: Math.max(s.view.zoom / 1.25, 0.01) } })),
  zoomToFit: () => {
    const artboard = get().artboards[0];
    if (!artboard) return;
    // Will be calculated based on viewport size
    set({ view: { zoom: 0.8, panX: 0, panY: 0 } });
  },
  resetZoom: () => set({ view: { zoom: 1, panX: 0, panY: 0 } }),

  // ── Selection ──────────────────────────────────────────
  select: (id, additive) =>
    set((s) => {
      if (additive) {
        const exists = s.selectedIds.includes(id);
        return {
          selectedIds: exists
            ? s.selectedIds.filter((i) => i !== id)
            : [...s.selectedIds, id],
        };
      }
      return { selectedIds: [id] };
    }),

  selectAll: () =>
    set((s) => ({
      selectedIds: Object.keys(s.nodes).filter((id) => {
        const node = s.nodes[id];
        const layer = s.layers.find((l) => l.id === node.layerId);
        return node.visible && !node.locked && layer?.visible && !layer?.locked;
      }),
    })),

  deselect: () => set({ selectedIds: [] }),
  setHovered: (id) => set({ hoveredId: id }),

  // ── Nodes ──────────────────────────────────────────────
  addNode: (node) => {
    const state = get();
    const layerId = state.activeLayerId;
    const layer = state.layers.find((l) => l.id === layerId);
    if (!layer) return;

    const updatedNode = { ...node, layerId };
    const prevNodes = { ...state.nodes };
    const prevLayers = state.layers.map((l) => ({ ...l, children: [...l.children] }));

    const cmd: Command = {
      description: `Add ${node.type}`,
      execute: () =>
        set((s) => ({
          nodes: { ...s.nodes, [node.id]: updatedNode },
          layers: s.layers.map((l) =>
            l.id === layerId ? { ...l, children: [...l.children, node.id] } : l
          ),
          selectedIds: [node.id],
        })),
      undo: () =>
        set(() => {
          const restored = { ...prevNodes };
          delete restored[node.id];
          return { nodes: restored, layers: prevLayers, selectedIds: [] };
        }),
    };

    get().executeCommand(cmd);
  },

  updateNode: (id, updates) =>
    set((s) => ({
      nodes: {
        ...s.nodes,
        [id]: { ...s.nodes[id], ...updates } as SceneNode,
      },
    })),

  deleteSelected: () => {
    const state = get();
    if (state.selectedIds.length === 0) return;
    const deletedIds = [...state.selectedIds];
    const prevNodes = { ...state.nodes };
    const prevLayers = state.layers.map((l) => ({ ...l, children: [...l.children] }));

    const cmd: Command = {
      description: 'Delete',
      execute: () =>
        set((s) => {
          const newNodes = { ...s.nodes };
          deletedIds.forEach((id) => delete newNodes[id]);
          return {
            nodes: newNodes,
            layers: s.layers.map((l) => ({
              ...l,
              children: l.children.filter((c) => !deletedIds.includes(c)),
            })),
            selectedIds: [],
          };
        }),
      undo: () => set({ nodes: prevNodes, layers: prevLayers, selectedIds: deletedIds }),
    };

    get().executeCommand(cmd);
  },

  duplicateSelected: () => {
    const state = get();
    const dupes: SceneNode[] = [];
    state.selectedIds.forEach((id) => {
      const node = state.nodes[id];
      if (!node) return;
      const newId = generateId(node.type);
      dupes.push({
        ...node,
        id: newId,
        name: `${node.name} copy`,
        x: node.x + 20,
        y: node.y + 20,
      } as SceneNode);
    });

    dupes.forEach((d) => get().addNode(d));
    set({ selectedIds: dupes.map((d) => d.id) });
  },

  // ── Z-order ────────────────────────────────────────────
  bringForward: () =>
    set((s) => {
      if (s.selectedIds.length !== 1) return s;
      const id = s.selectedIds[0];
      const node = s.nodes[id];
      if (!node) return s;
      return {
        layers: s.layers.map((l) => {
          const idx = l.children.indexOf(id);
          if (idx === -1 || idx === l.children.length - 1) return l;
          const arr = [...l.children];
          [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
          return { ...l, children: arr };
        }),
      };
    }),

  sendBackward: () =>
    set((s) => {
      if (s.selectedIds.length !== 1) return s;
      const id = s.selectedIds[0];
      return {
        layers: s.layers.map((l) => {
          const idx = l.children.indexOf(id);
          if (idx <= 0) return l;
          const arr = [...l.children];
          [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
          return { ...l, children: arr };
        }),
      };
    }),

  bringToFront: () =>
    set((s) => {
      if (s.selectedIds.length !== 1) return s;
      const id = s.selectedIds[0];
      return {
        layers: s.layers.map((l) => {
          const idx = l.children.indexOf(id);
          if (idx === -1) return l;
          const arr = l.children.filter((c) => c !== id);
          arr.push(id);
          return { ...l, children: arr };
        }),
      };
    }),

  sendToBack: () =>
    set((s) => {
      if (s.selectedIds.length !== 1) return s;
      const id = s.selectedIds[0];
      return {
        layers: s.layers.map((l) => {
          const idx = l.children.indexOf(id);
          if (idx === -1) return l;
          const arr = l.children.filter((c) => c !== id);
          arr.unshift(id);
          return { ...l, children: arr };
        }),
      };
    }),

  // ── Groups ─────────────────────────────────────────────
  groupSelected: () => {
    const state = get();
    if (state.selectedIds.length < 2) return;
    const groupId = generateId('group');
    const childIds = [...state.selectedIds];

    // Calculate bounds
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    childIds.forEach((id) => {
      const n = state.nodes[id];
      if (!n) return;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.width);
      maxY = Math.max(maxY, n.y + n.height);
    });

    const group: SceneNode = {
      id: groupId,
      type: 'group',
      name: 'Group',
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      fill: { type: 'none' },
      stroke: null,
      opacity: 1,
      visible: true,
      locked: false,
      layerId: state.activeLayerId,
      groupId: null,
      children: childIds,
    };

    set((s) => ({
      nodes: {
        ...s.nodes,
        [groupId]: group,
        ...Object.fromEntries(
          childIds.map((id) => [id, { ...s.nodes[id], groupId }])
        ),
      },
      layers: s.layers.map((l) => {
        const filtered = l.children.filter((c) => !childIds.includes(c));
        if (l.id === state.activeLayerId) filtered.push(groupId);
        return { ...l, children: filtered };
      }),
      selectedIds: [groupId],
    }));
  },

  ungroupSelected: () => {
    const state = get();
    if (state.selectedIds.length !== 1) return;
    const node = state.nodes[state.selectedIds[0]];
    if (!node || node.type !== 'group') return;
    const group = node;
    const childIds = group.children;

    set((s) => {
      const newNodes = { ...s.nodes };
      delete newNodes[group.id];
      childIds.forEach((id) => {
        if (newNodes[id]) {
          newNodes[id] = { ...newNodes[id], groupId: null } as SceneNode;
        }
      });
      return {
        nodes: newNodes,
        layers: s.layers.map((l) => {
          const idx = l.children.indexOf(group.id);
          if (idx === -1) return l;
          const arr = [...l.children];
          arr.splice(idx, 1, ...childIds);
          return { ...l, children: arr };
        }),
        selectedIds: childIds,
      };
    });
  },

  // ── Layers ─────────────────────────────────────────────
  addLayer: () => {
    const newLayer: Layer = {
      id: generateId('layer'),
      name: `Layer ${get().layers.length + 1}`,
      visible: true,
      locked: false,
      color: ['#4A90D9', '#D94A4A', '#4AD97A', '#D9A64A', '#9B4AD9'][
        get().layers.length % 5
      ],
      children: [],
    };
    set((s) => ({
      layers: [...s.layers, newLayer],
      activeLayerId: newLayer.id,
    }));
  },

  deleteLayer: (id) => {
    const state = get();
    if (state.layers.length <= 1) return;
    const layer = state.layers.find((l) => l.id === id);
    if (!layer) return;

    set((s) => {
      const newNodes = { ...s.nodes };
      layer.children.forEach((nid) => delete newNodes[nid]);
      const newLayers = s.layers.filter((l) => l.id !== id);
      return {
        nodes: newNodes,
        layers: newLayers,
        activeLayerId:
          s.activeLayerId === id ? newLayers[newLayers.length - 1].id : s.activeLayerId,
        selectedIds: s.selectedIds.filter((sid) => !layer.children.includes(sid)),
      };
    });
  },

  setActiveLayer: (id) => set({ activeLayerId: id }),

  toggleLayerVisibility: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),

  toggleLayerLock: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),

  renameLayer: (id, name) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, name } : l)),
    })),

  // ── Defaults ───────────────────────────────────────────
  setDefaultFill: (fill) => set({ defaultFill: fill }),
  setDefaultStroke: (stroke) => set({ defaultStroke: stroke }),

  // ── Undo / Redo ────────────────────────────────────────
  executeCommand: (cmd) => {
    cmd.execute();
    set((s) => ({
      undoStack: [...s.undoStack, cmd],
      redoStack: [],
    }));
  },

  undo: () =>
    set((s) => {
      if (s.undoStack.length === 0) return s;
      const cmd = s.undoStack[s.undoStack.length - 1];
      cmd.undo();
      return {
        undoStack: s.undoStack.slice(0, -1),
        redoStack: [...s.redoStack, cmd],
      };
    }),

  redo: () =>
    set((s) => {
      if (s.redoStack.length === 0) return s;
      const cmd = s.redoStack[s.redoStack.length - 1];
      cmd.execute();
      return {
        redoStack: s.redoStack.slice(0, -1),
        undoStack: [...s.undoStack, cmd],
      };
    }),

  // ── Pen tool ───────────────────────────────────────────
  addPenPoint: (anchor) =>
    set((s) => ({ penPoints: [...s.penPoints, anchor], penIsDrawing: true })),

  updateLastPenHandle: (handle) =>
    set((s) => {
      if (s.penPoints.length === 0) return s;
      const points = [...s.penPoints];
      const last = { ...points[points.length - 1] };
      last.handleOut = handle;
      // Mirror for smooth
      last.handleIn = { x: 2 * last.point.x - handle.x, y: 2 * last.point.y - handle.y };
      last.type = 'smooth';
      points[points.length - 1] = last;
      return { penPoints: points };
    }),

  finishPenPath: (closed) => {
    const state = get();
    if (state.penPoints.length < 2) {
      set({ penPoints: [], penIsDrawing: false });
      return;
    }

    // Calculate bounds
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    state.penPoints.forEach((a) => {
      minX = Math.min(minX, a.point.x);
      minY = Math.min(minY, a.point.y);
      maxX = Math.max(maxX, a.point.x);
      maxY = Math.max(maxY, a.point.y);
    });

    const pathNode: SceneNode = {
      id: generateId('path'),
      type: 'path',
      name: 'Path',
      x: minX,
      y: minY,
      width: maxX - minX || 1,
      height: maxY - minY || 1,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      fill: closed ? state.defaultFill : { type: 'none' },
      stroke: state.defaultStroke,
      opacity: 1,
      visible: true,
      locked: false,
      layerId: state.activeLayerId,
      groupId: null,
      anchors: state.penPoints,
      closed,
    };

    state.addNode(pathNode);
    set({ penPoints: [], penIsDrawing: false });
  },

  cancelPen: () => set({ penPoints: [], penIsDrawing: false }),

  // ── Drag ───────────────────────────────────────────────
  startDrag: (point) => set({ isDragging: true, dragStart: point, dragCurrent: point }),
  updateDrag: (point) => set({ dragCurrent: point }),
  endDrag: () => set({ isDragging: false, dragStart: null, dragCurrent: null }),

  // ── Export ─────────────────────────────────────────────
  exportSVG: () => {
    const state = get();
    const ab = state.artboards[0];
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ab.width}" height="${ab.height}" viewBox="${ab.x} ${ab.y} ${ab.width} ${ab.height}">\n`;

    state.layers.forEach((layer) => {
      if (!layer.visible) return;
      svg += `  <g id="${layer.name}">\n`;
      layer.children.forEach((nid) => {
        const n = state.nodes[nid];
        if (!n || !n.visible) return;
        const fill = n.fill.type === 'solid' ? n.fill.color : 'none';
        const stroke = n.stroke ? `stroke="${n.stroke.color}" stroke-width="${n.stroke.width}"` : '';
        const transform = n.rotation ? `transform="rotate(${n.rotation} ${n.x + n.width / 2} ${n.y + n.height / 2})"` : '';
        const opacity = n.opacity < 1 ? `opacity="${n.opacity}"` : '';

        switch (n.type) {
          case 'rect':
            svg += `    <rect x="${n.x}" y="${n.y}" width="${n.width}" height="${n.height}" rx="${n.cornerRadius}" fill="${fill}" ${stroke} ${transform} ${opacity}/>\n`;
            break;
          case 'ellipse':
            svg += `    <ellipse cx="${n.x + n.width / 2}" cy="${n.y + n.height / 2}" rx="${n.width / 2}" ry="${n.height / 2}" fill="${fill}" ${stroke} ${transform} ${opacity}/>\n`;
            break;
          case 'line':
            svg += `    <line x1="${n.x1}" y1="${n.y1}" x2="${n.x2}" y2="${n.y2}" ${stroke} ${opacity}/>\n`;
            break;
          case 'path': {
            let d = '';
            n.anchors.forEach((a, i) => {
              if (i === 0) {
                d += `M ${a.point.x} ${a.point.y}`;
              } else {
                const prev = n.anchors[i - 1];
                const cp1 = prev.handleOut || prev.point;
                const cp2 = a.handleIn || a.point;
                d += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${a.point.x} ${a.point.y}`;
              }
            });
            if (n.closed) d += ' Z';
            svg += `    <path d="${d}" fill="${fill}" ${stroke} ${opacity}/>\n`;
            break;
          }
          case 'text':
            svg += `    <text x="${n.x}" y="${n.y + n.fontSize}" font-family="${n.fontFamily}" font-size="${n.fontSize}" font-weight="${n.fontWeight}" fill="${fill}" ${opacity}>${n.text}</text>\n`;
            break;
        }
      });
      svg += `  </g>\n`;
    });

    svg += '</svg>';
    return svg;
  },
}));
