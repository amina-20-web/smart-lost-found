import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Tag,
  Palette,
  Plus,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  Clock,
  Sparkles,
  Image as ImageIcon,
  ImageOff,
} from 'lucide-react';
import { getItems, resolveItemImageUrl } from '../services/itemService';
import { formatRelativeTime } from '../services/notificationService';

const CATEGORY_LABELS = {
  BAG: 'Sac & Bagagerie',
  ELECTRONICS: 'Électronique',
  KEYS: 'Clés',
  CLOTHING: 'Vêtement & Accessoire',
  DOCUMENTS: 'Documents & Cartes',
  JEWELRY: 'Bijoux & Montres',
  OTHER: 'Autre objet',
};

const STATUS_BADGES = {
  PENDING: null,
  MATCHED: { label: 'Correspondance détectée', bg: 'var(--slf-matched-bg)', color: 'var(--slf-matched-text)', border: 'var(--slf-matched-border)' },
  CLAIMED: { label: 'Restitué', bg: 'var(--slf-found-bg)', color: 'var(--slf-found-text)', border: 'var(--slf-found-border)' },
  ARCHIVED: { label: 'Archivé', bg: 'var(--slf-surface-subtle)', color: 'var(--slf-text-muted)', border: 'var(--slf-border)' },
};

const FEED_CSS = `
  .slf-feed-shell {
    max-width: 720px;
    margin: 0 auto;
    padding: 1.5rem 1rem 4.5rem;
  }
  .slf-composer-card {
    background: var(--slf-surface);
    border: 1px solid var(--slf-border);
    border-radius: 16px;
    padding: 1.15rem 1.25rem;
    box-shadow: var(--slf-shadow-sm);
    margin-bottom: 1.25rem;
  }
  .slf-feed-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
  }
  .slf-filter-pills {
    display: inline-flex;
    background: var(--slf-surface-subtle);
    border: 1px solid var(--slf-border);
    padding: 0.25rem;
    border-radius: 12px;
    gap: 0.2rem;
  }
  .slf-filter-pill {
    border: none;
    background: transparent;
    padding: 0.45rem 0.95rem;
    border-radius: 9px;
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--slf-text-muted);
    cursor: pointer;
  }
  .slf-filter-pill.active {
    background: var(--slf-surface);
    color: var(--slf-text);
    box-shadow: var(--slf-shadow-sm);
  }
  .slf-post-card {
    background: var(--slf-surface);
    border: 1px solid var(--slf-border);
    border-radius: 18px;
    overflow: hidden;
    box-shadow: var(--slf-shadow-sm);
    margin-bottom: 1.15rem;
  }
  .slf-post-card:hover {
    border-color: var(--slf-border-strong);
    box-shadow: var(--slf-shadow-md);
  }
  .slf-post-media {
    width: 100%;
    max-height: 400px;
    background: var(--slf-surface-muted);
    border-top: 1px solid var(--slf-border-subtle);
    border-bottom: 1px solid var(--slf-border-subtle);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .slf-post-media img {
    width: 100%;
    max-height: 400px;
    object-fit: cover;
    display: block;
  }
  @media (max-width: 600px) {
    .slf-feed-shell {
      padding: 1rem 0.75rem 3.5rem;
    }
    .slf-composer-actions {
      flex-direction: column;
      align-items: stretch !important;
    }
  }
`;

const FeedImage = ({ src, alt, to }) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveItemImageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <Link
        to={to}
        aria-label={`${alt} — aucune photo`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.55rem',
          padding: '1.35rem 1rem',
          background: 'var(--slf-surface-muted)',
          borderTop: '1px solid var(--slf-border-subtle)',
          borderBottom: '1px solid var(--slf-border-subtle)',
          color: 'var(--slf-text-muted)',
          textDecoration: 'none',
          fontSize: '0.82rem',
          fontWeight: 600,
        }}
      >
        <ImageOff size={18} />
        <span>
          {failed ? 'Aperçu photo indisponible' : 'Aucune photo jointe à cette annonce'}
        </span>
      </Link>
    );
  }

  return (
    <Link to={to} className="slf-post-media" aria-label={alt}>
      <img src={resolvedSrc} alt={alt} loading="lazy" onError={() => setFailed(true)} />
    </Link>
  );
};

const HomeFeedPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getItems({ limit: 100 });
      const sorted = [...(data || [])].sort((a, b) => {
        const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return (b.id || 0) - (a.id || 0);
      });
      setItems(sorted);
    } catch (err) {
      setError(err.message || 'Impossible de charger les annonces pour le moment.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const counts = useMemo(() => {
    const lost = items.filter((i) => i.type === 'LOST').length;
    const found = items.filter((i) => i.type === 'FOUND').length;
    return { all: items.length, lost, found };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.color?.toLowerCase().includes(q)
      );
    });
  }, [items, typeFilter, searchQuery]);

  return (
    <>
      <style>{FEED_CSS}</style>
      <div className="slf-feed-shell">
        <section className="slf-composer-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--slf-text)', margin: 0, letterSpacing: '-0.02em' }}>
                Annonces Objets Perdus &amp; Trouvés
              </h1>
              <p style={{ fontSize: '0.86rem', color: 'var(--slf-text-muted)', margin: '0.25rem 0 0' }}>
                Consultez les derniers signalements du campus ou publiez une annonce en quelques secondes.
              </p>
            </div>

            <Link
              to="/create-item"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                padding: '0.68rem 1.2rem',
                borderRadius: '12px',
                fontSize: '0.88rem',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.28)',
                whiteSpace: 'nowrap',
              }}
            >
              <Plus size={17} />
              Publier une annonce
            </Link>
          </div>

          <div
            className="slf-composer-actions"
            style={{
              display: 'flex',
              gap: '0.65rem',
              marginTop: '1rem',
              paddingTop: '0.9rem',
              borderTop: '1px solid var(--slf-border-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/create-item?type=LOST"
              style={{
                flex: 1,
                minWidth: '180px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                background: 'var(--slf-lost-bg)',
                border: '1px solid var(--slf-lost-border)',
                color: 'var(--slf-lost-text)',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
              }}
            >
              J&apos;ai perdu un objet
            </Link>
            <Link
              to="/create-item?type=FOUND"
              style={{
                flex: 1,
                minWidth: '180px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                background: 'var(--slf-found-bg)',
                border: '1px solid var(--slf-found-border)',
                color: 'var(--slf-found-text)',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
              }}
            >
              J&apos;ai trouvé un objet
            </Link>
            <Link
              to="/matches"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
                background: 'var(--slf-accent-bg)',
                border: '1px solid var(--slf-accent-border)',
                color: 'var(--slf-accent-strong)',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
              }}
            >
              <Sparkles size={14} /> Voir les correspondances
            </Link>
          </div>
        </section>

        <div className="slf-feed-toolbar">
          <div className="slf-filter-pills" role="tablist" aria-label="Filtrer les annonces">
            <button
              type="button"
              className={`slf-filter-pill${typeFilter === 'ALL' ? ' active' : ''}`}
              onClick={() => setTypeFilter('ALL')}
            >
              Toutes ({counts.all})
            </button>
            <button
              type="button"
              className={`slf-filter-pill${typeFilter === 'LOST' ? ' active' : ''}`}
              style={typeFilter === 'LOST' ? { color: 'var(--slf-lost-text)' } : undefined}
              onClick={() => setTypeFilter('LOST')}
            >
              Perdus ({counts.lost})
            </button>
            <button
              type="button"
              className={`slf-filter-pill${typeFilter === 'FOUND' ? ' active' : ''}`}
              style={typeFilter === 'FOUND' ? { color: 'var(--slf-found-text)' } : undefined}
              onClick={() => setTypeFilter('FOUND')}
            >
              Trouvés ({counts.found})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '210px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.8rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--slf-text-muted)',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un objet, un lieu..."
                style={{
                  width: '100%',
                  padding: '0.52rem 0.85rem 0.52rem 2.25rem',
                  borderRadius: '10px',
                  border: '1px solid var(--slf-border-strong)',
                  background: 'var(--slf-input-bg)',
                  color: 'var(--slf-text)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="button"
              onClick={loadFeed}
              title="Actualiser le fil"
              aria-label="Actualiser le fil"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-surface)',
                color: 'var(--slf-text-body)',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--slf-lost-bg)',
              border: '1px solid var(--slf-lost-border)',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              color: 'var(--slf-lost-heading)',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem' }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadFeed}
              style={{
                background: '#E11D48',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '0.45rem 0.9rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Réessayer
            </button>
          </div>
        )}

        {loading && !error && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                style={{
                  background: 'var(--slf-surface)',
                  border: '1px solid var(--slf-border)',
                  borderRadius: '18px',
                  padding: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.9rem' }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--slf-skeleton-b)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ width: '35%', height: 12, borderRadius: 6, background: 'var(--slf-skeleton-b)', marginBottom: 6 }} />
                    <div style={{ width: '22%', height: 10, borderRadius: 6, background: 'var(--slf-skeleton-a)' }} />
                  </div>
                </div>
                <div style={{ width: '65%', height: 16, borderRadius: 6, background: 'var(--slf-skeleton-b)', marginBottom: 8 }} />
                <div style={{ width: '92%', height: 12, borderRadius: 6, background: 'var(--slf-skeleton-a)' }} />
              </div>
            ))}
          </div>
        )}

        {!loading && !error && visibleItems.length === 0 && (
          <div
            style={{
              background: 'var(--slf-surface)',
              border: '1px dashed var(--slf-border-strong)',
              borderRadius: '18px',
              padding: '3rem 1.5rem',
              textAlign: 'center',
            }}
          >
            <ImageIcon size={36} color="var(--slf-text-muted)" style={{ marginBottom: '0.75rem' }} />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-text)', margin: '0 0 0.4rem' }}>
              Aucune annonce à afficher
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--slf-text-muted)', margin: '0 auto 1.25rem', maxWidth: '380px' }}>
              {searchQuery || typeFilter !== 'ALL'
                ? 'Aucune annonce ne correspond à votre recherche. Essayez un autre filtre.'
                : 'Soyez le premier à publier une annonce d’objet perdu ou trouvé !'}
            </p>
            <Link
              to="/create-item"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: '#4F46E5',
                color: '#FFFFFF',
                padding: '0.65rem 1.2rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              <Plus size={16} /> Publier une annonce
            </Link>
          </div>
        )}

        {!loading && !error && visibleItems.length > 0 && (
          <div>
            {visibleItems.map((item) => {
              const isLost = item.type === 'LOST';
              const statusBadge = STATUS_BADGES[item.status];
              const categoryLabel = CATEGORY_LABELS[item.category] || item.category;
              const publishedLabel = item.created_at
                ? formatRelativeTime(item.created_at)
                : item.date;

              return (
                <article key={item.id} className="slf-post-card">
                  <div
                    style={{
                      padding: '1rem 1.25rem 0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          background: isLost
                            ? 'linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)'
                            : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        U{item.user_id}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--slf-text)' }}>
                          Utilisateur #{item.user_id}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontSize: '0.76rem',
                            color: 'var(--slf-text-muted)',
                          }}
                          title={item.created_at || item.date}
                        >
                          <Clock size={12} />
                          <span>Publié {publishedLabel}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {statusBadge && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.22rem 0.6rem',
                            borderRadius: '999px',
                            background: statusBadge.bg,
                            color: statusBadge.color,
                            border: `1px solid ${statusBadge.border}`,
                          }}
                        >
                          {statusBadge.label}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          padding: '0.26rem 0.7rem',
                          borderRadius: '999px',
                          background: isLost ? 'var(--slf-lost-pill-bg)' : 'var(--slf-found-pill-bg)',
                          color: isLost ? 'var(--slf-lost-text)' : 'var(--slf-found-text)',
                          border: `1px solid ${isLost ? 'var(--slf-lost-border)' : 'var(--slf-found-border)'}`,
                        }}
                      >
                        {isLost ? 'PERDU (LOST)' : 'TROUVÉ (FOUND)'}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: '0 1.25rem 0.95rem' }}>
                    <h2
                      style={{
                        fontSize: '1.12rem',
                        fontWeight: 800,
                        color: 'var(--slf-text)',
                        margin: '0 0 0.4rem',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.title}
                    </h2>

                    <p
                      style={{
                        fontSize: '0.92rem',
                        color: 'var(--slf-text-secondary)',
                        lineHeight: 1.55,
                        margin: '0 0 0.85rem',
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {item.description}
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.78rem' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          background: 'var(--slf-surface-muted)',
                          border: '1px solid var(--slf-border)',
                          color: 'var(--slf-text-secondary)',
                          padding: '0.28rem 0.65rem',
                          borderRadius: '8px',
                          fontWeight: 600,
                        }}
                      >
                        <Tag size={13} color="var(--slf-accent)" /> {categoryLabel}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          background: 'var(--slf-surface-muted)',
                          border: '1px solid var(--slf-border)',
                          color: 'var(--slf-text-secondary)',
                          padding: '0.28rem 0.65rem',
                          borderRadius: '8px',
                          fontWeight: 600,
                        }}
                      >
                        <MapPin size={13} color="#E11D48" /> {item.location}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          background: 'var(--slf-surface-muted)',
                          border: '1px solid var(--slf-border)',
                          color: 'var(--slf-text-secondary)',
                          padding: '0.28rem 0.65rem',
                          borderRadius: '8px',
                          fontWeight: 600,
                        }}
                      >
                        <Palette size={13} color="#8B5CF6" /> {item.color}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          background: 'var(--slf-surface-muted)',
                          border: '1px solid var(--slf-border)',
                          color: 'var(--slf-text-secondary)',
                          padding: '0.28rem 0.65rem',
                          borderRadius: '8px',
                          fontWeight: 600,
                        }}
                      >
                        <Calendar size={13} color="#10B981" /> {item.date}
                      </span>
                    </div>
                  </div>

                  <FeedImage src={item.image_url} alt={item.title} to={`/items/${item.id}`} />

                  <div
                    style={{
                      padding: '0.75rem 1.25rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'var(--slf-surface-footer-card)',
                    }}
                  >
                    <span style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', fontWeight: 600 }}>
                      Annonce #{item.id}
                    </span>

                    <Link
                      to={`/items/${item.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.42rem 0.9rem',
                        borderRadius: '9px',
                        background: 'var(--slf-accent-bg)',
                        color: 'var(--slf-accent)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Voir les détails <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default HomeFeedPage;
