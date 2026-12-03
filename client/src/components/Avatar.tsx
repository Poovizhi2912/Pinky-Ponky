import { resolveMediaUrl } from '../utils/mediaUrl';
import { getInitials } from '../utils/formatTime';
import { OnlineStatus } from '../features/users/components/OnlineStatus';
import '../styles/components/Avatar.scss';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  isOnline?: boolean;
  showStatus?: boolean;
}

export const Avatar = ({
  name,
  src,
  size = 'md',
  isOnline = false,
  showStatus = false,
}: AvatarProps) => {
  const imageSrc = src?.trim() ? resolveMediaUrl(src.trim()) : undefined;

  return (
    <div className={`avatar avatar--${size}`}>
      {imageSrc ? (
        <img src={imageSrc} alt={name} className="avatar__img" />
      ) : (
        <span className="avatar__initials">{getInitials(name)}</span>
      )}
      {showStatus && (
        <span className="avatar__status">
          <OnlineStatus isOnline={isOnline} size="sm" />
        </span>
      )}
    </div>
  );
};
