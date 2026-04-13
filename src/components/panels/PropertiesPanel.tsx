'use client';

import { useEditorStore } from '@/store';
import type { SceneNode, RectNode, TextNode, Paint } from '@/types';
import GradientEditor from './GradientEditor';

function NumberInput({
  label,
  value,
  onChange,
  step = 1,
  min,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] text-[#666] w-3 shrink-0 font-medium">{label}</span>
      <input
        type="number"
        value={Math.round(value * 100) / 100}
        onChange={(e) => onChange(Number(e.target.value))}
        step={step}
        min={min}
        className="w-full bg-[#1E1E1E] text-[#CCC] text-xs px-2 py-1 rounded border border-[#3C3C3C] focus:border-[#0D99FF] outline-none font-mono"
      />
    </div>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-[#666] shrink-0 font-medium">{label}</span>
      <div className="flex items-center gap-1.5 flex-1">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 rounded cursor-pointer border border-[#3C3C3C] bg-transparent"
        />
        <input
          type="text"
          value={value.toUpperCase()}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-[#1E1E1E] text-[#CCC] text-xs px-2 py-1 rounded border border-[#3C3C3C] focus:border-[#0D99FF] outline-none font-mono"
        />
      </div>
    </div>
  );
}

export default function PropertiesPanel() {
  const { selectedIds, nodes, updateNode, defaultFill, defaultStroke, setDefaultFill, setDefaultStroke } = useEditorStore();

  if (selectedIds.length === 0) {
    return (
      <div className="flex flex-col gap-4 p-3">
        <div className="text-xs text-[#666] text-center py-8">
          No selection
        </div>
        {/* Default fill/stroke */}
        <div className="space-y-3">
          <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold">Default Style</div>
          <ColorInput
            label="Fill"
            value={defaultFill.type === 'solid' ? defaultFill.color : '#D9D9D9'}
            onChange={(c) => setDefaultFill({ type: 'solid', color: c })}
          />
          <ColorInput
            label="Stroke"
            value={defaultStroke?.color ?? '#333333'}
            onChange={(c) =>
              setDefaultStroke(
                defaultStroke ? { ...defaultStroke, color: c } : { color: c, width: 1, linecap: 'round', linejoin: 'round' }
              )
            }
          />
          {defaultStroke && (
            <NumberInput
              label="W"
              value={defaultStroke.width}
              onChange={(v) => setDefaultStroke({ ...defaultStroke, width: v })}
              min={0}
              step={0.5}
            />
          )}
        </div>
      </div>
    );
  }

  if (selectedIds.length > 1) {
    return (
      <div className="p-3 text-xs text-[#999]">
        {selectedIds.length} objects selected
      </div>
    );
  }

  const node = nodes[selectedIds[0]];
  if (!node) return null;

  const update = (changes: Partial<SceneNode>) => updateNode(node.id, changes);

  const fillColor = node.fill.type === 'solid' ? node.fill.color : '#FFFFFF';
  const hasStroke = !!node.stroke;

  return (
    <div className="flex flex-col gap-4 p-3 overflow-y-auto">
      {/* Name */}
      <div>
        <input
          value={node.name}
          onChange={(e) => update({ name: e.target.value })}
          className="w-full bg-[#1E1E1E] text-[#EEE] text-sm px-2 py-1.5 rounded border border-[#3C3C3C] focus:border-[#0D99FF] outline-none font-medium"
        />
      </div>

      {/* Position & Size */}
      <div>
        <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold mb-2">Transform</div>
        <div className="grid grid-cols-2 gap-2">
          <NumberInput label="X" value={node.x} onChange={(v) => update({ x: v })} />
          <NumberInput label="Y" value={node.y} onChange={(v) => update({ y: v })} />
          <NumberInput label="W" value={node.width} onChange={(v) => update({ width: v })} min={0} />
          <NumberInput label="H" value={node.height} onChange={(v) => update({ height: v })} min={0} />
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2">
          <NumberInput label="R" value={node.rotation} onChange={(v) => update({ rotation: v })} step={1} />
          <NumberInput
            label="O"
            value={Math.round(node.opacity * 100)}
            onChange={(v) => update({ opacity: Math.min(100, Math.max(0, v)) / 100 })}
            min={0}
            step={5}
          />
        </div>
      </div>

      {/* Corner radius for rects */}
      {node.type === 'rect' && (
        <div>
          <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold mb-2">Corner</div>
          <NumberInput
            label="R"
            value={(node as RectNode).cornerRadius}
            onChange={(v) => update({ cornerRadius: v } as Partial<RectNode>)}
            min={0}
          />
        </div>
      )}

      {/* Fill */}
      {node.type !== 'line' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-[#666] uppercase tracking-wider font-semibold">Fill</span>
            <button
              onClick={() =>
                update({
                  fill: node.fill.type === 'none' ? { type: 'solid', color: '#D9D9D9' } : { type: 'none' },
                })
              }
              className={`text-[10px] px-1.5 py-0.5 rounded ${
                node.fill.type !== 'none' ? 'bg-[#0D99FF30] text-[#0D99FF]' : 'bg-[#3C3C3C] text-[#666]'
              }`}
            >
              {node.fill.type !== 'none' ? 'ON' : 'OFF'}
            </button>
          </div>
          {node.fill.type !== 'none' && (
            <GradientEditor
              fill={node.fill}
              onChange={(f: Paint) => update({ fill: f })}
            />
          )}
          {node.fill.type === 'solid' && (
            <div className="mt-2">
              <ColorInput
                label=""
                value={fillColor}
                onChange={(c) => update({ fill: { type: 'solid', color: c } })}
              />
            </div>
          )}
        </div>
      )}

      {/* Stroke */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] text-[#666] uppercase tracking-wider font-semibold">Stroke</span>
          <button
            onClick={() =>
              update({
                stroke: hasStroke ? null : { color: '#333333', width: 1, linecap: 'round', linejoin: 'round' },
              })
            }
            className={`text-[10px] px-1.5 py-0.5 rounded ${
              hasStroke ? 'bg-[#0D99FF30] text-[#0D99FF]' : 'bg-[#3C3C3C] text-[#666]'
            }`}
          >
            {hasStroke ? 'ON' : 'OFF'}
          </button>
        </div>
        {hasStroke && node.stroke && (
          <div className="space-y-2">
            <ColorInput
              label=""
              value={node.stroke.color}
              onChange={(c) => update({ stroke: { ...node.stroke!, color: c } })}
            />
            <NumberInput
              label="W"
              value={node.stroke.width}
              onChange={(v) => update({ stroke: { ...node.stroke!, width: v } })}
              min={0}
              step={0.5}
            />
          </div>
        )}
      </div>

      {/* Text properties */}
      {node.type === 'text' && (
        <div>
          <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold mb-2">Text</div>
          <div className="space-y-2">
            <textarea
              value={(node as TextNode).text}
              onChange={(e) => update({ text: e.target.value } as Partial<TextNode>)}
              rows={3}
              className="w-full bg-[#1E1E1E] text-[#CCC] text-xs px-2 py-1.5 rounded border border-[#3C3C3C] focus:border-[#0D99FF] outline-none resize-none"
            />
            <NumberInput
              label="Sz"
              value={(node as TextNode).fontSize}
              onChange={(v) => update({ fontSize: v } as Partial<TextNode>)}
              min={1}
            />
            <NumberInput
              label="Wt"
              value={(node as TextNode).fontWeight}
              onChange={(v) => update({ fontWeight: v } as Partial<TextNode>)}
              step={100}
              min={100}
            />
            <div className="flex gap-1">
              {(['left', 'center', 'right'] as const).map((align) => (
                <button
                  key={align}
                  onClick={() => update({ textAlign: align } as Partial<TextNode>)}
                  className={`flex-1 text-[10px] py-1 rounded ${
                    (node as TextNode).textAlign === align
                      ? 'bg-[#0D99FF] text-white'
                      : 'bg-[#3C3C3C] text-[#999] hover:text-white'
                  }`}
                >
                  {align[0].toUpperCase() + align.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
