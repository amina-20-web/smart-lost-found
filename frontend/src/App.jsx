/**
 * App.jsx — Smart Lost & Found
 * Périmètre exclusif : Microservice Notification Service
 * - Affichage direct du Centre de Notifications comme écran principal
 * - En-tête épuré dédié avec titre et sélecteur de test multi-utilisateurs (#1, #2, #3)
 * - Polling temps réel (RabbitMQ) et système de Toasts
 * - 100% pur JavaScript + CSS
 */

import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Zap, ArrowLeft } from 'lucide-react';

import NotificationBell from './components/NotificationBell.jsx';
import ToastContainer, { useToasts } from './components/ToastNotification.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';

import {
  markAsRead,
  markAllAsRead,
  getUserNotifications,
  useNotificationPolling,
} from './services/notificationService.js';

// ── Styles CSS injectés pour l'Application & la Navbar ──
const APP_CSS = `
  /* ── Navbar Flottante Translucide Dédiée ── */
  .slf-navbar-glass {
    position: sticky;
    top: 0;
    z-index: 1000;
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(16px) saturate(180%);
    -webkit-backdrop-filter: blur(16px) saturate(180%);
    border-bottom: 1px solid rgba(226, 232, 240, 0.75);
    padding: 0.75rem 0;
    transition: all 0.2s ease;
  }
  .slf-navbar-glass.scrolled {
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.08);
    border-bottom-color: rgba(226, 232, 240, 0.95);
  }

  .slf-logo-text {
    font-weight: 800;
    font-size: 1.12rem;
    letter-spacing: -0.03em;
    background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* ── Sélecteur d'Utilisateur de Test ── */
  .slf-user-selector {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    background: #FFFFFF;
    border: 1px solid rgba(226, 232, 240, 0.85);
    border-radius: 999px;
    padding: 0.22rem 0.75rem 0.22rem 0.28rem;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .slf-user-selector:hover {
    border-color: #C7D2FE;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
  }
  .slf-user-avatar {
    width: 26px; height: 26px;
    border-radius: 50%;
    background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
    color: #FFFFFF;
    font-size: 0.72rem;
    font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .slf-user-selector select {
    border: none;
    background: transparent;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 700;
    color: #334155;
    cursor: pointer;
    outline: none;
    -webkit-appearance: none;
    appearance: none;
  }

  /* ── Footer ── */
  .slf-footer-clean {
    background: #0F172A;
    color: rgba(255, 255, 255, 0.4);
    text-align: center;
    padding: 1.2rem 1.5rem;
    font-size: 0.78rem;
    letter-spacing: 0.02em;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
  }
`;

if (typeof document !== 'undefined' && !document.getElementById('slf-app-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'slf-app-styles';
  styleEl.textContent = APP_CSS;
  document.head.appendChild(styleEl);
}

// Sélecteur d'utilisateurs de test
const USER_OPTIONS = [
  { id: 1, label: 'Utilisateur #1' },
  { id: 2, label: 'Utilisateur #2' },
  { id: 3, label: 'Utilisateur #3' },
];

// ─────────────────────────────────────────────────────────────────
//  En-tête minimaliste dédié au module Notifications
// ─────────────────────────────────────────────────────────────────
const Navbar = ({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  userId,
  onUserChange,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`slf-navbar-glass${isScrolled ? ' scrolled' : ''}`}>
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.5rem',
        }}
      >
        {/* À gauche : Icône de cloche/logo + Titre */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            textDecoration: 'none',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <Bell size={18} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="slf-logo-text">Smart Lost &amp; Found</span>
            <span style={{ color: '#CBD5E1', fontWeight: 600 }}>—</span>
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#334155' }}>
              Espace Notifications
            </span>
          </div>
        </Link>

        {/* À droite : Cloche NotificationBell + Sélecteur d'utilisateur de test */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexShrink: 0 }}>
          {/* Popover Cloche */}
          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={onMarkRead}
            onMarkAllRead={onMarkAllRead}
          />

          {/* Sélecteur d'utilisateur de test (#1, #2, #3) */}
          <div className="slf-user-selector" title="Changer d'utilisateur de test">
            <div className="slf-user-avatar">{userId}</div>
            <select
              value={userId}
              onChange={(e) => onUserChange(Number(e.target.value))}
            >
              {USER_OPTIONS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} color="#94A3B8" />
          </div>
        </div>
      </div>
    </nav>
  );
};

// ─────────────────────────────────────────────────────────────────
//  Page de Détail du Match (Route : /matches/:lostItemId/:foundItemId)
// ─────────────────────────────────────────────────────────────────
const MatchDetailPage = () => {
  const { lostItemId, foundItemId } = useParams();
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 660, margin: '0 auto', padding: '3.5rem 1.5rem 5rem' }}>
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(226, 232, 240, 0.9)',
          borderRadius: 22,
          overflow: 'hidden',
          boxShadow: '0 20px 45px -10px rgba(15, 23, 42, 0.1)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
            padding: '1.75rem 2rem',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
            <Zap size={22} />
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>
              Détail de la Correspondance
            </h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'rgba(255, 255, 255, 0.8)', margin: 0 }}>
            Analyse détaillée de l'événement de matching détecté
          </p>
        </div>

        <div style={{ padding: '2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
            <div style={{ background: '#EFF6FF', border: '1px solid #DBEAFE', borderRadius: 14, padding: '1.1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#2563EB', textTransform: 'uppercase' }}>
                Objet Perdu
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1E40AF', marginTop: 2 }}>
                #{lostItemId}
              </div>
            </div>

            <div style={{ color: '#94A3B8', fontSize: '1.2rem', fontWeight: 800 }}>↔</div>

            <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 14, padding: '1.1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>
                Objet Trouvé
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#065F46', marginTop: 2 }}>
                #{foundItemId}
              </div>
            </div>
          </div>

          <p style={{ fontSize: '0.88rem', color: '#64748B', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Fiche technique de correspondance générée par le microservice <code>notification-service</code>.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="slf-action-btn primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.65rem 1.25rem',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={15} />
              <span>Retour à l'Espace Notifications</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
//  Composant Racine App
// ─────────────────────────────────────────────────────────────────
const App = () => {
  const [userId, setUserId] = useState(1);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toasts, addToast, removeToast } = useToasts();

  // Mise à jour continue via polling (toutes les 5 secondes)
  const handleNotificationsUpdate = useCallback((data) => {
    setNotifications(data);
    setLoading(false);
    setError(null);
  }, []);

  const handleError = useCallback((err) => {
    setLoading(false);
    setError(err.message || 'Impossible de joindre le serveur.');
  }, []);

  const refreshNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUserNotifications(userId);
      setNotifications(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Impossible de contacter le serveur.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useNotificationPolling(userId, handleNotificationsUpdate, addToast, 5000, handleError);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = useCallback(async (id) => {
    try {
      const updated = await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: updated.read ?? true } : n))
      );
    } catch {
      /* silent */
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllAsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      /* silent */
    }
  }, [userId]);

  const handleUserChange = useCallback((newId) => {
    setUserId(newId);
    setNotifications([]);
    setLoading(true);
    setError(null);
  }, []);

  return (
    <BrowserRouter>
      {/* Barre de navigation minimaliste dédiée */}
      <Navbar
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        userId={userId}
        onUserChange={handleUserChange}
      />

      {/* Affichage direct de NotificationsPage comme écran principal */}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route
            path="/"
            element={
              <NotificationsPage
                notifications={notifications}
                setNotifications={setNotifications}
                loading={loading}
                error={error}
                onRefresh={refreshNotifications}
                userId={userId}
              />
            }
          />
          <Route
            path="/notifications"
            element={
              <NotificationsPage
                notifications={notifications}
                setNotifications={setNotifications}
                loading={loading}
                error={error}
                onRefresh={refreshNotifications}
                userId={userId}
              />
            }
          />
          <Route
            path="/matches/:lostItemId/:foundItemId"
            element={<MatchDetailPage />}
          />
          {/* Toute autre route renvoie directement sur l'Espace Notifications */}
          <Route
            path="*"
            element={
              <NotificationsPage
                notifications={notifications}
                setNotifications={setNotifications}
                loading={loading}
                error={error}
                onRefresh={refreshNotifications}
                userId={userId}
              />
            }
          />
        </Routes>
      </main>

      {/* Footer épuré dédié */}
      <footer className="slf-footer-clean">
        Smart Lost &amp; Found © 2026 — Microservice Notification Service · Spring Cloud Gateway · RabbitMQ · React
      </footer>

      {/* Système de Toasts Flottants */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </BrowserRouter>
  );
};

export default App;
