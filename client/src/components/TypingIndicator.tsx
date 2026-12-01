import './TypingIndicator.scss';

interface TypingIndicatorProps {
  userName?: string;
}

export const TypingIndicator = ({ userName }: TypingIndicatorProps) => {
  return (
    <div className="typing-indicator" aria-live="polite">
      <div className="typing-indicator__dots">
        <span />
        <span />
        <span />
      </div>
      {userName && <span className="typing-indicator__text">{userName} is typing...</span>}
    </div>
  );
};
