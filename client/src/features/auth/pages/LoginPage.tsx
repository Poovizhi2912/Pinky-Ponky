import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { useAuth } from '../../../stores/authStore';
import { useToast } from '../../../stores/toastStore';
import { getApiErrorMessage } from '../../../services/api';
import { AuthLayout } from '../layouts/AuthLayout';
import '../../../styles/pages/AuthPages.scss';

export const LoginPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      sessionStorage.setItem('post_login_welcome', '1');
      const isPrivateLink =
        Boolean(searchParams.get('redirect')) ||
        searchParams.get('private') === '1' ||
        searchParams.get('private') === 'true';
      if (isPrivateLink) {
        sessionStorage.setItem('is_private_login', '1');
      } else {
        sessionStorage.removeItem('is_private_login');
      }
      showToast('Welcome back!', 'success');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to sign in.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const registerHref =
    redirectPath !== '/' ? `/register?redirect=${encodeURIComponent(redirectPath)}` : '/register';

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to your conversations">
      <form className="auth-form" onSubmit={handleSubmit}>
        <ErrorMessage message={error} />

        <div className="auth-form__group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth-form__group">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="auth-form__submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="auth-form__footer">
          Don&apos;t have an account? <Link to={registerHref}>Create one</Link>
        </p>
      </form>
    </AuthLayout>
  );
};
