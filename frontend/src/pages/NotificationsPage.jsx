/**
 * NotificationsPage.jsx — Smart Lost & Found
 * Centre de notifications avec section dédiée Matching vs Générales,
 * navigation directe vers le match/annonce et support Light Mode / Dark Mode.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell, CheckCheck, Trash2, Eye, Check, RefreshCw,
  Search, SlidersHorizontal, Settings, X, AlertTriangle,
  TrendingUp, Inbox, Sparkles, CheckCircle2, ShieldCheck,
  ExternalLink, Clock, LogIn, Layers, MessageCircle
} from 'lucide-react';

import authService from '../services/authService';
import {
  markAsRead,
  markAllAsRead,
  deleteNotification,
  formatRelativeTime,
  getNotificationCategory,
  useNotificationPolling,
} from '../services/notificationService';

// ── Métadonnées et couleurs selon score ──
const getScoreDetails = (score) => {
  if (score == null) {
    return {
      color: 'var(--slf-accent)',
      stroke: '#6366F1',
      bgLight: 'var(--slf-accent-bg)',
      borderLight: 'var(--slf-accent-border)',
      tier: 'Détection standard',
      confidenceText: 'Correspondance en cours d’évaluation',
    };
  }
  if (score >= 90) {
    return {
      color: 'var(--slf-found-text)',
      stroke: '#10B981',
      bgLight: 'var(--slf-found-bg)',
      borderLight: 'var(--slf-found-border)',
      tier: 'Confiance Élevée',
      confidenceText: 'Forte certitude de correspondance sémantique',
    };
  }
  if (score >= 75) {
    return {
      color: 'var(--slf-warn-text)',
      stroke: '#F59E0B',
      bgLight: 'var(--slf-warn-bg)',
      borderLight: 'var(--slf-warn-border)',
      tier: 'Confiance Moyenne',
      confidenceText: 'Bonne similarité des attributs',
    };
  }
  return {
    color: 'var(--slf-info-text)',
    stroke: '#3B82F6',
    bgLight: 'var(--slf-info-bg)',
    borderLight: 'var(--slf-info-border)',
    tier: 'Correspondance Partielle',
    confidenceText: 'Certains attributs concordent',
  };
};

const CircularGauge = ({ score, size = 44, strokeWidth = 4, showLabel = true }) => {
  const meta = getScoreDetails(score);
  const val = score != null ? Math.min(100, Math.max(0, score)) : 0;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (val / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="var(--slf-ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={meta.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      {showLabel && (
        <div
          style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            lineHeight: 1,
          }}
        >
          <span style={{ fontSize: size >= 70 ? '1.25rem' : '0.72rem', fontWeight: 800, color: meta.color }}>
            {score != null ? `${score.toFixed(size >= 70 ? 1 : 0)}` : '—'}
          </span>
          {size >= 70 && (
            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--slf-text-muted)', marginTop: 2 }}>%</span>
          )}
        </div>
      )}
    </div>
  );
};

const PAGE_CSS = `
  .slf-split-layout {
    display: grid;
    grid-template-columns: 1fr 380px;
    gap: 1.5rem;
    align-items: flex-start;
  }
  @media (max-width: 992px) {
    .slf-split-layout {
      grid-template-columns: 1fr;
    }
    .slf-inspection-panel.desktop-only {
      display: none !important;
    }
  }

  .slf-kpi-modern {
    background: var(--slf-surface-glass);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid var(--slf-border);
    border-radius: 16px;
    padding: 1.1rem 1.35rem;
    display: flex; align-items: center; gap: 1rem;
    box-shadow: var(--slf-shadow-sm);
    flex: 1; min-width: 160px;
  }
  .slf-kpi-modern:hover {
    transform: translateY(-2px);
    box-shadow: var(--slf-shadow-md);
  }

  .slf-match-card {
    position: relative;
    background: var(--slf-surface-glass);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid var(--slf-border);
    border-radius: 16px;
    padding: 1.15rem 1.35rem 1.15rem 1.5rem;
    box-shadow: var(--slf-shadow-sm);
    cursor: pointer;
    overflow: hidden;
  }
  .slf-match-card:hover {
    background: var(--slf-surface);
    border-color: var(--slf-border-strong);
    box-shadow: var(--slf-shadow-md);
    transform: translateY(-1px);
  }
  .slf-match-card.selected {
    background: var(--slf-surface);
    border-color: #6366F1;
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.24), var(--slf-shadow-md);
  }
  .slf-match-card.unread {
    background: var(--slf-card-unread-bg);
  }
  .slf-match-card-lateral {
    position: absolute;
    left: 0; top: 0; bottom: 0;
    width: 5px;
    transition: width 0.2s ease;
  }
  .slf-match-card:hover .slf-match-card-lateral {
    width: 7px;
  }

  .slf-match-bridge {
    display: flex; align-items: center; gap: 0.6rem;
    background: var(--slf-surface-muted);
    border: 1px solid var(--slf-border);
    border-radius: 12px;
    padding: 0.45rem 0.75rem;
    margin: 0.75rem 0;
    flex-wrap: wrap;
  }
  .slf-item-tag {
    display: flex; align-items: center; gap: 0.35rem;
    font-size: 0.75rem; font-weight: 700;
    padding: 0.22rem 0.55rem;
    border-radius: 7px;
    letter-spacing: -0.01em;
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .slf-item-tag.lost {
    background: var(--slf-lost-bg); color: var(--slf-lost-text); border: 1px solid var(--slf-lost-border);
  }
  .slf-item-tag.found {
    background: var(--slf-found-bg); color: var(--slf-found-text); border: 1px solid var(--slf-found-border);
  }
  .slf-bridge-connector {
    flex: 1; min-width: 18px; height: 1px;
    background: repeating-linear-gradient(90deg, var(--slf-border-strong), var(--slf-border-strong) 4px, transparent 4px, transparent 8px);
  }

  .slf-inspection-panel {
    background: var(--slf-surface-glass);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--slf-border);
    border-radius: 20px;
    padding: 1.5rem;
    box-shadow: var(--slf-shadow-md);
    position: sticky;
    top: calc(3.5rem + 1.5rem);
  }

  .slf-drawer-overlay {
    position: fixed; inset: 0;
    background: var(--slf-overlay);
    backdrop-filter: blur(4px);
    z-index: 1100;
    display: flex; justify-content: flex-end;
  }
  .slf-drawer-content {
    width: 420px; max-width: 90vw;
    background: var(--slf-surface);
    color: var(--slf-text);
    height: 100%;
    padding: 1.75rem;
    overflow-y: auto;
    box-shadow: -10px 0 30px rgba(0, 0, 0, 0.25);
    animation: drawer-in 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .slf-action-btn {
    border: 1px solid var(--slf-border);
    background: var(--slf-surface);
    border-radius: 8px;
    padding: 0.38rem 0.65rem;
    font-size: 0.78rem; font-weight: 700;
    cursor: pointer;
    display: inline-flex; align-items: center; gap: 0.35rem;
    color: var(--slf-text-body);
    text-decoration: none;
  }
  .slf-action-btn:hover {
    background: var(--slf-surface-subtle); border-color: var(--slf-border-strong); color: var(--slf-text);
  }
  .slf-action-btn.primary {
    background: linear-gradient(135deg, #4F46E5 0%, #6366F1 100%);
    color: #FFFFFF; border-color: transparent;
    box-shadow: 0 2px 8px rgba(99, 102, 241, 0.25);
  }
  .slf-action-btn.primary:hover {
    box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);
    transform: translateY(-1px);
    color: #FFFFFF;
  }
  .slf-action-btn.success:hover {
    background: var(--slf-found-bg); border-color: var(--slf-found-border); color: var(--slf-found-text);
  }
  .slf-action-btn.danger:hover {
    background: var(--slf-danger-bg); border-color: var(--slf-danger-border); color: var(--slf-danger-text);
  }
  .slf-action-btn:disabled {
    opacity: 0.55; cursor: not-allowed; transform: none !important;
  }

  .slf-skeleton-card {
    background: var(--slf-surface);
    border: 1px solid var(--slf-border);
    border-radius: 16px;
    padding: 1.25rem;
    margin-bottom: 0.9rem;
  }
  .slf-sk-line {
    height: 14px;
    background: linear-gradient(90deg, var(--slf-skeleton-a) 25%, var(--slf-skeleton-b) 50%, var(--slf-skeleton-a) 75%);
    background-size: 600px 100%;
    animation: shimmer 1.6s infinite;
    border-radius: 6px;
  }

  .slf-modal-overlay {
    position: fixed; inset: 0;
    background: var(--slf-overlay);
    backdrop-filter: blur(6px);
    z-index: 1200;
    display: flex; align-items: center; justify-content: center;
    padding: 1rem;
  }
  .slf-modal-box {
    background: var(--slf-surface);
    border: 1px solid var(--slf-border);
    border-radius: 20px;
    width: 100%; max-width: 440px;
    box-shadow: var(--slf-shadow-lg);
    overflow: hidden;
    animation: popover-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .slf-toggle-switch {
    width: 44px; height: 24px;
    background: var(--slf-border-strong); border: none; border-radius: 999px;
    position: relative; cursor: pointer;
  }
  .slf-toggle-switch.active { background: #4F46E5; }
  .slf-toggle-switch::after {
    content: ''; position: absolute; top: 3px; left: 3px;
    width: 18px; height: 18px; border-radius: 50%;
    background: #FFFFFF; transition: transform 0.2s ease;
  }
  .slf-toggle-switch.active::after { transform: translateX(20px); }
`;

if (typeof document !== 'undefined' && !document.getElementById('slf-page-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'slf-page-styles';
  styleEl.textContent = PAGE_CSS;
  document.head.appendChild(styleEl);
}

const PREFS_KEY = 'smart_lost_found_prefs';
const loadPreferences = () => {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
  } catch {
    return {};
  }
};

const getMatchTargetUrl = (notif) => {
  if (getNotificationCategory(notif) === 'MESSAGE') {
    return notif.conversationId ? `/messages/${notif.conversationId}` : '/messages';
  }
  if (notif.lostItemId && notif.foundItemId) {
    const query = notif.matchId ? `?matchId=${notif.matchId}` : '';
    return `/matches/${notif.lostItemId}/${notif.foundItemId}${query}`;
  }
  if (notif.foundItemId) return `/items/${notif.foundItemId}`;
  if (notif.lostItemId) return `/items/${notif.lostItemId}`;
  return '/notifications';
};

const EmptyNotificationState = ({ activeFilter, categoryFilter, hasSearchOrFilter, onResetFilters }) => {
  return (
    <div
      style={{
        background: 'var(--slf-surface-glass)',
        border: '1px dashed var(--slf-border-strong)',
        borderRadius: 20,
        padding: '3.5rem 1.5rem',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: 58, height: 58, borderRadius: 16,
          background: 'var(--slf-surface-subtle)', color: 'var(--slf-text-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.25rem',
        }}
      >
        {hasSearchOrFilter ? <Search size={26} /> : categoryFilter === 'MATCHING' ? <Sparkles size={26} /> : <Inbox size={26} />}
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.4rem' }}>
        {hasSearchOrFilter
          ? 'Aucun résultat correspondant'
          : categoryFilter === 'MATCHING'
          ? 'Aucune notification de matching'
          : categoryFilter === 'GENERAL'
          ? 'Aucune notification générale'
          : activeFilter === 'unread'
          ? 'Toutes les notifications sont lues'
          : activeFilter === 'read'
          ? 'Aucune notification archivée'
          : 'Aucune notification reçue'}
      </h3>
      <p style={{ fontSize: '0.84rem', color: 'var(--slf-text-muted)', maxWidth: 380, margin: '0 auto 1.25rem', lineHeight: 1.5 }}>
        {hasSearchOrFilter
          ? 'Essayez de modifier votre recherche ou d’ajuster le seuil de score minimal.'
          : categoryFilter === 'MATCHING'
          ? 'Les alertes générées lorsqu’une annonce correspond à l’un de vos objets apparaîtront ici.'
          : categoryFilter === 'GENERAL'
          ? 'Aucune alerte générale pour le moment.'
          : 'Vous êtes à jour ! Dès qu’un objet correspondant sera détecté, une notification apparaîtra ici.'}
      </p>
      {hasSearchOrFilter && (
        <button
          type="button"
          onClick={onResetFilters}
          className="slf-action-btn primary"
          style={{ margin: '0 auto' }}
        >
          <RefreshCw size={13} />
          <span>Réinitialiser les filtres</span>
        </button>
      )}
    </div>
  );
};

const NotificationsPage = ({
  notifications: sharedNotifications,
  setNotifications: sharedSetNotifications,
  loading: sharedLoading,
  error: sharedError,
  onRefresh,
  userId = 1,
}) => {
  const navigate = useNavigate();
  const hasToken = Boolean(authService.getStoredToken());

  const [localNotifications, setLocalNotifications] = useState([]);
  const [localLoading, setLocalLoading] = useState(hasToken);
  const [localError, setLocalError] = useState(null);

  const notifications = sharedNotifications !== undefined ? sharedNotifications : localNotifications;
  const setNotifications = sharedSetNotifications !== undefined ? sharedSetNotifications : setLocalNotifications;
  const loading = sharedLoading !== undefined ? sharedLoading : localLoading;
  const error = sharedError !== undefined ? sharedError : localError;

  const [categoryFilter, setCategoryFilter] = useState('ALL'); // 'ALL' | 'MATCHING' | 'GENERAL'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'read'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('recent');
  const [selectedNotificationId, setSelectedNotificationId] = useState(null);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [globalLoading, setGlobalLoading] = useState(false);

  const [prefs, setPrefs] = useState(() => ({
    toastsEnabled: true,
    minMatchScore: 0,
    ...loadPreferences(),
  }));

  const updatePreferences = (newPrefs) => {
    const updated = { ...prefs, ...newPrefs };
    setPrefs(updated);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
    } catch {
      /* silent */
    }
  };

  const handleUpdate = useCallback((data) => {
    setLocalNotifications(data);
    setLocalLoading(false);
    setLocalError(null);
  }, []);

  const handleError = useCallback((err) => {
    setLocalLoading(false);
    setLocalError(err.message || 'Impossible de joindre le microservice de notifications.');
  }, []);

  useNotificationPolling(
    sharedNotifications !== undefined || !hasToken ? null : userId,
    handleUpdate,
    null,
    5000,
    handleError
  );

  const categoryCounts = useMemo(() => {
    const matching = notifications.filter((n) => getNotificationCategory(n) === 'MATCHING').length;
    const general = notifications.filter((n) => getNotificationCategory(n) === 'GENERAL').length;
    return { all: notifications.length, matching, general };
  }, [notifications]);

  const totalCount = notifications.length;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const readCount = totalCount - unreadCount;
  const validScores = notifications
    .map((n) => n.score ?? n.matchScore)
    .filter((s) => s != null && typeof s === 'number');
  const averageScore = validScores.length > 0
    ? validScores.reduce((acc, curr) => acc + curr, 0) / validScores.length
    : null;
  const highConfidenceCount = validScores.filter((s) => s >= 80).length;

  const filteredNotifications = useMemo(() => {
    let list = notifications;

    if (categoryFilter === 'MATCHING') {
      list = list.filter((n) => getNotificationCategory(n) === 'MATCHING');
    } else if (categoryFilter === 'GENERAL') {
      list = list.filter((n) => getNotificationCategory(n) === 'GENERAL');
    }

    if (activeFilter === 'unread') list = list.filter((n) => !n.read);
    if (activeFilter === 'read')   list = list.filter((n) => n.read);

    if (prefs.minMatchScore > 0) {
      list = list.filter((n) => {
        const s = n.score ?? n.matchScore;
        return s == null || s >= prefs.minMatchScore;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((n) => {
        const msg = (n.message || '').toLowerCase();
        const title = (n.title || '').toLowerCase();
        const lostTitle = (n.lostItemTitle || '').toLowerCase();
        const foundTitle = (n.foundItemTitle || '').toLowerCase();
        const lost = String(n.lostItemId || '');
        const found = String(n.foundItemId || '');
        return (
          msg.includes(q) ||
          title.includes(q) ||
          lostTitle.includes(q) ||
          foundTitle.includes(q) ||
          lost.includes(q) ||
          found.includes(q)
        );
      });
    }

    if (sortOrder === 'score') {
      list = [...list].sort((a, b) => {
        const sa = a.score ?? a.matchScore ?? -1;
        const sb = b.score ?? b.matchScore ?? -1;
        return sb - sa;
      });
    } else {
      list = [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return list;
  }, [notifications, categoryFilter, activeFilter, prefs.minMatchScore, searchQuery, sortOrder]);

  const hasActiveFilters = searchQuery.trim() !== '' || prefs.minMatchScore > 0;

  const activeSelected = useMemo(() => {
    if (!selectedNotificationId) return null;
    return notifications.find((n) => n.id === selectedNotificationId) || null;
  }, [notifications, selectedNotificationId]);

  const handleMarkRead = async (id, e) => {
    if (e) e.stopPropagation();
    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const updated = await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: updated.read ?? true } : n))
      );
    } catch {
      /* silent */
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Voulez-vous supprimer définitivement cette notification ?')) return;
    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (selectedNotificationId === id) setSelectedNotificationId(null);
    } catch {
      /* silent */
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setGlobalLoading(true);
    try {
      await markAllAsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      /* silent */
    } finally {
      setGlobalLoading(false);
    }
  };

  const handleOpenNotification = async (notif) => {
    const isMatch = getNotificationCategory(notif) === 'MATCHING';
    if (!notif.read) {
      handleMarkRead(notif.id);
    }
    if (isMatch && (notif.lostItemId || notif.foundItemId)) {
      navigate(getMatchTargetUrl(notif));
      return;
    }
    setSelectedNotificationId(notif.id);
  };

  if (!hasToken) {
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
            <Bell size={28} />
          </div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.5rem' }}>
            Connectez-vous pour accéder à vos notifications
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
            Recevez vos alertes de correspondance et suivez vos objets perdus ou trouvés en toute confidentialité.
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

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)', letterSpacing: '-0.03em', margin: 0 }}>
              Centre de Notifications
            </h1>
            <span
              style={{
                fontSize: '0.72rem', fontWeight: 700,
                background: 'var(--slf-accent-bg)', color: 'var(--slf-accent)',
                border: '1px solid var(--slf-accent-border)', borderRadius: 999,
                padding: '0.15rem 0.6rem',
              }}
            >
              Utilisateur #{userId}
            </span>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--slf-text-muted)', margin: '0.3rem 0 0' }}>
            Alertes de correspondance IA et notifications générales liées à vos annonces.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <button
            type="button"
            className="slf-action-btn"
            onClick={() => setShowPreferencesModal(true)}
            title="Paramètres d'alertes"
          >
            <Settings size={15} />
            <span>Préférences</span>
          </button>

          <button
            type="button"
            className="slf-action-btn"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || globalLoading || loading}
            title="Tout marquer comme lu"
          >
            {globalLoading ? (
              <span className="spinner-border spinner-border-sm" role="status" style={{ width: 13, height: 13 }} />
            ) : (
              <CheckCheck size={15} />
            )}
            <span>Tout marquer lu</span>
          </button>

          {onRefresh && (
            <button
              type="button"
              className="slf-action-btn"
              onClick={onRefresh}
              title="Rafraîchir les données"
              aria-label="Rafraîchir les données"
            >
              <RefreshCw size={14} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--slf-warn-bg)', border: '1px solid var(--slf-warn-border)',
            borderRadius: 14, padding: '1rem 1.25rem',
            display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
            marginBottom: '1.5rem', color: 'var(--slf-warn-text)',
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1, fontSize: '0.85rem' }}>
            <strong>Erreur de communication :</strong> {error}
          </div>
          {onRefresh && (
            <button type="button" onClick={onRefresh} className="slf-action-btn">
              <RefreshCw size={12} />
              <span>Réessayer</span>
            </button>
          )}
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="slf-kpi-modern">
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--slf-info-bg)', color: 'var(--slf-info-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)', lineHeight: 1 }}>{totalCount}</div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--slf-text-muted)', marginTop: '0.25rem' }}>Total des alertes</div>
          </div>
        </div>

        <div className="slf-kpi-modern">
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--slf-danger-bg)', color: 'var(--slf-danger-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#EF4444', display: 'inline-block', boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.25)', animation: 'dot-pulse 1.8s infinite' }} />
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-danger-text)', lineHeight: 1 }}>{unreadCount}</div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--slf-text-muted)', marginTop: '0.25rem' }}>Non lues</div>
          </div>
        </div>

        <div className="slf-kpi-modern">
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--slf-found-bg)', color: 'var(--slf-found-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-found-text)', lineHeight: 1 }}>
              {averageScore != null ? `${averageScore.toFixed(1)}%` : '—'}
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--slf-text-muted)', marginTop: '0.25rem' }}>Score moyen IA</div>
          </div>
        </div>
      </div>

      {/* ── Onglets Catégories dédiées : Toutes | Matching | Générales ── */}
      <div
        role="tablist"
        aria-label="Catégories de notifications"
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          gap: '0.4rem',
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-border)',
          borderRadius: '14px',
          padding: '0.35rem',
          marginBottom: '1rem',
          boxShadow: 'var(--slf-shadow-sm)',
        }}
      >
        {[
          { key: 'ALL', label: 'Toutes', count: categoryCounts.all, icon: <Layers size={15} /> },
          { key: 'MATCHING', label: 'Matching', count: categoryCounts.matching, icon: <Sparkles size={15} /> },
          { key: 'GENERAL', label: 'Générales', count: categoryCounts.general, icon: <Bell size={15} /> },
        ].map(({ key, label, count, icon }) => {
          const isActive = categoryFilter === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setCategoryFilter(key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.5rem 0.95rem',
                borderRadius: '10px',
                border: 'none',
                background: isActive
                  ? key === 'MATCHING'
                    ? 'linear-gradient(135deg, #059669 0%, #10B981 100%)'
                    : 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)'
                  : 'transparent',
                color: isActive ? '#FFFFFF' : 'var(--slf-text-body)',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {icon}
              <span>{label}</span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '0.06rem 0.45rem',
                  borderRadius: '999px',
                  background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--slf-surface-subtle)',
                  color: isActive ? '#FFFFFF' : 'var(--slf-text-muted)',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Barre secondaire : Lu / Non lu + Recherche + Tri */}
      <div
        style={{
          background: 'var(--slf-surface-glass)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--slf-border)',
          borderRadius: 16, padding: '0.65rem 1rem',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          {[
            { key: 'all',    label: 'Toutes',   count: totalCount },
            { key: 'unread', label: 'Non lues', count: unreadCount },
            { key: 'read',   label: 'Lues',     count: readCount },
          ].map(({ key, label, count }) => {
            const isActive = activeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                style={{
                  background: isActive ? '#4F46E5' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--slf-text-muted)',
                  border: 'none', borderRadius: 999,
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.82rem', fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                }}
              >
                <span>{label}</span>
                <span
                  style={{
                    fontSize: '0.68rem', fontWeight: 800,
                    background: isActive ? 'rgba(255, 255, 255, 0.25)' : 'var(--slf-surface-subtle)',
                    color: isActive ? '#FFFFFF' : 'var(--slf-text-body)',
                    padding: '0.05rem 0.45rem', borderRadius: 999,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14} color="var(--slf-text-muted)"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="Rechercher (titre, mot-clé, #id)…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'var(--slf-input-bg)',
                border: '1px solid var(--slf-border)',
                borderRadius: 10, padding: '0.42rem 0.85rem 0.42rem 2.1rem',
                fontSize: '0.82rem', outline: 'none', width: 230,
                color: 'var(--slf-text)',
                fontFamily: 'inherit',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: 'var(--slf-text-muted)', cursor: 'pointer', padding: 2,
                }}
                aria-label="Effacer la recherche"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            style={{
              background: 'var(--slf-input-bg)', border: '1px solid var(--slf-border)',
              borderRadius: 10, padding: '0.42rem 0.75rem',
              fontSize: '0.82rem', fontWeight: 600, color: 'var(--slf-text-secondary)',
              outline: 'none', cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <option value="recent">Plus récentes</option>
            <option value="score">Meilleur score</option>
          </select>
        </div>
      </div>

      {prefs.minMatchScore > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--slf-text-muted)' }}>
          <SlidersHorizontal size={13} color="var(--slf-accent)" />
          <span>Filtre score appliqué : <strong>≥ {prefs.minMatchScore}%</strong></span>
          <button
            type="button"
            onClick={() => updatePreferences({ minMatchScore: 0 })}
            style={{
              background: 'var(--slf-surface-subtle)', border: '1px solid var(--slf-border)', borderRadius: 999,
              padding: '0.1rem 0.5rem', fontSize: '0.72rem', fontWeight: 700,
              color: 'var(--slf-text-body)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3,
            }}
          >
            <X size={11} />
            <span>Réinitialiser</span>
          </button>
        </div>
      )}

      <div className="slf-split-layout">
        <div>
          {loading && !error && (
            <div>
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="slf-skeleton-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div className="slf-sk-line" style={{ width: 36, height: 36, borderRadius: '50%' }} />
                    <div style={{ flex: 1 }}>
                      <div className="slf-sk-line" style={{ width: '40%', marginBottom: 6 }} />
                      <div className="slf-sk-line" style={{ width: '25%' }} />
                    </div>
                  </div>
                  <div className="slf-sk-line" style={{ width: '85%', marginBottom: 8 }} />
                  <div className="slf-sk-line" style={{ width: '60%' }} />
                </div>
              ))}
            </div>
          )}

          {!loading && filteredNotifications.length === 0 && (
            <EmptyNotificationState
              activeFilter={activeFilter}
              categoryFilter={categoryFilter}
              hasSearchOrFilter={hasActiveFilters}
              onResetFilters={() => {
                setSearchQuery('');
                updatePreferences({ minMatchScore: 0 });
              }}
            />
          )}

          {!loading && filteredNotifications.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {filteredNotifications.map((notif) => {
                const category = getNotificationCategory(notif);
                const isMatching = category === 'MATCHING';
                const isMessage = category === 'MESSAGE';
                const score = notif.score ?? notif.matchScore;
                const scoreMeta = getScoreDetails(score);
                const isSelected = selectedNotificationId === notif.id;
                const isLoading = actionLoading[notif.id];
                const matchUrl = getMatchTargetUrl(notif);
                const lostTitle = notif.lostItemTitle || (notif.lostItemId ? `Objet perdu #${notif.lostItemId}` : 'Objet perdu');
                const foundTitle = notif.foundItemTitle || (notif.foundItemId ? `Objet trouvé #${notif.foundItemId}` : 'Objet trouvé');

                return (
                  <div
                    key={notif.id}
                    className={`slf-match-card${!notif.read ? ' unread' : ''}${isSelected ? ' selected' : ''}`}
                    onClick={() => handleOpenNotification(notif)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenNotification(notif);
                      }
                    }}
                  >
                    <div
                      className="slf-match-card-lateral"
                      style={{ background: isMatching ? scoreMeta.stroke : '#6366F1' }}
                    />

                    {/* En-tête : Catégorie Sparkles / Général + Lu/Non lu + Date */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.16rem 0.55rem',
                            borderRadius: '999px',
                            background: isMatching ? 'var(--slf-found-bg)' : 'var(--slf-accent-bg)',
                            color: isMatching ? 'var(--slf-found-text)' : 'var(--slf-accent)',
                            border: `1px solid ${isMatching ? 'var(--slf-found-border)' : 'var(--slf-accent-border)'}`,
                          }}
                        >
                          {isMatching ? <Sparkles size={12} /> : isMessage ? <MessageCircle size={12} /> : <Bell size={12} />}
                          {isMatching ? 'Matching' : isMessage ? 'Message' : 'Générale'}
                        </span>

                        {!notif.read ? (
                          <span
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                              background: 'var(--slf-info-bg)', color: 'var(--slf-info-text)',
                              fontSize: '0.68rem', fontWeight: 800,
                              borderRadius: 999, padding: '0.12rem 0.55rem',
                            }}
                          >
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563EB' }} />
                            Non lue
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--slf-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <CheckCircle2 size={13} color="#10B981" />
                            Lue
                          </span>
                        )}

                        {isMatching && score != null && (
                          <span
                            style={{
                              fontSize: '0.7rem', fontWeight: 800,
                              color: scoreMeta.color,
                              background: scoreMeta.bgLight,
                              border: `1px solid ${scoreMeta.borderLight}`,
                              borderRadius: 6, padding: '0.08rem 0.48rem',
                            }}
                          >
                            Score {score.toFixed(1)}%
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '0.72rem', color: 'var(--slf-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={12} />
                        <span>{formatRelativeTime(notif.createdAt)}</span>
                      </div>
                    </div>

                    {/* Titre + Message */}
                    <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.2rem' }}>
                      {notif.title || (isMatching ? 'Nouvelle correspondance trouvée !' : 'Notification')}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--slf-text-secondary)', lineHeight: 1.45, marginBottom: isMatching ? '0.55rem' : '0.35rem' }}>
                      {notif.message}
                    </div>

                    {/* Raccordement visuel Matching : Titre Perdu <-> Jauge <-> Titre Trouvé */}
                    {isMatching && (
                      <div className="slf-match-bridge">
                        <div className="slf-item-tag lost" title={lostTitle}>
                          <span>Perdu :</span>
                          <strong>{lostTitle}</strong>
                        </div>

                        <div className="slf-bridge-connector" />

                        <CircularGauge score={score} size={38} strokeWidth={3.5} />

                        <div className="slf-bridge-connector" />

                        <div className="slf-item-tag found" title={foundTitle}>
                          <span>Trouvé :</span>
                          <strong>{foundTitle}</strong>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.6rem', paddingTop: '0.45rem', borderTop: '1px solid var(--slf-border-subtle)' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--slf-text-muted)' }}>
                        {isMatching ? 'Cliquez pour ouvrir la correspondance' : isMessage ? 'Cliquez pour ouvrir la conversation' : 'Notification générale'}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {isMatching && (
                          <Link
                            to={matchUrl}
                            className="slf-action-btn primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!notif.read) handleMarkRead(notif.id);
                            }}
                          >
                            <ExternalLink size={13} />
                            <span>Voir le match</span>
                          </Link>
                        )}
                        {isMessage && (
                          <Link
                            to={matchUrl}
                            className="slf-action-btn primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!notif.read) handleMarkRead(notif.id);
                            }}
                          >
                            <MessageCircle size={13} />
                            <span>Ouvrir la conversation</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          className="slf-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedNotificationId(notif.id);
                          }}
                        >
                          <Eye size={13} />
                          <span>Inspecter</span>
                        </button>

                        {!notif.read && (
                          <button
                            type="button"
                            className="slf-action-btn success"
                            onClick={(e) => handleMarkRead(notif.id, e)}
                            disabled={isLoading}
                            title="Marquer comme lu"
                            aria-label="Marquer comme lu"
                          >
                            <Check size={13} />
                          </button>
                        )}

                        <button
                          type="button"
                          className="slf-action-btn danger"
                          onClick={(e) => handleDelete(notif.id, e)}
                          disabled={isLoading}
                          title="Supprimer cette alerte"
                          aria-label="Supprimer cette alerte"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Panneau d'Inspection Desktop */}
        <div className="slf-inspection-panel desktop-only">
          {activeSelected ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={16} color="var(--slf-accent)" />
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                    Inspection
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotificationId(null)}
                  style={{
                    background: 'none', border: 'none', color: 'var(--slf-text-muted)',
                    cursor: 'pointer', padding: 4, borderRadius: 6,
                  }}
                  title="Fermer l'inspection"
                  aria-label="Fermer l'inspection"
                >
                  <X size={16} />
                </button>
              </div>

              {getNotificationCategory(activeSelected) === 'MATCHING' && (
                <>
                  <div
                    style={{
                      background: 'var(--slf-accent-panel-gradient)',
                      borderRadius: 16, padding: '1.25rem',
                      textAlign: 'center', marginBottom: '1.25rem',
                      border: '1px solid var(--slf-border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
                      <CircularGauge
                        score={activeSelected.score ?? activeSelected.matchScore}
                        size={84}
                        strokeWidth={6}
                      />
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                      {getScoreDetails(activeSelected.score ?? activeSelected.matchScore).tier}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slf-text-muted)', marginTop: '0.2rem' }}>
                      {getScoreDetails(activeSelected.score ?? activeSelected.matchScore).confidenceText}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1.25rem' }}>
                    <Link
                      to={activeSelected.lostItemId ? `/items/${activeSelected.lostItemId}` : '/items'}
                      style={{ background: 'var(--slf-lost-bg)', borderRadius: 12, padding: '0.75rem', border: '1px solid var(--slf-lost-border)', textDecoration: 'none' }}
                    >
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--slf-lost-text)', textTransform: 'uppercase' }}>
                        Objet Perdu
                      </div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--slf-text)', marginTop: 3 }}>
                        {activeSelected.lostItemTitle || `#${activeSelected.lostItemId || '—'}`}
                      </div>
                    </Link>

                    <Link
                      to={activeSelected.foundItemId ? `/items/${activeSelected.foundItemId}` : '/items'}
                      style={{ background: 'var(--slf-found-bg)', borderRadius: 12, padding: '0.75rem', border: '1px solid var(--slf-found-border)', textDecoration: 'none' }}
                    >
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--slf-found-text)', textTransform: 'uppercase' }}>
                        Objet Trouvé
                      </div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--slf-text)', marginTop: 3 }}>
                        {activeSelected.foundItemTitle || `#${activeSelected.foundItemId || '—'}`}
                      </div>
                    </Link>
                  </div>
                </>
              )}

              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--slf-text-muted)', marginBottom: '0.35rem' }}>
                  Message :
                </div>
                <div
                  style={{
                    background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border)',
                    borderRadius: 10, padding: '0.75rem 0.85rem',
                    fontSize: '0.84rem', color: 'var(--slf-text-secondary)', lineHeight: 1.5,
                  }}
                >
                  {activeSelected.message}
                </div>
              </div>

              <div style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div>Date : <strong style={{ color: 'var(--slf-text)' }}>{formatRelativeTime(activeSelected.createdAt)}</strong></div>
                <div>Statut : <strong style={{ color: 'var(--slf-text)' }}>{activeSelected.read ? 'Lu' : 'Non lu'}</strong></div>
              </div>

              {getNotificationCategory(activeSelected) === 'MATCHING' && (
                <Link
                  to={getMatchTargetUrl(activeSelected)}
                  className="slf-action-btn primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '0.65rem 1rem', marginBottom: '0.6rem' }}
                >
                  <ExternalLink size={15} />
                  <span>Ouvrir la correspondance</span>
                </Link>
              )}

              {!activeSelected.read && (
                <button
                  type="button"
                  className="slf-action-btn success"
                  style={{ width: '100%', justifyContent: 'center', padding: '0.55rem 1rem' }}
                  onClick={() => handleMarkRead(activeSelected.id)}
                >
                  <Check size={14} />
                  <span>Marquer comme lu</span>
                </button>
              )}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <ShieldCheck size={18} color="var(--slf-accent)" />
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                  Performances de Matching
                </span>
              </div>

              <div
                style={{
                  background: 'var(--slf-accent-panel-gradient)',
                  borderRadius: 16, padding: '1.25rem',
                  border: '1px solid var(--slf-accent-border)',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--slf-accent)', textTransform: 'uppercase' }}>
                  Précision globale du moteur
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--slf-text)', marginTop: '0.2rem' }}>
                  {averageScore != null ? `${averageScore.toFixed(1)}%` : '—'}
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--slf-text-muted)', margin: '0.4rem 0 0', lineHeight: 1.4 }}>
                  Moyenne des scores de similarité (métadonnées + CLIP) sur vos correspondances.
                </p>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--slf-text-muted)', marginBottom: '0.5rem' }}>
                  Filtres rapides :
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('MATCHING');
                      updatePreferences({ minMatchScore: 80 });
                    }}
                    className="slf-action-btn"
                    style={{ justifyContent: 'space-between', padding: '0.5rem 0.75rem' }}
                  >
                    <span>Matchs haute confiance (≥ 80%)</span>
                    <span style={{ fontWeight: 800, color: 'var(--slf-found-text)' }}>{highConfidenceCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveFilter('unread')}
                    className="slf-action-btn"
                    style={{ justifyContent: 'space-between', padding: '0.5rem 0.75rem' }}
                  >
                    <span>Alertes non lues</span>
                    <span style={{ fontWeight: 800, color: 'var(--slf-danger-text)' }}>{unreadCount}</span>
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: 'var(--slf-surface-muted)', borderRadius: 12,
                  padding: '0.85rem 1rem', border: '1px solid var(--slf-border)',
                  fontSize: '0.75rem', color: 'var(--slf-text-muted)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--slf-found-text)', fontWeight: 700, marginBottom: '0.2rem' }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981' }} />
                  Système actif · Polling 5s
                </div>
                <div>Queue RabbitMQ : <code>notification.match.queue</code></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drawer Mobile */}
      {activeSelected && (
        <div className="slf-drawer-overlay d-lg-none" onClick={() => setSelectedNotificationId(null)}>
          <div className="slf-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                {activeSelected.title || 'Détail de la notification'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedNotificationId(null)}
                style={{ background: 'none', border: 'none', color: 'var(--slf-text-muted)', cursor: 'pointer', padding: 4 }}
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>

            {getNotificationCategory(activeSelected) === 'MATCHING' && (
              <div style={{ textAlign: 'center', padding: '1rem', background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border)', borderRadius: 16, marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                  <CircularGauge
                    score={activeSelected.score ?? activeSelected.matchScore}
                    size={76}
                    strokeWidth={5}
                  />
                </div>
                <div style={{ fontWeight: 800, color: 'var(--slf-text)' }}>
                  {getScoreDetails(activeSelected.score ?? activeSelected.matchScore).tier}
                </div>
              </div>
            )}

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border)', borderRadius: 10, padding: '0.75rem', fontSize: '0.85rem', color: 'var(--slf-text-secondary)' }}>
                {activeSelected.message}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {getNotificationCategory(activeSelected) === 'MATCHING' && (
                <Link
                  to={getMatchTargetUrl(activeSelected)}
                  className="slf-action-btn primary"
                  style={{ justifyContent: 'center', padding: '0.65rem' }}
                >
                  <ExternalLink size={14} />
                  <span>Ouvrir la correspondance</span>
                </Link>
              )}
              {!activeSelected.read && (
                <button
                  type="button"
                  className="slf-action-btn success"
                  style={{ justifyContent: 'center', padding: '0.55rem' }}
                  onClick={() => handleMarkRead(activeSelected.id)}
                >
                  <Check size={14} />
                  <span>Marquer comme lu</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale Préférences */}
      {showPreferencesModal && (
        <div className="slf-modal-overlay" onClick={() => setShowPreferencesModal(false)}>
          <div className="slf-modal-box" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: '1.1rem 1.4rem',
                borderBottom: '1px solid var(--slf-border-subtle)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={18} color="var(--slf-accent)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--slf-text)' }}>
                  Préférences d&apos;Alerte
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreferencesModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--slf-text-muted)', cursor: 'pointer', padding: 4 }}
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.4rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '1.25rem', borderBottom: '1px solid var(--slf-border-subtle)' }}>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--slf-text)' }}>
                    Notifications Toast en direct
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', marginTop: 2 }}>
                    Afficher un toast flottant lors d&apos;une nouvelle correspondance
                  </div>
                </div>
                <button
                  type="button"
                  className={`slf-toggle-switch${prefs.toastsEnabled ? ' active' : ''}`}
                  onClick={() => updatePreferences({ toastsEnabled: !prefs.toastsEnabled })}
                  aria-label="Activer ou désactiver les toasts"
                />
              </div>

              <div style={{ paddingTop: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--slf-text)' }}>
                    Seuil minimum de correspondance
                  </div>
                  <span
                    style={{
                      fontSize: '0.85rem', fontWeight: 800,
                      color: 'var(--slf-accent)', background: 'var(--slf-accent-bg)',
                      padding: '0.1rem 0.5rem', borderRadius: 6,
                    }}
                  >
                    {prefs.minMatchScore}%
                  </span>
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', marginBottom: '0.9rem' }}>
                  Masquer automatiquement les notifications avec un score inférieur.
                </p>
                <input
                  type="range"
                  min="0"
                  max="95"
                  step="5"
                  value={prefs.minMatchScore}
                  onChange={(e) => updatePreferences({ minMatchScore: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#4F46E5', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--slf-text-muted)', marginTop: '0.35rem' }}>
                  <span>Tout afficher (0%)</span>
                  <span>Strict (80%)</span>
                  <span>Exact (95%)</span>
                </div>
              </div>

              <div style={{ marginTop: '1.75rem', textAlign: 'right' }}>
                <button
                  type="button"
                  className="slf-action-btn primary"
                  style={{ padding: '0.55rem 1.25rem' }}
                  onClick={() => setShowPreferencesModal(false)}
                >
                  <Check size={14} />
                  <span>Enregistrer et fermer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
