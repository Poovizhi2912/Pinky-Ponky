import { Link } from 'react-router-dom';
import { useTheme } from '../../../context/ThemeContext';
import type { Conversation, User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { ConversationList } from './ConversationList';
import { UserSearch } from './UserSearch';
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
  onStartChat?: (user: User) => void;
  isLoading?: boolean;
}

export const Sidebar = ({
  currentUser,
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  searchResults = [],
  isSearchingUsers = false,
  onStartChat,
  isLoading = false,
}: SidebarProps) => {
  const { theme, toggleTheme } = useTheme();
  const hasSearch = searchQuery.trim().length > 0;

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

      {hasSearch && onStartChat && (
        <div className="sidebar__people">
          <div className="sidebar__section-title">People</div>
          {isSearchingUsers ? (
            <div className="sidebar__people-state">
              <LoadingSpinner size="sm" label="Searching users..." />
            </div>
          ) : searchResults.length === 0 ? (
            <div className="sidebar__people-state">No matching users found</div>
          ) : (
            <div className="sidebar__people-list">
              {searchResults.map((person) => (
                <div key={person._id} className="sidebar__person-item">
                  <Avatar
                    name={person.name}
                    src={person.profilePicture}
                    size="sm"
                    isOnline={person.isOnline}
                    showStatus
                  />
                  <div className="sidebar__person-meta">
                    <span className="sidebar__person-name">{person.name}</span>
                    <span className="sidebar__person-username">@{person.username}</span>
                  </div>
                  <button
                    type="button"
                    className="sidebar__message-btn"
                    onClick={() => onStartChat(person)}
                  >
                    Message
                  </button>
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
