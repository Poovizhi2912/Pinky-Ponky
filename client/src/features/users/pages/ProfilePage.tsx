import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../../components/Avatar';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../stores/authStore';
import { useToast } from '../../../stores/toastStore';
import { uploadProfileAvatarRequest } from '../../chat/services/upload.service';
import { updateProfileRequest } from '../services/user.service';
import type { User } from '../types/user.types';
import { getApiErrorMessage } from '../../../services/api';
import { OnlineStatus } from '../components/OnlineStatus';
import '../../../styles/pages/SubPages.scss';

function deviceFingerprint(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return `PYNK-${hash.toString(16).toUpperCase().padStart(8, '0')}`;
}

export const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const editSectionRef = useRef<HTMLFormElement>(null);

  if (!user) return null;

  const previewUser: User = {
    ...user,
    name: name.trim() || user.name,
    username: username.trim().toLowerCase() || user.username,
    bio,
    profilePicture: profilePicture.trim() || undefined,
  };

  const contactUrl = `${window.location.origin}/contact/${user.username}`;
  const fingerprint = deviceFingerprint(user._id);

  const handleCopyContactUrl = async () => {
    try {
      await navigator.clipboard.writeText(contactUrl);
      showToast('Private contact link copied!', 'success');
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
      showToast(
        getApiErrorMessage(err, 'Failed to upload photo. Use JPG, PNG, or WebP (max 5 MB).'),
        'error',
      );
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

  const scrollToEdit = () => {
    editSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="subpage subpage--profile-info">
      <div className="subpage__container subpage__container--wide">
        <header className="profile-info__topbar">
          <Link to="/" className="profile-info__back" aria-label="Back to chat">
            ←
          </Link>
          <h1>Profile Info</h1>
          <Link to="/settings" className="profile-info__tab">
            General
          </Link>
        </header>

        <section className="profile-info__hero">
          <div className="profile-info__hero-main">
            <Avatar
              name={previewUser.name}
              src={previewUser.profilePicture}
              size="lg"
              isOnline={user.isOnline}
              showStatus
            />
            <div className="profile-info__hero-text">
              <h2>{previewUser.name}</h2>
              <div className="profile-info__status-row">
                <OnlineStatus isOnline={user.isOnline} showLabel />
                <span className="profile-info__handle">@{previewUser.username}</span>
              </div>
              {previewUser.bio ? (
                <p className="profile-info__bio">{previewUser.bio}</p>
              ) : (
                <p className="profile-info__bio profile-info__bio--muted">
                  Add a short status message in edit profile.
                </p>
              )}
            </div>
          </div>
          <button type="button" className="profile-info__edit-btn" onClick={scrollToEdit}>
            Edit profile
          </button>
        </section>

        <div className="profile-info__grid">
          <section className="profile-info__card">
            <h3>Account details</h3>
            <dl className="profile-info__details">
              <div>
                <dt>Display name</dt>
                <dd>{previewUser.name}</dd>
              </div>
              <div>
                <dt>Username</dt>
                <dd>@{previewUser.username}</dd>
              </div>
              <div>
                <dt>Status message</dt>
                <dd>{previewUser.bio?.trim() || '—'}</dd>
              </div>
              <div>
                <dt>Active status</dt>
                <dd>{user.isOnline ? 'Online' : 'Offline'}</dd>
              </div>
            </dl>
          </section>

          <div className="profile-info__stack">
            <section className="profile-info__card">
              <h3>Encryption key</h3>
              <p className="profile-info__card-lead">Your device safety fingerprint</p>
              <code className="profile-info__fingerprint">{fingerprint}</code>
            </section>

            <section className="profile-info__card profile-info__card--row">
              <div>
                <h3>Theme mode</h3>
                <p className="profile-info__card-lead">Darken / lighten color</p>
              </div>
              <button type="button" className="profile-info__theme-btn" onClick={toggleTheme}>
                Switch to {theme === 'light' ? 'Dark' : 'Light'}
              </button>
            </section>
          </div>
        </div>

        <section className="subpage__card">
          <h2>Direct Contact Link</h2>
          <div className="subpage__row">
            <div className="subpage__row-info">
              <strong>{contactUrl}</strong>
              <span>Share this private link with friends — guests can sign in or register to message you.</span>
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

        <form ref={editSectionRef} className="subpage__card" id="edit-profile" onSubmit={handleSave}>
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