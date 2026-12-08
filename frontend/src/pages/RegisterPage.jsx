/**
 * RegisterPage.jsx — Smart Lost & Found
 * Page d'inscription utilisateur sécurisée avec hachage Bcrypt et token JWT.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserPlus, Mail, Lock, User, Phone,
  AlertCircle, ArrowRight
} from 'lucide-react';

import { register } from '../services/authService';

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

const labelStyle = {
  display: 'block',
  fontSize: '0.83rem',
  fontWeight: 700,
  color: 'var(--slf-text-secondary)',
  marginBottom: '0.35rem',
};

const RegisterPage = ({ onRegisterSuccess }) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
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

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setLoading(true);
    try {
      const res = await register({
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone || undefined,
        password: formData.password,
      });

      if (onRegisterSuccess) {
        onRegisterSuccess(res.user);
      }

      navigate('/items');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail[0]?.msg || 'Erreur lors de la validation des données.');
      } else {
        setError(err.message || 'Impossible de créer le compte. Vérifiez votre connexion.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '520px', margin: '3.5rem auto 5rem', padding: '0 1.5rem' }}>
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
            <UserPlus size={28} />
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--slf-text)', letterSpacing: '-0.025em' }}>
            Créer un compte
          </h1>
          <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.88rem', marginTop: '0.35rem' }}>
            Rejoignez la plateforme Smart Lost &amp; Found pour déclarer et retrouver vos objets.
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
          <div style={{ marginBottom: '1.2rem' }}>
            <label style={labelStyle}>Nom et prénom *</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="text"
                name="full_name"
                required
                placeholder="Ex : Amina Alami"
                value={formData.full_name}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.2rem' }}>
            <label style={labelStyle}>Adresse email *</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="email"
                name="email"
                required
                placeholder="exemple@univ.ma"
                value={formData.email}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.2rem' }}>
            <label style={labelStyle}>Numéro de téléphone (optionnel)</label>
            <div style={{ position: 'relative' }}>
              <Phone size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="tel"
                name="phone"
                placeholder="+212 600-000000"
                value={formData.phone}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.2rem' }}>
            <label style={labelStyle}>Mot de passe *</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="password"
                name="password"
                required
                placeholder="Minimum 6 caractères"
                value={formData.password}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '1.75rem' }}>
            <label style={labelStyle}>Confirmer le mot de passe *</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--slf-text-muted)' }} />
              <input
                type="password"
                name="confirmPassword"
                required
                placeholder="Retapez votre mot de passe"
                value={formData.confirmPassword}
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
            {loading ? 'Création du compte...' : (
              <>
                S&apos;inscrire et commencer <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.86rem', color: 'var(--slf-text-muted)' }}>
          Vous avez déjà un compte ?{' '}
          <Link to="/login" style={{ color: 'var(--slf-accent)', fontWeight: 700, textDecoration: 'none' }}>
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
