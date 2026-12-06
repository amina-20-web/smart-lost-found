/**
 * ToastNotification.jsx — Smart Lost & Found
 * Système de toasts flottants compatibles Light Mode / Dark Mode
 */

import React, { useState, useCallback } from 'react';
import { X, Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const getScoreColor = (score) => {
  if (score == null) return { color: 'var(--slf-accent)', bar: '#4F46E5', bg: 'var(--slf-accent-bg)', label: 'Nouveau' };
  if (score >= 90)   return { color: 'var(--slf-found-text)', bar: '#10B981', bg: 'var(--slf-found-bg)', label: `${score.toFixed(1)}%` };
  if (score >= 75)   return { color: 'var(--slf-warn-text)', bar: '#F59E0B', bg: 'var(--slf-warn-bg)', label: `${score.toFixed(1)}%` };
  return               { color: 'var(--slf-info-text)', bar: '#3B82F6', bg: 'var(--slf-info-bg)', label: `${score.toFixed(1)}%` };
};

const TOAST_DURATION = 5000;

export const useToasts = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((notification) => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, notification }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_DURATION + 300);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
};

const TOAST_CSS = `
  .slf-toast-wrap {
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    z-index: 1200;
    pointer-events: none;
    max-width: calc(100vw - 2rem);
  }
  .slf-toast-card {
    pointer-events: auto;
    width: 360px;
    max-width: 100%;
    background: var(--slf-popover-bg);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--slf-border);
    border-radius: 16px;
    box-shadow: var(--slf-shadow-lg);
    overflow: hidden;
    animation: toast-in 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .slf-toast-card:hover {
    transform: translateY(-2px);
  }
  .slf-toast-bar {
    height: 3px;
    animation: toast-bar linear forwards;
  }
`;

if (typeof document !== 'undefined' && !document.getElementById('slf-toast-styles')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'slf-toast-styles';
  styleEl.textContent = TOAST_CSS;
  document.head.appendChild(styleEl);
}

const ToastItem = ({ id, notification, onDismiss }) => {
  const score = notification.score ?? notification.matchScore;
  const scoreMeta = getScoreColor(score);

  return (
    <div className="slf-toast-card">
      <div style={{ padding: '0.9rem 1rem 0.8rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div
          style={{
            width: 36, height: 36, borderRadius: 10,
            background: scoreMeta.bg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: scoreMeta.color,
            flexShrink: 0,
          }}
        >
          <Sparkles size={18} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--slf-text)' }}>
              {notification.title || 'Nouvelle correspondance'}
            </span>
            <span
              style={{
                fontSize: '0.68rem', fontWeight: 800,
                color: scoreMeta.color,
                background: scoreMeta.bg,
                padding: '0.08rem 0.45rem', borderRadius: 999,
              }}
            >
              {scoreMeta.label}
            </span>
          </div>

          <p
            style={{
              margin: '0 0 0.35rem',
              fontSize: '0.8rem',
              color: 'var(--slf-text-body)',
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {notification.message}
          </p>

          <Link
            to="/notifications"
            onClick={() => onDismiss(id)}
            style={{
              fontSize: '0.74rem', fontWeight: 700,
              color: 'var(--slf-accent)', textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
            }}
          >
            <span>Consulter les détails</span>
            <ArrowRight size={11} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => onDismiss(id)}
          style={{
            background: 'none', border: 'none',
            color: 'var(--slf-text-muted)', cursor: 'pointer',
            padding: 2, borderRadius: 6,
            flexShrink: 0,
          }}
          aria-label="Fermer la notification"
        >
          <X size={15} />
        </button>
      </div>

      <div style={{ height: 3, background: 'var(--slf-surface-subtle)' }}>
        <div
          className="slf-toast-bar"
          style={{
            background: scoreMeta.bar,
            animationDuration: `${TOAST_DURATION}ms`,
          }}
        />
      </div>
    </div>
  );
};

const ToastContainer = ({ toasts = [], onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="slf-toast-wrap" aria-live="polite" aria-atomic="true">
      {toasts.map(({ id, notification }) => (
        <ToastItem key={id} id={id} notification={notification} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

export default ToastContainer;
