import { useMemo, useState } from 'react';
import type { ContactGroup, User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import '../../../styles/components/GroupInfoPanel.scss';

interface GroupInfoPanelProps {
  group: ContactGroup;
  currentUserId: string;
  directoryUsers: User[];
  isAddingMembers?: boolean;
  onAddMembers: (userIds: string[]) => void;
}

export const GroupInfoPanel = ({
  group,
  currentUserId,
  directoryUsers,
  isAddingMembers = false,
  onAddMembers,
}: GroupInfoPanelProps) => {
  const [addSearch, setAddSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const memberIds = useMemo(
    () => new Set(group.members.map((m) => String(m._id))),
    [group.members],
  );

  const sortedMembers = useMemo(
    () =>
      [...group.members].sort((a, b) => {
        if (group.createdBy && String(a._id) === String(group.createdBy)) return -1;
        if (group.createdBy && String(b._id) === String(group.createdBy)) return 1;
        return a.name.localeCompare(b.name);
      }),
    [group.members, group.createdBy],
  );

  const addCandidates = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return directoryUsers
      .filter((p) => String(p._id) !== String(currentUserId) && !memberIds.has(String(p._id)))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.username.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [addSearch, currentUserId, directoryUsers, memberIds]);

  const toggleAdd = (userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleAdd = () => {
    if (selectedIds.size === 0) return;
    onAddMembers([...selectedIds]);
    setSelectedIds(new Set());
    setAddSearch('');
  };

  return (
    <div className="group-info">
      <div className="group-info__hero">
        <span className="group-info__avatar" aria-hidden>
          {group.name.charAt(0).toUpperCase()}
        </span>
        <h4 className="group-info__name">{group.name}</h4>
        <p className="group-info__meta">{group.members.length} members</p>
      </div>

      <section className="group-info__section">
        <h5 className="group-info__section-title">Members</h5>
        <ul className="group-info__members">
          {sortedMembers.map((member) => (
            <li key={member._id} className="group-info__member">
              <Avatar
                name={member.name}
                src={member.profilePicture}
                size="sm"
                isOnline={member.isOnline}
                showStatus
              />
              <div className="group-info__member-meta">
                <span className="group-info__member-name">{member.name}</span>
                <span className="group-info__member-user">@{member.username}</span>
              </div>
              {group.createdBy && String(member._id) === String(group.createdBy) ? (
                <span className="group-info__badge">Admin</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="group-info__section">
        <h5 className="group-info__section-title">Add members</h5>
        <input
          type="search"
          className="group-info__search"
          placeholder="Search people..."
          value={addSearch}
          onChange={(e) => setAddSearch(e.target.value)}
          autoComplete="off"
        />
        <ul className="group-info__add-list">
          {addCandidates.length === 0 ? (
            <li className="group-info__add-empty">Everyone available is already in the group</li>
          ) : (
            addCandidates.map((person) => {
              const checked = selectedIds.has(person._id);
              return (
                <li key={person._id}>
                  <button
                    type="button"
                    className={`group-info__add-row${checked ? ' group-info__add-row--selected' : ''}`}
                    onClick={() => toggleAdd(person._id)}
                  >
                    <span
                      className={`group-info__check${checked ? ' group-info__check--on' : ''}`}
                      aria-hidden
                    />
                    <Avatar name={person.name} src={person.profilePicture} size="sm" showStatus={false} />
                    <span className="group-info__member-meta">
                      <span className="group-info__member-name">{person.name}</span>
                      <span className="group-info__member-user">@{person.username}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
        <button
          type="button"
          className="group-info__add-btn"
          disabled={selectedIds.size === 0 || isAddingMembers}
          onClick={handleAdd}
        >
          {isAddingMembers
            ? 'Adding...'
            : selectedIds.size === 0
              ? 'Add members'
              : `Add ${selectedIds.size} member${selectedIds.size === 1 ? '' : 's'}`}
        </button>
      </section>
    </div>
  );
};