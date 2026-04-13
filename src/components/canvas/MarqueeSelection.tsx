'use client';

import { useEditorStore } from '@/store';

export default function MarqueeSelection() {
  const { isDragging, dragStart, dragCurrent, activeTool, view } = useEditorStore();

  if (!isDragging || !dragStart || !dragCurrent || activeTool !== 'selection') return null;

  const x = Math.min(dragStart.x, dragCurrent.x);
  const y = Math.min(dragStart.y, dragCurrent.y);
  const w = Math.abs(dragCurrent.x - dragStart.x);
  const h = Math.abs(dragCurrent.y - dragStart.y);

  if (w < 2 && h < 2) return null;

  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      fill="rgba(13, 153, 255, 0.08)"
      stroke="#0D99FF"
      strokeWidth={1 / view.zoom}
      strokeDasharray={`${4 / view.zoom} ${2 / view.zoom}`}
      pointerEvents="none"
    />
  );
}
