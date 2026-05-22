import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import useAuthStore from '../../store/authStore';
import { Avatar, Spinner, EmptyState, Button } from '../../components/ui/UI';
import { useSocket } from '../../context/SocketContext';
import { formatDistanceToNow } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import styles from './Chat.module.css';
import toast from 'react-hot-toast';

// ─── Translate via server proxy (menghindari CORS) ───────────────────────────
async function translateText(text, targetLang) {
  const { data } = await api.post('/translate', { text, targetLang });
  return data.translated || '';
}

// ─── Translate Input Bar ─────────────────────────────────────────────────────
function TranslateInputBar({ input, setInput }) {
  const [translating, setTranslating] = useState(false);
  const [translated, setTranslated] = useState('');
  const [targetLang, setTargetLang] = useState('');
  const [showPanel, setShowPanel] = useState(false);

  const LANGS = ['Indonesian','English','Japanese','Mandarin','Korean','French','German','Arabic','Spanish','Portuguese'];

  const closePanel = () => { setShowPanel(false); setTranslated(''); };

  const handleTranslate = async () => {
    if (!input.trim()) return toast.error('Write a message first!');
    if (!targetLang) return toast.error('Select a target language!');
    setTranslating(true);
    try {
      const result = await translateText(input, targetLang);
      setTranslated(result);
    } catch (e) {
      toast.error('Translation failed: ' + e.message);
    }
    setTranslating(false);
  };

  const useTranslation = () => {
    setInput(translated);
    setTranslated('');
    closePanel();
    toast.success('Text replaced with translation ✅');
  };

  return (
    <div className={styles.translateInputWrap}>
      {/* Backdrop — klik di luar untuk tutup */}
      {showPanel && (
        <div className={styles.translateBackdrop} onClick={closePanel} />
      )}

      {/* Toggle button */}
      <button
        className={`${styles.translateToggle} ${showPanel ? styles.translateToggleActive : ''}`}
        onClick={() => { setShowPanel(p => !p); setTranslated(''); }}
        title="Translate message"
      >
        🌐
      </button>

      {/* Panel — muncul ke atas dengan fixed positioning */}
      {showPanel && (
        <div className={styles.translatePanel}>
          <div className={styles.translatePanelHeader}>
            <p className={styles.translatePanelTitle}>🌐 Translate your message</p>
            <button className={styles.translatePanelClose} onClick={closePanel}>✕</button>
          </div>

          <div className={styles.translatePanelRow}>
            <select
              className={styles.translateSelect}
              value={targetLang}
              onChange={e => { setTargetLang(e.target.value); setTranslated(''); }}
            >
              <option value="">Select target language...</option>
              {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <button
              className={styles.translateRunBtn}
              onClick={handleTranslate}
              disabled={translating || !input.trim() || !targetLang}
            >
              {translating ? <span className={styles.miniSpinner} /> : '🌐 Translate'}
            </button>
          </div>

          {translated && (
            <div className={styles.translateResult}>
              <span className={styles.translateResultLabel}>Result ({targetLang}):</span>
              <p className={styles.translateResultText}>{translated}</p>
              <div className={styles.translateResultActions}>
                <button className={styles.translateUseBtn} onClick={useTranslation}>
                  ✅ Use this translation
                </button>
                <button className={styles.translateDiscardBtn} onClick={() => setTranslated('')}>
                  ✕ Discard
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Message Bubble with translate-on-tap ───────────────────────────────────
function MessageBubble({ msg, mine, showAvatar, partner, user }) {
  const [showMenu, setShowMenu] = useState(false);
  const [translation, setTranslation] = useState('');
  const [translatingMsg, setTranslatingMsg] = useState(false);
  const [targetLang, setTargetLang] = useState('Indonesia');
  const menuRef = useRef(null);

  const LANGS = ['Indonesian','English','Japanese','Mandarin','Korean','French','German','Arabic','Spanish'];

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    if (showMenu) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showMenu]);

  const handleTranslateMsg = async (lang) => {
    setTranslatingMsg(true);
    setTranslation('');
    try {
      const result = await translateText(msg.content, lang || targetLang);
      setTranslation(result);
    } catch (e) {
      toast.error('Translation failed');
    }
    setTranslatingMsg(false);
    setShowMenu(false);
  };

  const copyText = () => {
    navigator.clipboard.writeText(msg.content);
    toast.success('Copied!');
    setShowMenu(false);
  };

  return (
    <div className={`${styles.msgRow} ${mine ? styles.msgRowMine : ''}`}>
      {/* Avatar slot for partner messages */}
      {!mine && (
        <div style={{ width: 34, flexShrink: 0, alignSelf: 'flex-end' }}>
          {showAvatar && partner && (
            <Avatar src={partner.avatar} name={partner.name} size={30} />
          )}
        </div>
      )}

      <div className={styles.bubbleWrap} ref={menuRef}>
        {/* Bubble */}
        <div
          className={`${styles.bubble} ${mine ? styles.bubbleMine : styles.bubbleTheirs} ${msg.optimistic ? styles.bubbleOptimistic : ''}`}
          onClick={() => setShowMenu(p => !p)}
          title="Tap untuk opsi"
        >
          <p>{msg.content}</p>
          <span className={styles.msgTime}>
            {new Date(msg.createdAt).toLocaleTimeString('id', { hour: '2-digit', minute: '2-digit' })}
            {mine && <span style={{ marginLeft: 4 }}>{msg.optimistic ? '🕐' : '✓'}</span>}
          </span>
        </div>

        {/* Translation result */}
        {(translatingMsg || translation) && (
          <div className={`${styles.translationBox} ${mine ? styles.translationBoxMine : ''}`}>
            {translatingMsg ? (
              <div className={styles.translationLoading}>
                <span className={styles.miniSpinner} /> Translating...
              </div>
            ) : (
              <>
                <span className={styles.translationLabel}>🌐 {targetLang}</span>
                <p className={styles.translationText}>{translation}</p>
                <button className={styles.translationClose} onClick={() => setTranslation('')}>✕</button>
              </>
            )}
          </div>
        )}

        {/* Context menu */}
        {showMenu && (
          <div className={`${styles.msgMenu} ${mine ? styles.msgMenuMine : ''}`}>
            <p className={styles.msgMenuTitle}>Select action</p>

            {/* Quick translate buttons */}
            <div className={styles.msgMenuSection}>
              <p className={styles.msgMenuSectionLabel}>Translate to:</p>
              <div className={styles.quickLangRow}>
                {['Indonesian','English','Japanese','Korean','French'].map(l => (
                  <button
                    key={l}
                    className={`${styles.quickLangBtn} ${targetLang === l ? styles.quickLangBtnActive : ''}`}
                    onClick={() => { setTargetLang(l); handleTranslateMsg(l); }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <select
                className={styles.translateSelectSmall}
                value={targetLang}
                onChange={e => setTargetLang(e.target.value)}
              >
                {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <button
                className={styles.msgMenuBtn}
                onClick={() => handleTranslateMsg(targetLang)}
              >
                🌐 Translate ke {targetLang}
              </button>
            </div>

            <div className={styles.msgMenuDivider} />

            <button className={styles.msgMenuBtn} onClick={copyText}>
              📋 Copy text
            </button>
            <button className={styles.msgMenuClose} onClick={() => setShowMenu(false)}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Chat List ───────────────────────────────────────────────────────────────
export function ChatList() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    api.get('/messages/conversations')
      .then(({ data }) => setConversations(data.conversations || []))
      .catch(() => toast.error('Failed to load conversations'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.listHeader}>
        <h1 className={styles.title}>Messages</h1>
        <p className={styles.subtitle}>Chat with your learning partners</p>
      </div>

      {loading ? <Spinner /> : conversations.length === 0 ? (
        <EmptyState
          icon="💬"
          title="No conversations yet"
          subtitle="Find a partner and start chatting!"
          action={<Link to="/partners"><Button size="sm" variant="gradient">Find Partners</Button></Link>}
        />
      ) : (
        <div className={styles.convList}>
          {conversations.map(conv => (
            <Link key={conv.partner._id} to={`/chat/${conv.partner._id}`} className={styles.convItem}>
              <Avatar src={conv.partner.avatar} name={conv.partner.name} size={50} online={conv.partner.isOnline} />
              <div className={styles.convInfo}>
                <div className={styles.convTop}>
                  <span className={styles.convName}>{conv.partner.name}</span>
                  <span className={styles.convTime}>
                    {conv.lastMessage?.createdAt
                      ? formatDistanceToNow(new Date(conv.lastMessage.createdAt), { locale: idLocale, addSuffix: true })
                      : ''}
                  </span>
                </div>
                <div className={styles.convBottom}>
                  <span className={styles.convLast}>
                    {conv.lastMessage?.sender?._id === user?._id ? 'Kamu: ' : ''}
                    {(conv.lastMessage?.content || '').slice(0, 45)}
                    {(conv.lastMessage?.content || '').length > 45 ? '...' : ''}
                  </span>
                  {conv.unread > 0 && <span className={styles.unreadDot}>{conv.unread}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Chat Window ─────────────────────────────────────────────────────────────
export function ChatWindow() {
  const { partnerId } = useParams();
  const { user } = useAuthStore();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [partner, setPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(true);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    setLoadingMsgs(true);
    Promise.all([
      api.get(`/users/${partnerId}`),
      api.get(`/messages/${partnerId}`),
    ])
      .then(([partnerRes, msgRes]) => {
        setPartner(partnerRes.data.user);
        setMessages(msgRes.data.messages || []);
      })
      .catch(() => toast.error('Failed to load chat'))
      .finally(() => setLoadingMsgs(false));
  }, [partnerId]);

  useEffect(() => {
    if (!socket) return;
    const onReceive = (msg) => {
      const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
      if (senderId === partnerId) setMessages(prev => [...prev, msg]);
    };
    const onSent = (msg) => {
      setMessages(prev => [...prev.filter(m => typeof m._id !== 'number'), msg]);
    };
    const onTyping = ({ senderId }) => { if (senderId === partnerId) setTyping(true); };
    const onStopTyping = ({ senderId }) => { if (senderId === partnerId) setTyping(false); };
    const onError = ({ message: m }) => { toast.error(m); setSending(false); };

    socket.on('message:receive', onReceive);
    socket.on('message:sent', onSent);
    socket.on('message:typing', onTyping);
    socket.on('message:stop_typing', onStopTyping);
    socket.on('error', onError);
    return () => {
      socket.off('message:receive', onReceive);
      socket.off('message:sent', onSent);
      socket.off('message:typing', onTyping);
      socket.off('message:stop_typing', onStopTyping);
      socket.off('error', onError);
    };
  }, [socket, partnerId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (socket && user) {
      socket.emit('message:typing', { senderId: user._id, receiverId: partnerId });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        socket.emit('message:stop_typing', { senderId: user._id, receiverId: partnerId });
      }, 1500);
    }
  };

  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || sending) return;
    setInput('');
    setSending(true);
    if (socket) {
      const optimistic = {
        _id: Date.now(),
        sender: { _id: user._id, name: user.name, avatar: user.avatar },
        receiver: partnerId,
        content,
        createdAt: new Date().toISOString(),
        optimistic: true,
      };
      setMessages(prev => [...prev, optimistic]);
      socket.emit('message:send', { senderId: user._id, receiverId: partnerId, content });
      setSending(false);
    } else {
      try {
        const { data } = await api.post('/messages', { receiverId: partnerId, content });
        setMessages(prev => [...prev, data.message]);
      } catch { toast.error('Failed to send message'); }
      finally { setSending(false); }
    }
  }, [input, sending, socket, user, partnerId]);

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const isMine = (msg) => {
    const sid = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
    return sid === user?._id;
  };

  return (
    <div className={styles.chatPage}>
      {/* Header */}
      <div className={styles.chatHeader}>
        <button className={styles.backBtn} onClick={() => navigate('/chat')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        {partner && (
          <div className={styles.chatPartner}>
            <Avatar src={partner.avatar} name={partner.name} size={40} online={partner.isOnline} />
            <div>
              <p className={styles.chatPartnerName}>{partner.name}</p>
              <p className={styles.chatStatus}>
                {socket ? (partner.isOnline ? '🟢 Online' : '⚫ Offline') : '🔄 Connecting...'}
              </p>
            </div>
          </div>
        )}
        <div className={styles.chatActions}>
          <Link to={`/video/${partnerId}?type=audio`}>
            <button className={styles.actionBtn} title="Voice Call">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--violet)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07C9.44 17.29 7.76 15.19 6.12 12.5a19.79 19.79 0 0 1-3-8.63A2 2 0 0 1 5.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L9.91 9.91a16 16 0 0 0 6.29 6.29l1.27-1.35a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </button>
          </Link>
          <Link to={`/video/${partnerId}?type=video`}>
            <button className={styles.actionBtn} title="Video Call">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--violet)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7"/>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
              </svg>
            </button>
          </Link>
        </div>
      </div>

      {/* Translate hint banner */}
      <div className={styles.translateHint}>
        🌐 Tap any message to translate · Use the 🌐 button to translate before sending
      </div>

      {/* Messages */}
      <div className={styles.messages}>
        {loadingMsgs ? (
          <div style={{ margin: 'auto' }}><Spinner size={32} /></div>
        ) : messages.length === 0 ? (
          <div className={styles.emptyChat}>
            <div style={{ fontSize: 48 }}>👋</div>
            <p>Start your conversation with <strong>{partner?.name}</strong>!</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Tap messages to translate 🌐</p>
          </div>
        ) : null}

        {messages.map((msg, i) => {
          const mine = isMine(msg);
          const prevMine = i > 0 ? isMine(messages[i - 1]) : true;
          return (
            <MessageBubble
              key={msg._id}
              msg={msg}
              mine={mine}
              showAvatar={!mine && prevMine}
              partner={partner}
              user={user}
            />
          );
        })}

        {typing && (
          <div className={styles.msgRow}>
            <div style={{ width: 34 }}>
              <Avatar src={partner?.avatar} name={partner?.name || ''} size={30} />
            </div>
            <div className={`${styles.bubble} ${styles.bubbleTheirs} ${styles.typingBubble}`}>
              <span className={styles.dot} /><span className={styles.dot} /><span className={styles.dot} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className={styles.inputBar}>
        {!socket && <div className={styles.socketWarn}>🔄 Connecting to server...</div>}

        {/* Translate input panel */}
        <TranslateInputBar input={input} setInput={setInput} />

        <div className={styles.inputRow}>
          <textarea
            className={styles.msgInput}
            placeholder={socket ? 'Type a message...' : 'Connecting...'}
            value={input}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            rows={1}
            disabled={!socket && !user}
          />
          <button className={styles.sendBtn} onClick={sendMessage} disabled={!input.trim() || sending}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
