/**
 * LoginPage.jsx — Smart Lost & Found
 * Page de connexion utilisateur avec vérification du mot de passe et génération de session JWT.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogIn, Mail, Lock, AlertCircle, ArrowRight
} from 'lucide-react';

import { login } from '../services/authService';

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.85rem 0.65rem 2.45rem',
  borderRadius: '10px',
  border: '1px solid var(--slf-border-strong)',
  background: 'var(--slf-input-bg)',
  color: 'var(--slf-text)',
  fontSize: '0.9rem',
  outline: 'none',
};

const LoginPage = ({ onLoginSuccess }) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await login({
        email: formData.email,
        password: formData.password,
      });

      if (onLoginSuccess) {
        onLoginSuccess(res.user);
      }

      navigate('/items');
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Email ou mot de passe incorrect.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '4rem auto 5rem', padding: '0 1.5rem' }}>
      <div
        style={{
          background: 'var(--slf-surface)',
          border: '1px solid var(--slf-border)',
          borderRadius: '24px',
          padding: '2.5rem 2.25rem',
          boxShadow: 'var(--slf-shadow-lg)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'var(--slf-accent-bg-gradient)',
              color: 'var(--slf-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              boxShadow: '0 4px 12px rgba(79, 70, 229, 0.18)',
            }}
          >
            <LogIn size={28} />
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)', letterSpacing: '-0.025em' }}>
            Connexion
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.88rem', marginTop: '0.35rem' }}>
            Accédez à votre espace Smart Lost &amp; Found.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--slf-lost-bg)',
              border: '1px solid var(--slf-lost-border)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              color: 'var(--slf-lost-heading)',
              fontSize: '0.86rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
            }}
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 700, color: 'var(--slf-text-secondary)', marginBottom: '0.35rem' }}>
              Adresse email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="email"
                name="email"
                required
                placeholder="amina@smartlostfound.ma"
                value={formData.email}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.75rem' }}>
            <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 700, color: 'var(--slf-text-secondary)', marginBottom: '0.35rem' }}>
              Mot de passe
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="password"
                name="password"
                required
                placeholder="Votre mot de passe"
                value={formData.password}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.85rem',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.95rem',
              cursor: loading ? 'wait' : 'pointer',
              boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {loading ? 'Connexion en cours...' : (
              <>
                Se connecter <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.86rem', color: 'var(--slf-text-muted)' }}>
          Vous n&apos;avez pas encore de compte ?{' '}
          <Link to="/register" style={{ color: 'var(--slf-accent)', fontWeight: 700, textDecoration: 'none' }}>
            Créer un compte
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
