import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  Filter,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  Layers,
  AlertCircle
} from 'lucide-react';
import { getAllMatches, getUserMatches } from '../services/matchingService.js';
import { ScoreBadge, MatchStatusBadge } from '../components/matching/ScoreBadge.jsx';

const MatchesPage = ({ userId = 1 }) => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterMode, setFilterMode] = useState('all');
  const [minScore, setMinScore] = useState(70);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const isAuthenticated = Boolean(localStorage.getItem('slf_token'));

  const loadMatches = async () => {
    if (!localStorage.getItem('slf_token')) {
      setMatches([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let data = [];
      if (filterMode === 'my' && userId) {
        data = await getUserMatches(userId);
      } else {
        data = await getAllMatches();
      }
      setMatches(data || []);
    } catch (err) {
      setError(err.message || 'Impossible de charger les correspondances.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, [filterMode, userId]);

  const filteredMatches = matches.filter((m) => {
    if (m.score < minScore) return false;
    if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchId = String(m.id || '');
      const lostId = String(m.lostItemId || '');
      const foundId = String(m.foundItemId || '');
      return matchId.includes(q) || lostId.includes(q) || foundId.includes(q);
    }
    return true;
  });

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--slf-accent)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.4rem' }}>
            <Sparkles size={16} /> SERVICE DE CORRESPONDANCE
          </div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--slf-text)', margin: 0 }}>
            Correspondances Détectées
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.92rem', margin: '0.35rem 0 0' }}>
            Consultez les rapprochements automatiques calculés entre les objets perdus et trouvés.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            onClick={loadMatches}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 0.95rem',
              borderRadius: '10px',
              border: '1px solid var(--slf-border)',
              background: 'var(--slf-surface)',
              color: 'var(--slf-text-secondary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: 'var(--slf-shadow-sm)',
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualiser
          </button>
        </div>
      </div>

      <div
        style={{
          background: 'var(--slf-surface)',
          borderRadius: '14px',
          border: '1px solid var(--slf-border)',
          padding: '1.25rem',
          marginBottom: '1.75rem',
          boxShadow: 'var(--slf-shadow-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'inline-flex', background: 'var(--slf-surface-subtle)', border: '1px solid var(--slf-border)', padding: '0.25rem', borderRadius: '10px' }}>
            <button
              onClick={() => setFilterMode('all')}
              style={{
                padding: '0.4rem 0.9rem',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: filterMode === 'all' ? 'var(--slf-surface)' : 'transparent',
                color: filterMode === 'all' ? 'var(--slf-text)' : 'var(--slf-text-muted)',
                boxShadow: filterMode === 'all' ? 'var(--slf-shadow-sm)' : 'none',
              }}
            >
              Tous les rapprochements
            </button>
            <button
              onClick={() => setFilterMode('my')}
              style={{
                padding: '0.4rem 0.9rem',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: filterMode === 'my' ? 'var(--slf-surface)' : 'transparent',
                color: filterMode === 'my' ? 'var(--slf-text)' : 'var(--slf-text-muted)',
                boxShadow: filterMode === 'my' ? 'var(--slf-shadow-sm)' : 'none',
              }}
            >
              Mes objets (Utilisateur #{userId})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', position: 'relative', minWidth: '220px' }}>
            <Search size={15} color="var(--slf-text-muted)" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="Chercher ID objet ou match..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem 0.45rem 2.2rem',
                borderRadius: '8px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-input-bg)',
                color: 'var(--slf-text)',
                fontSize: '0.82rem',
                width: '100%',
                outline: 'none',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid var(--slf-border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--slf-text-body)' }}>
            <SlidersHorizontal size={14} color="var(--slf-text-muted)" />
            <span>Score minimal : <strong style={{ color: 'var(--slf-text)' }}>{minScore}%</strong></span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              style={{ marginLeft: '0.5rem', cursor: 'pointer', accentColor: '#4F46E5' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--slf-text-body)' }}>
            <Filter size={14} color="var(--slf-text-muted)" />
            <span>Statut :</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid var(--slf-border-strong)',
                fontSize: '0.82rem',
                background: 'var(--slf-input-bg)',
                color: 'var(--slf-text)',
              }}
            >
              <option value="ALL">Tous les statuts</option>
              <option value="PROPOSED">PROPOSED</option>
              <option value="NOTIFIED">NOTIFIED</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contenu */}
      {!isAuthenticated ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 2rem', background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: '16px', boxShadow: 'var(--slf-shadow-sm)' }}>
          <Sparkles size={34} color="var(--slf-accent)" style={{ margin: '0 auto 0.85rem' }} />
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--slf-text)', margin: '0 0 0.4rem' }}>
            Connectez-vous pour consulter vos correspondances
          </h2>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.88rem', margin: '0 auto 1.25rem', maxWidth: '420px' }}>
            L&apos;accès à la liste privée des correspondances est protégé par authentification JWT.
          </p>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 1.25rem',
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              borderRadius: '10px',
              fontSize: '0.86rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Se connecter <ArrowRight size={14} />
          </Link>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--slf-text-muted)' }}>
          <RefreshCw size={28} className="spin" style={{ margin: '0 auto 0.75rem', color: 'var(--slf-accent)' }} />
          <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>Calcul et chargement des correspondances...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '2rem', background: 'var(--slf-danger-bg)', border: '1px solid var(--slf-danger-border)', borderRadius: '12px', textAlign: 'center' }}>
          <AlertCircle size={28} color="var(--slf-danger-text)" style={{ margin: '0 auto 0.5rem' }} />
          <p style={{ color: 'var(--slf-danger-heading)', fontWeight: 600, margin: 0 }}>{error}</p>
          <button
            onClick={loadMatches}
            style={{
              marginTop: '1rem',
              padding: '0.45rem 1rem',
              background: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Réessayer
          </button>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'var(--slf-surface)', border: '1px dashed var(--slf-border-strong)', borderRadius: '16px' }}>
          <Layers size={36} color="var(--slf-text-muted)" style={{ margin: '0 auto 0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--slf-text)', margin: 0 }}>
            Aucune correspondance trouvée
          </h3>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.85rem', margin: '0.35rem 0 0' }}>
            Aucun rapprochement ne correspond aux critères sélectionnés. Essayez d&apos;abaisser le score minimal.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
          {filteredMatches.map((match) => (
            <div
              key={match.id}
              style={{
                background: 'var(--slf-surface)',
                borderRadius: '12px',
                border: '1px solid var(--slf-border)',
                padding: '1.25rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                boxShadow: 'var(--slf-shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                <ScoreBadge score={match.score} size="lg" />

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ padding: '0.45rem 0.85rem', background: 'var(--slf-lost-bg)', border: '1px solid var(--slf-lost-border)', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--slf-lost-text)', textTransform: 'uppercase' }}>
                      Objet Perdu
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--slf-lost-heading)' }}>
                      Item #{match.lostItemId}
                    </div>
                  </div>

                  <ArrowRight size={16} color="var(--slf-text-muted)" />

                  <div style={{ padding: '0.45rem 0.85rem', background: 'var(--slf-found-bg)', border: '1px solid var(--slf-found-border)', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--slf-found-text)', textTransform: 'uppercase' }}>
                      Objet Trouvé
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--slf-found-heading)' }}>
                      Item #{match.foundItemId}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <MatchStatusBadge status={match.status} />

                <Link
                  to={`/matches/${match.lostItemId}/${match.foundItemId}?matchId=${match.id}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.48rem 0.95rem',
                    background: '#4F46E5',
                    color: '#FFFFFF',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.25)',
                  }}
                >
                  Examiner <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MatchesPage;
