import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Avatar, Card, Badge, StarRating, Button, LevelBadge, Spinner, EmptyState } from '../../components/ui/UI';
import styles from './Partners.module.css';
import toast from 'react-hot-toast';

const LANGUAGES = ['Indonesian','English','Japanese','Mandarin','Korean','French','German','Arabic','Spanish','Portuguese'];
const LEVELS = ['beginner','intermediate','advanced'];

export default function Partners() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ language: '', level: '' });
  const [requesting, setRequesting] = useState({});

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filters.language) params.append('language', filters.language);
      if (filters.level) params.append('level', filters.level);
      const { data } = await api.get(`/users?${params}`);
      setUsers(data.users || []);
    } catch {
      toast.error('Failed to load partners');
    }
    setLoading(false);
  }, [search, filters]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 400);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const sendRequest = async (receiverId) => {
    setRequesting(p => ({ ...p, [receiverId]: true }));
    try {
      await api.post('/matches/request', { receiverId, message: 'Hi! Let us learn languages together 🌍' });
      toast.success('Request sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    }
    setRequesting(p => ({ ...p, [receiverId]: false }));
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Find Partners</h1>
        <p className={styles.subtitle}>Find language learning friends from around the world</p>
      </div>

      {/* Search */}
      <div className={styles.searchWrap}>
        <div className={styles.searchBox}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            className={styles.searchInput}
            placeholder="Search partner name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ border:'none', background:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:18, lineHeight:1 }}>×</button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <select className={styles.select} value={filters.language} onChange={e => setFilters(f => ({ ...f, language: e.target.value }))}>
          <option value="">All Languages</option>
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className={styles.select} value={filters.level} onChange={e => setFilters(f => ({ ...f, level: e.target.value }))}>
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {loading ? (
        <Spinner size={40} />
      ) : users.length === 0 ? (
        <EmptyState icon="🔍" title="No partners found" subtitle="Try changing your filters or search keywords" />
      ) : (
        <div className={styles.grid}>
          {users.map(u => (
            <Card key={u._id} className={styles.card}>
              {/* Top: avatar + info (clickable to profile) */}
              <Link to={`/partners/${u._id}`} className={styles.cardTop}>
                <div className={styles.onlineLabel}>
                  {u.isOnline
                    ? <Badge variant="success">🟢 Online</Badge>
                    : <Badge variant="default">⚫ Offline</Badge>}
                </div>
                <Avatar src={u.avatar} name={u.name} size={58} online={u.isOnline} />
                <h3 className={styles.name}>{u.name}</h3>
                {u.country && <p className={styles.country}>📍 {u.country}</p>}
                <div className={styles.langs}>
                  <div className={styles.langRow}>
                    <span className={styles.langType}>Native</span>
                    <Badge variant="lavender">{u.nativeLanguage || '—'}</Badge>
                  </div>
                  <div className={styles.langRow}>
                    <span className={styles.langType}>Learning</span>
                    <div className={styles.langTags}>
                      {(u.learningLanguages || []).slice(0, 2).map(l => (
                        <Badge key={l} variant="mauve">{l}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className={styles.meta}>
                  <LevelBadge level={u.level} />
                  <StarRating rating={u.rating} />
                </div>
                {u.bio && (
                  <p className={styles.bio}>
                    {u.bio.slice(0, 80)}{u.bio.length > 80 ? '…' : ''}
                  </p>
                )}
              </Link>

              {/* Actions */}
              <div className={styles.cardActions}>
                <Button
                  variant="outline" size="sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate(`/chat/${u._id}`)}
                >
                  💬 Chat
                </Button>
                <Button
                  variant="ghost" size="sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate(`/video/${u._id}?type=audio`)}
                >
                  📞 Call
                </Button>
                <Button
                  variant="gradient" size="sm"
                  style={{ flex: 1 }}
                  loading={requesting[u._id]}
                  onClick={() => sendRequest(u._id)}
                >
                  Invite Learning
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
