/**
 * authService.js
 * Service d'authentification (Inscription, Connexion, Profil, Gestion JWT).
 * Communique avec le microservice FastAPI (/api/auth).
 */

import axios from 'axios';

const API_ROOT = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const BASE_URL = (import.meta.env.VITE_AUTH_API_URL || `${API_ROOT}/api/auth`).trim();

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 8000,
});

// Attache automatiquement le token JWT aux requêtes sortantes s'il existe
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('slf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Enregistre un nouvel utilisateur.
 * @param {Object} userData { full_name, email, password, phone }
 * @returns {Promise<{ access_token: string, user: Object }>}
 */
export const register = async (userData) => {
  const { data } = await api.post('/register', userData);
  if (data.access_token && data.user) {
    saveSession(data.access_token, data.user);
  }
  return data;
};

/**
 * Connecte un utilisateur existant.
 * @param {Object} credentials { email, password }
 * @returns {Promise<{ access_token: string, user: Object }>}
 */
export const login = async (credentials) => {
  const { data } = await api.post('/login', credentials);
  if (data.access_token && data.user) {
    saveSession(data.access_token, data.user);
  }
  return data;
};

/**
 * Récupère le profil de l'utilisateur connecté via son token JWT.
 */
export const getMyProfile = async () => {
  const { data } = await api.get('/me');
  return data;
};

/**
 * Sauvegarde le token et les données utilisateur dans le stockage local.
 */
export const saveSession = (token, user) => {
  localStorage.setItem('slf_token', token);
  localStorage.setItem('slf_user', JSON.stringify(user));
};

/**
 * Récupère l'utilisateur actuellement stocké en session.
 */
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('slf_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Récupère le token JWT en session.
 */
export const getStoredToken = () => {
  return localStorage.getItem('slf_token');
};

/**
 * Déconnecte l'utilisateur et nettoie la session locale.
 */
export const logout = () => {
  localStorage.removeItem('slf_token');
  localStorage.removeItem('slf_user');
};

export default {
  register,
  login,
  getMyProfile,
  saveSession,
  getStoredUser,
  getStoredToken,
  logout,
};
