import { useEffect, useState } from 'react';
import '../../../styles/components/PostLoginWelcomeModal.scss';

interface PostLoginWelcomeModalProps {
  userName: string;
  onClose: () => void;
}

export const PostLoginWelcomeModal = ({ userName, onClose }: PostLoginWelcomeModalProps) => {
  const [waved, setWaved] = useState(false);

  const firstName = userName.trim().split(/\s+/)[0] || userName;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleWaveBack = () => {
    setWaved(true);
    window.setTimeout(() => {
      onClose();
    }, 900);
  };

  return (
    <div
      className="post-login-modal__backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-login-welcome-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`post-login-modal__card ${waved ? 'post-login-modal__card--waved' : ''}`}>
        <button
          type="button"
          className="post-login-modal__close"
          onClick={onClose}
          aria-label="Close welcome popup"
        >
          ×
        </button>

        <div className="post-login-modal__mascot-badge" aria-hidden="true">
          <svg
            className={`post-login-modal__mascot ${waved ? 'post-login-modal__mascot--excited' : ''}`}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Ground shadow */}
            <ellipse className="mascot-shadow" cx="50" cy="84" rx="18" ry="4" fill="#6E0033" fillOpacity="0.22" />

            {/* Soft back wings/ears */}
            <ellipse className="mascot-wing-left" cx="37" cy="30" rx="9" ry="7" transform="rotate(-25 37 30)" fill="#FAD4DD" />
            <ellipse className="mascot-wing-right" cx="63" cy="30" rx="9" ry="7" transform="rotate(25 63 30)" fill="#FAD4DD" />

            {/* Waving arms */}
            <path
              className="mascot-arm-left"
              d="M30 48C23 44 19 38 22 34C25 30 31 35 34 42"
              fill="#D9386A"
            />
            <path
              className="mascot-arm-right"
              d="M70 48C77 44 81 38 78 34C75 30 69 35 66 42"
              fill="#D9386A"
            />

            {/* Main body */}
            <circle className="mascot-body" cx="50" cy="50" r="22" fill="#6E0033" />

            {/* Rosy cheeks */}
            <circle cx="38" cy="53" r="3.5" fill="#F48FB1" fillOpacity="0.75" />
            <circle cx="62" cy="53" r="3.5" fill="#F48FB1" fillOpacity="0.75" />

            {/* Eyes */}
            <circle className="mascot-eye" cx="42" cy="46" r="2.6" fill="#FFFFFF" />
            <circle className="mascot-eye" cx="58" cy="46" r="2.6" fill="#FFFFFF" />

            {/* Smile */}
            <path
              d="M44 54C46 57.5 54 57.5 56 54"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h2 id="post-login-welcome-title" className="post-login-modal__title">
          Welcome back, {firstName}!
        </h2>
        <p className="post-login-modal__subtitle">Say hi and share your vibe.</p>

        <div className="post-login-modal__actions">
          <button
            type="button"
            className="post-login-modal__btn post-login-modal__btn--primary"
            onClick={onClose}
          >
            <span>Jump into chat</span>
            <span aria-hidden="true">→</span>
          </button>

          <button
            type="button"
            className="post-login-modal__btn post-login-modal__btn--secondary"
            onClick={handleWaveBack}
          >
            <span aria-hidden="true">{waved ? '✨' : '👋'}</span>
            <span>{waved ? 'Waved!' : 'Wave back'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
