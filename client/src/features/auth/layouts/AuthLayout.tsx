import type { ReactNode } from 'react';
import { useTheme } from '../../../hooks/useTheme';
import '../../../styles/layouts/AuthLayout.scss';
import { DarkThemeIcon, LightThemeIcon } from '../../../assets/ExportIcons';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="auth-layout">
      <button
        type="button"
        className="auth-layout__theme-btn"
        onClick={toggleTheme}
        aria-label="Toggle theme"
      >
        {theme === 'light' ? <DarkThemeIcon /> : <LightThemeIcon />}
      </button>

      <section className="auth-layout__card">
        <div className="auth-layout__header">
          <div className="auth-layout__brand">
            <span className="auth-layout__dot" />
            <span>Pinky-Ponky</span>
          </div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        {children}
      </section>
    </main>
  );
};
