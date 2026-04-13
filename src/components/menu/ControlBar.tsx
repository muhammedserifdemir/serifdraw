'use client';

import { useEditorStore } from '@/store';

export default function ControlBar() {
  const { activeTool, selectedIds, nodes } = useEditorStore();

  const toolNames: Record<string, string> = {
    selection: 'Selection Tool',
    'direct-selection': 'Direct Selection Tool',
    pen: 'Pen Tool',
    rectangle: 'Rectangle Tool',
    ellipse: 'Ellipse Tool',
    line: 'Line Segment Tool',
    text: 'Type Tool',
    hand: 'Hand Tool',
    zoom: 'Zoom Tool',
  };

  const node = selectedIds.length === 1 ? nodes[selectedIds[0]] : null;

  return (
    <div className="h-8 bg-[#252525] border-b border-[#3C3C3C] flex items-center px-4 gap-4 select-none shrink-0">
      <span className="text-[11px] text-[#999]">{toolNames[activeTool] || activeTool}</span>

      {node && (
        <>
          <div className="h-3 w-px bg-[#3C3C3C]" />
          <div className="flex items-center gap-3 text-[11px] text-[#777]">
            <span>
              <span className="text-[#555]">X:</span>{' '}
              <span className="text-[#AAA] font-mono">{Math.round(node.x)}</span>
            </span>
            <span>
              <span className="text-[#555]">Y:</span>{' '}
              <span className="text-[#AAA] font-mono">{Math.round(node.y)}</span>
            </span>
            <span>
              <span className="text-[#555]">W:</span>{' '}
              <span className="text-[#AAA] font-mono">{Math.round(node.width)}</span>
            </span>
            <span>
              <span className="text-[#555]">H:</span>{' '}
              <span className="text-[#AAA] font-mono">{Math.round(node.height)}</span>
            </span>
          </div>
        </>
      )}

      {selectedIds.length > 1 && (
        <>
          <div className="h-3 w-px bg-[#3C3C3C]" />
          <span className="text-[11px] text-[#777]">{selectedIds.length} objects</span>
        </>
      )}
    </div>
  );
}
