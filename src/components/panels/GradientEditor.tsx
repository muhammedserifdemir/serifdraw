'use client';

import { useState } from 'react';
import type { Paint, GradientStop, LinearGradient, RadialGradient } from '@/types';

interface GradientEditorProps {
  fill: Paint;
  onChange: (fill: Paint) => void;
}

const PRESET_GRADIENTS: Paint[] = [
  {
    type: 'linear-gradient',
    angle: 90,
    stops: [
      { color: '#FF6B6B', offset: 0 },
      { color: '#FFA94D', offset: 1 },
    ],
  },
  {
    type: 'linear-gradient',
    angle: 135,
    stops: [
      { color: '#845EF7', offset: 0 },
      { color: '#E64980', offset: 1 },
    ],
  },
  {
    type: 'linear-gradient',
    angle: 90,
    stops: [
      { color: '#22B8CF', offset: 0 },
      { color: '#7950F2', offset: 1 },
    ],
  },
  {
    type: 'linear-gradient',
    angle: 45,
    stops: [
      { color: '#FFD43B', offset: 0 },
      { color: '#FF922B', offset: 0.5 },
      { color: '#F03E3E', offset: 1 },
    ],
  },
  {
    type: 'linear-gradient',
    angle: 180,
    stops: [
      { color: '#087F5B', offset: 0 },
      { color: '#20C997', offset: 1 },
    ],
  },
  {
    type: 'linear-gradient',
    angle: 90,
    stops: [
      { color: '#1864AB', offset: 0 },
      { color: '#4DABF7', offset: 1 },
    ],
  },
  {
    type: 'radial-gradient',
    cx: 0.5,
    cy: 0.5,
    radius: 0.7,
    stops: [
      { color: '#FFE066', offset: 0 },
      { color: '#F06595', offset: 1 },
    ],
  },
  {
    type: 'radial-gradient',
    cx: 0.5,
    cy: 0.5,
    radius: 0.7,
    stops: [
      { color: '#FFFFFF', offset: 0 },
      { color: '#212529', offset: 1 },
    ],
  },
];

function gradientToCSS(fill: Paint): string {
  if (fill.type === 'linear-gradient') {
    const stops = fill.stops.map((s) => `${s.color} ${s.offset * 100}%`).join(', ');
    return `linear-gradient(${fill.angle}deg, ${stops})`;
  }
  if (fill.type === 'radial-gradient') {
    const stops = fill.stops.map((s) => `${s.color} ${s.offset * 100}%`).join(', ');
    return `radial-gradient(circle at ${fill.cx * 100}% ${fill.cy * 100}%, ${stops})`;
  }
  return 'transparent';
}

export default function GradientEditor({ fill, onChange }: GradientEditorProps) {
  const isGradient = fill.type === 'linear-gradient' || fill.type === 'radial-gradient';
  const [activeStopIdx, setActiveStopIdx] = useState(0);

  const gradientFill = isGradient ? (fill as LinearGradient | RadialGradient) : null;
  const stops = gradientFill?.stops ?? [];
  const activeStop = stops[activeStopIdx] ?? stops[0];

  const applyLinear = () => {
    onChange({
      type: 'linear-gradient',
      angle: 90,
      stops: [
        { color: fill.type === 'solid' ? fill.color : '#FF6B6B', offset: 0 },
        { color: '#4DABF7', offset: 1 },
      ],
    });
  };

  const applyRadial = () => {
    onChange({
      type: 'radial-gradient',
      cx: 0.5,
      cy: 0.5,
      radius: 0.7,
      stops: [
        { color: fill.type === 'solid' ? fill.color : '#FF6B6B', offset: 0 },
        { color: '#4DABF7', offset: 1 },
      ],
    });
  };

  const updateStop = (idx: number, updates: Partial<GradientStop>) => {
    if (!gradientFill) return;
    const newStops = gradientFill.stops.map((s, i) => (i === idx ? { ...s, ...updates } : s));
    onChange({ ...gradientFill, stops: newStops });
  };

  const addStop = () => {
    if (!gradientFill || stops.length >= 8) return;
    const newOffset = stops.length > 1 ? (stops[stops.length - 2].offset + stops[stops.length - 1].offset) / 2 : 0.5;
    const newStops = [...stops, { color: '#888888', offset: newOffset }].sort((a, b) => a.offset - b.offset);
    onChange({ ...gradientFill, stops: newStops });
  };

  const removeStop = (idx: number) => {
    if (!gradientFill || stops.length <= 2) return;
    const newStops = stops.filter((_, i) => i !== idx);
    onChange({ ...gradientFill, stops: newStops });
    if (activeStopIdx >= newStops.length) setActiveStopIdx(newStops.length - 1);
  };

  return (
    <div className="space-y-3">
      {/* Type selector */}
      <div className="flex gap-1">
        <button
          onClick={() => {
            if (fill.type === 'solid') return;
            onChange({ type: 'solid', color: stops[0]?.color ?? '#D9D9D9' });
          }}
          className={`flex-1 text-[10px] py-1 rounded ${
            fill.type === 'solid' ? 'bg-[#0D99FF] text-white' : 'bg-[#3C3C3C] text-[#999] hover:text-white'
          }`}
        >
          Solid
        </button>
        <button
          onClick={applyLinear}
          className={`flex-1 text-[10px] py-1 rounded ${
            fill.type === 'linear-gradient' ? 'bg-[#0D99FF] text-white' : 'bg-[#3C3C3C] text-[#999] hover:text-white'
          }`}
        >
          Linear
        </button>
        <button
          onClick={applyRadial}
          className={`flex-1 text-[10px] py-1 rounded ${
            fill.type === 'radial-gradient' ? 'bg-[#0D99FF] text-white' : 'bg-[#3C3C3C] text-[#999] hover:text-white'
          }`}
        >
          Radial
        </button>
      </div>

      {/* Gradient presets */}
      {isGradient && (
        <>
          <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold">Presets</div>
          <div className="grid grid-cols-4 gap-1.5">
            {PRESET_GRADIENTS.map((preset, i) => (
              <button
                key={i}
                onClick={() => onChange(preset)}
                className="w-full aspect-square rounded-md border border-[#3C3C3C] hover:border-[#0D99FF] transition-colors"
                style={{ background: gradientToCSS(preset) }}
              />
            ))}
          </div>

          {/* Gradient bar preview */}
          <div className="relative">
            <div
              className="w-full h-6 rounded border border-[#3C3C3C]"
              style={{ background: gradientToCSS(fill) }}
            />
            {/* Stop markers */}
            <div className="relative w-full h-4">
              {stops.map((stop, i) => (
                <button
                  key={i}
                  className={`absolute top-0 w-3 h-3 rounded-full border-2 -translate-x-1.5 transition-all ${
                    i === activeStopIdx ? 'border-[#0D99FF] scale-125' : 'border-[#666]'
                  }`}
                  style={{ left: `${stop.offset * 100}%`, backgroundColor: stop.color }}
                  onClick={() => setActiveStopIdx(i)}
                />
              ))}
            </div>
          </div>

          {/* Active stop controls */}
          {activeStop && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#666] w-10">Color</span>
                <input
                  type="color"
                  value={activeStop.color}
                  onChange={(e) => updateStop(activeStopIdx, { color: e.target.value })}
                  className="w-6 h-6 rounded cursor-pointer border border-[#3C3C3C] bg-transparent"
                />
                <input
                  type="text"
                  value={activeStop.color.toUpperCase()}
                  onChange={(e) => updateStop(activeStopIdx, { color: e.target.value })}
                  className="flex-1 bg-[#1E1E1E] text-[#CCC] text-xs px-2 py-1 rounded border border-[#3C3C3C] focus:border-[#0D99FF] outline-none font-mono"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#666] w-10">Pos</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(activeStop.offset * 100)}
                  onChange={(e) => updateStop(activeStopIdx, { offset: Number(e.target.value) / 100 })}
                  className="flex-1 accent-[#0D99FF]"
                />
                <span className="text-[10px] text-[#999] font-mono w-8 text-right">
                  {Math.round(activeStop.offset * 100)}%
                </span>
              </div>
            </div>
          )}

          {/* Angle (linear only) */}
          {fill.type === 'linear-gradient' && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#666] w-10">Angle</span>
              <input
                type="range"
                min="0"
                max="360"
                value={fill.angle}
                onChange={(e) => onChange({ ...fill, angle: Number(e.target.value) })}
                className="flex-1 accent-[#0D99FF]"
              />
              <span className="text-[10px] text-[#999] font-mono w-8 text-right">{fill.angle}°</span>
            </div>
          )}

          {/* Add/Remove stop buttons */}
          <div className="flex gap-2">
            <button
              onClick={addStop}
              disabled={stops.length >= 8}
              className="flex-1 text-[10px] py-1.5 rounded bg-[#3C3C3C] text-[#CCC] hover:bg-[#4C4C4C] disabled:opacity-30 transition-colors"
            >
              + Add Stop
            </button>
            <button
              onClick={() => removeStop(activeStopIdx)}
              disabled={stops.length <= 2}
              className="flex-1 text-[10px] py-1.5 rounded bg-[#3C3C3C] text-[#CCC] hover:bg-[#4C4C4C] disabled:opacity-30 transition-colors"
            >
              - Remove Stop
            </button>
          </div>
        </>
      )}
    </div>
  );
}
