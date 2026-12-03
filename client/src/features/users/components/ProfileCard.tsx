import { Avatar } from '../../../components/Avatar';
import { formatLastSeen } from '../../../utils/formatTime';
import type { User } from '../types/user.types';
import { OnlineStatus } from './OnlineStatus';
import '../../../styles/components/ProfileCard.scss';

interface ProfileCardProps {
  user: User;
  compact?: boolean;
}

export const ProfileCard = ({ user, compact = false }: ProfileCardProps) => {
  return (
    <div className={`profile-card ${compact ? 'profile-card--compact' : ''}`}>
      <Avatar
        name={user.name}
        src={user.profilePicture}
        size="lg"
        isOnline={user.isOnline}
        showStatus
      />
      <div className="profile-card__identity">
        <h3 className="profile-card__name">{user.name}</h3>
        <p className="profile-card__username">@{user.username}</p>
        {user.email && <p className="profile-card__email">{user.email}</p>}
        <div className="profile-card__status">
          <OnlineStatus isOnline={user.isOnline} showLabel />
          {!user.isOnline && (
            <span className="profile-card__last-seen">
              · Last seen {formatLastSeen(user.lastSeen)}
            </span>
          )}
        </div>
      </div>

      {user.bio && <p className="profile-card__bio">{user.bio}</p>}
    </div>
  );
};
