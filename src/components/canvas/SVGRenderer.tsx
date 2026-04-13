'use client';

import { useEditorStore } from '@/store';
import type { SceneNode, Paint } from '@/types';
import { anchorsToPathD } from '@/utils/svg';
import { getGradientId } from '@/utils/svg';

function GradientDef({ nodeId, fill }: { nodeId: string; fill: Paint }) {
  const id = getGradientId(nodeId);

  if (fill.type === 'linear-gradient') {
    const rad = (fill.angle * Math.PI) / 180;
    const x1 = 0.5 - Math.cos(rad) * 0.5;
    const y1 = 0.5 - Math.sin(rad) * 0.5;
    const x2 = 0.5 + Math.cos(rad) * 0.5;
    const y2 = 0.5 + Math.sin(rad) * 0.5;

    return (
      <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
        {fill.stops.map((stop, i) => (
          <stop key={i} offset={`${stop.offset * 100}%`} stopColor={stop.color} />
        ))}
      </linearGradient>
    );
  }

  if (fill.type === 'radial-gradient') {
    return (
      <radialGradient id={id} cx={fill.cx} cy={fill.cy} r={fill.radius} fx={fill.cx} fy={fill.cy}>
        {fill.stops.map((stop, i) => (
          <stop key={i} offset={`${stop.offset * 100}%`} stopColor={stop.color} />
        ))}
      </radialGradient>
    );
  }

  return null;
}

function getFillValue(nodeId: string, fill: Paint): string {
  if (fill.type === 'solid') return fill.color;
  if (fill.type === 'linear-gradient' || fill.type === 'radial-gradient') {
    return `url(#${getGradientId(nodeId)})`;
  }
  return 'none';
}

function RenderNode({ node }: { node: SceneNode }) {
  const { selectedIds, hoveredId, select, setHovered, activeTool } = useEditorStore();
  const isSelected = selectedIds.includes(node.id);
  const isHovered = hoveredId === node.id;

  if (!node.visible) return null;

  const fill = getFillValue(node.id, node.fill);
  const hasGradient = node.fill.type === 'linear-gradient' || node.fill.type === 'radial-gradient';
  const strokeColor = node.stroke?.color ?? 'none';
  const strokeWidth = node.stroke?.width ?? 0;
  const transform = node.rotation
    ? `rotate(${node.rotation} ${node.x + node.width / 2} ${node.y + node.height / 2})`
    : undefined;

  const commonProps = {
    onMouseEnter: () => setHovered(node.id),
    onMouseLeave: () => setHovered(null),
    style: { cursor: activeTool === 'selection' ? 'move' : undefined, pointerEvents: 'all' as const },
    opacity: node.opacity,
  };

  const renderShape = () => {
    switch (node.type) {
      case 'rect':
        return (
          <rect
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            rx={node.cornerRadius}
            fill={fill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            transform={transform}
            {...commonProps}
          />
        );
      case 'ellipse':
        return (
          <ellipse
            cx={node.x + node.width / 2}
            cy={node.y + node.height / 2}
            rx={node.width / 2}
            ry={node.height / 2}
            fill={fill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            transform={transform}
            {...commonProps}
          />
        );
      case 'line':
        return (
          <line
            x1={node.x1}
            y1={node.y1}
            x2={node.x2}
            y2={node.y2}
            stroke={strokeColor}
            strokeWidth={strokeWidth || 2}
            strokeLinecap={node.stroke?.linecap}
            {...commonProps}
          />
        );
      case 'path': {
        const d = anchorsToPathD(node.anchors, node.closed);
        return (
          <path
            d={d}
            fill={fill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap={node.stroke?.linecap}
            strokeLinejoin={node.stroke?.linejoin}
            {...commonProps}
          />
        );
      }
      case 'text':
        return (
          <text
            x={node.x}
            y={node.y + node.fontSize}
            fontFamily={node.fontFamily}
            fontSize={node.fontSize}
            fontWeight={node.fontWeight}
            fill={fill}
            textAnchor={
              node.textAlign === 'center'
                ? 'middle'
                : node.textAlign === 'right'
                ? 'end'
                : 'start'
            }
            {...commonProps}
          >
            {node.text}
          </text>
        );
      default:
        return null;
    }
  };

  return (
    <g>
      {/* Gradient definitions */}
      {hasGradient && (
        <defs>
          <GradientDef nodeId={node.id} fill={node.fill} />
        </defs>
      )}
      {renderShape()}
      {/* Selection/hover indicator */}
      {(isSelected || isHovered) && node.type !== 'line' && (
        <rect
          x={node.x - 1}
          y={node.y - 1}
          width={node.width + 2}
          height={node.height + 2}
          fill="none"
          stroke={isSelected ? '#0D99FF' : '#0D99FF80'}
          strokeWidth={1.5 / useEditorStore.getState().view.zoom}
          strokeDasharray={isHovered && !isSelected ? '4 2' : undefined}
          pointerEvents="none"
        />
      )}
      {/* Resize handles */}
      {isSelected && activeTool === 'selection' && node.type !== 'line' && (
        <SelectionHandles node={node} />
      )}
    </g>
  );
}

function SelectionHandles({ node }: { node: SceneNode }) {
  const zoom = useEditorStore((s) => s.view.zoom);
  const size = 8 / zoom;
  const half = size / 2;

  const handles = [
    { x: node.x - half, y: node.y - half, cursor: 'nw-resize' },
    { x: node.x + node.width / 2 - half, y: node.y - half, cursor: 'n-resize' },
    { x: node.x + node.width - half, y: node.y - half, cursor: 'ne-resize' },
    { x: node.x + node.width - half, y: node.y + node.height / 2 - half, cursor: 'e-resize' },
    { x: node.x + node.width - half, y: node.y + node.height - half, cursor: 'se-resize' },
    { x: node.x + node.width / 2 - half, y: node.y + node.height - half, cursor: 's-resize' },
    { x: node.x - half, y: node.y + node.height - half, cursor: 'sw-resize' },
    { x: node.x - half, y: node.y + node.height / 2 - half, cursor: 'w-resize' },
  ];

  return (
    <g>
      {handles.map((h, i) => (
        <rect
          key={i}
          x={h.x}
          y={h.y}
          width={size}
          height={size}
          fill="white"
          stroke="#0D99FF"
          strokeWidth={1.5 / zoom}
          style={{ cursor: h.cursor }}
        />
      ))}
    </g>
  );
}

export default function SVGRenderer() {
  const { layers, nodes } = useEditorStore();

  return (
    <>
      {layers.map((layer) => {
        if (!layer.visible) return null;
        return (
          <g key={layer.id} id={layer.name}>
            {layer.children.map((nid) => {
              const node = nodes[nid];
              if (!node) return null;
              return <RenderNode key={nid} node={node} />;
            })}
          </g>
        );
      })}
    </>
  );
}
