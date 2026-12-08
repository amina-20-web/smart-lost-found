import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Send, RefreshCw, LogIn } from 'lucide-react';
import authService from '../services/authService.js';
import { resolveItemImageUrl } from '../services/itemService.js';
import {
  getConversation,
  getMessages,
  listConversations,
  markConversationRead,
  notifyMessagingChanged,
  openConversationForMatch,
  openMessagingSocket,
  sendMessage,
} from '../services/messagingService.js';

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const conversationTitle = (conversation) => {
  const other = conversation?.otherParticipant?.fullName;
  if (other) return other;
  const lost = conversation?.lostItem?.title;
  const found = conversation?.foundItem?.title;
  if (lost || found) return `${lost || 'Perdu'} ↔ ${found || 'Trouvé'}`;
  return `Conversation #${conversation?.id || ''}`;
};

const MessagesPage = () => {
  const { conversationId: conversationIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const matchIdParam = searchParams.get('matchId');
  const currentUser = authService.getStoredUser();
  const token = authService.getStoredToken();
  const myId = currentUser?.id;

  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [socketState, setSocketState] = useState('closed');
  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const activeIdRef = useRef(null);

  const activeId = conversationIdParam ? Number(conversationIdParam) : null;
  activeIdRef.current = activeId;

  const refreshList = useCallback(async () => {
    const data = await listConversations();
    setConversations(data);
    return data;
  }, []);

  const mergeMessages = useCallback((incoming, mode) => {
    setMessages((prev) => {
      const base = mode === 'replace' ? [] : prev;
      const map = new Map(base.map((item) => [item.id, item]));
      incoming.forEach((item) => {
        if (item?.id != null) map.set(item.id, { ...map.get(item.id), ...item });
      });
      return Array.from(map.values()).sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime();
        const tb = new Date(b.createdAt || 0).getTime();
        if (ta !== tb) return ta - tb;
        return (a.id || 0) - (b.id || 0);
      });
    });
  }, []);

  const loadThread = useCallback(async (conversationId, pageToLoad = 0) => {
    setLoadingThread(true);
    setError(null);
    if (pageToLoad === 0) setMessages([]);
    try {
      const [summary, history] = await Promise.all([
        getConversation(conversationId),
        getMessages(conversationId, pageToLoad, 40),
      ]);
      setActive(summary);
      mergeMessages(history.content, pageToLoad === 0 ? 'replace' : 'prepend');
      setPage(history.number);
      setHasMore(!history.last);
      if (pageToLoad === 0) {
        await markConversationRead(conversationId);
        notifyMessagingChanged();
        setConversations((prev) => prev.map((item) => (
          item.id === summary.id ? { ...item, unreadCount: 0 } : item
        )));
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger cette conversation.');
    } finally {
      setLoadingThread(false);
    }
  }, [mergeMessages]);

  useEffect(() => {
    if (!token) {
      setLoadingList(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingList(true);
      setError(null);
      try {
        if (matchIdParam) {
          const opened = await openConversationForMatch(matchIdParam);
          if (!cancelled) navigate(`/messages/${opened.id}`, { replace: true });
          return;
        }
        await refreshList();
      } catch (err) {
        if (!cancelled) setError(err.message || 'Impossible de charger les conversations.');
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, matchIdParam, navigate, refreshList]);

  useEffect(() => {
    if (!token || !conversationIdParam || matchIdParam) return;
    loadThread(Number(conversationIdParam), 0);
  }, [token, conversationIdParam, matchIdParam, loadThread]);

  useEffect(() => {
    if (!token) return undefined;
    const socket = openMessagingSocket({
      onStatus: setSocketState,
      onEvent: (event) => {
        if (!event || event.type === 'ERROR') {
          if (event?.error) setError(event.error);
          return;
        }
        const currentId = activeIdRef.current;
        if (event.type === 'NEW_MESSAGE' && event.message) {
          const message = event.message;
          if (Number(message.conversationId) === Number(currentId)) {
            mergeMessages([message], 'append');
            if (Number(message.senderId) !== Number(myId)) {
              markConversationRead(currentId).then(() => notifyMessagingChanged()).catch(() => {});
            }
          }
          refreshList().catch(() => {});
          notifyMessagingChanged();
        }
        if (event.type === 'MESSAGES_READ' && Number(event.conversationId) === Number(currentId)) {
          setMessages((prev) => prev.map((item) => {
            const writtenByMe = Number(item.senderId) === Number(myId);
            const readByOther = Number(event.readerId) !== Number(myId);
            if (writtenByMe && readByOther && !item.readAt) {
              return { ...item, readAt: event.readAt || new Date().toISOString() };
            }
            if (!writtenByMe && !readByOther && !item.readAt) {
              return { ...item, readAt: event.readAt || new Date().toISOString() };
            }
            return item;
          }));
          refreshList().catch(() => {});
        }
      },
    });
    socketRef.current = socket;
    return () => socket.close();
  }, [token, myId, mergeMessages, refreshList]);

  useEffect(() => {
    if (socketState !== 'open' || !activeId) return;
    socketRef.current?.send({ type: 'SUBSCRIBE', conversationId: activeId });
  }, [socketState, activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeId]);

  const handleSend = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !activeId || sending) return;
    setSending(true);
    setError(null);
    try {
      const saved = await sendMessage(activeId, content);
      mergeMessages([saved], 'append');
      setDraft('');
      notifyMessagingChanged();
      refreshList().catch(() => {});
    } catch (err) {
      setError(err.message || 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };

  const otherName = useMemo(() => (active ? conversationTitle(active) : ''), [active]);

  if (!token) {
    return (
      <div style={{ maxWidth: 560, margin: '4rem auto', padding: '0 1.5rem' }}>
        <div style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: 24, padding: '2.5rem 2rem', textAlign: 'center', boxShadow: 'var(--slf-shadow-lg)' }}>
          <MessageCircle size={28} color="var(--slf-accent)" />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0.8rem 0 0.4rem' }}>Messages privés</h1>
          <p style={{ color: 'var(--slf-text-muted)', marginBottom: '1.25rem' }}>
            Connectez-vous pour échanger avec l&apos;autre participant d&apos;une correspondance.
          </p>
          <Link to="/login" className="slf-action-btn primary" style={{ textDecoration: 'none' }}>
            <LogIn size={16} /> Connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '1.5rem 1.25rem 3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--slf-text)' }}>Messages</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--slf-text-muted)', fontSize: '0.84rem' }}>
            Conversations privées liées à vos correspondances.
            {socketState === 'open' ? ' Temps réel actif.' : ' Reconnexion du temps réel…'}
          </p>
        </div>
        <button
          type="button"
          className="slf-icon-btn outlined"
          aria-label="Actualiser les conversations"
          onClick={() => refreshList().catch((err) => setError(err.message))}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {error && (
        <div style={{ marginBottom: '0.85rem', padding: '0.75rem 1rem', borderRadius: 12, background: 'var(--slf-danger-bg)', color: 'var(--slf-danger-text)', border: '1px solid var(--slf-danger-border)', fontSize: '0.84rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 320px) 1fr', gap: '1rem', alignItems: 'stretch' }} className={`slf-messages-layout${activeId ? ' has-active' : ''}`}>
        <aside className="slf-messages-aside" style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: 16, overflow: 'hidden', minHeight: 460 }}>
          {loadingList ? (
            <p style={{ padding: '1.25rem', color: 'var(--slf-text-muted)' }}>Chargement…</p>
          ) : conversations.length === 0 ? (
            <div style={{ padding: '1.5rem 1.1rem', color: 'var(--slf-text-muted)', fontSize: '0.86rem' }}>
              Aucune conversation. Ouvrez une correspondance et choisissez « Envoyer un message ».
            </div>
          ) : (
            conversations.map((conversation) => {
              const selected = Number(conversation.id) === Number(activeId);
              const unread = Number(conversation.unreadCount) || 0;
              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => navigate(`/messages/${conversation.id}`)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    border: 'none',
                    borderBottom: '1px solid var(--slf-border-subtle)',
                    background: selected ? 'var(--slf-accent-bg)' : 'transparent',
                    padding: '0.85rem 1rem',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong style={{ color: 'var(--slf-text)', fontSize: '0.9rem' }}>{conversationTitle(conversation)}</strong>
                    {unread > 0 && (
                      <span className="slf-icon-badge" style={{ position: 'static' }}>{unread > 99 ? '99+' : unread}</span>
                    )}
                  </div>
                  <div style={{ marginTop: '0.25rem', color: 'var(--slf-text-muted)', fontSize: '0.76rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {conversation.lastMessage?.content || 'Aucun message'}
                  </div>
                </button>
              );
            })
          )}
        </aside>

        <section className="slf-messages-thread" style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: 16, minHeight: 460, display: 'flex', flexDirection: 'column' }}>
          {!activeId ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--slf-text-muted)', padding: '2rem' }}>
              <MessageCircle size={32} style={{ marginBottom: '0.6rem' }} />
              <div>Sélectionnez une conversation.</div>
            </div>
          ) : (
            <>
              <header style={{ padding: '0.9rem 1rem', borderBottom: '1px solid var(--slf-border)', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <button type="button" className="slf-icon-btn outlined" aria-label="Retour aux conversations" onClick={() => navigate('/messages')}>
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--slf-text)' }}>{otherName}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--slf-text-muted)' }}>
                    Match #{active?.matchId || '—'}
                    {active?.lostItem?.title ? ` · ${active.lostItem.title}` : ''}
                    {active?.foundItem?.title ? ` / ${active.foundItem.title}` : ''}
                  </div>
                </div>
                {resolveItemImageUrl(active?.otherParticipant?.avatarUrl) && (
                  <img
                    src={resolveItemImageUrl(active.otherParticipant.avatarUrl)}
                    alt=""
                    style={{ marginLeft: 'auto', width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
              </header>

              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {hasMore && (
                  <button
                    type="button"
                    className="slf-action-btn"
                    onClick={() => loadThread(activeId, page + 1)}
                    disabled={loadingThread}
                  >
                    Messages plus anciens
                  </button>
                )}
                {loadingThread && messages.length === 0 && (
                  <p style={{ color: 'var(--slf-text-muted)', textAlign: 'center' }}>Chargement de l&apos;historique…</p>
                )}
                {messages.map((message) => {
                  const mine = Number(message.senderId) === Number(myId);
                  return (
                    <div key={message.id} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                      <div style={{
                        maxWidth: '75%',
                        background: mine ? 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)' : 'var(--slf-surface-muted)',
                        color: mine ? '#fff' : 'var(--slf-text)',
                        borderRadius: 14,
                        padding: '0.55rem 0.75rem',
                        border: mine ? 'none' : '1px solid var(--slf-border)',
                      }}>
                        <div style={{ fontSize: '0.88rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.content}</div>
                        <div style={{ marginTop: '0.25rem', fontSize: '0.68rem', opacity: 0.8, textAlign: 'right' }}>
                          {formatTime(message.createdAt)}
                          {mine ? (message.readAt ? ' · Lu' : ' · Envoyé') : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem', padding: '0.85rem', borderTop: '1px solid var(--slf-border)' }}>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Écrire un message privé…"
                  aria-label="Message"
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    border: '1px solid var(--slf-border)',
                    background: 'var(--slf-surface-muted)',
                    color: 'var(--slf-text)',
                    padding: '0.7rem 0.85rem',
                    fontSize: '0.9rem',
                  }}
                />
                <button type="submit" className="slf-action-btn primary" disabled={sending || !draft.trim()}>
                  <Send size={15} />
                  <span>{sending ? 'Envoi…' : 'Envoyer'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      <style>{`
        @media (max-width: 800px) {
          .slf-messages-layout {
            grid-template-columns: 1fr !important;
          }
          .slf-messages-layout.has-active .slf-messages-aside {
            display: none;
          }
          .slf-messages-layout:not(.has-active) .slf-messages-thread {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default MessagesPage;
