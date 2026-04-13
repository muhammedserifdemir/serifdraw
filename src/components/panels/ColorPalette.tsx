'use client';

import { useEditorStore } from '@/store';
import type { Paint } from '@/types';

const PALETTES = {
  'Material': [
    '#F44336', '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3',
    '#03A9F4', '#00BCD4', '#009688', '#4CAF50', '#8BC34A', '#CDDC39',
    '#FFEB3B', '#FFC107', '#FF9800', '#FF5722', '#795548', '#607D8B',
  ],
  'Pastel': [
    '#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', '#E8BAFF',
    '#FFB3D9', '#FFD4B3', '#FFF0B3', '#B3FFD4', '#B3D4FF', '#D4B3FF',
    '#FF8A8A', '#FFBE8A', '#FFFF8A', '#8AFF8A', '#8ABEFF', '#BE8AFF',
  ],
  'Mono': [
    '#000000', '#111111', '#222222', '#333333', '#444444', '#555555',
    '#666666', '#777777', '#888888', '#999999', '#AAAAAA', '#BBBBBB',
    '#CCCCCC', '#DDDDDD', '#EEEEEE', '#FFFFFF', '#F5F5F5', '#FAFAFA',
  ],
  'Neon': [
    '#FF0080', '#FF00FF', '#8000FF', '#0040FF', '#00BFFF', '#00FF80',
    '#80FF00', '#FFFF00', '#FF8000', '#FF0040', '#FF0000', '#FF4040',
    '#FF69B4', '#DA70D6', '#BA55D3', '#7B68EE', '#6495ED', '#00CED1',
  ],
  'Earth': [
    '#8B4513', '#A0522D', '#CD853F', '#DEB887', '#D2B48C', '#BC8F8F',
    '#F4A460', '#DAA520', '#B8860B', '#D2691E', '#808000', '#6B8E23',
    '#556B2F', '#2E4023', '#1C3318', '#8FBC8F', '#3CB371', '#2E8B57',
  ],
};

type PaletteName = keyof typeof PALETTES;

export default function ColorPalette() {
  const { selectedIds, nodes, updateNode, setDefaultFill, defaultFill } = useEditorStore();

  const applyColor = (color: string) => {
    const fill: Paint = { type: 'solid', color };

    if (selectedIds.length > 0) {
      selectedIds.forEach((id) => {
        updateNode(id, { fill });
      });
    }
    setDefaultFill(fill);
  };

  const selectedFill = selectedIds.length === 1 ? nodes[selectedIds[0]]?.fill : null;
  const currentColor = selectedFill?.type === 'solid'
    ? selectedFill.color
    : (defaultFill.type === 'solid' ? defaultFill.color : null);

  return (
    <div className="flex flex-col gap-3 p-3 overflow-y-auto">
      {Object.entries(PALETTES).map(([name, colors]) => (
        <div key={name}>
          <div className="text-[10px] text-[#666] uppercase tracking-wider font-semibold mb-1.5">{name}</div>
          <div className="grid grid-cols-6 gap-1">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => applyColor(color)}
                className={`w-full aspect-square rounded-sm border transition-all hover:scale-110 ${
                  currentColor?.toUpperCase() === color.toUpperCase()
                    ? 'border-[#0D99FF] ring-1 ring-[#0D99FF] scale-110'
                    : 'border-[#3C3C3C] hover:border-[#666]'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
