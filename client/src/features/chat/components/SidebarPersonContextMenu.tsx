import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ContactGroup } from '../types/chat.types';
import '../../../styles/components/Sidebar.scss';

const MENU_WIDTH = 200;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export interface SidebarPersonContextMenuState {
  personId: string;
  x: number;
  y: number;
}

interface SidebarPersonContextMenuProps {
  state: SidebarPersonContextMenuState | null;
  groups: ContactGroup[];
  isPinned: boolean;
  canHideFromPeople: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  onHideFromPeople?: () => void;
  onAddToGroup: (groupId: string) => void;
  onRequestCreateGroup: () => void;
}

export const SidebarPersonContextMenu = ({
  state,
  groups,
  isPinned,
  canHideFromPeople,
  onClose,
  onTogglePin,
  onHideFromPeople,
  onAddToGroup,
  onRequestCreateGroup,
}: SidebarPersonContextMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [groupSubmenuOpen, setGroupSubmenuOpen] = useState(false);

  useLayoutEffect(() => {
    if (!state) {
      setPos(null);
      setGroupSubmenuOpen(false);
      return;
    }
    const left = clamp(state.x, 8, window.innerWidth - MENU_WIDTH - 8);
    const top = clamp(state.y, 8, window.innerHeight - 8);
    setPos({ top, left });
    setGroupSubmenuOpen(false);
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onContextMenu = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onDismiss = () => onClose();
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('resize', onDismiss);
    window.addEventListener('scroll', onDismiss, true);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onDismiss);
      window.removeEventListener('scroll', onDismiss, true);
    };
  }, [state, onClose]);

  if (!state || !pos) return null;

  return createPortal(
    <div
      ref={menuRef}
      className="sidebar__context-menu"
      role="menu"
      style={{ top: pos.top, left: pos.left }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onTogglePin();
          onClose();
        }}
      >
        {isPinned ? 'Unpin' : 'Pin to sidebar'}
      </button>

      <hr className="sidebar__context-menu-sep" />

      <button
        type="button"
        role="menuitem"
        className="sidebar__context-menu-submenu-trigger"
        aria-expanded={groupSubmenuOpen}
        onClick={() => setGroupSubmenuOpen((open) => !open)}
      >
        Add to group
        <span aria-hidden>›</span>
      </button>

      {groupSubmenuOpen && (
        <div className="sidebar__context-submenu" role="group" aria-label="Groups">
          {groups.length === 0 ? (
            <div className="sidebar__context-menu-hint">No groups yet</div>
          ) : (
            groups.map((group) => {
              const inGroup = group.members.some((member) => member._id === state.personId);
              return (
                <button
                  key={group._id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={inGroup}
                  disabled={inGroup}
                  onClick={() => {
                    onAddToGroup(group._id);
                    onClose();
                  }}
                >
                  {inGroup ? `${group.name} (added)` : group.name}
                </button>
              );
            })
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setGroupSubmenuOpen(false);
              onRequestCreateGroup();
              onClose();
            }}
          >
            Create new group…
          </button>
        </div>
      )}

      {canHideFromPeople && onHideFromPeople && (
        <>
          <hr className="sidebar__context-menu-sep" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onHideFromPeople();
              onClose();
            }}
          >
            Hide from People list
          </button>
        </>
      )}
    </div>,
    document.body,
  );
};