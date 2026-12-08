/**
 * NotificationBell.jsx — Smart Lost & Found
 * Cloche de notification moderne compatible Light Mode / Dark Mode
 */

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Check, Clock, Sparkles, ExternalLink, Inbox, MessageCircle } from 'lucide-react';
import { formatRelativeTime, getNotificationCategory } from '../services/notificationService';

// ── Helper couleur selon score (variables CSS adaptées Light / Dark) ──
const getScoreMeta = (score) => {
  if (score == null) return { color: 'var(--slf-text-muted)', bg: 'var(--slf-surface-subtle)', stroke: '#64748B', label: 'N/A' };
  if (score >= 90)   return { color: 'var(--slf-found-text)', bg: 'var(--slf-found-bg)', stroke: '#10B981', label: 'Excellent' };
  if (score >= 75)   return { color: 'var(--slf-warn-text)', bg: 'var(--slf-warn-bg)', stroke: '#F59E0B', label: 'Bon' };
  return               { color: 'var(--slf-info-text)', bg: 'var(--slf-info-bg)', stroke: '#3B82F6', label: 'Moyen' };
};

// ── Mini Jauge Circulaire SVG pour le Popover ──
const MiniCircleGauge = ({ score }) => {
  const meta = getScoreMeta(score);
  const val = score != null ? Math.min(100, Math.max(0, score)) : 0;
  const radius = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (val / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: 32, height: 32, flexShrink: 0 }}>
      <svg width="32" height="32" viewBox="0 0 32 32" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx="16" cy="16" r={radius}
          fill="none"
          stroke="var(--slf-ring-track)"
          strokeWidth="3"
        />
        <circle
          cx="16" cy="16" r={radius}
          fill="none"
          stroke={meta.stroke}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.62rem', fontWeight: 800, color: meta.color,
          letterSpacing: '-0.02em',
        }}
      >
        {score != null ? Math.round(score) : '—'}
      </div>
    </div>
  );
};

// ── Styles CSS thématisés pour la cloche ──
const BELL_CSS = `
  .slf-bell-trigger.ringing .bell-svg {
    animation: ring 0.65s ease-in-out;
  }
  .slf-bell-popover {
    position: absolute;
    top: calc(100% + 10px);
    right: 0;
    width: 360px;
    max-width: calc(100vw - 1.5rem);
    background: var(--slf-popover-bg);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--slf-border);
    border-radius: 18px;
    box-shadow: var(--slf-shadow-lg);
    z-index: 1050;
    overflow: hidden;
    animation: popover-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .slf-bell-item {
    display: flex; align-items: flex-start; gap: 0.75rem;
    padding: 0.85rem 1rem;
    border-bottom: 1px solid var(--slf-border-subtle);
    cursor: pointer;
    text-decoration: none;
    color: inherit;
  }
  .slf-bell-item:hover {
    background: var(--slf-surface-muted);
  }
  .slf-bell-item.unread {
    background: var(--slf-unread-bg);
  }
  .slf-bell-item.unread:hover {
    background: var(--slf-unread-hover);
  }
  .slf-bell-item:last-child {
    border-bottom: none;
  }
`;

if (typeof document !== 'undefined' && !document.getElementById('slf-bell-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'slf-bell-styles';
  styleEl.textContent = BELL_CSS;
  document.head.appendChild(styleEl);
}

const NotificationBell = ({
  notifications = [],
  unreadCount = 0,
  onMarkRead,
  onMarkAllRead,
}) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);
  const popoverRef = useRef(null);
  const triggerRef = useRef(null);
  const prevCountRef = useRef(unreadCount);

  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setRinging(true);
      const timer = setTimeout(() => setRinging(false), 700);
      return () => clearTimeout(timer);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e) => {
      if (
        popoverRef.current && !popoverRef.current.contains(e.target) &&
        triggerRef.current && !triggerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const recentNotifications = notifications.slice(0, 4);

  return (
    <div style={{ position: 'relative' }}>
      <button
        ref={triggerRef}
        type="button"
        className={`slf-icon-btn outlined slf-bell-trigger${ringing ? ' ringing' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Centre de notifications — ${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`}
        aria-expanded={open}
      >
        <Bell size={18} className="bell-svg" />
        {unreadCount > 0 && (
          <span className="slf-icon-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
        {!open && (
          <span className="slf-tooltip" aria-hidden="true">Notifications rapides</span>
        )}
      </button>

      {open && (
        <div className="slf-bell-popover" ref={popoverRef}>
          <div
            style={{
              padding: '0.85rem 1.1rem',
              background: 'var(--slf-popover-header)',
              borderBottom: '1px solid var(--slf-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  width: 26, height: 26, borderRadius: 8,
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Sparkles size={14} />
              </div>
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--slf-text)', lineHeight: 1.1 }}>
                  Notifications
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem' }}>
                  <span
                    style={{
                      width: 6, height: 6, borderRadius: '50%',
                      background: '#10B981', display: 'inline-block',
                      boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.25)',
                    }}
                  />
                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--slf-text-muted)' }}>
                    En direct (5s)
                  </span>
                </div>
              </div>
            </div>

            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={onMarkAllRead}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                  background: 'var(--slf-surface)', border: '1px solid var(--slf-accent-border)',
                  borderRadius: 8, padding: '0.25rem 0.6rem',
                  fontSize: '0.72rem', fontWeight: 700, color: 'var(--slf-accent)',
                  cursor: 'pointer',
                  boxShadow: 'var(--slf-shadow-sm)',
                }}
              >
                <CheckCheck size={13} />
                <span>Tout marquer lu</span>
              </button>
            )}
          </div>

          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {recentNotifications.length === 0 ? (
              <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--slf-text-subtle)' }}>
                <Inbox size={38} strokeWidth={1.2} style={{ margin: '0 auto 0.6rem', opacity: 0.7 }} />
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--slf-text-body)' }}>
                  Aucune notification
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)', marginTop: '0.25rem' }}>
                  Les correspondances détectées apparaîtront ici.
                </div>
              </div>
            ) : (
              recentNotifications.map((notif) => {
                const score = notif.score ?? notif.matchScore;
                const scoreMeta = getScoreMeta(score);
                const category = getNotificationCategory(notif);
                const isMatching = category === 'MATCHING';
                const isMessage = category === 'MESSAGE';

                return (
                  <div
                    key={notif.id}
                    className={`slf-bell-item${!notif.read ? ' unread' : ''}`}
                    onClick={() => {
                      if (!notif.read && onMarkRead) onMarkRead(notif.id);
                      setOpen(false);
                      if (isMatching && notif.lostItemId && notif.foundItemId) {
                        const q = notif.matchId ? `?matchId=${notif.matchId}` : '';
                        navigate(`/matches/${notif.lostItemId}/${notif.foundItemId}${q}`);
                      } else if (isMessage) {
                        navigate(notif.conversationId ? `/messages/${notif.conversationId}` : '/messages');
                      } else {
                        navigate('/notifications');
                      }
                    }}
                  >
                    <MiniCircleGauge score={score} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                        {!notif.read && (
                          <span
                            style={{
                              width: 6, height: 6, borderRadius: '50%',
                              background: '#3B82F6', flexShrink: 0,
                            }}
                          />
                        )}
                        <span
                          style={{
                            fontSize: '0.68rem', fontWeight: 800,
                            color: isMatching ? scoreMeta.color : 'var(--slf-accent)',
                            background: isMatching ? scoreMeta.bg : 'var(--slf-accent-bg)',
                            padding: '0.08rem 0.4rem', borderRadius: 999,
                            display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                          }}
                        >
                          {isMatching ? <Sparkles size={10} /> : isMessage ? <MessageCircle size={10} /> : <Bell size={10} />}
                          {isMatching ? `Match ${score != null ? `${score.toFixed(1)}%` : 'Détecté'}` : isMessage ? 'Message' : 'Générale'}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--slf-text-muted)', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                          <Clock size={11} />
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.8rem',
                          color: notif.read ? 'var(--slf-text-body)' : 'var(--slf-text)',
                          fontWeight: notif.read ? 400 : 600,
                          lineHeight: 1.35,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {notif.message}
                      </p>
                    </div>

                    {!notif.read && onMarkRead && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkRead(notif.id);
                        }}
                        style={{
                          background: 'none', border: 'none',
                          color: 'var(--slf-text-muted)', padding: 4, borderRadius: 6,
                          cursor: 'pointer',
                          flexShrink: 0, alignSelf: 'center',
                        }}
                        aria-label="Marquer comme lu"
                      >
                        <Check size={14} />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div
            style={{
              padding: '0.65rem 1rem',
              background: 'var(--slf-surface-muted)',
              borderTop: '1px solid var(--slf-border)',
              textAlign: 'center',
            }}
          >
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--slf-accent)',
                textDecoration: 'none', padding: '0.35rem 0.75rem',
                borderRadius: 8,
              }}
            >
              <span>Accéder au Centre de Notifications</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
