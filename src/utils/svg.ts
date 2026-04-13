import type { AnchorPoint } from '@/types';

export function anchorsToPathD(anchors: AnchorPoint[], closed: boolean): string {
  if (anchors.length === 0) return '';

  let d = `M ${anchors[0].point.x} ${anchors[0].point.y}`;

  for (let i = 1; i < anchors.length; i++) {
    const prev = anchors[i - 1];
    const curr = anchors[i];
    const cp1 = prev.handleOut || prev.point;
    const cp2 = curr.handleIn || curr.point;

    if (
      cp1.x === prev.point.x &&
      cp1.y === prev.point.y &&
      cp2.x === curr.point.x &&
      cp2.y === curr.point.y
    ) {
      d += ` L ${curr.point.x} ${curr.point.y}`;
    } else {
      d += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${curr.point.x} ${curr.point.y}`;
    }
  }

  if (closed && anchors.length > 1) {
    const last = anchors[anchors.length - 1];
    const first = anchors[0];
    const cp1 = last.handleOut || last.point;
    const cp2 = first.handleIn || first.point;

    if (
      cp1.x === last.point.x &&
      cp1.y === last.point.y &&
      cp2.x === first.point.x &&
      cp2.y === first.point.y
    ) {
      d += ' Z';
    } else {
      d += ` C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${first.point.x} ${first.point.y} Z`;
    }
  }

  return d;
}

import type { Paint } from '@/types';

export function getNodeFill(fill: Paint): string {
  if (fill.type === 'solid') return fill.color;
  if (fill.type === 'none') return 'none';
  // Gradients are handled via url(#id) in SVGRenderer
  return 'none';
}

export function getGradientId(nodeId: string): string {
  return `grad-${nodeId}`;
}
