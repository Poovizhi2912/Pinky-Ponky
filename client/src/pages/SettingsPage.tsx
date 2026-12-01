import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import './SubPages.scss';

export const SettingsPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    navigate('/login');
  };

  return (
    <main className="subpage">
      <div className="subpage__container">
        <header className="subpage__header">
          <div className="subpage__title-group">
            <h1>Settings</h1>
            <p>Customize your appearance and account preferences</p>
          </div>
          <Link to="/" className="subpage__back-link">
            ← Back to Chat
          </Link>
        </header>

        <section className="subpage__card">
          <h2>Appearance</h2>
          <div className="subpage__row">
            <div className="subpage__row-info">
              <strong>Color Theme</strong>
              <span>Current mode: {theme === 'light' ? 'Light' : 'Dark'}</span>
            </div>
            <button
              type="button"
              className="subpage__btn subpage__btn--secondary"
              onClick={toggleTheme}
            >
              Switch to {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
        </section>

        <section className="subpage__card">
          <h2>Account</h2>
          <div className="subpage__row">
            <div className="subpage__row-info">
              <strong>Session</strong>
              <span>Sign out of your current device</span>
            </div>
            <button type="button" className="subpage__btn" onClick={() => void handleLogout()}>
              Sign Out
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};
