import '../styles/components/ErrorMessage.scss';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorMessage = ({ message, onRetry }: ErrorMessageProps) => {
  if (!message) return null;

  return (
    <div className="error-message" role="alert">
      <span className="error-message__text">{message}</span>
      {onRetry && (
        <button type="button" className="error-message__retry" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
};
