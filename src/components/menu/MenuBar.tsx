'use client';

import { useState, useRef, useEffect } from 'react';
import { useEditorStore } from '@/store';

interface MenuItem {
  label: string;
  shortcut?: string;
  action?: () => void;
  separator?: boolean;
  disabled?: boolean;
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

export default function MenuBar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const store = useEditorStore();

  const handleExport = () => {
    const svg = store.exportSVG();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${store.documentName}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const menus: MenuGroup[] = [
    {
      label: 'File',
      items: [
        { label: 'Export SVG', shortcut: '⌘⇧S', action: handleExport },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: '⌘Z', action: store.undo },
        { label: 'Redo', shortcut: '⌘⇧Z', action: store.redo },
        { separator: true, label: '' },
        { label: 'Copy', shortcut: '⌘C' },
        { label: 'Paste', shortcut: '⌘V' },
        { label: 'Duplicate', shortcut: '⌘D', action: store.duplicateSelected },
        { separator: true, label: '' },
        { label: 'Delete', shortcut: '⌫', action: store.deleteSelected },
        { label: 'Select All', shortcut: '⌘A', action: store.selectAll },
      ],
    },
    {
      label: 'Object',
      items: [
        { label: 'Group', shortcut: '⌘G', action: store.groupSelected },
        { label: 'Ungroup', shortcut: '⌘⇧G', action: store.ungroupSelected },
        { separator: true, label: '' },
        { label: 'Bring Forward', shortcut: '⌘]', action: store.bringForward },
        { label: 'Send Backward', shortcut: '⌘[', action: store.sendBackward },
        { label: 'Bring to Front', shortcut: '⌘⇧]', action: store.bringToFront },
        { label: 'Send to Back', shortcut: '⌘⇧[', action: store.sendToBack },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Zoom In', shortcut: '⌘+', action: store.zoomIn },
        { label: 'Zoom Out', shortcut: '⌘-', action: store.zoomOut },
        { label: 'Zoom to Fit', shortcut: '⌘0', action: store.zoomToFit },
        { label: 'Actual Size', shortcut: '⌘1', action: store.resetZoom },
      ],
    },
  ];

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    if (openMenu) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openMenu]);

  return (
    <div
      ref={menuRef}
      className="h-8 bg-[#2C2C2C] border-b border-[#3C3C3C] flex items-center px-2 gap-0 select-none shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4 px-2">
        <div className="w-4 h-4 bg-gradient-to-br from-[#FF6B00] to-[#FF2D00] rounded-sm" />
        <span className="text-xs font-bold text-[#EEE] tracking-wide">SerifDraw</span>
      </div>

      {menus.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
            onMouseEnter={() => openMenu && setOpenMenu(menu.label)}
            className={`px-3 py-1 text-xs rounded transition-colors ${
              openMenu === menu.label
                ? 'bg-[#3C3C3C] text-white'
                : 'text-[#999] hover:text-white'
            }`}
          >
            {menu.label}
          </button>

          {openMenu === menu.label && (
            <div className="absolute top-full left-0 mt-0.5 bg-[#2C2C2C] border border-[#3C3C3C] rounded-md shadow-xl py-1 min-w-[200px] z-50">
              {menu.items.map((item, i) =>
                item.separator ? (
                  <div key={i} className="h-px bg-[#3C3C3C] my-1" />
                ) : (
                  <button
                    key={item.label}
                    onClick={() => {
                      item.action?.();
                      setOpenMenu(null);
                    }}
                    disabled={item.disabled}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-[#CCC] hover:bg-[#0D99FF] hover:text-white transition-colors disabled:opacity-40"
                  >
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <span className="text-[10px] text-[#666] ml-4">{item.shortcut}</span>
                    )}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
