import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import type { Conversation, User } from '../types/chat.types';
import { Avatar } from './Avatar';
import { ConversationList } from './ConversationList';
import { UserSearch } from './UserSearch';
import './Sidebar.scss';

interface SidebarProps {
  currentUser: User;
  conversations: Conversation[];
  activeConversationId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversation: Conversation) => void;
  isLoading?: boolean;
}

export const Sidebar = ({
  currentUser,
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  isLoading = false,
}: SidebarProps) => {
  const { theme, toggleTheme } = useTheme();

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
            <span className="sidebar__user-sub">View profile</span>
          </div>
        </Link>
      </footer>
    </aside>
  );
};
