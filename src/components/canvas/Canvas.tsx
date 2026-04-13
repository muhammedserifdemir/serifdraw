'use client';

import { useRef, useCallback, useEffect, useState } from 'react';
import { useEditorStore } from '@/store';
import type { RectNode, EllipseNode, LineNode, TextNode, AnchorPoint, Point } from '@/types';
import { generateId } from '@/utils/id';
import SVGRenderer from './SVGRenderer';
import PenPreview from './PenPreview';
import MarqueeSelection from './MarqueeSelection';

type InteractionMode =
  | { type: 'none' }
  | { type: 'panning'; origin: Point }
  | { type: 'moving'; startSVG: Point; origPositions: Record<string, { x: number; y: number; x1?: number; y1?: number; x2?: number; y2?: number }> }
  | { type: 'resizing'; handle: number; startSVG: Point; origBounds: { x: number; y: number; w: number; h: number }; nodeId: string }
  | { type: 'drawing-shape'; startSVG: Point; nodeId: string }
  | { type: 'marquee'; startSVG: Point };

export default function Canvas() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const modeRef = useRef<InteractionMode>({ type: 'none' });
  const [, forceUpdate] = useState(0);

  const store = useEditorStore();
  const { view, setView, artboards, activeTool } = store;

  // Convert screen coords to SVG coords
  const screenToSVG = useCallback(
    (clientX: number, clientY: number): Point => {
      const container = containerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      return {
        x: (clientX - rect.left - rect.width / 2) / view.zoom - view.panX,
        y: (clientY - rect.top - rect.height / 2) / view.zoom - view.panY,
      };
    },
    [view]
  );

  // ── Track container size ────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Wheel zoom/pan ─────────────────────────────────────
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const s = useEditorStore.getState();
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY > 0 ? 0.92 : 1.08;
        const newZoom = Math.min(Math.max(s.view.zoom * factor, 0.01), 64);
        s.setView({ zoom: newZoom });
      } else {
        s.setView({
          panX: s.view.panX - e.deltaX / s.view.zoom,
          panY: s.view.panY - e.deltaY / s.view.zoom,
        });
      }
    },
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // ── Space key for panning ──────────────────────────────
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setIsSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceDown(false);
        if (modeRef.current.type === 'panning') {
          modeRef.current = { type: 'none' };
        }
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // ── Helper: hit test which node is under point ─────────
  const hitTestNode = useCallback((pt: Point): string | null => {
    const s = useEditorStore.getState();
    // Iterate layers top to bottom, children top to bottom
    for (let li = s.layers.length - 1; li >= 0; li--) {
      const layer = s.layers[li];
      if (!layer.visible || layer.locked) continue;
      for (let ci = layer.children.length - 1; ci >= 0; ci--) {
        const nid = layer.children[ci];
        const n = s.nodes[nid];
        if (!n || !n.visible || n.locked) continue;
        if (n.type === 'line') {
          const ln = n as LineNode;
          // Distance from point to line segment
          const dx = ln.x2 - ln.x1;
          const dy = ln.y2 - ln.y1;
          const len2 = dx * dx + dy * dy;
          if (len2 === 0) continue;
          let t = ((pt.x - ln.x1) * dx + (pt.y - ln.y1) * dy) / len2;
          t = Math.max(0, Math.min(1, t));
          const px = ln.x1 + t * dx;
          const py = ln.y1 + t * dy;
          const dist = Math.hypot(pt.x - px, pt.y - py);
          if (dist < 8 / s.view.zoom) return nid;
        } else {
          if (pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height) {
            return nid;
          }
        }
      }
    }
    return null;
  }, []);

  // ── Helper: hit test resize handle ─────────────────────
  const hitTestHandle = useCallback((pt: Point): { nodeId: string; handle: number } | null => {
    const s = useEditorStore.getState();
    if (s.selectedIds.length !== 1 || s.activeTool !== 'selection') return null;
    const node = s.nodes[s.selectedIds[0]];
    if (!node || node.type === 'line') return null;

    const handleSize = 10 / s.view.zoom;
    const half = handleSize / 2;
    const handles = [
      { x: node.x, y: node.y },                                    // 0: NW
      { x: node.x + node.width / 2, y: node.y },                   // 1: N
      { x: node.x + node.width, y: node.y },                       // 2: NE
      { x: node.x + node.width, y: node.y + node.height / 2 },     // 3: E
      { x: node.x + node.width, y: node.y + node.height },         // 4: SE
      { x: node.x + node.width / 2, y: node.y + node.height },     // 5: S
      { x: node.x, y: node.y + node.height },                      // 6: SW
      { x: node.x, y: node.y + node.height / 2 },                  // 7: W
    ];

    for (let i = 0; i < handles.length; i++) {
      const h = handles[i];
      if (Math.abs(pt.x - h.x) < half && Math.abs(pt.y - h.y) < half) {
        return { nodeId: node.id, handle: i };
      }
    }
    return null;
  }, []);

  // ── Mouse handlers ─────────────────────────────────────
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      const pt = screenToSVG(e.clientX, e.clientY);
      const s = useEditorStore.getState();

      // Space+drag or Hand tool = pan
      if (isSpaceDown || s.activeTool === 'hand') {
        modeRef.current = { type: 'panning', origin: { x: e.clientX, y: e.clientY } };
        forceUpdate((n) => n + 1);
        return;
      }

      switch (s.activeTool) {
        case 'selection': {
          // 1) Check resize handles first
          const handleHit = hitTestHandle(pt);
          if (handleHit) {
            const node = s.nodes[handleHit.nodeId];
            modeRef.current = {
              type: 'resizing',
              handle: handleHit.handle,
              startSVG: pt,
              origBounds: { x: node.x, y: node.y, w: node.width, h: node.height },
              nodeId: handleHit.nodeId,
            };
            return;
          }

          // 2) Check if clicking on a node
          const hitId = hitTestNode(pt);
          if (hitId) {
            // Select it if not already
            if (!s.selectedIds.includes(hitId)) {
              s.select(hitId, e.shiftKey);
            }
            // Start moving all selected
            const ids = s.selectedIds.includes(hitId) ? s.selectedIds : [hitId];
            const origPositions: Record<string, { x: number; y: number; x1?: number; y1?: number; x2?: number; y2?: number }> = {};
            ids.forEach((id) => {
              const n = s.nodes[id];
              if (n) {
                if (n.type === 'line') {
                  origPositions[id] = { x: n.x, y: n.y, x1: n.x1, y1: n.y1, x2: n.x2, y2: n.y2 };
                } else {
                  origPositions[id] = { x: n.x, y: n.y };
                }
              }
            });
            modeRef.current = { type: 'moving', startSVG: pt, origPositions };
            return;
          }

          // 3) Clicked on empty space - start marquee
          s.deselect();
          s.startDrag(pt);
          modeRef.current = { type: 'marquee', startSVG: pt };
          break;
        }

        case 'pen': {
          if (s.penIsDrawing && s.penPoints.length > 1) {
            const first = s.penPoints[0];
            const dist = Math.hypot(pt.x - first.point.x, pt.y - first.point.y);
            if (dist < 8 / s.view.zoom) {
              s.finishPenPath(true);
              return;
            }
          }
          const anchor: AnchorPoint = {
            point: pt,
            handleIn: null,
            handleOut: null,
            type: 'corner',
          };
          s.addPenPoint(anchor);
          break;
        }

        case 'rectangle':
        case 'ellipse':
        case 'line': {
          const id = generateId(s.activeTool === 'rectangle' ? 'rect' : s.activeTool);

          if (s.activeTool === 'line') {
            const lineNode: LineNode = {
              id, type: 'line', name: 'Line',
              x: pt.x, y: pt.y, width: 0, height: 0,
              x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y,
              rotation: 0, scaleX: 1, scaleY: 1,
              fill: { type: 'none' },
              stroke: s.defaultStroke ?? { color: '#333333', width: 2, linecap: 'round', linejoin: 'round' },
              opacity: 1, visible: true, locked: false,
              layerId: s.activeLayerId, groupId: null,
            };
            s.addNode(lineNode);
          } else if (s.activeTool === 'rectangle') {
            const rectNode: RectNode = {
              id, type: 'rect', name: 'Rectangle',
              x: pt.x, y: pt.y, width: 0, height: 0,
              cornerRadius: 0,
              rotation: 0, scaleX: 1, scaleY: 1,
              fill: s.defaultFill, stroke: s.defaultStroke,
              opacity: 1, visible: true, locked: false,
              layerId: s.activeLayerId, groupId: null,
            };
            s.addNode(rectNode);
          } else {
            const ellipseNode: EllipseNode = {
              id, type: 'ellipse', name: 'Ellipse',
              x: pt.x, y: pt.y, width: 0, height: 0,
              rotation: 0, scaleX: 1, scaleY: 1,
              fill: s.defaultFill, stroke: s.defaultStroke,
              opacity: 1, visible: true, locked: false,
              layerId: s.activeLayerId, groupId: null,
            };
            s.addNode(ellipseNode);
          }

          modeRef.current = { type: 'drawing-shape', startSVG: pt, nodeId: id };
          break;
        }

        case 'text': {
          const id = generateId('text');
          const textNode: TextNode = {
            id, type: 'text', name: 'Text',
            x: pt.x, y: pt.y, width: 200, height: 40,
            text: 'Type here', fontSize: 24,
            fontFamily: 'Inter, sans-serif', fontWeight: 400, textAlign: 'left',
            rotation: 0, scaleX: 1, scaleY: 1,
            fill: s.defaultFill.type === 'none' ? { type: 'solid', color: '#000000' } : s.defaultFill,
            stroke: null,
            opacity: 1, visible: true, locked: false,
            layerId: s.activeLayerId, groupId: null,
          };
          s.addNode(textNode);
          break;
        }

        case 'zoom': {
          if (e.altKey) s.setView({ zoom: Math.max(s.view.zoom / 1.5, 0.01) });
          else s.setView({ zoom: Math.min(s.view.zoom * 1.5, 64) });
          break;
        }
      }
    },
    [screenToSVG, isSpaceDown, hitTestNode, hitTestHandle]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const mode = modeRef.current;
      const s = useEditorStore.getState();

      if (mode.type === 'none') {
        // Pen tool handle dragging
        if (s.penIsDrawing && e.buttons === 1) {
          const pt = screenToSVG(e.clientX, e.clientY);
          s.updateLastPenHandle(pt);
        }
        return;
      }

      if (mode.type === 'panning') {
        const dx = (e.clientX - mode.origin.x) / s.view.zoom;
        const dy = (e.clientY - mode.origin.y) / s.view.zoom;
        s.setView({ panX: s.view.panX + dx, panY: s.view.panY + dy });
        mode.origin = { x: e.clientX, y: e.clientY };
        return;
      }

      const pt = screenToSVG(e.clientX, e.clientY);

      if (mode.type === 'moving') {
        const dx = pt.x - mode.startSVG.x;
        const dy = pt.y - mode.startSVG.y;
        Object.entries(mode.origPositions).forEach(([id, orig]) => {
          const node = s.nodes[id];
          if (!node) return;
          if (node.type === 'line' && orig.x1 !== undefined) {
            s.updateNode(id, {
              x: orig.x + dx, y: orig.y + dy,
              x1: orig.x1 + dx, y1: orig.y1! + dy,
              x2: orig.x2! + dx, y2: orig.y2! + dy,
            } as any);
          } else {
            s.updateNode(id, { x: orig.x + dx, y: orig.y + dy });
          }
        });
        return;
      }

      if (mode.type === 'resizing') {
        const { handle, origBounds, nodeId } = mode;
        const dx = pt.x - mode.startSVG.x;
        const dy = pt.y - mode.startSVG.y;
        let { x, y, w, h } = origBounds;

        // Handle resize based on which handle is being dragged
        switch (handle) {
          case 0: // NW
            x = origBounds.x + dx; y = origBounds.y + dy;
            w = origBounds.w - dx; h = origBounds.h - dy;
            break;
          case 1: // N
            y = origBounds.y + dy; h = origBounds.h - dy;
            break;
          case 2: // NE
            y = origBounds.y + dy; w = origBounds.w + dx; h = origBounds.h - dy;
            break;
          case 3: // E
            w = origBounds.w + dx;
            break;
          case 4: // SE
            w = origBounds.w + dx; h = origBounds.h + dy;
            break;
          case 5: // S
            h = origBounds.h + dy;
            break;
          case 6: // SW
            x = origBounds.x + dx; w = origBounds.w - dx; h = origBounds.h + dy;
            break;
          case 7: // W
            x = origBounds.x + dx; w = origBounds.w - dx;
            break;
        }

        // Shift: constrain proportions
        if (e.shiftKey) {
          const aspect = origBounds.w / (origBounds.h || 1);
          if ([0, 2, 4, 6].includes(handle)) {
            h = Math.abs(w) / aspect;
            if (handle === 0 || handle === 6) {
              // Anchor from right/bottom
            }
          }
        }

        // Prevent negative sizes by flipping
        if (w < 0) { x = x + w; w = -w; }
        if (h < 0) { y = y + h; h = -h; }

        s.updateNode(nodeId, { x, y, width: w, height: h });
        return;
      }

      if (mode.type === 'drawing-shape') {
        const start = mode.startSVG;
        let w = pt.x - start.x;
        let h = pt.y - start.y;

        // Shift constraint
        if (e.shiftKey) {
          if (s.activeTool === 'line') {
            // Snap to 0, 45, 90 degree angles
            const angle = Math.atan2(h, w);
            const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
            const length = Math.hypot(w, h);
            w = Math.cos(snapped) * length;
            h = Math.sin(snapped) * length;
          } else {
            const size = Math.max(Math.abs(w), Math.abs(h));
            w = w >= 0 ? size : -size;
            h = h >= 0 ? size : -size;
          }
        }

        const nx = w >= 0 ? start.x : start.x + w;
        const ny = h >= 0 ? start.y : start.y + h;

        if (s.activeTool === 'line') {
          s.updateNode(mode.nodeId, {
            x: Math.min(start.x, start.x + w),
            y: Math.min(start.y, start.y + h),
            x1: start.x, y1: start.y,
            x2: start.x + w, y2: start.y + h,
            width: Math.abs(w), height: Math.abs(h),
          } as any);
        } else {
          s.updateNode(mode.nodeId, {
            x: nx, y: ny,
            width: Math.abs(w), height: Math.abs(h),
          });
        }
        return;
      }

      if (mode.type === 'marquee') {
        s.updateDrag(pt);
        return;
      }
    },
    [screenToSVG]
  );

  const handleMouseUp = useCallback(() => {
    const mode = modeRef.current;

    if (mode.type === 'marquee') {
      // Select nodes in marquee bounds
      const s = useEditorStore.getState();
      if (s.dragStart && s.dragCurrent) {
        const x1 = Math.min(s.dragStart.x, s.dragCurrent.x);
        const y1 = Math.min(s.dragStart.y, s.dragCurrent.y);
        const x2 = Math.max(s.dragStart.x, s.dragCurrent.x);
        const y2 = Math.max(s.dragStart.y, s.dragCurrent.y);

        if (Math.abs(x2 - x1) > 2 || Math.abs(y2 - y1) > 2) {
          const hit: string[] = [];
          Object.values(s.nodes).forEach((n) => {
            if (!n.visible || n.locked) return;
            const layer = s.layers.find((l) => l.id === n.layerId);
            if (!layer?.visible || layer.locked) return;
            if (n.x < x2 && n.x + n.width > x1 && n.y < y2 && n.y + n.height > y1) {
              hit.push(n.id);
            }
          });
          if (hit.length > 0) {
            useEditorStore.setState({ selectedIds: hit });
          }
        }
      }
      s.endDrag();
    }

    modeRef.current = { type: 'none' };
  }, []);

  const artboard = artboards[0];
  const mode = modeRef.current;

  const cursorMap: Record<string, string> = {
    selection: 'default',
    'direct-selection': 'default',
    pen: 'crosshair',
    rectangle: 'crosshair',
    ellipse: 'crosshair',
    line: 'crosshair',
    text: 'text',
    hand: 'grab',
    zoom: 'zoom-in',
  };

  let cursor = cursorMap[activeTool] || 'default';
  if (isSpaceDown || mode.type === 'panning') cursor = 'grabbing';
  if (mode.type === 'resizing') {
    const resizeCursors = ['nw-resize', 'n-resize', 'ne-resize', 'e-resize', 'se-resize', 's-resize', 'sw-resize', 'w-resize'];
    cursor = resizeCursors[mode.handle];
  }
  if (mode.type === 'moving') cursor = 'move';

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-hidden bg-[#1E1E1E] relative"
      style={{ cursor }}
    >
      <svg
        ref={svgRef}
        className="w-full h-full"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <g
          transform={`translate(${containerSize.width / 2} ${containerSize.height / 2}) scale(${view.zoom}) translate(${view.panX} ${view.panY})`}
        >
          {/* Artboard shadow */}
          <rect
            x={artboard.x + 4}
            y={artboard.y + 4}
            width={artboard.width}
            height={artboard.height}
            fill="rgba(0,0,0,0.15)"
          />
          {/* Artboard background */}
          <rect
            x={artboard.x}
            y={artboard.y}
            width={artboard.width}
            height={artboard.height}
            fill="white"
          />

          {/* Scene objects */}
          <SVGRenderer />

          {/* Pen preview */}
          <PenPreview />

          {/* Marquee */}
          <MarqueeSelection />
        </g>
      </svg>

      {/* Zoom indicator */}
      <div className="absolute bottom-4 left-4 bg-[#2C2C2C] text-[#999] text-xs px-3 py-1.5 rounded-md font-mono">
        {Math.round(view.zoom * 100)}%
      </div>
    </div>
  );
}
