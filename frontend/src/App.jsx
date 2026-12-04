/**
 * App.jsx — Smart Lost & Found
 * Intégration complète : Auth JWT + Items Service + Matching Service + Notification Service
 */

import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom';
import {
  Search, Package, Bell, Home, Sparkles,
  Cpu, ArrowRight, Activity,
  ArrowUpRight, Plus, Layers, LogOut
} from 'lucide-react';

import NotificationBell from './components/NotificationBell.jsx';
import ToastContainer, { useToasts } from './components/ToastNotification.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ItemsPage from './pages/ItemsPage.jsx';
import CreateItemPage from './pages/CreateItemPage.jsx';
import MatchesPage from './pages/MatchesPage.jsx';
import MatchingDashboardPage from './pages/MatchingDashboardPage.jsx';
import MatchDetailPage from './pages/MatchDetailPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

import authService from './services/authService.js';
import {
  markAsRead,
  markAllAsRead,
  getUserNotifications,
  useNotificationPolling,
} from './services/notificationService.js';

// ── Styles CSS injectés pour l'Application & la Navbar ──
const APP_CSS = `
  /* ── Navbar Flottante Translucide ── */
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

  /* ── Liens de Navigation ── */
  .slf-nav-item {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.42rem 0.8rem;
    border-radius: 999px;
    font-size: 0.82rem;
    font-weight: 600;
    color: #475569;
    text-decoration: none;
    transition: all 0.15s ease;
  }
  .slf-nav-item:hover {
    background: #F1F5F9;
    color: #0F172A;
  }
  .slf-nav-item.active {
    background: #EEF2FF;
    color: #4F46E5;
    font-weight: 700;
  }
  .slf-nav-unread-pill {
    background: #EF4444;
    color: #FFFFFF;
    font-size: 0.68rem;
    font-weight: 800;
    padding: 0.08rem 0.42rem;
    border-radius: 999px;
    line-height: 1.2;
  }

  /* ── Badge Utilisateur Connecté ── */
  .slf-user-selector {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    background: #FFFFFF;
    border: 1px solid rgba(226, 232, 240, 0.85);
    border-radius: 999px;
    padding: 0.22rem 0.75rem 0.22rem 0.28rem;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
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

  /* ── Hero & Bento Grid (Page d'Accueil) ── */
  .slf-hero-container {
    max-width: 1180px;
    margin: 0 auto;
    padding: 3.5rem 1.5rem 4.5rem;
    text-align: center;
  }
  .slf-hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: #EEF2FF;
    border: 1px solid #C7D2FE;
    color: #4338CA;
    padding: 0.35rem 0.9rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 700;
    margin-bottom: 1.4rem;
  }
  .slf-badge-pulse-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #4F46E5;
  }
  .slf-hero-headline {
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 800;
    color: #0F172A;
    line-height: 1.15;
    letter-spacing: -0.03em;
    max-width: 780px;
    margin: 0 auto 1.1rem;
  }
  .slf-hero-gradient-text {
    background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .slf-hero-subtitle {
    font-size: 1.02rem;
    color: #64748B;
    max-width: 640px;
    margin: 0 auto 2rem;
    line-height: 1.6;
  }
  .slf-hero-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.9rem;
    flex-wrap: wrap;
    margin-bottom: 3.5rem;
  }
  .slf-cta-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
    color: #FFFFFF;
    padding: 0.75rem 1.4rem;
    border-radius: 12px;
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: none;
    box-shadow: 0 8px 20px -4px rgba(79, 70, 229, 0.4);
  }
  .slf-cta-secondary {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    background: #FFFFFF;
    color: #1E293B;
    border: 1px solid #CBD5E1;
    padding: 0.75rem 1.35rem;
    border-radius: 12px;
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: none;
  }
  .slf-bento-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 1.35rem;
    text-align: left;
  }
  .slf-bento-card {
    background: #FFFFFF;
    border: 1px solid rgba(226, 232, 240, 0.9);
    border-radius: 20px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-shadow: 0 4px 20px -4px rgba(15, 23, 42, 0.05);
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

// ─────────────────────────────────────────────────────────────────
//  Barre de Navigation Unifiée
// ─────────────────────────────────────────────────────────────────
const Navbar = ({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  currentUser,
  onLogout,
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
          maxWidth: 1240,
          margin: '0 auto',
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Logo */}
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
          <span className="slf-logo-text">Smart Lost &amp; Found</span>
        </Link>

        {/* Liens de navigation centraux */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Home size={15} />
            <span>Accueil</span>
          </NavLink>

          <NavLink
            to="/items?type=LOST"
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Search size={15} />
            <span>Objets perdus</span>
          </NavLink>

          <NavLink
            to="/items?type=FOUND"
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Package size={15} />
            <span>Objets trouvés</span>
          </NavLink>

          <NavLink
            to="/items"
            end
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Layers size={15} />
            <span>Tous les objets</span>
          </NavLink>

          <NavLink
            to="/notifications"
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Bell size={15} />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="slf-nav-unread-pill">{unreadCount}</span>
            )}
          </NavLink>

          <NavLink
            to="/matching"
            className={({ isActive }) => `slf-nav-item${isActive ? ' active' : ''}`}
          >
            <Sparkles size={15} />
            <span>Matching</span>
          </NavLink>
        </div>

        {/* Côté droit : Bouton Déclarer + Cloche + Profil / Auth */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexShrink: 0 }}>
          <Link
            to="/create-item"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              padding: '0.38rem 0.85rem',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(79, 70, 229, 0.3)',
            }}
          >
            <Plus size={14} /> Déclarer
          </Link>

          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={onMarkRead}
            onMarkAllRead={onMarkAllRead}
          />

          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                className="slf-user-selector"
                style={{ cursor: 'default' }}
                title={`Connecté : ${currentUser.email}`}
              >
                <div className="slf-user-avatar">
                  {currentUser.full_name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                  {currentUser.full_name?.split(' ')[0]}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Se déconnecter"
                style={{
                  border: 'none',
                  background: '#F1F5F9',
                  color: '#64748B',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'background 0.15s ease',
                }}
              >
                <LogOut size={13} />
                <span>Sortir</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Link
                to="/login"
                style={{
                  color: '#4F46E5',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  padding: '0.35rem 0.65rem',
                }}
              >
                Connexion
              </Link>
              <Link
                to="/register"
                style={{
                  background: '#EEF2FF',
                  color: '#4F46E5',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  padding: '0.38rem 0.85rem',
                  borderRadius: '999px',
                  border: '1px solid #C7D2FE',
                }}
              >
                Inscription
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

// ─────────────────────────────────────────────────────────────────
//  Page d'Accueil : Hero Section + Aperçu Live (Bento Grid)
// ─────────────────────────────────────────────────────────────────
const HomePage = ({ notifications = [], unreadCount = 0 }) => {
  return (
    <div className="slf-hero-container">
      <div className="slf-hero-badge">
        <span className="slf-badge-pulse-dot" />
        <span>Propulsé par IA &amp; Architecture Microservices</span>
      </div>

      <h1 className="slf-hero-headline">
        Retrouvez vos objets perdus grâce au{' '}
        <span className="slf-hero-gradient-text">matching intelligent.</span>
      </h1>

      <p className="slf-hero-subtitle">
        Une plateforme événementielle asynchrone qui connecte instantanément les déclarations
        d’objets perdus et trouvés grâce à l'analyse sémantique et la distribution temps réel RabbitMQ.
      </p>

      <div className="slf-hero-buttons">
        <Link to="/notifications" className="slf-cta-primary">
          <Bell size={17} />
          <span>Accéder aux notifications</span>
          {unreadCount > 0 && (
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.25)',
                borderRadius: 999, padding: '0.1rem 0.5rem',
                fontSize: '0.75rem', fontWeight: 800,
              }}
            >
              {unreadCount}
            </span>
          )}
          <ArrowRight size={16} />
        </Link>

        <Link to="/create-item" className="slf-cta-secondary">
          <Plus size={16} />
          <span>Déclarer un objet</span>
        </Link>
      </div>

      <div className="slf-bento-grid">
        {/* Carte 1 : Détection IA */}
        <div className="slf-bento-card">
          <div>
            <div
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: '#EEF2FF', color: '#4F46E5',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <Cpu size={22} />
            </div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#4F46E5', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Intelligence Artificielle
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0.35rem 0 0.5rem' }}>
              Détection Sémantique
            </div>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5 }}>
              Calcul vectoriel et attribution d'un score de similarité (0 à 100%) entre descriptions, lieux et catégories.
            </p>
          </div>

          <div
            style={{
              marginTop: '1.25rem',
              background: '#F8FAFC', border: '1px solid #E2E8F0',
              borderRadius: 12, padding: '0.75rem 0.9rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#64748B' }}>
              <span>Exemple de correspondance</span>
              <strong style={{ color: '#059669' }}>92.5% Confiance</strong>
            </div>
            <div style={{ height: 6, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden', marginTop: '0.45rem' }}>
              <div
                style={{
                  height: '100%', width: '92.5%',
                  background: 'linear-gradient(90deg, #10B981, #059669)',
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        </div>

        {/* Carte 2 : Notifications Temps Réel */}
        <div className="slf-bento-card">
          <div>
            <div
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: '#FEF2F2', color: '#EF4444',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <Bell size={22} />
            </div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Événements Asynchrones
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0.35rem 0 0.5rem' }}>
              Notifications Temps Réel
            </div>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5 }}>
              Diffusion automatique des alertes vers votre interface avec rafraîchissement continu et toasts interactifs.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginTop: '1.25rem', padding: '0.75rem 0.9rem', background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0' }}>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0F172A', lineHeight: 1 }}>
                {notifications.length}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#94A3B8', marginTop: 2 }}>
                Reçues
              </div>
            </div>
            <div style={{ width: 1, height: 32, background: '#E2E8F0' }} />
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#DC2626', lineHeight: 1 }}>
                {unreadCount}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#94A3B8', marginTop: 2 }}>
                Non lues
              </div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <Link to="/notifications" style={{ color: '#4F46E5', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2 }}>
                <span>Voir</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        </div>

        {/* Carte 3 : Architecture Microservices */}
        <div className="slf-bento-card">
          <div>
            <div
              style={{
                width: 44, height: 44, borderRadius: 12,
                background: '#ECFDF5', color: '#059669',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <Activity size={22} />
            </div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Infrastructure
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0.35rem 0 0.5rem' }}>
              Architecture Microservices
            </div>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5 }}>
              Système résilient distribué : Spring Cloud Gateway, RabbitMQ CloudAMQP, MySQL et conteneurs Docker.
            </p>
          </div>

          <div style={{ marginTop: '1.25rem' }}>
            <div
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: '#ECFDF5', border: '1px solid #A7F3D0',
                borderRadius: 999, padding: '0.3rem 0.75rem',
                fontSize: '0.75rem', fontWeight: 700, color: '#047857',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
              <span>Système opérationnel • RabbitMQ &amp; Gateway</span>
            </div>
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
  const [currentUser, setCurrentUser] = useState(() => authService.getStoredUser());
  const [userId, setUserId] = useState(() => {
    const stored = authService.getStoredUser();
    return stored?.id || 1;
  });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toasts, addToast, removeToast } = useToasts();

  useEffect(() => {
    const token = authService.getStoredToken();
    if (!token) return;

    authService.getMyProfile()
      .then((user) => {
        if (user?.id) {
          authService.saveSession(token, user);
          setCurrentUser(user);
          setUserId(user.id);
        }
      })
      .catch((err) => {
        if (err.response?.status === 401 || err.response?.status === 404) {
          authService.logout();
          setCurrentUser(null);
          setUserId(1);
        }
      });
  }, []);

  const handleLoginSuccess = useCallback((user) => {
    setCurrentUser(user);
    if (user?.id) {
      setUserId(user.id);
      setNotifications([]);
      setLoading(true);
    }
    addToast({
      id: Date.now(),
      title: 'Connexion réussie',
      message: `Bienvenue ${user.full_name || user.email} !`,
      score: 100,
    });
  }, [addToast]);

  const handleLogout = useCallback(() => {
    authService.logout();
    setCurrentUser(null);
    setUserId(1);
    setNotifications([]);
    setLoading(true);
    addToast({
      id: Date.now(),
      title: 'Session fermée',
      message: 'Vous avez été déconnecté avec succès.',
      score: 50,
    });
  }, [addToast]);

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

  return (
    <BrowserRouter>
      <Navbar
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route
            path="/"
            element={<HomePage notifications={notifications} unreadCount={unreadCount} />}
          />
          <Route
            path="/login"
            element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
          />
          <Route
            path="/register"
            element={<RegisterPage onRegisterSuccess={handleLoginSuccess} />}
          />
          <Route
            path="/items"
            element={<ItemsPage userId={userId} />}
          />
          <Route
            path="/create-item"
            element={<CreateItemPage userId={userId} />}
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
            path="/matching"
            element={<MatchingDashboardPage />}
          />
          <Route
            path="/matches"
            element={<MatchesPage userId={userId} />}
          />
          <Route
            path="/matches/:id"
            element={<MatchDetailPage />}
          />
          <Route
            path="/matches/:lostItemId/:foundItemId"
            element={<MatchDetailPage />}
          />
          <Route
            path="*"
            element={<HomePage notifications={notifications} unreadCount={unreadCount} />}
          />
        </Routes>
      </main>

      <footer className="slf-footer-clean">
        Smart Lost &amp; Found © 2026 — Items &amp; Auth Service · Matching Service · Notification Service · Spring Cloud Gateway · RabbitMQ
      </footer>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </BrowserRouter>
  );
};

export default App;
