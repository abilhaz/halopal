import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../utils/api';
import { Avatar, Card, Badge, StarRating, Spinner, EmptyState, Button } from '../../components/ui/UI';
import styles from './Dashboard.module.css';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sessRes, recRes] = await Promise.all([
          api.get('/sessions'),
          api.get('/matches/recommendations'),
        ]);
        setSessions(sessRes.data.sessions.filter(s => s.status === 'pending').slice(0, 3));
        setRecommendations(recRes.data.users.slice(0, 4));
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const xpToNext = 2000;
  const xpPct = Math.min(100, ((user?.xp || 0) / xpToNext) * 100);

  if (loading) return <div className={styles.page}><Spinner size={40} /></div>;

  return (
    <div className={styles.page}>
      {/* Hero greeting */}
      <div className={`${styles.hero} animate-fadeUp`}>
        <div className={styles.heroContent}>
          <p className={styles.heroGreeting}>Halo, {user?.name?.split(' ')[0]} 👋</p>
          <h1 className={styles.heroTitle}>
            Ready to learn<br />
            <span className="gradient-text">bahasa baru days ini?</span>
          </h1>
          <div className={styles.streakBadge}>
            🔥 Streak {user?.streak || 0} days
          </div>
        </div>
        <div className={styles.heroGlobe + ' animate-float'}>🌍</div>
      </div>

      {/* XP Progress */}
      <div className={`${styles.xpCard} animate-fadeUp delay-1`}>
        <div className={styles.xpLeft}>
          <span className={styles.xpLabel}>Level {Math.floor((user?.xp || 0) / 500) + 1}</span>
          <span className={styles.xpValue}>⚡ {user?.xp || 0} XP</span>
        </div>
        <div className={styles.xpBar}>
          <div className={styles.xpFill} style={{ width: `${xpPct}%` }} />
        </div>
        <span className={styles.xpNext}>{xpToNext - (user?.xp || 0)} XP lagi</span>
      </div>

      {/* Stats */}
      <div className={`${styles.statsGrid} animate-fadeUp delay-2`}>
        {[
          { label: 'Total Sessions', value: user?.totalSessions || 0, icon: '🎙️', color: '#9400D3' },
          { label: 'Your Rating', value: Number(user?.rating || 0).toFixed(1), icon: '⭐', color: '#ED80E9' },
          { label: 'Streak', value: `${user?.streak || 0}`, icon: '🔥', color: '#D8BFD8' },
          { label: 'XP Total', value: user?.xp || 0, icon: '⚡', color: '#D3D3FF' },
        ].map(s => (
          <div key={s.label} className={styles.statCard} style={{ '--accent': s.color }}>
            <div className={styles.statIcon}>{s.icon}</div>
            <div className={styles.statValue}>{s.value}</div>
            <div className={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Upcoming sessions */}
      <section className={`animate-fadeUp delay-3`}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Upcoming Sessions</h2>
          <Link to="/sessions" className={styles.seeAll}>View all →</Link>
        </div>
        {sessions.length === 0 ? (
          <EmptyState icon="📅" title="No sessions yet" subtitle="Schedule a learning session with your partner" action={<Button as={Link} to="/sessions" variant="outline" size="sm">Create Session</Button>} />
        ) : (
          <div className={styles.sessionList}>
            {sessions.map(s => {
              const partner = s.participants.find(p => p._id !== user?._id);
              return (
                <Card key={s._id} className={styles.sessionCard}>
                  <Avatar src={partner?.avatar} name={partner?.name || ''} size={42} />
                  <div className={styles.sessionInfo}>
                    <p className={styles.sessionName}>{partner?.name}</p>
                    <p className={styles.sessionTime}>
                      📅 {format(new Date(s.scheduledAt), 'dd MMM, HH:mm', { locale: id })} · {s.duration} min
                    </p>
                  </div>
                  <Link to={`/video/${s._id}`}>
                    <Button size="sm" variant="gradient">Join</Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended partners */}
      <section className={`animate-fadeUp delay-4`}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recommended Partners</h2>
          <Link to="/partners" className={styles.seeAll}>Find more →</Link>
        </div>
        {recommendations.length === 0 ? (
          <EmptyState icon="🤝" title="Find partners" subtitle="Start finding language learning partners" action={<Button as={Link} to="/partners" size="sm">Explore</Button>} />
        ) : (
          <div className={styles.partnerGrid}>
            {recommendations.map(partner => (
              <Link key={partner._id} to={`/partners/${partner._id}`}>
                <Card className={styles.partnerCard}>
                  <div className={styles.partnerOnline}>{partner.isOnline && <span className={styles.onlineDot} />}</div>
                  <Avatar src={partner.avatar} name={partner.name} size={52} online={partner.isOnline} />
                  <p className={styles.partnerName}>{partner.name}</p>
                  <p className={styles.partnerLang}>{partner.nativeLanguage} → {partner.learningLanguages?.[0]}</p>
                  <StarRating rating={partner.rating} size={12} />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
