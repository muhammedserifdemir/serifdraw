'use client';

import { useEditorStore } from '@/store';
import type { ToolType } from '@/types';

interface ToolItem {
  id: ToolType;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}

function ToolIcon({ d, viewBox = '0 0 24 24' }: { d: string; viewBox?: string }) {
  return (
    <svg width="20" height="20" viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const tools: (ToolItem | 'separator')[] = [
  {
    id: 'selection',
    label: 'Selection Tool',
    shortcut: 'V',
    icon: <ToolIcon d="M4 4l7.07 17 2.51-7.39L21 11.07z" />,
  },
  {
    id: 'direct-selection',
    label: 'Direct Selection',
    shortcut: 'A',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4l7.07 17 2.51-7.39L21 11.07z" strokeDasharray="3 2" />
      </svg>
    ),
  },
  'separator',
  {
    id: 'pen',
    label: 'Pen Tool',
    shortcut: 'P',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="M2 2l7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </svg>
    ),
  },
  'separator',
  {
    id: 'rectangle',
    label: 'Rectangle',
    shortcut: 'M',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="3" width="18" height="18" rx="1" />
      </svg>
    ),
  },
  {
    id: 'ellipse',
    label: 'Ellipse',
    shortcut: 'L',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
  {
    id: 'line',
    label: 'Line',
    shortcut: '\\',
    icon: <ToolIcon d="M5 19L19 5" />,
  },
  'separator',
  {
    id: 'text',
    label: 'Type Tool',
    shortcut: 'T',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="4 7 4 4 20 4 20 7" />
        <line x1="9.5" y1="20" x2="14.5" y2="20" />
        <line x1="12" y1="4" x2="12" y2="20" />
      </svg>
    ),
  },
  'separator',
  {
    id: 'hand',
    label: 'Hand Tool',
    shortcut: 'H',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 11V6a2 2 0 0 0-4 0v1" />
        <path d="M14 10V4a2 2 0 0 0-4 0v2" />
        <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
        <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
      </svg>
    ),
  },
  {
    id: 'zoom',
    label: 'Zoom Tool',
    shortcut: 'Z',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" />
        <path d="M11 8v6" />
        <path d="M8 11h6" />
      </svg>
    ),
  },
];

export default function Toolbar() {
  const { activeTool, setTool, defaultFill, defaultStroke } = useEditorStore();

  return (
    <div className="w-12 bg-[#2C2C2C] border-r border-[#3C3C3C] flex flex-col items-center pt-2 gap-0.5 select-none shrink-0">
      {tools.map((item, i) => {
        if (item === 'separator') {
          return <div key={`sep-${i}`} className="w-6 h-px bg-[#3C3C3C] my-1.5" />;
        }
        const isActive = activeTool === item.id;
        return (
          <button
            key={item.id}
            title={`${item.label} (${item.shortcut})`}
            onClick={() => setTool(item.id)}
            className={`
              w-9 h-9 flex items-center justify-center rounded-md transition-colors
              ${isActive
                ? 'bg-[#0D99FF] text-white'
                : 'text-[#999] hover:text-white hover:bg-[#3C3C3C]'
              }
            `}
          >
            {item.icon}
          </button>
        );
      })}

      {/* Fill/Stroke preview at bottom */}
      <div className="mt-auto mb-3 flex flex-col items-center gap-2">
        <div className="relative w-8 h-8">
          {/* Fill */}
          <div
            className="absolute top-0 left-0 w-6 h-6 rounded-sm border border-[#555] cursor-pointer"
            style={{
              backgroundColor: defaultFill.type === 'solid' ? defaultFill.color : 'transparent',
              backgroundImage:
                defaultFill.type === 'none'
                  ? 'linear-gradient(45deg, #f00 49%, transparent 49%, transparent 51%, #f00 51%)'
                  : undefined,
            }}
            title="Fill Color"
          />
          {/* Stroke */}
          <div
            className="absolute bottom-0 right-0 w-6 h-6 rounded-sm border-2 cursor-pointer"
            style={{
              borderColor: defaultStroke?.color ?? '#333',
              backgroundColor: 'transparent',
            }}
            title="Stroke Color"
          />
        </div>
      </div>
    </div>
  );
}
