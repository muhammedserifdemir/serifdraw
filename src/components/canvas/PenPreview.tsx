'use client';

import { useEditorStore } from '@/store';
import { anchorsToPathD } from '@/utils/svg';

export default function PenPreview() {
  const { penPoints, penIsDrawing, defaultStroke, view } = useEditorStore();

  if (!penIsDrawing || penPoints.length === 0) return null;

  const d = anchorsToPathD(penPoints, false);
  const pointSize = 6 / view.zoom;
  const handleSize = 4 / view.zoom;

  return (
    <g pointerEvents="none">
      {/* Path preview */}
      {penPoints.length > 1 && (
        <path
          d={d}
          fill="none"
          stroke={defaultStroke?.color ?? '#333'}
          strokeWidth={(defaultStroke?.width ?? 1) / view.zoom}
          strokeDasharray={`${4 / view.zoom} ${2 / view.zoom}`}
        />
      )}
      {/* Anchor points */}
      {penPoints.map((a, i) => (
        <g key={i}>
          {/* Control handles */}
          {a.handleIn && (
            <>
              <line
                x1={a.point.x}
                y1={a.point.y}
                x2={a.handleIn.x}
                y2={a.handleIn.y}
                stroke="#0D99FF"
                strokeWidth={1 / view.zoom}
              />
              <circle
                cx={a.handleIn.x}
                cy={a.handleIn.y}
                r={handleSize / 2}
                fill="#0D99FF"
              />
            </>
          )}
          {a.handleOut && (
            <>
              <line
                x1={a.point.x}
                y1={a.point.y}
                x2={a.handleOut.x}
                y2={a.handleOut.y}
                stroke="#0D99FF"
                strokeWidth={1 / view.zoom}
              />
              <circle
                cx={a.handleOut.x}
                cy={a.handleOut.y}
                r={handleSize / 2}
                fill="#0D99FF"
              />
            </>
          )}
          {/* Anchor point */}
          <rect
            x={a.point.x - pointSize / 2}
            y={a.point.y - pointSize / 2}
            width={pointSize}
            height={pointSize}
            fill={i === 0 ? '#0D99FF' : 'white'}
            stroke="#0D99FF"
            strokeWidth={1.5 / view.zoom}
          />
        </g>
      ))}
    </g>
  );
}
