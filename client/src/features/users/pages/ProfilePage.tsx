import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../../components/Avatar';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../stores/authStore';
import { useChatStore } from '../../../stores/chatStore';
import { useToast } from '../../../stores/toastStore';
import { uploadProfileAvatarRequest } from '../../chat/services/upload.service';
import { updateProfileRequest } from '../services/user.service';
import type { User } from '../types/user.types';
import { getApiErrorMessage } from '../../../services/api';
import '../../../styles/pages/SubPages.scss';

function formatDeviceFingerprint(seed: string): string {
  const segments: string[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 4; i += 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    segments.push((hash >>> 0).toString(16).toUpperCase().padStart(4, '0'));
  }
  return `PX${segments[0].slice(-2)} - ${segments[1]} - ${segments[2]} - ${segments[3]}`;
}

function ShieldIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M8 1.5L3 3.5v4.5c0 3 2.2 5.8 5 6.5 2.8-.7 5-3.5 5-6.5V3.5L8 1.5z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const contactGroups = useChatStore((s) => s.contactGroups);
  const loadContactGroups = useChatStore((s) => s.loadContactGroups);
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const editSectionRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    void loadContactGroups();
  }, [loadContactGroups]);

  if (!user) return null;

  const previewUser: User = {
    ...user,
    name: name.trim() || user.name,
    username: username.trim().toLowerCase() || user.username,
    bio,
    profilePicture: profilePicture.trim() || undefined,
  };

  const contactUrl = `${window.location.origin}/contact/${user.username}`;
  const fingerprint = formatDeviceFingerprint(user._id);
  const circleCount = contactGroups.length;
  const circlesLabel = `${circleCount} private circle${circleCount === 1 ? '' : 's'}`;
  const statusNote = previewUser.bio?.trim() || '—';
  const taglineParts = [
    previewUser.email?.trim(),
    previewUser.bio?.trim() || 'Add a short status note in edit profile',
  ].filter(Boolean);
  const themeSubtitle =
    theme === 'dark' ? 'Obsidian Night active' : 'Soft daylight active';

  const handleCopyContactUrl = async () => {
    try {
      await navigator.clipboard.writeText(contactUrl);
      showToast('Private contact link copied!', 'success');
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  const handleCopyFingerprint = async () => {
    try {
      await navigator.clipboard.writeText(fingerprint.replace(/\s/g, ''));
      showToast('Fingerprint copied', 'success');
    } catch {
      showToast('Could not copy fingerprint.', 'error');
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
          <div className="profile-info__topbar-start">
            <Link to="/" className="profile-info__back" aria-label="Back to chat">
              ←
            </Link>
            <h1>Profile info</h1>
          </div>
          <span className="profile-info__handle-pill">@{previewUser.username}</span>
        </header>
        <div className="profile-info__divider" role="presentation" />

        <section className="profile-info__hero profile-info__panel">
          <div className="profile-info__hero-main">
            <div className="profile-info__avatar-wrap">
              <Avatar
                name={previewUser.name}
                src={previewUser.profilePicture}
                size="lg"
                isOnline={user.isOnline}
                showStatus
              />
            </div>
            <div className="profile-info__hero-text">
              <div className="profile-info__name-row">
                <h2>{previewUser.name}</h2>
                <span
                  className={`profile-info__online-pill${user.isOnline ? ' profile-info__online-pill--on' : ''}`}
                >
                  {user.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="profile-info__tagline">{taglineParts.join(' · ')}</p>
            </div>
          </div>
          <button type="button" className="profile-info__edit-btn" onClick={scrollToEdit}>
            Edit profile
          </button>
        </section>

        <div className="profile-info__grid">
          <section className="profile-info__card profile-info__panel">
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
                <dt>Status note</dt>
                <dd>{statusNote}</dd>
              </div>
              <div>
                <dt>Active circles</dt>
                <dd>{circlesLabel}</dd>
              </div>
            </dl>
          </section>

          <div className="profile-info__stack">
            <section className="profile-info__card profile-info__panel">
              <h3 className="profile-info__card-title">
                <span className="profile-info__card-icon profile-info__card-icon--shield">
                  <ShieldIcon />
                </span>
                Encryption key
              </h3>
              <p className="profile-info__card-lead">
                Your device safety fingerprint for close-circle verification:
              </p>
              <button
                type="button"
                className="profile-info__fingerprint"
                onClick={() => void handleCopyFingerprint()}
                title="Copy fingerprint"
              >
                {fingerprint}
              </button>
            </section>

            <section className="profile-info__card profile-info__card--row profile-info__panel">
              <div>
                <h3>Theme mode</h3>
                <p className="profile-info__card-lead profile-info__card-lead--tight">
                  {themeSubtitle}
                </p>
              </div>
              <button type="button" className="profile-info__theme-btn" onClick={toggleTheme}>
                Switch to {theme === 'light' ? 'Dark' : 'Light'}
              </button>
            </section>
          </div>
        </div>

        <section className="profile-info__panel profile-info__contact">
          <h3>Direct contact link</h3>
          <p className="profile-info__card-lead">
            Share this private link — guests can sign in or register to message you.
          </p>
          <div className="profile-info__contact-row">
            <code className="profile-info__contact-url">{contactUrl}</code>
            <button
              type="button"
              className="profile-info__theme-btn"
              onClick={() => void handleCopyContactUrl()}
            >
              Copy link
            </button>
          </div>
        </section>

        <form
          ref={editSectionRef}
          className="profile-info__panel profile-info__edit"
          id="edit-profile"
          onSubmit={handleSave}
        >
          <h3>Edit profile</h3>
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
                  className="profile-info__theme-btn"
                  disabled={isUploadingAvatar || isSaving}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {isUploadingAvatar ? 'Uploading...' : 'Upload photo'}
                </button>
                {profilePicture && (
                  <button
                    type="button"
                    className="profile-info__theme-btn"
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
            <label htmlFor="profile-name">Display name</label>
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
            <label htmlFor="profile-bio">Status note</label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="At the rooftop till midnight"
            />
          </div>

          <button type="submit" className="profile-info__edit-btn" disabled={isSaving || isUploadingAvatar}>
            {isSaving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </div>
    </main>
  );
};