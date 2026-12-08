/**
 * ProfilePage.jsx — Smart Lost & Found
 * Page de profil de l'utilisateur connecté compatible Light Mode / Dark Mode.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  User, Mail, Phone, Calendar, Edit3, Plus, MapPin,
  Tag, ArrowRight, Package, RefreshCw, AlertCircle, LogIn, ShieldCheck
} from 'lucide-react';

import authService from '../services/authService';
import { getItems, resolveItemImageUrl } from '../services/itemService';

const statusMeta = {
  PENDING: { label: 'En attente', color: 'var(--slf-warn-text)', bg: 'var(--slf-warn-bg)', border: 'var(--slf-warn-border)' },
  MATCHED: { label: 'Correspondance', color: 'var(--slf-matched-text)', bg: 'var(--slf-matched-bg)', border: 'var(--slf-matched-border)' },
  CLAIMED: { label: 'Restitué', color: 'var(--slf-found-text)', bg: 'var(--slf-found-bg)', border: 'var(--slf-found-border)' },
  ARCHIVED: { label: 'Archivé', color: 'var(--slf-text-muted)', bg: 'var(--slf-surface-subtle)', border: 'var(--slf-border)' },
};

const formatDate = (isoString) => {
  if (!isoString) return 'Non renseignée';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const ItemSection = ({ title, badgeText, badgeColors, items, emptyText }) => (
  <section
    style={{
      background: 'var(--slf-surface)',
      border: '1px solid var(--slf-border)',
      borderRadius: '20px',
      padding: '1.5rem',
      boxShadow: 'var(--slf-shadow-sm)',
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        marginBottom: '1.15rem',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--slf-text)', margin: 0 }}>
          {title}
        </h2>
        <span
          style={{
            background: badgeColors.bg,
            color: badgeColors.color,
            border: `1px solid ${badgeColors.border}`,
            padding: '0.18rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.76rem',
            fontWeight: 800,
          }}
        >
          {items.length} {badgeText}
        </span>
      </div>
    </div>

    {items.length === 0 ? (
      <div
        style={{
          background: 'var(--slf-surface-muted)',
          border: '1px dashed var(--slf-border-strong)',
          borderRadius: '14px',
          padding: '2rem 1.25rem',
          textAlign: 'center',
          color: 'var(--slf-text-muted)',
          fontSize: '0.9rem',
        }}
      >
        <Package size={28} style={{ color: 'var(--slf-text-subtle)', marginBottom: '0.5rem' }} />
        <p style={{ margin: '0 0 0.85rem' }}>{emptyText}</p>
        <Link
          to="/create-item"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            color: 'var(--slf-accent)',
            fontWeight: 700,
            fontSize: '0.84rem',
            textDecoration: 'none',
          }}
        >
          <Plus size={15} /> Publier une annonce
        </Link>
      </div>
    ) : (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '1rem',
        }}
      >
        {items.map((item) => {
          const imageUrl = resolveItemImageUrl(item.image_url);
          const status = statusMeta[item.status] || statusMeta.PENDING;
          return (
            <article
              key={item.id}
              style={{
                border: '1px solid var(--slf-border)',
                borderRadius: '16px',
                overflow: 'hidden',
                background: 'var(--slf-surface-muted)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {imageUrl ? (
                <div style={{ height: '155px', background: 'var(--slf-surface-subtle)', overflow: 'hidden' }}>
                  <img
                    src={imageUrl}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    height: '92px',
                    background: 'var(--slf-surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--slf-text-muted)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  Aucune photo
                </div>
              )}

              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '0.18rem 0.55rem',
                      borderRadius: '999px',
                      background: badgeColors.bg,
                      color: badgeColors.color,
                      border: `1px solid ${badgeColors.border}`,
                    }}
                  >
                    {item.type}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0.18rem 0.55rem',
                      borderRadius: '999px',
                      background: status.bg,
                      color: status.color,
                      border: `1px solid ${status.border}`,
                    }}
                  >
                    {status.label}
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--slf-text)' }}>
                  {item.title}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem', fontSize: '0.8rem', color: 'var(--slf-text-body)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Tag size={13} color="var(--slf-accent)" /> {item.category} {item.color ? `· ${item.color}` : ''}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <MapPin size={13} color="var(--slf-accent)" /> {item.location}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Calendar size={13} color="var(--slf-accent)" /> {formatDate(item.date || item.created_at)}
                  </span>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '0.45rem' }}>
                  <Link
                    to={`/items/${item.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      color: 'var(--slf-accent)',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textDecoration: 'none',
                    }}
                  >
                    Voir les détails <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    )}
  </section>
);

const ProfilePage = ({ currentUser, onUserUpdated }) => {
  const [profile, setProfile] = useState(currentUser || authService.getStoredUser());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const hasToken = Boolean(authService.getStoredToken());

  const loadProfileAndItems = useCallback(async () => {
    if (!authService.getStoredToken()) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const freshUser = await authService.getMyProfile();
      setProfile(freshUser);
      setAvatarLoadError(false);
      if (onUserUpdated) {
        onUserUpdated(freshUser);
      }

      const userItems = await getItems({ user_id: freshUser.id, limit: 100 });
      setItems(Array.isArray(userItems) ? userItems : []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          'Impossible de charger votre profil pour le moment.'
      );
    } finally {
      setLoading(false);
    }
  }, [onUserUpdated]);

  useEffect(() => {
    loadProfileAndItems();
  }, [loadProfileAndItems]);

  useEffect(() => {
    if (currentUser) {
      setProfile(currentUser);
      setAvatarLoadError(false);
    }
  }, [currentUser]);

  const lostItems = useMemo(
    () => items.filter((item) => item.type === 'LOST'),
    [items]
  );

  const foundItems = useMemo(
    () => items.filter((item) => item.type === 'FOUND'),
    [items]
  );

  if (!hasToken && !profile) {
    return (
      <div style={{ maxWidth: '560px', margin: '4rem auto', padding: '0 1.5rem' }}>
        <div
          style={{
            background: 'var(--slf-surface)',
            border: '1px solid var(--slf-border)',
            borderRadius: '24px',
            padding: '2.5rem 2rem',
            textAlign: 'center',
            boxShadow: 'var(--slf-shadow-lg)',
          }}
        >
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '18px',
              background: 'var(--slf-accent-bg)',
              color: 'var(--slf-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
            }}
          >
            <User size={28} />
          </div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.5rem' }}>
            Connectez-vous pour accéder à votre profil
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
            Consultez vos informations personnelles et retrouvez toutes vos annonces perdues ou trouvées.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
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
            <Link
              to="/register"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'var(--slf-surface-subtle)',
                color: 'var(--slf-text-secondary)',
                border: '1px solid var(--slf-border)',
                padding: '0.7rem 1.35rem',
                borderRadius: '12px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const avatarSrc = !avatarLoadError ? resolveItemImageUrl(profile?.avatar_url) : null;
  const initials = (profile?.full_name || profile?.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div style={{ maxWidth: '1040px', margin: '2rem auto 4rem', padding: '0 1.25rem' }}>
      <section
        style={{
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-border)',
          borderRadius: '24px',
          padding: '2rem',
          marginBottom: '1.5rem',
          boxShadow: 'var(--slf-shadow-md)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.35rem', flexWrap: 'wrap' }}>
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile?.full_name || 'Avatar'}
                onError={() => setAvatarLoadError(true)}
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '24px',
                  objectFit: 'cover',
                  border: '3px solid var(--slf-accent-border)',
                  boxShadow: '0 6px 18px rgba(79, 70, 229, 0.16)',
                }}
              />
            ) : (
              <div
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '24px',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  fontWeight: 800,
                  boxShadow: '0 6px 18px rgba(79, 70, 229, 0.25)',
                }}
              >
                {initials || 'U'}
              </div>
            )}

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                  {profile?.full_name || 'Utilisateur'}
                </h1>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'var(--slf-found-text)',
                    background: 'var(--slf-found-bg)',
                    border: '1px solid var(--slf-found-border)',
                    borderRadius: '999px',
                    padding: '0.18rem 0.6rem',
                  }}
                >
                  <ShieldCheck size={13} /> Compte vérifié
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.85rem 1.5rem',
                  marginTop: '0.7rem',
                  color: 'var(--slf-text-body)',
                  fontSize: '0.88rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Mail size={15} color="var(--slf-accent)" /> {profile?.email || 'Non renseigné'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Phone size={15} color="var(--slf-accent)" /> {profile?.phone || 'Téléphone non renseigné'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Calendar size={15} color="var(--slf-accent)" /> Membre depuis {formatDate(profile?.created_at)}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={loadProfileAndItems}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'var(--slf-surface-muted)',
                border: '1px solid var(--slf-border)',
                color: 'var(--slf-text-secondary)',
                padding: '0.65rem 1rem',
                borderRadius: '12px',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={15} /> Actualiser
            </button>
            <Link
              to="/profile/edit"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                padding: '0.68rem 1.25rem',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.88rem',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(79, 70, 229, 0.25)',
              }}
            >
              <Edit3 size={15} /> Modifier le profil
            </Link>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0.9rem',
            marginTop: '1.5rem',
            paddingTop: '1.35rem',
            borderTop: '1px solid var(--slf-border-subtle)',
          }}
        >
          <div style={{ background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border-subtle)', borderRadius: '14px', padding: '0.9rem 1.1rem' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', fontWeight: 600 }}>Identifiant compte</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-text)', marginTop: '0.2rem' }}>
              #{profile?.id ?? '-'}
            </div>
          </div>
          <div style={{ background: 'var(--slf-lost-bg)', border: '1px solid var(--slf-lost-border)', borderRadius: '14px', padding: '0.9rem 1.1rem' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--slf-lost-text)', fontWeight: 600 }}>Objets perdus publiés</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-lost-heading)', marginTop: '0.2rem' }}>
              {lostItems.length}
            </div>
          </div>
          <div style={{ background: 'var(--slf-found-bg)', border: '1px solid var(--slf-found-border)', borderRadius: '14px', padding: '0.9rem 1.1rem' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--slf-found-text)', fontWeight: 600 }}>Objets trouvés publiés</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-found-heading)', marginTop: '0.2rem' }}>
              {foundItems.length}
            </div>
          </div>
          <div style={{ background: 'var(--slf-accent-bg)', border: '1px solid var(--slf-accent-border)', borderRadius: '14px', padding: '0.9rem 1.1rem' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--slf-accent-strong)', fontWeight: 600 }}>Total annonces</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-accent)', marginTop: '0.2rem' }}>
              {items.length}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          style={{
            background: 'var(--slf-lost-bg)',
            border: '1px solid var(--slf-lost-border)',
            color: 'var(--slf-lost-heading)',
            borderRadius: '14px',
            padding: '0.95rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div
          style={{
            background: 'var(--slf-surface)',
            border: '1px solid var(--slf-border)',
            borderRadius: '20px',
            padding: '3rem',
            textAlign: 'center',
            color: 'var(--slf-text-muted)',
            fontWeight: 600,
          }}
        >
          Chargement de votre profil et de vos annonces...
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <ItemSection
            title="Mes objets perdus"
            badgeText={lostItems.length > 1 ? 'annonces' : 'annonce'}
            badgeColors={{ bg: 'var(--slf-lost-bg)', color: 'var(--slf-lost-text)', border: 'var(--slf-lost-border)' }}
            items={lostItems}
            emptyText="Vous n'avez encore publié aucun objet perdu."
          />

          <ItemSection
            title="Mes objets trouvés"
            badgeText={foundItems.length > 1 ? 'annonces' : 'annonce'}
            badgeColors={{ bg: 'var(--slf-found-bg)', color: 'var(--slf-found-text)', border: 'var(--slf-found-border)' }}
            items={foundItems}
            emptyText="Vous n'avez encore publié aucun objet trouvé."
          />
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
