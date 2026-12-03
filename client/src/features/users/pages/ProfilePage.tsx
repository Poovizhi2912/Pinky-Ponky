import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { useAuth } from '../../../stores/authStore';
import { useToast } from '../../../stores/toastStore';
import { uploadProfileAvatarRequest } from '../../chat/services/upload.service';
import { ProfileCard } from '../components/ProfileCard';
import { updateProfileRequest } from '../services/user.service';
import type { User } from '../types/user.types';
import { getApiErrorMessage } from '../../../services/api';
import '../../../styles/pages/SubPages.scss';

export const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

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

  const handleAvatarPick = async (file: File | undefined) => {
    if (!file) return;
    setIsUploadingAvatar(true);
    setError('');
    try {
      const uploaded = await uploadProfileAvatarRequest(file);
      setProfilePicture(uploaded.url);
      showToast('Photo uploaded — save profile to apply everywhere.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to upload photo. Use JPG, PNG, or WebP (max 5 MB).'), 'error');
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = () => {
    setProfilePicture('');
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
      setProfilePicture(updated.profilePicture ?? '');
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
              <span>
                Share this permanent link on your portfolio so visitors can message you. Directory
                privacy is controlled in Settings and does not affect this link.
              </span>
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
            <label>Profile photo</label>
            <div className="profile-photo-editor">
              <input
                ref={avatarInputRef}
                type="file"
                className="profile-photo-editor__input"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => void handleAvatarPick(e.target.files?.[0])}
              />
              <div className="profile-photo-editor__actions">
                <button
                  type="button"
                  className="subpage__btn subpage__btn--secondary"
                  disabled={isUploadingAvatar || isSaving}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {isUploadingAvatar ? 'Uploading...' : 'Upload photo'}
                </button>
                {profilePicture && (
                  <button
                    type="button"
                    className="subpage__btn subpage__btn--secondary"
                    disabled={isUploadingAvatar || isSaving}
                    onClick={handleRemovePhoto}
                  >
                    Remove photo
                  </button>
                )}
              </div>
              <p className="profile-photo-editor__hint">JPG, PNG, WebP, or GIF · max 5 MB</p>
            </div>
          </div>

          <div className="subpage__field">
            <label htmlFor="profile-avatar">Or paste image URL</label>
            <input
              id="profile-avatar"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              value={profilePicture.startsWith('/api/') ? '' : profilePicture}
              onChange={(e) => setProfilePicture(e.target.value)}
            />
            {profilePicture.startsWith('/api/') && (
              <p className="profile-photo-editor__hint">Using uploaded photo (save to keep).</p>
            )}
          </div>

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
            <label htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button type="submit" className="subpage__btn" disabled={isSaving || isUploadingAvatar}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </main>
  );
};