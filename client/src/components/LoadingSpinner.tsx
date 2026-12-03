import '../styles/components/LoadingSpinner.scss';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const LoadingSpinner = ({ size = 'md', label }: LoadingSpinnerProps) => {
  return (
    <div className="loading-spinner" role="status" aria-live="polite">
      <span className={`loading-spinner__circle loading-spinner__circle--${size}`} />
      {label && <span className="loading-spinner__label">{label}</span>}
    </div>
  );
};
