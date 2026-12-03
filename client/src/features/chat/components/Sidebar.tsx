import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../../hooks/useTheme';
import type { Conversation, User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { ConversationList } from './ConversationList';
import { UserSearch } from './UserSearch';
import {
  getHiddenUserIds,
  getPinnedUserIds,
  hideUserFromSidebar,
  pinUser,
  unpinUser,
} from '../../../utils/sidebarPreferences';
import '../../../styles/components/Sidebar.scss';

interface SidebarProps {
  currentUser: User;
  conversations: Conversation[];
  activeConversationId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversation: Conversation) => void;
  searchResults?: User[];
  isSearchingUsers?: boolean;
  directoryUsers?: User[];
  isLoadingDirectory?: boolean;
  onRefreshDirectory?: () => void;
  onStartChat?: (user: User) => void;
  isLoading?: boolean;
}

const sortPeople = (people: User[], pinnedIds: string[]) => {
  const pinIndex = new Map(pinnedIds.map((id, i) => [id, i]));
  return [...people].sort((a, b) => {
    const aPin = pinIndex.has(a._id) ? pinIndex.get(a._id)! : Number.MAX_SAFE_INTEGER;
    const bPin = pinIndex.has(b._id) ? pinIndex.get(b._id)! : Number.MAX_SAFE_INTEGER;
    if (aPin !== bPin) return aPin - bPin;
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
};

export const Sidebar = ({
  currentUser,
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  searchResults = [],
  isSearchingUsers = false,
  directoryUsers = [],
  isLoadingDirectory = false,
  onRefreshDirectory,
  onStartChat,
  isLoading = false,
}: SidebarProps) => {
  const { theme, toggleTheme } = useTheme();
  const hasSearch = searchQuery.trim().length > 0;
  const [prefsVersion, bumpPrefs] = useState(0);

  const pinnedIds = useMemo(() => {
    void prefsVersion;
    return getPinnedUserIds();
  }, [prefsVersion]);

  const hiddenIds = useMemo(() => {
    void prefsVersion;
    return new Set(getHiddenUserIds());
  }, [prefsVersion]);

  const refreshPrefs = useCallback(() => {
    bumpPrefs((v) => v + 1);
    onRefreshDirectory?.();
  }, [onRefreshDirectory]);

  const directoryVisible = useMemo(
    () => sortPeople(directoryUsers.filter((p) => !hiddenIds.has(p._id)), pinnedIds),
    [directoryUsers, hiddenIds, pinnedIds],
  );

  const searchVisible = useMemo(
    () => sortPeople(searchResults, pinnedIds),
    [searchResults, pinnedIds],
  );

  const peopleToShow = hasSearch ? searchVisible : directoryVisible;
  const peopleLoading = hasSearch ? isSearchingUsers : isLoadingDirectory;

  const renderPersonActions = (person: User) => {
    const isPinned = pinnedIds.includes(person._id);
    const showDismiss = !hasSearch;
    return (
      <div className="sidebar__person-actions">
        <button
          type="button"
          className={`sidebar__person-icon-btn${isPinned ? ' sidebar__person-icon-btn--active' : ''}`}
          title={isPinned ? 'Unpin' : 'Pin to sidebar'}
          aria-label={isPinned ? 'Unpin user' : 'Pin user'}
          onClick={() => {
            if (isPinned) unpinUser(person._id);
            else pinUser(person._id);
            refreshPrefs();
          }}
        >
          📌
        </button>
        {showDismiss && (
          <button
            type="button"
            className="sidebar__person-icon-btn"
            title="Hide from People list (search can still find them)"
            aria-label="Hide from People list"
            onClick={() => {
              hideUserFromSidebar(person._id);
              refreshPrefs();
            }}
          >
            ✕
          </button>
        )}
      </div>
    );
  };

  return (
    <aside className="sidebar">
      <header className="sidebar__header">
        <div className="sidebar__brand">
          <span className="sidebar__brand-dot" />
          <h1 className="sidebar__title">Pinky-Ponky</h1>
        </div>

        <div className="sidebar__actions">
          <button
            type="button"
            className="sidebar__icon-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <Link to="/settings" className="sidebar__icon-btn" title="Settings" aria-label="Settings">
            ⚙️
          </Link>
        </div>
      </header>

      <div className="sidebar__search">
        <UserSearch value={searchQuery} onChange={onSearchChange} />
      </div>

      {onStartChat && (
        <div className="sidebar__people sidebar__people--directory">
          <div className="sidebar__section-title">
            {hasSearch ? 'Search results' : 'People'}
          </div>
          {peopleLoading ? (
            <div className="sidebar__people-state">
              <LoadingSpinner size="sm" label={hasSearch ? 'Searching users...' : 'Loading people...'} />
            </div>
          ) : peopleToShow.length === 0 ? (
            <div className="sidebar__people-state">
              {hasSearch ? 'No matching users found' : 'No users to show — try search or refresh later'}
            </div>
          ) : (
            <div className="sidebar__people-list">
              {peopleToShow.map((person) => (
                <div key={person._id} className="sidebar__person-item" onClick={() => onStartChat(person)}>
                  <Avatar
                    name={person.name}
                    src={person.profilePicture}
                    size="sm"
                    isOnline={person.isOnline}
                    showStatus
                  />
                  <div className="sidebar__person-meta">
                    <span className="sidebar__person-name">
                      {person.name}
                      {pinnedIds.includes(person._id) ? (
                        <span className="sidebar__pin-badge" title="Pinned">
                          {' '}
                          · pinned
                        </span>
                      ) : null}
                    </span>
                    <span className="sidebar__person-username">@{person.username}</span>
                  </div>
                  {renderPersonActions(person)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConversationList
        conversations={conversations}
        currentUserId={currentUser._id}
        activeConversationId={activeConversationId}
        isLoading={isLoading}
        onSelectConversation={onSelectConversation}
      />

      <footer className="sidebar__footer">
        <Link to="/profile" className="sidebar__user-link">
          <Avatar
            name={currentUser.name}
            src={currentUser.profilePicture}
            size="sm"
            isOnline={currentUser.isOnline}
            showStatus
          />
          <div className="sidebar__user-meta">
            <span className="sidebar__user-name">{currentUser.name}</span>
            <span className="sidebar__user-sub">@{currentUser.username}</span>
          </div>
        </Link>
      </footer>
    </aside>
  );
};