import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { useAuth } from '../../../stores/authStore';
import { useToast } from '../../../stores/toastStore';
import { getApiErrorMessage } from '../../../services/api';
import { AuthLayout } from '../layouts/AuthLayout';
import '../../../styles/pages/AuthPages.scss';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';
  const { register } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim().toLowerCase();
    if (!name.trim() || trimmedUsername.length < 3 || !email.trim() || password.length < 6) {
      setError(
        'Please enter your name, a username (3+ chars), email, and a password of at least 6 characters.',
      );
      return;
    }

    const cameFromContactLink = /^\/contact\/[a-z0-9_.-]+$/i.test(redirectPath);

    setError('');
    setIsSubmitting(true);
    try {
      await register({
        name: name.trim(),
        username: trimmedUsername,
        email: email.trim(),
        password,
        isDiscoverable: !cameFromContactLink,
      });
      showToast('Account created successfully!', 'success');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create account.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const loginHref =
    redirectPath !== '/' ? `/login?redirect=${encodeURIComponent(redirectPath)}` : '/login';

  return (
    <AuthLayout title="Create an account" subtitle="Join Pinky-Ponky and start chatting">
      <form className="auth-form" onSubmit={handleSubmit}>
        <ErrorMessage message={error} />

        <div className="auth-form__group">
          <label htmlFor="register-name">Full Name</label>
          <input
            id="register-name"
            type="text"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="auth-form__group">
          <label htmlFor="register-username">Username</label>
          <input
            id="register-username"
            type="text"
            placeholder="alex"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="auth-form__group">
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth-form__group">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            placeholder="Minimum 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="auth-form__submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>

        <p className="auth-form__footer">
          Already have an account? <Link to={loginHref}>Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
};
