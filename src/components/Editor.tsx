'use client';

import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import MenuBar from './menu/MenuBar';
import ControlBar from './menu/ControlBar';
import Toolbar from './toolbar/Toolbar';
import Canvas from './canvas/Canvas';
import RightPanel from './panels/RightPanel';

export default function Editor() {
  useKeyboardShortcuts();

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#1E1E1E] text-white">
      <MenuBar />
      <ControlBar />
      <div className="flex flex-1 overflow-hidden">
        <Toolbar />
        <Canvas />
        <RightPanel />
      </div>
    </div>
  );
}
