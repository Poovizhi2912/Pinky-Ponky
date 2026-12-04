import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../../hooks/useTheme';
import type { Conversation, User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { ConversationList } from './ConversationList';
import { ConversationItem } from './ConversationItem';
import { UserSearch } from './UserSearch';
import {
  getHiddenUserIds,
  getPinnedUserIds,
  getSidebarPeopleFilter,
  pinUser,
  setSidebarPeopleFilter,
  unpinUser,
  type SidebarPeopleFilter,
} from '../../../utils/sidebarPreferences';
import '../../../styles/components/Sidebar.scss';
import { DarkThemeIcon, LightThemeIcon, PinIcon, SettingsIcon } from '../../../assets/ExportIcons';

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
  const [peopleFilter, setPeopleFilter] = useState<SidebarPeopleFilter>(() =>
    getSidebarPeopleFilter(),
  );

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
    () =>
      sortPeople(
        directoryUsers.filter((p) => p._id !== currentUser._id && !hiddenIds.has(p._id)),
        pinnedIds,
      ),
    [directoryUsers, currentUser._id, hiddenIds, pinnedIds],
  );

  const recentVisible = useMemo(() => {
    const pinIndex = new Map(pinnedIds.map((id, i) => [id, i]));
    const recencyOrder = new Map<string, number>();
    const sortedConvs = [...conversations].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );

    sortedConvs.forEach((conv, index) => {
      const peer = conv.participants.find((p) => p._id !== currentUser._id);
      if (peer && !recencyOrder.has(peer._id)) {
        recencyOrder.set(peer._id, index);
      }
    });

    const peers: User[] = [];
    const seen = new Set<string>();
    for (const conv of sortedConvs) {
      const peer = conv.participants.find((p) => p._id !== currentUser._id);
      if (!peer || seen.has(peer._id)) continue;
      seen.add(peer._id);
      peers.push(peer);
    }

    return peers.sort((a, b) => {
      const aPin = pinIndex.has(a._id) ? pinIndex.get(a._id)! : Number.MAX_SAFE_INTEGER;
      const bPin = pinIndex.has(b._id) ? pinIndex.get(b._id)! : Number.MAX_SAFE_INTEGER;
      if (aPin !== bPin) return aPin - bPin;
      return (recencyOrder.get(a._id) ?? 0) - (recencyOrder.get(b._id) ?? 0);
    });
  }, [conversations, currentUser._id, pinnedIds]);

  const searchVisible = useMemo(
    () => sortPeople(searchResults, pinnedIds),
    [searchResults, pinnedIds],
  );

  const conversationByPeerId = useMemo(() => {
    const map = new Map<string, Conversation>();
    for (const conv of conversations) {
      const peer = conv.participants.find((p) => p._id !== currentUser._id);
      if (peer) map.set(peer._id, conv);
    }
    return map;
  }, [conversations, currentUser._id]);

  /** In All/search: peers with a chat appear once (conversations list, or People if pinned). */
  const peopleToShow = useMemo(() => {
    const base = hasSearch
      ? searchVisible
      : peopleFilter === 'recent'
        ? recentVisible
        : directoryVisible;

    const withoutConversationDupes =
      peopleFilter === 'recent'
        ? base
        : base.filter((person) => {
            if (!conversationByPeerId.has(person._id)) return true;
            return pinnedIds.includes(person._id);
          });

    const seen = new Set<string>();
    return withoutConversationDupes.filter((person) => {
      if (seen.has(person._id)) return false;
      seen.add(person._id);
      return true;
    });
  }, [
    conversationByPeerId,
    directoryVisible,
    hasSearch,
    peopleFilter,
    pinnedIds,
    recentVisible,
    searchVisible,
  ]);

  const peopleLoading = hasSearch ? isSearchingUsers : isLoadingDirectory;

  const recentConversations = useMemo(() => {
    const pinIndex = new Map(pinnedIds.map((id, i) => [id, i]));
    const sorted = [...conversations].filter((conv) => {
      const peer = conv.participants.find((p) => p._id !== currentUser._id);
      return Boolean(peer);
    });
    sorted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return [...sorted].sort((a, b) => {
      const peerA = a.participants.find((p) => p._id !== currentUser._id);
      const peerB = b.participants.find((p) => p._id !== currentUser._id);
      const aPin = peerA && pinIndex.has(peerA._id) ? pinIndex.get(peerA._id)! : Number.MAX_SAFE_INTEGER;
      const bPin = peerB && pinIndex.has(peerB._id) ? pinIndex.get(peerB._id)! : Number.MAX_SAFE_INTEGER;
      if (aPin !== bPin) return aPin - bPin;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [conversations, currentUser._id, pinnedIds]);

  const conversationsForList = useMemo(() => {
    if (peopleFilter === 'recent') return [];

    const pinned = new Set(pinnedIds);
    const seenPeerIds = new Set<string>();

    return conversations.filter((conv) => {
      const peer = conv.participants.find((p) => p._id !== currentUser._id);
      if (!peer) return false;
      if (pinned.has(peer._id)) return false;
      if (seenPeerIds.has(peer._id)) return false;
      seenPeerIds.add(peer._id);
      return true;
    });
  }, [conversations, currentUser._id, peopleFilter, pinnedIds]);

  const showConversationList = hasSearch || peopleFilter === 'all';

  const showRecentAsConversations = peopleFilter === 'recent' && !hasSearch;

  const handlePeopleFilterChange = (filter: SidebarPeopleFilter) => {
    setPeopleFilter(filter);
    setSidebarPeopleFilter(filter);
  };

  const renderPersonActions = (person: User) => {
    const isPinned = pinnedIds.includes(person._id);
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
          <PinIcon />
        </button>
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
            {theme === 'light' ? <LightThemeIcon /> : <DarkThemeIcon />}
          </button>
          <Link to="/settings" className="sidebar__icon-btn" title="Settings" aria-label="Settings">
            <SettingsIcon />
          </Link>
        </div>
      </header>

      <div className="sidebar__search">
        <div className="sidebar__search-field">
          <UserSearch value={searchQuery} onChange={onSearchChange} />
        </div>
        {onStartChat && !hasSearch && (
          <div
            className="sidebar__people-filter"
            role="group"
            aria-label="People list filter"
          >
            <button
              type="button"
              className={`sidebar__people-filter-btn${peopleFilter === 'all' ? ' sidebar__people-filter-btn--active' : ''
                }`}
              onClick={() => handlePeopleFilterChange('all')}
              aria-pressed={peopleFilter === 'all'}
              title="Show all people"
            >
              All
            </button>
            <button
              type="button"
              className={`sidebar__people-filter-btn${peopleFilter === 'recent' ? ' sidebar__people-filter-btn--active' : ''
                }`}
              onClick={() => handlePeopleFilterChange('recent')}
              aria-pressed={peopleFilter === 'recent'}
              title="Show people you have chatted with recently"
            >
              Recent
            </button>
          </div>
        )}
      </div>

      <div className="sidebar__body">
      {onStartChat && (
        <div
          className={`sidebar__people sidebar__people--directory${
            showRecentAsConversations ? ' sidebar__people--recent' : ''
          }`}
        >
          <div className="sidebar__section-title">
            {hasSearch ? 'Search results' : peopleFilter === 'recent' ? 'Recent' : 'People'}
          </div>
          {peopleLoading ? (
            <div className="sidebar__people-state">
              <LoadingSpinner size="sm" label={hasSearch ? 'Searching users...' : 'Loading people...'} />
            </div>
          ) : showRecentAsConversations && recentConversations.length === 0 ? (
            <div className="sidebar__people-state">
              No recent chats yet — switch to All or start a conversation
            </div>
          ) : !showRecentAsConversations && peopleToShow.length === 0 ? (
            <div className="sidebar__people-state">
              {hasSearch
                ? 'No matching users found'
                : 'No users to show — try search or refresh later'}
            </div>
          ) : showRecentAsConversations ? (
            <div className="sidebar__people-list sidebar__people-list--chats">
              {recentConversations.map((conv) => (
                <ConversationItem
                  key={conv._id}
                  conversation={conv}
                  currentUserId={currentUser._id}
                  isActive={conv._id === activeConversationId}
                  onSelect={onSelectConversation}
                />
              ))}
            </div>
          ) : (
            <div className="sidebar__people-list">
              {peopleToShow.map((person) => {
                const pinnedConv = pinnedIds.includes(person._id)
                  ? conversationByPeerId.get(person._id)
                  : undefined;
                if (pinnedConv) {
                  return (
                    <div
                      key={person._id}
                      className="sidebar__person-row sidebar__person-row--conversation"
                    >
                      <ConversationItem
                        conversation={pinnedConv}
                        currentUserId={currentUser._id}
                        isActive={pinnedConv._id === activeConversationId}
                        onSelect={onSelectConversation}
                      />
                      {renderPersonActions(person)}
                    </div>
                  );
                }
                return (
                  <div
                    key={person._id}
                    className="sidebar__person-item"
                    onClick={() => onStartChat(person)}
                  >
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {showConversationList && (
        <ConversationList
          conversations={conversationsForList}
          currentUserId={currentUser._id}
          activeConversationId={activeConversationId}
          isLoading={isLoading}
          onSelectConversation={onSelectConversation}
        />
      )}
      </div>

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