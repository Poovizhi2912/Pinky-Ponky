import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProfileCard } from '../components/ProfileCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types/chat.types';
import './SubPages.scss';

export const ProfilePage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture ?? '');

  if (!user) return null;

  const previewUser: User = {
    ...user,
    name: name.trim() || user.name,
    bio,
    profilePicture: profilePicture.trim() || undefined,
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    showToast('Profile update API will be connected in Phase 4', 'info');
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

        <form className="subpage__card" onSubmit={handleSave}>
          <h2>Edit Profile</h2>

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

          <button type="submit" className="subpage__btn">
            Save Changes
          </button>
        </form>
      </div>
    </main>
  );
};
