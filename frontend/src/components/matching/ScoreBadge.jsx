import React from 'react';
import { Award, CheckCircle2, Clock, XCircle } from 'lucide-react';

export const ScoreBadge = ({ score, size = 'md' }) => {
  const numScore = Number(score) || 0;
  let bg = 'var(--slf-accent-bg)';
  let color = 'var(--slf-accent-strong)';
  let border = 'var(--slf-accent-border)';

  if (numScore >= 75) {
    bg = 'var(--slf-found-bg)';
    color = 'var(--slf-found-text)';
    border = 'var(--slf-found-border)';
  } else if (numScore >= 60) {
    bg = 'var(--slf-warn-bg)';
    color = 'var(--slf-warn-text)';
    border = 'var(--slf-warn-border)';
  } else {
    bg = 'var(--slf-danger-bg)';
    color = 'var(--slf-danger-text)';
    border = 'var(--slf-danger-border)';
  }

  const padding = size === 'sm' ? '0.15rem 0.45rem' : size === 'lg' ? '0.4rem 0.9rem' : '0.25rem 0.65rem';
  const fontSize = size === 'sm' ? '0.72rem' : size === 'lg' ? '1rem' : '0.82rem';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        padding,
        fontSize,
        fontWeight: 700,
        borderRadius: '999px',
        backgroundColor: bg,
        color,
        border: `1px solid ${border}`,
        lineHeight: 1,
      }}
    >
      <Award size={size === 'sm' ? 12 : 14} />
      {numScore.toFixed(1)}%
    </span>
  );
};

export const MatchStatusBadge = ({ status }) => {
  switch (status) {
    case 'CONFIRMED':
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            borderRadius: '999px',
            background: 'var(--slf-found-bg)',
            color: 'var(--slf-found-text)',
            border: '1px solid var(--slf-found-border)',
          }}
        >
          <CheckCircle2 size={13} /> Confirmé
        </span>
      );
    case 'NOTIFIED':
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            borderRadius: '999px',
            background: 'var(--slf-info-bg)',
            color: 'var(--slf-info-text)',
            border: '1px solid var(--slf-info-border)',
          }}
        >
          <Clock size={13} /> Notifié
        </span>
      );
    case 'REJECTED':
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            borderRadius: '999px',
            background: 'var(--slf-danger-bg)',
            color: 'var(--slf-danger-text)',
            border: '1px solid var(--slf-danger-border)',
          }}
        >
          <XCircle size={13} /> Rejeté
        </span>
      );
    case 'PROPOSED':
    default:
      return (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            borderRadius: '999px',
            background: 'var(--slf-warn-bg)',
            color: 'var(--slf-warn-text)',
            border: '1px solid var(--slf-warn-border)',
          }}
        >
          <Clock size={13} /> Proposé
        </span>
      );
  }
};
