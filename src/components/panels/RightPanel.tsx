'use client';

import { useState } from 'react';
import PropertiesPanel from './PropertiesPanel';
import LayersPanel from './LayersPanel';
import ColorPalette from './ColorPalette';

type Tab = 'properties' | 'layers' | 'colors';

export default function RightPanel() {
  const [activeTab, setActiveTab] = useState<Tab>('properties');

  return (
    <div className="w-64 bg-[#2C2C2C] border-l border-[#3C3C3C] flex flex-col shrink-0 select-none">
      {/* Tab bar */}
      <div className="flex border-b border-[#3C3C3C]">
        {(['properties', 'layers', 'colors'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 text-xs py-2.5 font-medium uppercase tracking-wider transition-colors ${
              activeTab === tab
                ? 'text-[#0D99FF] border-b-2 border-[#0D99FF]'
                : 'text-[#666] hover:text-[#999]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'properties' && <PropertiesPanel />}
        {activeTab === 'layers' && <LayersPanel />}
        {activeTab === 'colors' && <ColorPalette />}
      </div>
    </div>
  );
}
