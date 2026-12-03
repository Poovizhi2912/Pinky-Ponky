import type { User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import '../../../styles/components/TypingIndicator.scss';

interface TypingIndicatorProps {
  peer?: Pick<User, 'name' | 'profilePicture'>;
}

export const TypingIndicator = ({ peer }: TypingIndicatorProps) => {
  return (
    <div className="typing-indicator-row" aria-live="polite" aria-label={peer ? `${peer.name} is typing` : 'Typing'}>
      {peer && (
        <Avatar name={peer.name} src={peer.profilePicture} size="sm" showStatus={false} />
      )}
      <div className="typing-indicator">
        <div className="typing-indicator__dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
};
