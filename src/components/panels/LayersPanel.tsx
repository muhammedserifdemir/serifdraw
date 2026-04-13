'use client';

import { useState } from 'react';
import { useEditorStore } from '@/store';

export default function LayersPanel() {
  const {
    layers, nodes, activeLayerId, selectedIds,
    setActiveLayer, toggleLayerVisibility, toggleLayerLock,
    addLayer, deleteLayer, renameLayer, select,
  } = useEditorStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [expandedLayers, setExpandedLayers] = useState<Set<string>>(new Set(layers.map((l) => l.id)));

  const toggleExpand = (id: string) => {
    setExpandedLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startRename = (id: string, name: string) => {
    setEditingId(id);
    setEditValue(name);
  };

  const commitRename = () => {
    if (editingId && editValue.trim()) {
      renameLayer(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#3C3C3C]">
        <span className="text-xs font-semibold text-[#CCC] uppercase tracking-wider">Layers</span>
        <button
          onClick={addLayer}
          className="text-[#999] hover:text-white transition-colors"
          title="Add Layer"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      {/* Layer list */}
      <div className="flex-1 overflow-y-auto">
        {[...layers].reverse().map((layer) => {
          const isActive = layer.id === activeLayerId;
          const isExpanded = expandedLayers.has(layer.id);
          const childNodes = layer.children.map((id) => nodes[id]).filter(Boolean);

          return (
            <div key={layer.id}>
              {/* Layer row */}
              <div
                className={`flex items-center gap-1 px-2 py-1.5 border-l-2 cursor-pointer group ${
                  isActive
                    ? 'bg-[#0D99FF15] border-[#0D99FF]'
                    : 'border-transparent hover:bg-[#3C3C3C50]'
                }`}
                onClick={() => setActiveLayer(layer.id)}
              >
                {/* Expand toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(layer.id);
                  }}
                  className="text-[#666] hover:text-[#999] w-4"
                >
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 10 10"
                    fill="currentColor"
                    className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                  >
                    <path d="M3 1l4 4-4 4z" />
                  </svg>
                </button>

                {/* Layer color dot */}
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: layer.color }}
                />

                {/* Name */}
                {editingId === layer.id ? (
                  <input
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => e.key === 'Enter' && commitRename()}
                    className="flex-1 bg-[#1E1E1E] text-[#EEE] text-xs px-1 py-0.5 rounded outline-none border border-[#0D99FF]"
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="flex-1 text-xs text-[#CCC] truncate"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startRename(layer.id, layer.name);
                    }}
                  >
                    {layer.name}
                  </span>
                )}

                {/* Visibility */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLayerVisibility(layer.id);
                  }}
                  className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                    !layer.visible ? '!opacity-100 text-[#666]' : 'text-[#999]'
                  }`}
                  title={layer.visible ? 'Hide' : 'Show'}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {layer.visible ? (
                      <>
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    ) : (
                      <>
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </>
                    )}
                  </svg>
                </button>

                {/* Lock */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLayerLock(layer.id);
                  }}
                  className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                    layer.locked ? '!opacity-100 text-[#F59E0B]' : 'text-[#999]'
                  }`}
                  title={layer.locked ? 'Unlock' : 'Lock'}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {layer.locked ? (
                      <>
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </>
                    ) : (
                      <>
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                      </>
                    )}
                  </svg>
                </button>

                {/* Delete */}
                {layers.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteLayer(layer.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-[#666] hover:text-[#F44] transition-all"
                    title="Delete Layer"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Child objects */}
              {isExpanded && childNodes.length > 0 && (
                <div className="ml-5">
                  {[...childNodes].reverse().map((node) => {
                    if (!node) return null;
                    const isSelected = selectedIds.includes(node.id);
                    return (
                      <div
                        key={node.id}
                        className={`flex items-center gap-2 px-2 py-1 cursor-pointer text-xs ${
                          isSelected
                            ? 'bg-[#0D99FF20] text-[#0D99FF]'
                            : 'text-[#999] hover:bg-[#3C3C3C50] hover:text-[#CCC]'
                        }`}
                        onClick={() => select(node.id)}
                      >
                        <span className="text-[10px] text-[#666] w-8">
                          {node.type === 'rect' && 'RECT'}
                          {node.type === 'ellipse' && 'ELLI'}
                          {node.type === 'path' && 'PATH'}
                          {node.type === 'line' && 'LINE'}
                          {node.type === 'text' && 'TEXT'}
                          {node.type === 'group' && 'GRP'}
                        </span>
                        <span className="truncate">{node.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
