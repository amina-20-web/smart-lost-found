/**
 * itemService.js
 * Service d'interaction avec le microservice Item Service (FastAPI).
 * Gère les opérations CRUD : consultation, création, mise à jour, suppression d'objets.
 */

import axios from 'axios';

// Passe par l'API Gateway (via proxy Vite / Nginx '/api/items' ou VITE_API_BASE_URL)
const API_ROOT = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const BASE_URL = (import.meta.env.VITE_ITEM_API_URL || `${API_ROOT}/api/items`).trim();

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('slf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (import.meta.env.DEV) {
      console.error('[itemService] Erreur API :', error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Récupère la liste des objets avec filtres optionnels.
 * @param {Object} filters { type, status, user_id, skip, limit }
 */
export const getItems = async (filters = {}) => {
  const params = {};
  if (filters.type) params.type = filters.type;
  if (filters.status) params.status = filters.status;
  if (filters.user_id) params.user_id = filters.user_id;
  if (filters.skip !== undefined) params.skip = filters.skip;
  if (filters.limit !== undefined) params.limit = filters.limit;

  const { data } = await api.get('', { params });
  return data;
};

/**
 * Récupère un objet par son identifiant unique.
 * @param {number} id
 */
export const getItemById = async (id) => {
  const { data } = await api.get(`/${id}`);
  return data;
};

/**
 * Déclare un nouvel objet perdu ou trouvé.
 * Déclenche côté backend la publication RabbitMQ de l'événement ItemCreated.
 * @param {Object} itemData
 */
export const createItem = async (itemData) => {
  const { data } = await api.post('', itemData);
  return data;
};

/**
 * Modifie les caractéristiques d'un objet.
 * @param {number} id
 * @param {Object} itemData
 */
export const updateItem = async (id, itemData) => {
  const { data } = await api.put(`/${id}`, itemData);
  return data;
};

/**
 * Modifie uniquement le statut d'un objet (ex: PENDING, MATCHED, CLAIMED).
 * @param {number} id
 * @param {string} status
 */
export const updateItemStatus = async (id, status) => {
  const { data } = await api.patch(`/${id}/status`, { status });
  return data;
};

/**
 * Téléverse une image d'objet vers le backend et retourne son URL persistante.
 * @param {File} file
 * @returns {Promise<string>}
 */
export const uploadItemImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 20000,
  });
  return data.image_url;
};

/**
 * Normalise l'URL d'image retournée par le backend pour qu'elle passe toujours par le proxy /api.
 * Ignore les URLs temporaires blob: et réécrit les URLs internes Docker ou port 8000 direct.
 * @param {string|null|undefined} rawUrl
 * @returns {string|null}
 */
export const resolveItemImageUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('blob:')) return null;

  if (trimmed.startsWith('/api/')) return trimmed;
  if (trimmed.startsWith('api/')) return `/${trimmed}`;

  const directBackendMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1|item-service|api-gateway)(?::\d+)?(\/api\/.+)$/i);
  if (directBackendMatch) {
    return directBackendMatch[1];
  }

  return trimmed;
};

/**
 * Supprime une déclaration d'objet.
 * @param {number} id
 */
export const deleteItem = async (id) => {
  const { data } = await api.delete(`/${id}`);
  return data;
};

export default {
  getItems,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  uploadItemImage,
  resolveItemImageUrl,
  deleteItem,
};
