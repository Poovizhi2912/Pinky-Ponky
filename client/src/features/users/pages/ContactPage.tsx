import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { AuthLayout } from '../../auth/layouts/AuthLayout';
import { contactByUsernameRequest } from '../../chat/services/conversation.service';
import { getMeRequest } from '../../auth/services/auth.service';
import { useAuth, useAuthStore } from '../../../stores/authStore';
import { ProfileCard } from '../components/ProfileCard';
import { getPublicUserByUsernameRequest } from '../services/user.service';
import type { User } from '../types/user.types';
import { getApiErrorMessage } from '../../../services/api';
import '../../../styles/pages/ContactPage.scss';

export const ContactPage = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!username) {
      setError('No username specified.');
      setIsLoadingProfile(false);
      return;
    }

    let cancelled = false;
    const loadProfile = async () => {
      setIsLoadingProfile(true);
      setError('');
      try {
        const profile = await getPublicUserByUsernameRequest(username);
        if (!cancelled) {
          setTargetUser(profile);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Could not find this user.'));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingProfile(false);
        }
      }
    };

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [username]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated || !targetUser || !username) return;

    if (currentUser?._id === targetUser._id) {
      navigate('/', { replace: true });
      return;
    }

    let cancelled = false;
    const openConversation = async () => {
      setIsStartingChat(true);
      try {
        const conversation = await contactByUsernameRequest(username);
        if (!cancelled) {
          try {
            const me = await getMeRequest();
            useAuthStore.getState().setUser(me);
          } catch {
            // Profile refresh is optional; chat can still open.
          }
          navigate(`/?conversation=${encodeURIComponent(conversation._id)}`, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Failed to open conversation.'));
          setIsStartingChat(false);
        }
      }
    };

    void openConversation();
    return () => {
      cancelled = true;
    };
  }, [currentUser?._id, isAuthLoading, isAuthenticated, navigate, targetUser, username]);

  const redirectParam = encodeURIComponent(`/contact/${username ?? ''}`);

  return (
    <AuthLayout
      variant="register"
      title={targetUser ? `Contact ${targetUser.name}` : 'Direct Contact'}
      subtitle="Start a private real-time conversation"
    >
      <div className="contact-page">
        <ErrorMessage message={error} />

        {(isLoadingProfile || isStartingChat) && (
          <div className="contact-page__loading">
            <LoadingSpinner
              label={isStartingChat ? 'Opening conversation...' : 'Loading profile...'}
            />
          </div>
        )}

        {!isLoadingProfile && targetUser && (
          <>
            <ProfileCard user={targetUser} compact />

            {!isAuthenticated && !isAuthLoading && (
              <div className="contact-page__actions">
                <p className="contact-page__hint">
                  Sign in or create a quick account to send a message to @{targetUser.username}.
                </p>
                <Link to={`/login?redirect=${redirectParam}`} className="contact-page__btn">
                  Sign In to Message
                </Link>
                <Link
                  to={`/register?redirect=${redirectParam}`}
                  className="contact-page__btn contact-page__btn--secondary"
                >
                  Create Account
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </AuthLayout>
  );
};
