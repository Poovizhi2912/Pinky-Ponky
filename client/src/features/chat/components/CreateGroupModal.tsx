import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import '../../../styles/components/CreateGroupModal.scss';

interface CreateGroupModalProps {
  open: boolean;
  currentUserId: string;
  people: User[];
  initialMemberIds?: string[];
  onClose: () => void;
  onCreate: (name: string, memberIds: string[]) => void;
}

export const CreateGroupModal = ({
  open,
  currentUserId,
  people,
  initialMemberIds = [],
  onClose,
  onCreate,
}: CreateGroupModalProps) => {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [memberSearch, setMemberSearch] = useState('');

  const candidates = useMemo(
    () =>
      people.filter((p) => p._id !== currentUserId).sort((a, b) => a.name.localeCompare(b.name)),
    [people, currentUserId],
  );

  const filteredCandidates = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (p) => p.name.toLowerCase().includes(q) || p.username.toLowerCase().includes(q),
    );
  }, [candidates, memberSearch]);

  useEffect(() => {
    if (!open) return;
    setName('');
    setMemberSearch('');
    setSelectedIds(new Set(initialMemberIds.filter((id) => id !== currentUserId)));
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open, currentUserId, initialMemberIds]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmed = name.trim();
  const canCreate = trimmed.length > 0;

  const toggleMember = (userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) return;
    onCreate(trimmed, [...selectedIds]);
  };

  return createPortal(
    <div
      className="create-group-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        className="create-group-modal__backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <form className="create-group-modal__panel" onSubmit={handleSubmit}>
        <h2 id={titleId} className="create-group-modal__title">
          Create New Group
        </h2>
        <p className="create-group-modal__subtitle">
          Name your group and pick who should be in the chat
        </p>
        <input
          ref={inputRef}
          type="text"
          className="create-group-modal__input"
          placeholder="Group name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={64}
          autoComplete="off"
        />

        <label className="create-group-modal__members-label">
          Add members ({selectedIds.size} selected)
        </label>
        <input
          type="search"
          className="create-group-modal__search"
          placeholder="Search people..."
          value={memberSearch}
          onChange={(e) => setMemberSearch(e.target.value)}
          autoComplete="off"
        />
        <ul className="create-group-modal__members" role="listbox" aria-multiselectable="true">
          {filteredCandidates.length === 0 ? (
            <li className="create-group-modal__members-empty">No people to add</li>
          ) : (
            filteredCandidates.map((person) => {
              const checked = selectedIds.has(person._id);
              return (
                <li key={person._id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={checked}
                    className={`create-group-modal__member${checked ? ' create-group-modal__member--selected' : ''}`}
                    onClick={() => toggleMember(person._id)}
                  >
                    <span
                      className={`create-group-modal__check${checked ? ' create-group-modal__check--on' : ''}`}
                      aria-hidden
                    />
                    <Avatar
                      name={person.name}
                      src={person.profilePicture}
                      size="sm"
                      isOnline={person.isOnline}
                      showStatus
                    />
                    <span className="create-group-modal__member-meta">
                      <span className="create-group-modal__member-name">{person.name}</span>
                      <span className="create-group-modal__member-user">@{person.username}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="create-group-modal__actions">
          <button
            type="button"
            className="create-group-modal__btn create-group-modal__btn--ghost"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="create-group-modal__btn create-group-modal__btn--primary"
            disabled={!canCreate}
          >
            Create
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
};