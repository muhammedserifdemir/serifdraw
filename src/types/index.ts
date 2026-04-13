// SerifDraw - Core Types

export type ToolType =
  | 'selection'
  | 'direct-selection'
  | 'pen'
  | 'rectangle'
  | 'ellipse'
  | 'line'
  | 'text'
  | 'hand'
  | 'zoom';

export interface Point {
  x: number;
  y: number;
}

export interface HandlePoint {
  x: number;
  y: number;
}

export interface AnchorPoint {
  point: Point;
  handleIn: HandlePoint | null;
  handleOut: HandlePoint | null;
  type: 'corner' | 'smooth';
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GradientStop {
  color: string;
  offset: number; // 0-1
}

export interface LinearGradient {
  type: 'linear-gradient';
  angle: number; // degrees
  stops: GradientStop[];
}

export interface RadialGradient {
  type: 'radial-gradient';
  cx: number; // 0-1 relative to object
  cy: number; // 0-1 relative to object
  radius: number; // 0-1
  stops: GradientStop[];
}

export type Paint =
  | { type: 'solid'; color: string }
  | { type: 'none' }
  | LinearGradient
  | RadialGradient;

export interface StrokeStyle {
  color: string;
  width: number;
  linecap: 'butt' | 'round' | 'square';
  linejoin: 'miter' | 'round' | 'bevel';
  dasharray?: string;
}

export interface BaseNode {
  id: string;
  type: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  fill: Paint;
  stroke: StrokeStyle | null;
  opacity: number;
  visible: boolean;
  locked: boolean;
  layerId: string;
  groupId: string | null;
}

export interface RectNode extends BaseNode {
  type: 'rect';
  cornerRadius: number;
}

export interface EllipseNode extends BaseNode {
  type: 'ellipse';
}

export interface LineNode extends BaseNode {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PathNode extends BaseNode {
  type: 'path';
  anchors: AnchorPoint[];
  closed: boolean;
}

export interface TextNode extends BaseNode {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  textAlign: 'left' | 'center' | 'right';
}

export interface GroupNode extends BaseNode {
  type: 'group';
  children: string[]; // child node IDs
}

export type SceneNode = RectNode | EllipseNode | LineNode | PathNode | TextNode | GroupNode;

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
  children: string[]; // node IDs in order (bottom to top)
}

export interface Artboard {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Document {
  name: string;
  width: number;
  height: number;
  artboards: Artboard[];
  layers: Layer[];
  nodes: Record<string, SceneNode>;
}

export interface ViewState {
  zoom: number;
  panX: number;
  panY: number;
}

// Command pattern for undo/redo
export interface Command {
  execute: () => void;
  undo: () => void;
  description: string;
}
