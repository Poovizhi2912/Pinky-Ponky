import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';
import { requestNotificationPermission } from '../../../utils/desktopNotifications';
import {
  areDesktopNotificationsEnabled,
  setDesktopNotificationsEnabled,
} from '../../../utils/notificationPreferences';
import '../../../styles/pages/SubPages.scss';

export const SettingsPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [desktopNotifications, setDesktopNotifications] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    () => (typeof Notification !== 'undefined' ? Notification.permission : 'denied'),
  );

  useEffect(() => {
    setDesktopNotifications(areDesktopNotificationsEnabled());
  }, []);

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
          <h2>Notifications</h2>
          <div className="subpage__row">
            <div className="subpage__row-info">
              <strong>Desktop alerts</strong>
              <span>
                Notify when a new message arrives while this tab is in the background
                {notificationPermission === 'denied' ? ' (blocked in browser)' : ''}
              </span>
            </div>
            <button
              type="button"
              className="subpage__btn subpage__btn--secondary"
              onClick={() => {
                void (async () => {
                  if (!desktopNotifications) {
                    const permission = await requestNotificationPermission();
                    setNotificationPermission(permission);
                    if (permission !== 'granted') {
                      showToast('Notifications were not allowed', 'error');
                      return;
                    }
                  }
                  const next = !desktopNotifications;
                  setDesktopNotifications(next);
                  setDesktopNotificationsEnabled(next);
                  showToast(next ? 'Desktop notifications enabled' : 'Desktop notifications off', 'info');
                })();
              }}
            >
              {desktopNotifications ? 'On' : 'Off'}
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
