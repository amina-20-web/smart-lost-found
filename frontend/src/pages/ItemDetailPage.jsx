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
} from 'lucide-react';
import { getItemById, updateItemStatus, deleteItem, resolveItemImageUrl } from '../services/itemService';
import { getMatchesByItem } from '../services/matchingService';
import { ScoreBadge, MatchStatusBadge } from '../components/matching/ScoreBadge.jsx';

const STATUS_CONFIG = {
  PENDING: { label: 'En attente', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  MATCHED: { label: 'Correspondance trouvée', color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' },
  CLAIMED: { label: 'Restitué', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  ARCHIVED: { label: 'Archivé', color: '#64748B', bg: '#F1F5F9', border: '#E2E8F0' },
};

const ItemDetailPage = ({ userId }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError(null);
    setImgFailed(false);
    try {
      const data = await getItemById(id);
      setItem(data);
      try {
        const matchList = await getMatchesByItem(id);
        setMatches(matchList || []);
      } catch {
        setMatches([]);
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Impossible de charger cette annonce.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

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
      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '4rem 1.5rem', textAlign: 'center', color: '#64748B' }}>
        <RefreshCw size={28} className="spin" style={{ marginBottom: '0.75rem' }} />
        <p style={{ fontWeight: 600 }}>Chargement de l&apos;annonce...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '3rem 1.5rem' }}>
        <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '16px', padding: '2rem', textAlign: 'center', color: '#9F1239' }}>
          <AlertCircle size={28} style={{ marginBottom: '0.5rem' }} />
          <p style={{ fontWeight: 700, marginBottom: '1rem' }}>{error || 'Annonce introuvable.'}</p>
          <Link to="/" style={{ color: '#4F46E5', fontWeight: 700, textDecoration: 'none' }}>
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

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '1.75rem 1.25rem 4.5rem' }}>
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
            color: '#475569',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <ArrowLeft size={16} /> Retour
        </button>

        <Link to="/" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#4F46E5', textDecoration: 'none' }}>
          Fil d&apos;annonces
        </Link>
      </div>

      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
        }}
      >
        {resolvedImageUrl && !imgFailed ? (
          <div style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', maxHeight: '460px', overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <img
              src={resolvedImageUrl}
              alt={item.title}
              onError={() => setImgFailed(true)}
              style={{ width: '100%', maxHeight: '460px', objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
          <div style={{ background: '#F8FAFC', borderBottom: '1px solid #F1F5F9', padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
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
                  background: isLost ? '#FFE4E6' : '#DCFCE7',
                  color: isLost ? '#BE123C' : '#15803D',
                  border: `1px solid ${isLost ? '#FECDD3' : '#BBF7D0'}`,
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

            <span style={{ fontSize: '0.8rem', color: '#94A3B8', fontWeight: 600 }}>
              Annonce #{item.id}
            </span>
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.75rem' }}>
            {item.title}
          </h1>

          <p style={{ fontSize: '0.98rem', color: '#334155', lineHeight: 1.65, margin: '0 0 1.5rem', whiteSpace: 'pre-line' }}>
            {item.description}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '0.85rem',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '1rem 1.15rem',
              marginBottom: '1.5rem',
              fontSize: '0.86rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
              <Tag size={15} color="#4F46E5" />
              <span>Catégorie : <strong style={{ color: '#0F172A' }}>{item.category}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
              <Palette size={15} color="#7C3AED" />
              <span>Couleur : <strong style={{ color: '#0F172A' }}>{item.color}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
              <MapPin size={15} color="#E11D48" />
              <span>Lieu : <strong style={{ color: '#0F172A' }}>{item.location}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
              <Calendar size={15} color="#059669" />
              <span>Date : <strong style={{ color: '#0F172A' }}>{item.date}</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
              <User size={15} color="#64748B" />
              <span>Publié par : <strong style={{ color: '#0F172A' }}>Utilisateur #{item.user_id}</strong></span>
            </div>
            {item.created_at && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#475569' }}>
                <Clock size={15} color="#64748B" />
                <span>Créée le : <strong style={{ color: '#0F172A' }}>{new Date(item.created_at).toLocaleDateString('fr-FR')}</strong></span>
              </div>
            )}
          </div>

          {isOwner && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid #F1F5F9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#475569' }}>Statut :</span>
                <select
                  value={item.status}
                  disabled={busy}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  style={{
                    padding: '0.4rem 0.7rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    background: '#FFFFFF',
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
                  border: '1px solid #FECDD3',
                  background: '#FFF1F2',
                  color: '#E11D48',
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

      {/* Correspondances associées */}
      {matches.length > 0 && (
        <div
          style={{
            marginTop: '1.5rem',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '18px',
            padding: '1.35rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#4F46E5', fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.9rem' }}>
            <Sparkles size={17} /> Correspondances détectées ({matches.length})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {matches.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  background: '#F8FAFC',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <ScoreBadge score={m.score} size="sm" />
                  <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Perdu #{m.lostItemId} ↔ Trouvé #{m.foundItemId}
                  </span>
                  <MatchStatusBadge status={m.status} />
                </div>

                <Link
                  to={`/matches/${m.lostItemId}/${m.foundItemId}?matchId=${m.id}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#4F46E5',
                    textDecoration: 'none',
                  }}
                >
                  Comparer les annonces <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemDetailPage;
