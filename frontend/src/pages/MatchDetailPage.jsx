import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  MessageCircle,
  CheckCircle2,
  XCircle,
  MapPin,
  Calendar,
  Tag,
  Palette,
  User,
  ShieldAlert,
  RefreshCw
} from 'lucide-react';
import { getMatchDetails, getMatchesByItem, updateMatchStatus } from '../services/matchingService.js';
import { resolveItemImageUrl } from '../services/itemService.js';
import { ScoreBadge, MatchStatusBadge } from '../components/matching/ScoreBadge.jsx';

const MatchDetailPage = () => {
  const { id, lostItemId, foundItemId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const matchIdParam = searchParams.get('matchId') || id;

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (matchIdParam) {
        const data = await getMatchDetails(Number(matchIdParam));
        setDetails(data);
      } else if (lostItemId) {
        const matches = await getMatchesByItem(Number(lostItemId));
        const matched = matches.find(m => String(m.foundItemId) === String(foundItemId));
        if (matched) {
          const data = await getMatchDetails(matched.id);
          setDetails(data);
        } else {
          setError('Aucun enregistrement de match trouvé pour cette paire.');
        }
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger les détails du match.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [lostItemId, foundItemId, matchIdParam]);

  const handleStatusChange = async (newStatus) => {
    if (!details?.match?.id) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateMatchStatus(details.match.id, newStatus);
      setDetails(prev => ({
        ...prev,
        match: { ...prev.match, status: updated.status }
      }));
    } catch (err) {
      alert("Erreur lors de la mise à jour du statut: " + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const renderItemCard = (item, type, titleBg, titleColor) => {
    if (!item) {
      return (
        <div style={{ flex: 1, padding: '1.5rem', background: 'var(--slf-surface-muted)', color: 'var(--slf-text-muted)', borderRadius: '14px', border: '1px dashed var(--slf-border-strong)' }}>
          Objet #{type === 'LOST' ? lostItemId : foundItemId} non synchronisé dans la base matching.
        </div>
      );
    }

    return (
      <div
        style={{
          flex: 1,
          minWidth: '280px',
          background: 'var(--slf-surface)',
          borderRadius: '14px',
          border: '1px solid var(--slf-border)',
          boxShadow: 'var(--slf-shadow-sm)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ background: titleBg, padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--slf-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: titleColor, textTransform: 'uppercase' }}>
              {type === 'LOST' ? 'Objet Déclaré Perdu' : 'Objet Déclaré Trouvé'}
            </span>
          </div>
          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: titleColor }}>
            #{item.id}
          </span>
        </div>

        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem', flex: 1 }}>
          {resolveItemImageUrl(item.imageUrl || item.image_url) && (
            <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--slf-border)', background: 'var(--slf-surface-muted)' }}>
              <img
                src={resolveItemImageUrl(item.imageUrl || item.image_url)}
                alt={item.title || 'Objet'}
                style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', display: 'block' }}
                onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
              />
            </div>
          )}

          {item.title && (
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slf-text)' }}>
              {item.title}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slf-text-muted)', fontSize: '0.82rem' }}>
            <User size={14} /> Déclaré par l&apos;utilisateur : <strong style={{ color: 'var(--slf-text)' }}>#{item.userId}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slf-text-muted)', fontSize: '0.82rem' }}>
            <Tag size={14} /> Catégorie : <strong style={{ color: 'var(--slf-text)' }}>{item.category || 'Non spécifiée'}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slf-text-muted)', fontSize: '0.82rem' }}>
            <Palette size={14} /> Couleur : <strong style={{ color: 'var(--slf-text)' }}>{item.color || 'Inconnu'}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slf-text-muted)', fontSize: '0.82rem' }}>
            <MapPin size={14} /> Lieu : <strong style={{ color: 'var(--slf-text)' }}>{item.location || 'Lieu inconnu'}</strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--slf-text-muted)', fontSize: '0.82rem' }}>
            <Calendar size={14} /> Date signalée : <strong style={{ color: 'var(--slf-text)' }}>{item.eventDate || item.date || 'Non daté'}</strong>
          </div>

          {item.description && (
            <div style={{ marginTop: '0.35rem', padding: '0.75rem', background: 'var(--slf-surface-muted)', borderRadius: '8px', border: '1px solid var(--slf-border-subtle)', fontSize: '0.82rem', color: 'var(--slf-text-secondary)' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--slf-text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                Description
              </div>
              {item.description}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '1050px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: 'none',
            border: 'none',
            color: 'var(--slf-text-muted)',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: 0
          }}
        >
          <ArrowLeft size={16} /> Retour
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--slf-text-muted)' }}>
          <RefreshCw size={28} className="spin" style={{ margin: '0 auto 0.75rem', color: 'var(--slf-accent)' }} />
          <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>Calcul des critères d&apos;explication...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '2rem', background: 'var(--slf-danger-bg)', border: '1px solid var(--slf-danger-border)', borderRadius: '12px', textAlign: 'center' }}>
          <ShieldAlert size={28} color="var(--slf-danger-text)" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ color: 'var(--slf-danger-heading)', fontWeight: 600, margin: 0 }}>{error}</p>
        </div>
      ) : (
        <>
          <div
            style={{
              background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
              color: '#FFFFFF',
              borderRadius: '16px',
              padding: '1.5rem 2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1.5rem',
              marginBottom: '2rem',
              boxShadow: '0 4px 20px -4px rgba(49, 46, 129, 0.35)',
            }}
          >
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#A5B4FC', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <Sparkles size={14} /> Rapprochement Intelligent
              </div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0.25rem 0 0.5rem', color: '#FFFFFF' }}>
                Correspondance Perdu #{details.lostItem?.id || lostItemId} ↔ Trouvé #{details.foundItem?.id || foundItemId}
              </h1>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <MatchStatusBadge status={details.match?.status} />
                <span style={{ fontSize: '0.8rem', color: '#C7D2FE' }}>
                  Détecté le {details.match?.createdAt ? new Date(details.match.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
                </span>
              </div>
            </div>

            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
              <ScoreBadge score={details.match?.score} size="lg" />
              <span style={{ fontSize: '0.75rem', color: '#A5B4FC' }}>
                Seuil de confirmation : 70.0%
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
            {renderItemCard(details.lostItem, 'LOST', 'var(--slf-lost-bg)', 'var(--slf-lost-text)')}
            {renderItemCard(details.foundItem, 'FOUND', 'var(--slf-found-bg)', 'var(--slf-found-text)')}
          </div>

          {details.explanation && (
            <div style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: '14px', padding: '1.5rem', marginBottom: '2rem', boxShadow: 'var(--slf-shadow-sm)' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-text)', margin: '0 0 1rem' }}>
                Explication des Scores par Critère
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                {Object.entries(details.explanation.criteriaScores || {}).map(([key, score]) => {
                  const weight = details.explanation.criteriaWeights?.[key] || 0;
                  const explanation = details.explanation.explanations?.[key] || '';
                  const labelMap = {
                    category: `Catégorie (${weight}%)`,
                    color: `Couleur (${weight}%)`,
                    location: `Localisation (${weight}%)`,
                    date: `Date d'événement (${weight}%)`,
                    description: `Description textuelle (${weight}%)`,
                    image: `Similarité visuelle CLIP (${weight}%)`,
                  };

                  return (
                    <div key={key} style={{ padding: '0.9rem', background: 'var(--slf-surface-muted)', borderRadius: '10px', border: '1px solid var(--slf-border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--slf-text-secondary)' }}>
                          {labelMap[key] || key}
                        </span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: score >= 75 ? 'var(--slf-found-text)' : score >= 50 ? 'var(--slf-warn-text)' : 'var(--slf-danger-text)' }}>
                          {score}%
                        </span>
                      </div>

                      <div style={{ width: '100%', height: '6px', background: 'var(--slf-ring-track)', borderRadius: '999px', overflow: 'hidden', marginBottom: '0.45rem' }}>
                        <div style={{ width: `${score}%`, height: '100%', background: score >= 75 ? '#10B981' : score >= 50 ? '#F59E0B' : '#EF4444' }} />
                      </div>

                      <div style={{ fontSize: '0.74rem', color: 'var(--slf-text-muted)' }}>
                        {explanation}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
            {details.match?.id && details.match?.status !== 'REJECTED' && (
              <button
                type="button"
                onClick={() => navigate(`/messages?matchId=${details.match.id}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.65rem 1.25rem',
                  background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                  color: '#FFFFFF',
                  borderRadius: '10px',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginRight: 'auto',
                }}
              >
                <MessageCircle size={16} /> Envoyer un message
              </button>
            )}

            <button
              onClick={() => handleStatusChange('CONFIRMED')}
              disabled={updatingStatus || details.match?.status === 'CONFIRMED'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.65rem 1.25rem',
                background: '#059669',
                color: '#FFFFFF',
                borderRadius: '10px',
                border: 'none',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: updatingStatus || details.match?.status === 'CONFIRMED' ? 'not-allowed' : 'pointer',
                opacity: details.match?.status === 'CONFIRMED' ? 0.6 : 1,
              }}
            >
              <CheckCircle2 size={16} /> Confirmer la restitution
            </button>

            <button
              onClick={() => handleStatusChange('REJECTED')}
              disabled={updatingStatus || details.match?.status === 'REJECTED'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.65rem 1.25rem',
                background: 'var(--slf-danger-bg)',
                color: 'var(--slf-danger-text)',
                borderRadius: '10px',
                border: '1px solid var(--slf-danger-border)',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: updatingStatus || details.match?.status === 'REJECTED' ? 'not-allowed' : 'pointer',
                opacity: details.match?.status === 'REJECTED' ? 0.6 : 1,
              }}
            >
              <XCircle size={16} /> Marquer non correspondant
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default MatchDetailPage;
