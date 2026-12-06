import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Tag,
  Palette,
  User,
  Clock,
  Trash2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ImageOff,
  CheckCircle2,
} from 'lucide-react';
import { getItemById, updateItemStatus, deleteItem, resolveItemImageUrl } from '../services/itemService';
import { getEnrichedMatchesByItem } from '../services/matchingService';
import { ScoreBadge, MatchStatusBadge } from '../components/matching/ScoreBadge.jsx';

const STATUS_CONFIG = {
  PENDING: { label: 'En attente', color: 'var(--slf-warn-text)', bg: 'var(--slf-warn-bg)', border: 'var(--slf-warn-border)' },
  MATCHED: { label: 'Correspondance trouvée', color: 'var(--slf-matched-text)', bg: 'var(--slf-matched-bg)', border: 'var(--slf-matched-border)' },
  CLAIMED: { label: 'Restitué', color: 'var(--slf-found-text)', bg: 'var(--slf-found-bg)', border: 'var(--slf-found-border)' },
  ARCHIVED: { label: 'Archivé', color: 'var(--slf-text-muted)', bg: 'var(--slf-surface-subtle)', border: 'var(--slf-border)' },
};

const formatDisplayDate = (isoOrDate) => {
  if (!isoOrDate) return 'Non renseignée';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const MatchedItemCard = ({ entry, isAuthenticated }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const matched = entry.matchedItem || {};
  const isLost = matched.type === 'LOST';
  const imageUrl = resolveItemImageUrl(matched.image_url || matched.imageUrl);
  const displayDate = formatDisplayDate(matched.created_at || matched.date || matched.eventDate);
  const ownerDisplay = matched.owner_name || `Utilisateur #${matched.user_id ?? matched.userId ?? '?'}`;

  return (
    <article
      style={{
        background: 'var(--slf-surface)',
        border: '1px solid var(--slf-found-border)',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: 'var(--slf-shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {imageUrl && !imgFailed ? (
        <Link
          to={`/items/${matched.id}`}
          style={{
            display: 'block',
            height: '185px',
            background: 'var(--slf-surface-muted)',
            borderBottom: '1px solid var(--slf-border-subtle)',
            overflow: 'hidden',
          }}
        >
          <img
            src={imageUrl}
            alt={matched.title || 'Objet correspondant'}
            onError={() => setImgFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </Link>
      ) : (
        <div
          style={{
            height: '115px',
            background: 'var(--slf-surface-muted)',
            borderBottom: '1px solid var(--slf-border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            color: 'var(--slf-text-muted)',
            fontSize: '0.8rem',
            fontWeight: 600,
          }}
        >
          <ImageOff size={18} />
          <span>Aucune photo disponible</span>
        </div>
      )}

      <div style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
        {/* Badges Type + Score + Statut */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.45rem' }}>
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.03em',
              padding: '0.22rem 0.6rem',
              borderRadius: '999px',
              background: isLost ? 'var(--slf-lost-pill-bg)' : 'var(--slf-found-pill-bg)',
              color: isLost ? 'var(--slf-lost-text)' : 'var(--slf-found-text)',
              border: `1px solid ${isLost ? 'var(--slf-lost-border)' : 'var(--slf-found-border)'}`,
            }}
          >
            {isLost ? 'PERDU (LOST)' : 'TROUVÉ (FOUND)'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ScoreBadge score={entry.score} size="sm" />
            <MatchStatusBadge status={entry.status} />
          </div>
        </div>

        {/* Titre */}
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--slf-text)', lineHeight: 1.3 }}>
          {matched.title || `Annonce #${matched.id}`}
        </h3>

        {/* Description courte */}
        {matched.description && (
          <p
            style={{
              margin: 0,
              fontSize: '0.85rem',
              color: 'var(--slf-text-body)',
              lineHeight: 1.45,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {matched.description}
          </p>
        )}

        {/* Métadonnées : lieu, date, auteur public */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.32rem',
            fontSize: '0.78rem',
            color: 'var(--slf-text-muted)',
            background: 'var(--slf-surface-muted)',
            border: '1px solid var(--slf-border-subtle)',
            borderRadius: '10px',
            padding: '0.65rem 0.75rem',
          }}
        >
          {matched.location && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <MapPin size={13} color="#E11D48" /> {matched.location}
            </span>
          )}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={13} color="var(--slf-found-text)" /> Publié le {displayDate}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <User size={13} color="var(--slf-accent)" /> Par <strong style={{ color: 'var(--slf-text-secondary)' }}>{ownerDisplay}</strong>
          </span>
        </div>

        {/* Actions */}
        <div style={{ marginTop: 'auto', paddingTop: '0.35rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link
            to={`/items/${matched.id}`}
            style={{
              flex: 1,
              minWidth: '140px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
              color: '#FFFFFF',
              fontSize: '0.82rem',
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
            }}
          >
            Voir l&apos;annonce <ArrowRight size={14} />
          </Link>

          {isAuthenticated && (
            <Link
              to={`/matches/${entry.lostItemId}/${entry.foundItemId}?matchId=${entry.matchId}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                background: 'var(--slf-accent-bg)',
                border: '1px solid var(--slf-accent-border)',
                color: 'var(--slf-accent)',
                fontSize: '0.8rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Comparer
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

const ItemDetailPage = ({ userId }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [enrichedMatches, setEnrichedMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const isAuthenticated = Boolean(localStorage.getItem('slf_token'));

  const loadMatchesOnly = useCallback(async (itemId, showSpinner = false) => {
    if (showSpinner) setMatchesLoading(true);
    try {
      const rawMatches = await getEnrichedMatchesByItem(itemId);
      const list = Array.isArray(rawMatches) ? rawMatches : [];

      // Enrichit chaque objet correspondant avec son owner_name public et sa date de publication depuis Item Service
      const enrichedList = await Promise.all(
        list.map(async (entry) => {
          const counterpartId = entry?.matchedItem?.id;
          if (!counterpartId) return entry;
          try {
            const fullItem = await getItemById(counterpartId);
            return {
              ...entry,
              matchedItem: {
                ...entry.matchedItem,
                ...fullItem,
              },
            };
          } catch {
            return entry;
          }
        })
      );
      setEnrichedMatches(enrichedList);
    } catch {
      if (showSpinner) setEnrichedMatches([]);
    } finally {
      if (showSpinner) setMatchesLoading(false);
    }
  }, []);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError(null);
    setImgFailed(false);
    try {
      const data = await getItemById(id);
      setItem(data);
      await loadMatchesOnly(id, true);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Impossible de charger cette annonce.');
    } finally {
      setLoading(false);
    }
  }, [id, loadMatchesOnly]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  // Rafraîchit périodiquement les correspondances pendant la consultation de l'annonce
  useEffect(() => {
    const timer = setInterval(() => {
      loadMatchesOnly(id, false);
    }, 8000);
    return () => clearInterval(timer);
  }, [id, loadMatchesOnly]);

  const handleStatusChange = async (newStatus) => {
    if (!item) return;
    setBusy(true);
    try {
      const updated = await updateItemStatus(item.id, newStatus);
      setItem(updated);
    } catch (err) {
      alert('Erreur lors de la mise à jour : ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    if (!window.confirm(`Confirmez-vous la suppression de « ${item.title} » ?`)) return;
    setBusy(true);
    try {
      await deleteItem(item.id);
      navigate('/');
    } catch (err) {
      alert('Erreur lors de la suppression : ' + err.message);
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--slf-text-muted)' }}>
        <RefreshCw size={28} className="spin" style={{ marginBottom: '0.75rem' }} />
        <p style={{ fontWeight: 600 }}>Chargement de l&apos;annonce...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '3rem 1.5rem' }}>
        <div style={{ background: 'var(--slf-lost-bg)', border: '1px solid var(--slf-lost-border)', borderRadius: '16px', padding: '2rem', textAlign: 'center', color: 'var(--slf-lost-heading)' }}>
          <AlertCircle size={28} style={{ marginBottom: '0.5rem' }} />
          <p style={{ fontWeight: 700, marginBottom: '1rem' }}>{error || 'Annonce introuvable.'}</p>
          <Link to="/" style={{ color: 'var(--slf-accent)', fontWeight: 700, textDecoration: 'none' }}>
            ← Retour au fil d&apos;annonces
          </Link>
        </div>
      </div>
    );
  }

  const isLost = item.type === 'LOST';
  const statusInfo = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING;
  const isOwner = Number(item.user_id) === Number(userId);
  const resolvedImageUrl = resolveItemImageUrl(item.image_url);
  const ownerDisplay = item.owner_name || `Utilisateur #${item.user_id}`;

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', padding: '1.75rem 1.25rem 4.5rem' }}>
      <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'none',
            border: 'none',
            color: 'var(--slf-text-body)',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <ArrowLeft size={16} /> Retour
        </button>

        <Link to="/" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--slf-accent)', textDecoration: 'none' }}>
          Fil d&apos;annonces
        </Link>
      </div>

      {/* ── Détails de l'annonce originale ── */}
      <div
        style={{
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-border)',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: 'var(--slf-shadow-md)',
        }}
      >
        {resolvedImageUrl && !imgFailed ? (
          <div style={{ background: 'var(--slf-surface-muted)', borderBottom: '1px solid var(--slf-border)', maxHeight: '460px', overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <img
              src={resolvedImageUrl}
              alt={item.title}
              onError={() => setImgFailed(true)}
              style={{ width: '100%', maxHeight: '460px', objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
          <div style={{ background: 'var(--slf-surface-muted)', borderBottom: '1px solid var(--slf-border-subtle)', padding: '2rem', textAlign: 'center', color: 'var(--slf-text-muted)' }}>
            <ImageOff size={28} style={{ marginBottom: '0.35rem' }} />
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              {imgFailed ? 'Aperçu photo indisponible' : 'Aucune photo jointe à cette annonce'}
            </div>
          </div>
        )}

        <div style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  padding: '0.3rem 0.8rem',
                  borderRadius: '999px',
                  background: isLost ? 'var(--slf-lost-pill-bg)' : 'var(--slf-found-pill-bg)',
                  color: isLost ? 'var(--slf-lost-text)' : 'var(--slf-found-text)',
                  border: `1px solid ${isLost ? 'var(--slf-lost-border)' : 'var(--slf-found-border)'}`,
                }}
              >
                {isLost ? 'OBJET PERDU' : 'OBJET TROUVÉ'}
              </span>
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  background: statusInfo.bg,
                  color: statusInfo.color,
                  border: `1px solid ${statusInfo.border}`,
                }}
              >
                {statusInfo.label}
              </span>
            </div>

            <span style={{ fontSize: '0.8rem', color: 'var(--slf-text-muted)', fontWeight: 600 }}>
              Annonce #{item.id}
            </span>
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)', margin: '0 0 0.75rem' }}>
            {item.title}
          </h1>

          <p style={{ fontSize: '0.98rem', color: 'var(--slf-text-secondary)', lineHeight: 1.65, margin: '0 0 1.5rem', whiteSpace: 'pre-line' }}>
            {item.description}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '0.85rem',
              background: 'var(--slf-surface-muted)',
              border: '1px solid var(--slf-border)',
              borderRadius: '14px',
              padding: '1rem 1.15rem',
              marginBottom: '1.5rem',
              fontSize: '0.86rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
              <Tag size={15} color="var(--slf-accent)" />
              <span>Catégorie : <strong style={{ color: 'var(--slf-text)' }}>{item.category}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
              <Palette size={15} color="#8B5CF6" />
              <span>Couleur : <strong style={{ color: 'var(--slf-text)' }}>{item.color}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
              <MapPin size={15} color="#E11D48" />
              <span>Lieu : <strong style={{ color: 'var(--slf-text)' }}>{item.location}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
              <Calendar size={15} color="#10B981" />
              <span>Date : <strong style={{ color: 'var(--slf-text)' }}>{item.date}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
              <User size={15} color="var(--slf-text-muted)" />
              <span>Publié par : <strong style={{ color: 'var(--slf-text)' }}>{ownerDisplay}</strong></span>
            </div>
            {item.created_at && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--slf-text-body)' }}>
                <Clock size={15} color="var(--slf-text-muted)" />
                <span>Créée le : <strong style={{ color: 'var(--slf-text)' }}>{formatDisplayDate(item.created_at)}</strong></span>
              </div>
            )}
          </div>

          {isOwner && isAuthenticated && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--slf-border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--slf-text-body)' }}>Statut :</span>
                <select
                  value={item.status}
                  disabled={busy}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  style={{
                    padding: '0.4rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid var(--slf-border-strong)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    background: 'var(--slf-input-bg)',
                    color: 'var(--slf-text)',
                    cursor: 'pointer',
                  }}
                >
                  <option value="PENDING">En attente</option>
                  <option value="MATCHED">Correspondance trouvée</option>
                  <option value="CLAIMED">Restitué</option>
                  <option value="ARCHIVED">Archivé</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.48rem 0.9rem',
                  borderRadius: '9px',
                  border: '1px solid var(--slf-lost-border)',
                  background: 'var(--slf-lost-bg)',
                  color: 'var(--slf-lost-text)',
                  fontSize: '0.83rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={14} /> Supprimer l&apos;annonce
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Section dédiée : Correspondances trouvées ── */}
      <section
        aria-label="Correspondances trouvées"
        style={{
          marginTop: '1.75rem',
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-found-border)',
          borderTop: '4px solid #10B981',
          borderRadius: '20px',
          padding: '1.5rem',
          boxShadow: 'var(--slf-shadow-md)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.15rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                background: 'var(--slf-found-bg)',
                color: 'var(--slf-found-text)',
                border: '1px solid var(--slf-found-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                Correspondances trouvées
              </h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--slf-text-muted)' }}>
                Annonces {isLost ? 'trouvées' : 'perdues'} compatibles détectées par le moteur hybride (métadonnées + CLIP).
              </p>
            </div>
            <span
              style={{
                background: 'var(--slf-found-bg)',
                color: 'var(--slf-found-text)',
                border: '1px solid var(--slf-found-border)',
                borderRadius: '999px',
                padding: '0.18rem 0.65rem',
                fontSize: '0.76rem',
                fontWeight: 800,
              }}
            >
              {enrichedMatches.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => loadMatchesOnly(id, true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.8rem',
              borderRadius: '10px',
              border: '1px solid var(--slf-border)',
              background: 'var(--slf-surface-muted)',
              color: 'var(--slf-text-body)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} className={matchesLoading ? 'spin' : ''} /> Actualiser
          </button>
        </div>

        {matchesLoading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--slf-text-muted)', fontSize: '0.9rem' }}>
            Recherche des correspondances en cours...
          </div>
        ) : enrichedMatches.length === 0 ? (
          <div
            style={{
              background: 'var(--slf-surface-muted)',
              border: '1px dashed var(--slf-border-strong)',
              borderRadius: '14px',
              padding: '2.25rem 1.25rem',
              textAlign: 'center',
              color: 'var(--slf-text-muted)',
            }}
          >
            <CheckCircle2 size={28} style={{ color: 'var(--slf-text-subtle)', marginBottom: '0.5rem' }} />
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--slf-text-secondary)' }}>
              Aucune correspondance trouvée pour le moment.
            </div>
            <p style={{ margin: '0.35rem auto 0', fontSize: '0.82rem', maxWidth: '420px' }}>
              Dès qu&apos;une annonce {isLost ? 'trouvée' : 'perdue'} similaire sera publiée, elle apparaîtra automatiquement dans cette section.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1rem',
            }}
          >
            {enrichedMatches.map((entry) => (
              <MatchedItemCard
                key={entry.matchId || `${entry.lostItemId}-${entry.foundItemId}`}
                entry={entry}
                isAuthenticated={isAuthenticated}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ItemDetailPage;
