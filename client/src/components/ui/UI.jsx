import styles from './UI.module.css';

// Button
export const Button = ({ children, variant = 'primary', size = 'md', loading, className = '', ...props }) => {
  const cls = [styles.btn, styles[`btn_${variant}`], styles[`btn_${size}`], className].join(' ');
  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading ? <span className={styles.spinner} /> : children}
    </button>
  );
};

// Avatar
export const Avatar = ({ src, name = '', size = 40, online, className = '' }) => {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['#9400D3','#7B00B5','#6B00A0','#5C0088','#ED80E9'];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`${styles.avatar} ${className}`} style={{ width: size, height: size, minWidth: size }}>
      {src
        ? <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
        : <div className={styles.avatarInitials} style={{ background: color, fontSize: size * 0.35 }}>{initials}</div>
      }
      {online !== undefined && <span className={`${styles.onlineDot} ${online ? styles.online : styles.offline}`} />}
    </div>
  );
};

// Badge
export const Badge = ({ children, variant = 'default', className = '' }) => (
  <span className={`${styles.badge} ${styles[`badge_${variant}`]} ${className}`}>{children}</span>
);

// Card
export const Card = ({ children, className = '', onClick, ...props }) => (
  <div className={`${styles.card} ${onClick ? styles.cardClickable : ''} ${className}`} onClick={onClick} {...props}>
    {children}
  </div>
);

// Level badge
const levelMap = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const LevelBadge = ({ level }) => (
  <Badge variant={level === 'beginner' ? 'mauve' : level === 'intermediate' ? 'lavender' : 'violet'}>
    {levelMap[level] || level}
  </Badge>
);

// Rating stars
export const StarRating = ({ rating = 0, max = 5, size = 14 }) => (
  <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
    {Array.from({ length: max }).map((_, i) => (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i < Math.round(rating) ? '#9400D3' : '#E8DEFF'}>
        <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
      </svg>
    ))}
    <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>{Number(rating).toFixed(1)}</span>
  </div>
);

// Spinner
export const Spinner = ({ size = 32 }) => (
  <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
    <div style={{
      width: size, height: size, border: `3px solid var(--lavender)`,
      borderTopColor: 'var(--violet)', borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  </div>
);

// Empty state
export const EmptyState = ({ icon, title, subtitle, action }) => (
  <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
    <div style={{ fontSize: 56, marginBottom: 16 }}>{icon}</div>
    <h3 style={{ fontFamily: 'Syne, sans-serif', color: 'var(--text-primary)', marginBottom: 8 }}>{title}</h3>
    {subtitle && <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>{subtitle}</p>}
    {action}
  </div>
);
