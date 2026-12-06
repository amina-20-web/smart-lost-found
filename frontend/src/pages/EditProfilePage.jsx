/**
 * EditProfilePage.jsx — Smart Lost & Found
 * Page d'édition du profil utilisateur compatible Light Mode / Dark Mode.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Phone, Mail, Upload, Save, ArrowLeft,
  AlertCircle, CheckCircle2, Trash2, Camera, LogIn
} from 'lucide-react';

import authService from '../services/authService';
import { resolveItemImageUrl } from '../services/itemService';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const EditProfilePage = ({ currentUser, onUserUpdated }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const initialUser = currentUser || authService.getStoredUser();
  const hasToken = Boolean(authService.getStoredToken());

  const [fullName, setFullName] = useState(initialUser?.full_name || '');
  const [phone, setPhone] = useState(initialUser?.phone || '');
  const [email, setEmail] = useState(initialUser?.email || '');
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(initialUser?.avatar_url || null);
  const [removeAvatar, setRemoveAvatar] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(Boolean(hasToken));
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let active = true;
    if (!authService.getStoredToken()) {
      setInitializing(false);
      return undefined;
    }

    authService
      .getMyProfile()
      .then((user) => {
        if (!active) return;
        setFullName(user.full_name || '');
        setPhone(user.phone || '');
        setEmail(user.email || '');
        setCurrentAvatarUrl(user.avatar_url || null);
        if (onUserUpdated) {
          onUserUpdated(user);
        }
      })
      .catch(() => {
        /* fallback */
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [onUserUpdated]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError('Format non supporté. Utilisez JPG, PNG, WEBP ou GIF.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError('La photo ne doit pas dépasser 5 Mo.');
      return;
    }

    setError(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveAvatar(false);
  };

  const handleClearAvatar = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setRemoveAvatar(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setError('Le nom complet doit contenir au moins 2 caractères.');
      return;
    }

    setLoading(true);
    try {
      let latestUser = null;

      if (selectedFile) {
        latestUser = await authService.uploadProfileAvatar(selectedFile);
      }

      const payload = {
        full_name: trimmedName,
        phone: phone.trim() || null,
      };
      if (removeAvatar && !selectedFile) {
        payload.avatar_url = null;
      }

      latestUser = await authService.updateMyProfile(payload);

      if (onUserUpdated) {
        onUserUpdated(latestUser);
      }

      setSuccess('Profil mis à jour avec succès.');
      setTimeout(() => {
        navigate('/profile');
      }, 650);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : err.message || 'Impossible de mettre à jour le profil.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!hasToken && !initialUser) {
    return (
      <div style={{ maxWidth: '520px', margin: '4rem auto', padding: '0 1.5rem' }}>
        <div
          style={{
            background: 'var(--slf-surface)',
            border: '1px solid var(--slf-border)',
            borderRadius: '24px',
            padding: '2.25rem',
            textAlign: 'center',
            boxShadow: 'var(--slf-shadow-lg)',
          }}
        >
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--slf-text)' }}>
            Connexion requise
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.9rem', marginBottom: '1.4rem' }}>
            Veuillez vous connecter pour modifier votre profil.
          </p>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              padding: '0.7rem 1.35rem',
              borderRadius: '12px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <LogIn size={16} /> Se connecter
          </Link>
        </div>
      </div>
    );
  }

  const resolvedSavedAvatar = !removeAvatar ? resolveItemImageUrl(currentAvatarUrl) : null;
  const displayedAvatar = previewUrl || resolvedSavedAvatar;
  const initials = (fullName || email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div style={{ maxWidth: '680px', margin: '2.25rem auto 4rem', padding: '0 1.25rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <Link
          to="/profile"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--slf-accent)',
            fontWeight: 700,
            fontSize: '0.88rem',
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={16} /> Retour au profil
        </Link>
      </div>

      <div
        style={{
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-border)',
          borderRadius: '24px',
          padding: '2rem',
          boxShadow: 'var(--slf-shadow-lg)',
        }}
      >
        <h1 style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--slf-text)', margin: '0 0 0.35rem' }}>
          Modifier mon profil
        </h1>
        <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.9rem', margin: '0 0 1.75rem' }}>
          Mettez à jour votre photo de profil et vos informations de contact.
        </p>

        {error && (
          <div
            style={{
              background: 'var(--slf-lost-bg)',
              border: '1px solid var(--slf-lost-border)',
              color: 'var(--slf-lost-heading)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.88rem',
              fontWeight: 600,
            }}
          >
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              background: 'var(--slf-found-bg)',
              border: '1px solid var(--slf-found-border)',
              color: 'var(--slf-found-text)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.88rem',
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={17} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          <div
            style={{
              background: 'var(--slf-surface-muted)',
              border: '1px solid var(--slf-border)',
              borderRadius: '18px',
              padding: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              flexWrap: 'wrap',
            }}
          >
            {displayedAvatar ? (
              <img
                src={displayedAvatar}
                alt="Aperçu photo de profil"
                style={{
                  width: '86px',
                  height: '86px',
                  borderRadius: '22px',
                  objectFit: 'cover',
                  border: '2px solid var(--slf-accent-border)',
                }}
              />
            ) : (
              <div
                style={{
                  width: '86px',
                  height: '86px',
                  borderRadius: '22px',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.8rem',
                  fontWeight: 800,
                }}
              >
                {initials || 'U'}
              </div>
            )}

            <div style={{ flex: 1, minWidth: '210px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--slf-text)', marginBottom: '0.25rem' }}>
                Photo de profil
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--slf-text-muted)', marginBottom: '0.8rem' }}>
                JPG, PNG, WEBP ou GIF · Max 5 Mo
                {selectedFile ? ` · Sélectionné : ${selectedFile.name}` : ''}
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <input
                  ref={fileInputRef}
                  id="avatar-upload-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'var(--slf-accent-bg)',
                    color: 'var(--slf-accent-strong)',
                    border: '1px solid var(--slf-accent-border)',
                    borderRadius: '10px',
                    padding: '0.5rem 0.9rem',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  {displayedAvatar ? <Camera size={15} /> : <Upload size={15} />}
                  {displayedAvatar ? 'Changer la photo' : 'Choisir une photo'}
                </button>

                {displayedAvatar && (
                  <button
                    type="button"
                    onClick={handleClearAvatar}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: 'var(--slf-lost-bg)',
                      color: 'var(--slf-lost-text)',
                      border: '1px solid var(--slf-lost-border)',
                      borderRadius: '10px',
                      padding: '0.5rem 0.85rem',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} /> Retirer
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-full-name"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 700,
                fontSize: '0.86rem',
                color: 'var(--slf-text-secondary)',
                marginBottom: '0.45rem',
              }}
            >
              <User size={15} color="var(--slf-accent)" /> Nom complet
            </label>
            <input
              id="profile-full-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={loading || initializing}
              placeholder="Votre nom complet"
              style={{
                width: '100%',
                padding: '0.75rem 0.95rem',
                borderRadius: '12px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-input-bg)',
                fontSize: '0.94rem',
                color: 'var(--slf-text)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 700,
                fontSize: '0.86rem',
                color: 'var(--slf-text-secondary)',
                marginBottom: '0.45rem',
              }}
            >
              <Phone size={15} color="var(--slf-accent)" /> Téléphone
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading || initializing}
              placeholder="+212 600-000000"
              style={{
                width: '100%',
                padding: '0.75rem 0.95rem',
                borderRadius: '12px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-input-bg)',
                fontSize: '0.94rem',
                color: 'var(--slf-text)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 700,
                fontSize: '0.86rem',
                color: 'var(--slf-text-muted)',
                marginBottom: '0.45rem',
              }}
            >
              <Mail size={15} color="var(--slf-text-subtle)" /> Adresse email (identifiant du compte)
            </label>
            <input
              id="profile-email"
              type="email"
              value={email}
              disabled
              readOnly
              style={{
                width: '100%',
                padding: '0.75rem 0.95rem',
                borderRadius: '12px',
                border: '1px solid var(--slf-border)',
                background: 'var(--slf-input-disabled-bg)',
                fontSize: '0.92rem',
                color: 'var(--slf-text-muted)',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '0.4rem', flexWrap: 'wrap' }}>
            <Link
              to="/profile"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.75rem 1.25rem',
                borderRadius: '12px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-surface)',
                color: 'var(--slf-text-secondary)',
                fontWeight: 700,
                fontSize: '0.9rem',
                textDecoration: 'none',
              }}
            >
              Annuler
            </Link>
            <button
              type="submit"
              disabled={loading || initializing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: loading
                  ? 'var(--slf-text-subtle)'
                  : 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '12px',
                padding: '0.75rem 1.4rem',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: loading ? 'wait' : 'pointer',
                boxShadow: '0 4px 14px rgba(79, 70, 229, 0.28)',
              }}
            >
              <Save size={16} />
              {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfilePage;
