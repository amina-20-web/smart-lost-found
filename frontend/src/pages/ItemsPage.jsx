/**
 * ItemsPage.jsx — Smart Lost & Found
 * Page principale de consultation et gestion des objets (Item Service).
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, Plus, MapPin, Calendar,
  Tag, Palette, AlertCircle,
  Trash2, RefreshCw
} from 'lucide-react';

import { getItems, updateItemStatus, deleteItem, resolveItemImageUrl } from '../services/itemService';

const statusConfig = {
  PENDING: { label: 'En attente', color: 'var(--slf-warn-text)', bg: 'var(--slf-warn-bg)', border: 'var(--slf-warn-border)' },
  MATCHED: { label: 'Correspondance trouvée', color: 'var(--slf-matched-text)', bg: 'var(--slf-matched-bg)', border: 'var(--slf-matched-border)' },
  CLAIMED: { label: 'Restitué', color: 'var(--slf-found-text)', bg: 'var(--slf-found-bg)', border: 'var(--slf-found-border)' },
  ARCHIVED: { label: 'Archivé', color: 'var(--slf-text-muted)', bg: 'var(--slf-surface-subtle)', border: 'var(--slf-border)' },
};

const ItemsPage = ({ userId }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = searchParams.get('type') || '';
  const initialMine = searchParams.get('mine') === '1';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeType, setActiveType] = useState(initialType);
  const [activeStatus, setActiveStatus] = useState('');
  const [onlyMyItems, setOnlyMyItems] = useState(initialMine);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    setActiveType(searchParams.get('type') || '');
    if (searchParams.has('mine')) {
      setOnlyMyItems(searchParams.get('mine') === '1');
    }
  }, [searchParams]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {};
      if (activeType) filters.type = activeType;
      if (activeStatus) filters.status = activeStatus;
      if (onlyMyItems && userId) filters.user_id = userId;

      const data = await getItems(filters);
      setItems(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Impossible de joindre le microservice Item Service (port 8000).');
    } finally {
      setLoading(false);
    }
  }, [activeType, activeStatus, onlyMyItems, userId]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleTypeChange = (type) => {
    setActiveType(type);
    if (type) {
      setSearchParams({ type });
    } else {
      setSearchParams({});
    }
  };

  const handleStatusChange = async (itemId, newStatus) => {
    setActionLoading(itemId);
    try {
      const updated = await updateItemStatus(itemId, newStatus);
      setItems((prev) => prev.map((item) => (item.id === itemId ? updated : item)));
    } catch (err) {
      alert("Erreur lors de la mise à jour du statut : " + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (itemId, itemTitle) => {
    if (!window.confirm(`Confirmez-vous la suppression de l'objet « ${itemTitle} » ?`)) return;
    setActionLoading(itemId);
    try {
      await deleteItem(itemId);
      setItems((prev) => prev.filter((item) => item.id !== itemId));
    } catch (err) {
      alert("Erreur lors de la suppression : " + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        item.color?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--slf-text)', letterSpacing: '-0.025em', margin: 0 }}>
            Gestion des Annonces
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.94rem', marginTop: '0.35rem', marginBottom: 0 }}>
            Filtrez vos objets déclarés, mettez à jour leur statut ou consultez leurs détails.
          </p>
        </div>

        <Link
          to="/create-item"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
            color: '#FFFFFF',
            padding: '0.75rem 1.4rem',
            borderRadius: '12px',
            fontWeight: 700,
            textDecoration: 'none',
            fontSize: '0.92rem',
            boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
          }}
        >
          <Plus size={18} /> Déclarer un objet
        </Link>
      </div>

      <div style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: '16px', padding: '1.25rem', marginBottom: '2rem', boxShadow: 'var(--slf-shadow-sm)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'inline-flex', background: 'var(--slf-surface-subtle)', border: '1px solid var(--slf-border)', padding: '0.25rem', borderRadius: '10px' }}>
            <button
              onClick={() => handleTypeChange('')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeType === '' ? 'var(--slf-surface)' : 'transparent',
                color: activeType === '' ? 'var(--slf-text)' : 'var(--slf-text-muted)',
                fontWeight: activeType === '' ? 700 : 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: activeType === '' ? 'var(--slf-shadow-sm)' : 'none',
              }}
            >
              Tous ({items.length})
            </button>
            <button
              onClick={() => handleTypeChange('LOST')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeType === 'LOST' ? 'var(--slf-surface)' : 'transparent',
                color: activeType === 'LOST' ? 'var(--slf-lost-text)' : 'var(--slf-text-muted)',
                fontWeight: activeType === 'LOST' ? 700 : 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: activeType === 'LOST' ? 'var(--slf-shadow-sm)' : 'none',
              }}
            >
              Perdus (LOST)
            </button>
            <button
              onClick={() => handleTypeChange('FOUND')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeType === 'FOUND' ? 'var(--slf-surface)' : 'transparent',
                color: activeType === 'FOUND' ? 'var(--slf-found-text)' : 'var(--slf-text-muted)',
                fontWeight: activeType === 'FOUND' ? 700 : 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: activeType === 'FOUND' ? 'var(--slf-shadow-sm)' : 'none',
              }}
            >
              Trouvés (FOUND)
            </button>
          </div>

          <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
            <input
              type="text"
              placeholder="Rechercher par titre, catégorie, couleur, lieu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.85rem 0.55rem 2.4rem',
                borderRadius: '10px',
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-input-bg)',
                color: 'var(--slf-text)',
                fontSize: '0.88rem',
                outline: 'none',
              }}
            />
          </div>

          <select
            value={activeStatus}
            onChange={(e) => setActiveStatus(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--slf-border-strong)',
              fontSize: '0.86rem',
              color: 'var(--slf-text-secondary)',
              background: 'var(--slf-input-bg)',
              cursor: 'pointer',
            }}
          >
            <option value="">Tous les statuts</option>
            <option value="PENDING">En attente (PENDING)</option>
            <option value="MATCHED">Correspondance trouvée (MATCHED)</option>
            <option value="CLAIMED">Restitué (CLAIMED)</option>
            <option value="ARCHIVED">Archivé (ARCHIVED)</option>
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', fontWeight: 600, color: 'var(--slf-text-body)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onlyMyItems}
              onChange={(e) => setOnlyMyItems(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#4F46E5', cursor: 'pointer' }}
            />
            Mes déclarations (User #{userId})
          </label>

          <button
            onClick={fetchItems}
            title="Rafraîchir"
            aria-label="Rafraîchir la liste"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--slf-border)',
              background: 'var(--slf-surface-muted)',
              color: 'var(--slf-text-muted)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.84rem',
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: 'var(--slf-lost-bg)', border: '1px solid var(--slf-lost-border)', borderRadius: '12px', padding: '1rem 1.25rem', color: 'var(--slf-lost-heading)', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <AlertCircle size={20} />
          <div style={{ flex: 1, fontSize: '0.9rem' }}>
            <strong>Impossible de charger les annonces :</strong> {error}
          </div>
          <button onClick={fetchItems} style={{ background: '#E11D48', color: '#FFFFFF', border: 'none', padding: '0.4rem 0.85rem', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>
            Réessayer
          </button>
        </div>
      )}

      {loading && !error && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--slf-text-muted)' }}>
          <RefreshCw size={32} className="spin" style={{ margin: '0 auto 1rem' }} />
          <p style={{ fontWeight: 600 }}>Chargement des annonces...</p>
        </div>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <div style={{ textAlign: 'center', background: 'var(--slf-surface)', border: '1px dashed var(--slf-border-strong)', borderRadius: '16px', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--slf-text)' }}>Aucun objet trouvé</h3>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.9rem', maxWidth: '450px', margin: '0.5rem auto 1.5rem' }}>
            Aucune déclaration ne correspond à vos filtres actuels. Déclarez un nouvel objet perdu ou trouvé pour commencer !
          </p>
          <Link
            to="/create-item"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#4F46E5',
              color: '#FFFFFF',
              padding: '0.65rem 1.25rem',
              borderRadius: '10px',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.88rem',
            }}
          >
            <Plus size={16} /> Déclarer un objet maintenant
          </Link>
        </div>
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {filteredItems.map((item) => {
            const isLost = item.type === 'LOST';
            const statusInfo = statusConfig[item.status] || statusConfig.PENDING;

            return (
              <div
                key={item.id}
                style={{
                  background: 'var(--slf-surface)',
                  border: '1px solid var(--slf-border)',
                  borderRadius: '16px',
                  padding: '1.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: 'var(--slf-shadow-sm)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        background: isLost ? 'var(--slf-lost-pill-bg)' : 'var(--slf-found-pill-bg)',
                        color: isLost ? 'var(--slf-lost-text)' : 'var(--slf-found-text)',
                        border: `1px solid ${isLost ? 'var(--slf-lost-border)' : 'var(--slf-found-border)'}`,
                      }}
                    >
                      {isLost ? '🔴 Objet Perdu' : '🟢 Objet Trouvé'}
                    </span>

                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        background: statusInfo.bg,
                        color: statusInfo.color,
                        border: `1px solid ${statusInfo.border}`,
                      }}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  {resolveItemImageUrl(item.image_url) && (
                    <Link
                      to={`/items/${item.id}`}
                      style={{
                        display: 'block',
                        marginBottom: '1rem',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '1px solid var(--slf-border)',
                        background: 'var(--slf-surface-muted)',
                      }}
                    >
                      <img
                        src={resolveItemImageUrl(item.image_url)}
                        alt={item.title}
                        loading="lazy"
                        style={{ width: '100%', height: '190px', objectFit: 'cover', display: 'block' }}
                        onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                      />
                    </Link>
                  )}

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.5rem' }}>
                    <Link to={`/items/${item.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {item.title}
                    </Link>
                  </h3>

                  <p style={{ color: 'var(--slf-text-body)', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                    {item.description}
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', fontSize: '0.82rem', color: 'var(--slf-text-muted)', background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border-subtle)', padding: '0.85rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Tag size={14} color="var(--slf-accent)" />
                      <span>Catégorie : <strong style={{ color: 'var(--slf-text)' }}>{item.category}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Palette size={14} color="var(--slf-accent)" />
                      <span>Couleur : <strong style={{ color: 'var(--slf-text)' }}>{item.color}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={14} color="#EC4899" />
                      <span>Lieu : <strong style={{ color: 'var(--slf-text)' }}>{item.location}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Calendar size={14} color="#10B981" />
                      <span>Date : <strong style={{ color: 'var(--slf-text)' }}>{item.date}</strong></span>
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--slf-border-subtle)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)' }}>
                    Objet #{item.id} · Déclaré par User #{item.user_id}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Link
                      to={`/items/${item.id}`}
                      style={{
                        padding: '0.32rem 0.65rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        borderRadius: '6px',
                        background: 'var(--slf-accent-bg)',
                        color: 'var(--slf-accent)',
                        textDecoration: 'none',
                      }}
                    >
                      Détails
                    </Link>

                    <select
                      value={item.status}
                      disabled={actionLoading === item.id}
                      onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      style={{
                        padding: '0.3rem 0.5rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: '1px solid var(--slf-border-strong)',
                        background: 'var(--slf-input-bg)',
                        color: 'var(--slf-text)',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="PENDING">En attente</option>
                      <option value="MATCHED">Correspondance</option>
                      <option value="CLAIMED">Restitué</option>
                      <option value="ARCHIVED">Archiver</option>
                    </select>

                    <button
                      onClick={() => handleDelete(item.id, item.title)}
                      disabled={actionLoading === item.id}
                      title="Supprimer cette déclaration"
                      aria-label={`Supprimer ${item.title}`}
                      style={{
                        border: '1px solid var(--slf-lost-border)',
                        background: 'var(--slf-lost-bg)',
                        color: 'var(--slf-lost-text)',
                        padding: '0.4rem 0.55rem',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ItemsPage;
