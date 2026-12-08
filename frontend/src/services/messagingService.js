/**
 * messagingService.js
 * Private conversations tied to a Lost/Found match.
 * The backend reads the user id from the JWT; this client never sends a user id.
 */

import axios from 'axios';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '');

const api = axios.create({
  baseURL: `${BASE_URL}/api/messaging`,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('slf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const unwrapError = (error) => {
  const detail = error.response?.data?.message
    || error.response?.data?.detail
    || error.response?.data?.error;
  if (typeof detail === 'string' && detail.trim()) {
    return new Error(detail);
  }
  return error;
};

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(unwrapError(error))
);

export const listConversations = async () => {
  const { data } = await api.get('/conversations');
  return Array.isArray(data) ? data : [];
};

export const getConversation = async (conversationId) => {
  const { data } = await api.get(`/conversations/${conversationId}`);
  return data;
};

export const openConversationForMatch = async (matchId) => {
  const { data } = await api.post('/conversations', { matchId: Number(matchId) });
  return data;
};

const extractPage = (data) => {
  const content = Array.isArray(data?.content) ? data.content : [];
  const pageMeta = data?.page || {};
  const number = data?.number ?? pageMeta.number ?? 0;
  const totalPages = data?.totalPages ?? pageMeta.totalPages ?? 1;
  const last = typeof data?.last === 'boolean' ? data.last : number + 1 >= totalPages;
  return { content, number, last, totalPages };
};

export const getMessages = async (conversationId, page = 0, size = 40) => {
  const { data } = await api.get(`/conversations/${conversationId}/messages`, {
    params: { page, size },
  });
  return extractPage(data);
};

export const sendMessage = async (conversationId, content) => {
  const { data } = await api.post(`/conversations/${conversationId}/messages`, { content });
  return data;
};

export const markConversationRead = async (conversationId) => {
  const { data } = await api.put(`/conversations/${conversationId}/read`);
  return data;
};

export const getMessagingUnreadCount = async () => {
  const { data } = await api.get('/unread-count');
  const count = data?.unreadCount ?? 0;
  return Number(count) || 0;
};

export const notifyMessagingChanged = () => {
  window.dispatchEvent(new CustomEvent('slf-messaging-changed'));
};

const buildWebSocketUrl = () => {
  const token = localStorage.getItem('slf_token');
  if (!token) return null;
  const explicit = (import.meta.env.VITE_MESSAGING_WS_URL || '').trim();
  let url;
  if (explicit) {
    url = explicit;
  } else if (BASE_URL) {
    const parsed = new URL(BASE_URL);
    const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    url = `${protocol}//${parsed.host}/api/messaging/ws`;
  } else {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    url = `${protocol}//${window.location.host}/api/messaging/ws`;
  }
  const joiner = url.includes('?') ? '&' : '?';
  return `${url}${joiner}token=${encodeURIComponent(token)}`;
};

/**
 * Opens an authenticated messaging socket and reconnects until close() is called.
 * @returns {{ send: Function, close: Function }}
 */
export const openMessagingSocket = ({ onEvent, onStatus } = {}) => {
  let stopped = false;
  let socket = null;
  let retry = 0;
  let retryTimer = null;

  const connect = () => {
    if (stopped) return;
    const url = buildWebSocketUrl();
    if (!url) {
      onStatus?.('unauthorized');
      return;
    }
    socket = new WebSocket(url);
    socket.onopen = () => {
      retry = 0;
      onStatus?.('open');
    };
    socket.onmessage = (event) => {
      try {
        onEvent?.(JSON.parse(event.data));
      } catch {
        /* ignore malformed frames */
      }
    };
    socket.onerror = () => {
      onStatus?.('error');
    };
    socket.onclose = () => {
      onStatus?.('closed');
      if (stopped) return;
      const delay = Math.min(8000, 1000 * (2 ** retry));
      retry += 1;
      retryTimer = setTimeout(connect, delay);
    };
  };

  connect();

  return {
    send(command) {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(command));
      }
    },
    close() {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (socket) socket.close();
    },
  };
};
