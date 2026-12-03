import { useToast } from '../context/ToastContext';
import '../styles/components/ToastContainer.scss';

export const ToastContainer = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item toast-item--${toast.variant}`}>
          <span className="toast-item__message">{toast.message}</span>
          <button
            type="button"
            className="toast-item__close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};
