import '../../../styles/components/OnlineStatus.scss';

interface OnlineStatusProps {
  isOnline: boolean;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export const OnlineStatus = ({
  isOnline,
  showLabel = false,
  size = 'sm',
}: OnlineStatusProps) => {
  return (
    <span className="online-status">
      <span
        className={`online-status__dot online-status__dot--${size} ${
          isOnline ? 'online-status__dot--online' : 'online-status__dot--offline'
        }`}
        aria-label={isOnline ? 'Online' : 'Offline'}
      />
      {showLabel && (
        <span className="online-status__label">{isOnline ? 'Online' : 'Offline'}</span>
      )}
    </span>
  );
};
