'use client';

import { useEffect } from 'react';
import { useEditorStore } from '@/store';

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      const meta = e.metaKey || e.ctrlKey;
      const shift = e.shiftKey;

      const store = useEditorStore.getState();

      // Tool shortcuts (only when not in input)
      if (!isInput && !meta) {
        switch (e.key.toLowerCase()) {
          case 'v': store.setTool('selection'); return;
          case 'a': store.setTool('direct-selection'); return;
          case 'p': store.setTool('pen'); return;
          case 'm': store.setTool('rectangle'); return;
          case 'l': store.setTool('ellipse'); return;
          case '\\': store.setTool('line'); return;
          case 't': store.setTool('text'); return;
          case 'h': store.setTool('hand'); return;
          case 'z': store.setTool('zoom'); return;
        }
      }

      // Delete
      if (!isInput && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        store.deleteSelected();
        return;
      }

      // Escape
      if (e.key === 'Escape') {
        if (store.penIsDrawing) {
          store.finishPenPath(false);
        } else {
          store.deselect();
        }
        return;
      }

      // Cmd shortcuts
      if (meta) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault();
            if (shift) store.redo();
            else store.undo();
            return;
          case 'a':
            if (!isInput) {
              e.preventDefault();
              store.selectAll();
            }
            return;
          case 'd':
            if (!isInput) {
              e.preventDefault();
              store.duplicateSelected();
            }
            return;
          case 'g':
            if (!isInput) {
              e.preventDefault();
              if (shift) store.ungroupSelected();
              else store.groupSelected();
            }
            return;
          case ']':
            e.preventDefault();
            if (shift) store.bringToFront();
            else store.bringForward();
            return;
          case '[':
            e.preventDefault();
            if (shift) store.sendToBack();
            else store.sendBackward();
            return;
          case '=':
          case '+':
            e.preventDefault();
            store.zoomIn();
            return;
          case '-':
            e.preventDefault();
            store.zoomOut();
            return;
          case '0':
            e.preventDefault();
            store.zoomToFit();
            return;
          case '1':
            e.preventDefault();
            store.resetZoom();
            return;
        }
      }

      // Arrow key nudge
      if (!isInput && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = shift ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        store.selectedIds.forEach((id) => {
          const node = store.nodes[id];
          if (node) {
            store.updateNode(id, { x: node.x + dx, y: node.y + dy });
          }
        });
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}
