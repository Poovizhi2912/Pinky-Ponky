import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProfileCard } from '../components/ProfileCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { updateProfileRequest } from '../services/user.service';
import type { User } from '../types/chat.types';
import './SubPages.scss';

export const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!user) return null;

  const previewUser: User = {
    ...user,
    name: name.trim() || user.name,
    username: username.trim().toLowerCase() || user.username,
    bio,
    profilePicture: profilePicture.trim() || undefined,
  };

  const contactUrl = `${window.location.origin}/contact/${user.username}`;

  const handleCopyContactUrl = async () => {
    try {
      await navigator.clipboard.writeText(contactUrl);
      showToast('Portfolio contact link copied!', 'success');
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      const updated = await updateProfileRequest({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        profilePicture: profilePicture.trim(),
      });
      setUser(updated);
      showToast('Profile updated!', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="subpage">
      <div className="subpage__container">
        <header className="subpage__header">
          <div className="subpage__title-group">
            <h1>Your Profile</h1>
            <p>Manage how other users see you</p>
          </div>
          <Link to="/" className="subpage__back-link">
            ← Back to Chat
          </Link>
        </header>

        <ProfileCard user={previewUser} />

        <section className="subpage__card">
          <h2>Portfolio Direct Contact Link</h2>
          <div className="subpage__row">
            <div className="subpage__row-info">
              <strong>{contactUrl}</strong>
              <span>Share this permanent link on your portfolio so visitors can message you.</span>
            </div>
            <button
              type="button"
              className="subpage__btn subpage__btn--secondary"
              onClick={() => void handleCopyContactUrl()}
            >
              Copy Link
            </button>
          </div>
        </section>

        <form className="subpage__card" onSubmit={handleSave}>
          <h2>Edit Profile</h2>
          <ErrorMessage message={error} />

          <div className="subpage__field">
            <label htmlFor="profile-name">Display Name</label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="subpage__field">
            <label htmlFor="profile-username">Username</label>
            <input
              id="profile-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="subpage__field">
            <label htmlFor="profile-avatar">Avatar Image URL</label>
            <input
              id="profile-avatar"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              value={profilePicture}
              onChange={(e) => setProfilePicture(e.target.value)}
            />
          </div>

          <div className="subpage__field">
            <label htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button type="submit" className="subpage__btn" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </main>
  );
};
