/**
 * App.jsx — Smart Lost & Found
 * Intégration complète : Auth JWT + Items Service + Matching Service + Notification Service + Thème Light/Dark
 */

import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom';
import {
  Package, Bell, Home, Sparkles, Plus, LogOut,
  LogIn, UserPlus, Sun, Moon, MessageCircle
} from 'lucide-react';

import { useTheme } from './context/ThemeContext.jsx';
import NotificationBell from './components/NotificationBell.jsx';
import ToastContainer, { useToasts } from './components/ToastNotification.jsx';
import HomeFeedPage from './pages/HomeFeedPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ItemsPage from './pages/ItemsPage.jsx';
import ItemDetailPage from './pages/ItemDetailPage.jsx';
import CreateItemPage from './pages/CreateItemPage.jsx';
import MatchesPage from './pages/MatchesPage.jsx';
import MatchingDashboardPage from './pages/MatchingDashboardPage.jsx';
import MatchDetailPage from './pages/MatchDetailPage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import EditProfilePage from './pages/EditProfilePage.jsx';

import authService from './services/authService.js';
import { getMessagingUnreadCount } from './services/messagingService.js';
import { resolveItemImageUrl } from './services/itemService.js';
import {
  markAsRead,
  markAllAsRead,
  getUserNotifications,
  useNotificationPolling,
} from './services/notificationService.js';

// ── Styles CSS thématisés pour l'Application & la Navbar ──
const APP_CSS = `
  .slf-navbar-glass {
    position: sticky;
    top: 0;
    z-index: 1000;
    background: var(--slf-navbar-bg);
    backdrop-filter: blur(16px) saturate(180%);
    -webkit-backdrop-filter: blur(16px) saturate(180%);
    border-bottom: 1px solid var(--slf-border);
    padding: 0.68rem 0;
  }
  .slf-navbar-glass.scrolled {
    background: var(--slf-navbar-scrolled);
    box-shadow: var(--slf-shadow-md);
  }

  .slf-navbar-inner {
    max-width: 1240px;
    margin: 0 auto;
    padding: 0 1.25rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .slf-logo-text {
    font-weight: 800;
    font-size: 1.08rem;
    letter-spacing: -0.03em;
    background: linear-gradient(135deg, #4F46E5 0%, #8B5CF6 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    white-space: nowrap;
  }

  .slf-nav-group {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .slf-user-avatar {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
    color: #FFFFFF;
    font-size: 0.72rem;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .slf-footer-clean {
    background: var(--slf-footer-bg);
    color: var(--slf-footer-text);
    text-align: center;
    padding: 1.2rem 1.5rem;
    font-size: 0.78rem;
    letter-spacing: 0.02em;
    border-top: 1px solid var(--slf-footer-border);
  }

  @media (max-width: 640px) {
    .slf-navbar-inner {
      padding: 0 0.85rem;
      gap: 0.5rem;
    }
    .slf-logo-text {
      font-size: 0.96rem;
    }
  }
`;

if (typeof document !== 'undefined' && !document.getElementById('slf-app-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'slf-app-styles';
  styleEl.textContent = APP_CSS;
  document.head.appendChild(styleEl);
}

// ─────────────────────────────────────────────────────────────────
//  Barre de Navigation Unifiée (Icônes uniquement + Tooltips + Thème)
// ─────────────────────────────────────────────────────────────────
const Navbar = ({
  notifications,
  unreadCount,
  messageUnreadCount,
  onMarkRead,
  onMarkAllRead,
  currentUser,
  onLogout,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [currentUser?.avatar_url]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const themeLabel = isDark ? 'Passer en mode clair' : 'Passer en mode sombre';
  const profileLabel = currentUser
    ? `Mon profil (${currentUser.full_name || currentUser.email})`
    : 'Mon profil';

  return (
    <nav className={`slf-navbar-glass${isScrolled ? ' scrolled' : ''}`} aria-label="Navigation principale">
      <div className="slf-navbar-inner">
        {/* Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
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

        {/* Liens de navigation centraux (icônes uniquement + tooltips) */}
        <div className="slf-nav-group">
          <NavLink
            to="/"
            end
            aria-label="Fil d'annonces"
            className={({ isActive }) => `slf-icon-btn${isActive ? ' active' : ''}`}
          >
            <Home size={19} />
            <span className="slf-tooltip" aria-hidden="true">Fil d&apos;annonces</span>
          </NavLink>

          <NavLink
            to="/items"
            aria-label="Mes objets"
            className={({ isActive }) => `slf-icon-btn${isActive ? ' active' : ''}`}
          >
            <Package size={19} />
            <span className="slf-tooltip" aria-hidden="true">Mes objets</span>
          </NavLink>

          <NavLink
            to="/matches"
            aria-label="Correspondances"
            className={({ isActive }) => `slf-icon-btn${isActive ? ' active' : ''}`}
          >
            <Sparkles size={19} />
            <span className="slf-tooltip" aria-hidden="true">Correspondances</span>
          </NavLink>

          {currentUser && (
            <NavLink
              to="/messages"
              aria-label={messageUnreadCount > 0 ? `Messages (${messageUnreadCount} non lus)` : 'Messages'}
              className={({ isActive }) => `slf-icon-btn${isActive ? ' active' : ''}`}
            >
              <MessageCircle size={19} />
              {messageUnreadCount > 0 && (
                <span className="slf-icon-badge" aria-hidden="true">
                  {messageUnreadCount > 99 ? '99+' : messageUnreadCount}
                </span>
              )}
              <span className="slf-tooltip" aria-hidden="true">Messages</span>
            </NavLink>
          )}

          <NavLink
            to="/notifications"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} non lues)` : 'Notifications'}
            className={({ isActive }) => `slf-icon-btn${isActive ? ' active' : ''}`}
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="slf-icon-badge" aria-hidden="true">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            <span className="slf-tooltip" aria-hidden="true">Notifications</span>
          </NavLink>
        </div>

        {/* Actions droite (icônes uniquement : Publier, Cloche, Thème, Profil / Auth) */}
        <div className="slf-nav-group" style={{ flexShrink: 0 }}>
          <Link
            to="/create-item"
            aria-label="Publier une annonce"
            className="slf-icon-btn primary"
          >
            <Plus size={19} />
            <span className="slf-tooltip" aria-hidden="true">Publier une annonce</span>
          </Link>

          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={onMarkRead}
            onMarkAllRead={onMarkAllRead}
          />

          <button
            type="button"
            onClick={toggleTheme}
            className="slf-icon-btn outlined"
            aria-label={themeLabel}
            aria-pressed={isDark}
          >
            {isDark ? <Sun size={18} color="#FBBF24" /> : <Moon size={18} />}
            <span className="slf-tooltip" aria-hidden="true">{themeLabel}</span>
          </button>

          {currentUser ? (
            <>
              <NavLink
                to="/profile"
                aria-label={profileLabel}
                className={({ isActive }) => `slf-icon-btn outlined${isActive ? ' active' : ''}`}
              >
                {!avatarError && resolveItemImageUrl(currentUser.avatar_url) ? (
                  <img
                    src={resolveItemImageUrl(currentUser.avatar_url)}
                    alt={currentUser.full_name || 'Profil'}
                    onError={() => setAvatarError(true)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      display: 'block',
                      border: '1px solid var(--slf-accent-border)',
                    }}
                  />
                ) : (
                  <div className="slf-user-avatar">
                    {currentUser.full_name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <span className="slf-tooltip slf-tooltip-end" aria-hidden="true">
                  {profileLabel}
                </span>
              </NavLink>

              <button
                type="button"
                onClick={onLogout}
                className="slf-icon-btn outlined danger"
                aria-label="Se déconnecter"
              >
                <LogOut size={18} />
                <span className="slf-tooltip slf-tooltip-end" aria-hidden="true">Se déconnecter</span>
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                aria-label="Connexion"
                className={({ isActive }) => `slf-icon-btn outlined${isActive ? ' active' : ''}`}
              >
                <LogIn size={18} />
                <span className="slf-tooltip slf-tooltip-end" aria-hidden="true">Connexion</span>
              </NavLink>
              <NavLink
                to="/register"
                aria-label="Inscription"
                className={({ isActive }) => `slf-icon-btn active${isActive ? '' : ''}`}
              >
                <UserPlus size={18} />
                <span className="slf-tooltip slf-tooltip-end" aria-hidden="true">Inscription</span>
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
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
  const [messageUnreadCount, setMessageUnreadCount] = useState(0);
  const [loading, setLoading] = useState(() => Boolean(authService.getStoredToken()));
  const [error, setError] = useState(null);

  const { toasts, addToast, removeToast } = useToasts();

  // Vérifie le token JWT stocké au montage de l'application
  useEffect(() => {
    const token = authService.getStoredToken();
    if (!token) return;
    authService
      .getMyProfile()
      .then((user) => {
        setCurrentUser(user);
        setUserId(user.id);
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

  const handleUserUpdated = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setCurrentUser(updatedUser);
    if (updatedUser.id) {
      setUserId(updatedUser.id);
    }
  }, []);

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

  const activeAuthUserId = currentUser?.id && authService.getStoredToken() ? currentUser.id : null;
  useNotificationPolling(activeAuthUserId, handleNotificationsUpdate, addToast, 5000, handleError);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!currentUser?.id || !authService.getStoredToken()) {
      setMessageUnreadCount(0);
      return undefined;
    }
    let cancelled = false;
    const loadUnread = () => {
      getMessagingUnreadCount()
        .then((count) => {
          if (!cancelled) setMessageUnreadCount(count);
        })
        .catch(() => {});
    };
    loadUnread();
    const timer = setInterval(loadUnread, 8000);
    window.addEventListener('slf-messaging-changed', loadUnread);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('slf-messaging-changed', loadUnread);
    };
  }, [currentUser?.id]);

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
        messageUnreadCount={messageUnreadCount}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<HomeFeedPage />} />
          <Route path="/login" element={<LoginPage onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/register" element={<RegisterPage onRegisterSuccess={handleLoginSuccess} />} />
          <Route path="/profile" element={<ProfilePage currentUser={currentUser} onUserUpdated={handleUserUpdated} />} />
          <Route path="/profile/edit" element={<EditProfilePage currentUser={currentUser} onUserUpdated={handleUserUpdated} />} />
          <Route path="/items" element={<ItemsPage userId={userId} />} />
          <Route path="/items/:id" element={<ItemDetailPage userId={userId} />} />
          <Route path="/create-item" element={<CreateItemPage userId={userId} />} />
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
          <Route path="/matching" element={<MatchingDashboardPage />} />
          <Route path="/matches" element={<MatchesPage userId={userId} />} />
          <Route path="/matches/:id" element={<MatchDetailPage />} />
          <Route path="/matches/:lostItemId/:foundItemId" element={<MatchDetailPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:conversationId" element={<MessagesPage />} />
          <Route path="*" element={<HomeFeedPage />} />
        </Routes>
      </main>

      <footer className="slf-footer-clean">
        Smart Lost &amp; Found © 2026 — Auth JWT · Fil d&apos;annonces · Matching CLIP · Messages privés · Notifications · API Gateway
      </footer>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </BrowserRouter>
  );
};

export default App;
