import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import useAuthStore from '../../store/authStore';
import { Avatar, Card, Badge, Button, Spinner, EmptyState } from '../../components/ui/UI';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import toast from 'react-hot-toast';
import styles from './Sessions.module.css';

const STATUS_MAP = {
  pending:   { label: 'Scheduled', variant: 'lavender' },
  active:    { label: 'In Progress', variant: 'success' },
  completed: { label: 'Completed', variant: 'mauve' },
  cancelled: { label: 'Cancelled', variant: 'error' },
};

export default function Sessions() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [showModal, setShowModal] = useState(false);
  const [partners, setPartners] = useState([]);
  const [form, setForm] = useState({ partnerId: '', scheduledAt: '', duration: 30, languages: [] });
  const [submitting, setSubmitting] = useState(false);
  const [ratingModal, setRatingModal] = useState(null);
  const [rating, setRating] = useState({ score: 5, comment: '' });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [sessRes, matchRes] = await Promise.all([
          api.get('/sessions'),
          api.get('/matches?status=accepted'),
        ]);
        setSessions(sessRes.data.sessions);
        const matched = (matchRes.data.matches || [])
          .filter(m => m.status === 'accepted')
          .map(m => m.requester._id === user?._id ? m.receiver : m.requester);
        setPartners(matched);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const filtered = sessions.filter(s => {
    if (tab === 'upcoming') return ['pending', 'active'].includes(s.status);
    if (tab === 'done') return s.status === 'completed';
    return s.status === 'cancelled';
  });

  const createSession = async () => {
    if (!form.partnerId || !form.scheduledAt) return toast.error('Please fill all fields!');
    setSubmitting(true);
    try {
      const { data } = await api.post('/sessions', form);
      setSessions(s => [data.session, ...s]);
      setShowModal(false);
      toast.success('Session scheduled! 📅');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create session');
    }
    setSubmitting(false);
  };

  const cancelSession = async (id) => {
    try {
      await api.put(`/sessions/${id}`, { status: 'cancelled' });
      setSessions(s => s.map(x => x._id === id ? { ...x, status: 'cancelled' } : x));
      toast.success('Session cancelled');
    } catch { toast.error('Failed to cancel'); }
  };

  const submitRating = async () => {
    if (!ratingModal) return;
    try {
      await api.post(`/sessions/${ratingModal._id}/rate`, rating);
      toast.success('Rating terkirim! ⭐');
      setRatingModal(null);
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal memberi rating'); }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Learning Sessions</h1>
          <p className={styles.subtitle}>Manage your session schedule with partners</p>
        </div>
        <Button variant="gradient" size="sm" onClick={() => setShowModal(true)}>+ Schedule</Button>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {[['upcoming','Upcoming'],['done','Completed'],['cancelled','Cancelled']].map(([k,l]) => (
          <button key={k} className={`${styles.tab} ${tab === k ? styles.tabActive : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {loading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState icon="📅" title="No sessions" subtitle={tab === 'upcoming' ? 'Schedule your first learning session!' : 'No session history yet'}
          action={tab === 'upcoming' && <Button size="sm" onClick={() => setShowModal(true)}>Create Session</Button>} />
      ) : (
        <div className={styles.list}>
          {filtered.map(s => {
            const partner = s.participants?.find(p => p._id !== user?._id);
            const { label, variant } = STATUS_MAP[s.status] || {};
            const isPast = s.status === 'completed';
            const alreadyRated = s.ratings?.some(r => r.userId === user?._id);
            return (
              <Card key={s._id} className={styles.card}>
                <div className={styles.cardTop}>
                  {partner && <Avatar src={partner.avatar} name={partner.name} size={48} />}
                  <div className={styles.info}>
                    <div className={styles.nameRow}>
                      <span className={styles.partnerName}>{partner?.name || 'Partner'}</span>
                      <Badge variant={variant}>{label}</Badge>
                    </div>
                    <p className={styles.dateTime}>
                      📅 {format(new Date(s.scheduledAt), 'EEEE, dd MMMM yyyy', { locale: idLocale })}
                    </p>
                    <p className={styles.time}>
                      🕐 {format(new Date(s.scheduledAt), 'HH:mm')} · ⏱ {s.duration} minutes
                    </p>
                    {s.languages?.length > 0 && (
                      <p className={styles.langs}>🌐 {s.languages.join(' ↔ ')}</p>
                    )}
                  </div>
                </div>
                <div className={styles.cardActions}>
                  {s.status === 'pending' && (
                    <>
                      <Link to={`/video/${s._id}?type=audio`}>
                        <Button variant="outline" size="sm">📞 Voice</Button>
                      </Link>
                      <Link to={`/video/${s._id}?type=video`} style={{ flex: 1 }}>
                        <Button variant="gradient" size="sm" style={{ width: '100%' }}>🎥 Video Call</Button>
                      </Link>
                      <Button variant="ghost" size="sm" onClick={() => cancelSession(s._id)}>Batal</Button>
                    </>
                  )}
                  {s.status === 'active' && (
                    <>
                      <Link to={`/video/${s._id}?type=audio`}>
                        <Button variant="outline" size="sm">📞 Voice</Button>
                      </Link>
                      <Link to={`/video/${s._id}?type=video`} style={{ flex: 1 }}>
                        <Button variant="gradient" size="sm" style={{ width: '100%' }}>🎥 Join Video</Button>
                      </Link>
                    </>
                  )}
                  {isPast && !alreadyRated && (
                    <Button variant="outline" size="sm" onClick={() => setRatingModal(s)}>⭐ Rate Session</Button>
                  )}
                  {isPast && alreadyRated && (
                    <span className={styles.ratedLabel}>✅ Already rated</span>
                  )}
                  <Link to={`/chat/${partner?._id}`}>
                    <Button variant="ghost" size="sm">💬 Chat</Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Session Modal */}
      {showModal && (
        <div className={styles.overlay} onClick={() => setShowModal(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Schedule Session</h2>
              <button className={styles.closeBtn} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <label className={styles.label}>Partner</label>
              <select className={styles.input} value={form.partnerId} onChange={e => setForm(f => ({ ...f, partnerId: e.target.value }))}>
                <option value="">Select partner...</option>
                {partners.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>

              <label className={styles.label}>Session Time</label>
              <input type="datetime-local" className={styles.input}
                value={form.scheduledAt}
                onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))}
              />

              <label className={styles.label}>Duration (minutes)</label>
              <select className={styles.input} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}>
                {[15, 30, 45, 60, 90].map(d => <option key={d} value={d}>{d} minutes</option>)}
              </select>

              <Button variant="gradient" size="lg" loading={submitting} onClick={createSession} style={{ width: '100%', marginTop: 8 }}>
                Schedule Session 📅
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {ratingModal && (
        <div className={styles.overlay} onClick={() => setRatingModal(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Rate Session</h2>
              <button className={styles.closeBtn} onClick={() => setRatingModal(null)}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.label}>Rating (1–5)</p>
              <div className={styles.stars}>
                {[1,2,3,4,5].map(n => (
                  <button key={n} className={`${styles.star} ${rating.score >= n ? styles.starActive : ''}`}
                    onClick={() => setRating(r => ({ ...r, score: n }))}>★</button>
                ))}
              </div>
              <label className={styles.label}>Comment (optional)</label>
              <textarea className={styles.input} rows={3} placeholder="How was this session?"
                value={rating.comment} onChange={e => setRating(r => ({ ...r, comment: e.target.value }))} />
              <Button variant="gradient" size="lg" onClick={submitRating} style={{ width: '100%', marginTop: 8 }}>
                Submit Rating ⭐
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
