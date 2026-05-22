import { Link, useLocation } from 'react-router-dom';
import styles from './BottomBar.module.css';

const navItems = [
  { path: '/dashboard', label: 'Home', icon: HomeIcon },
  { path: '/partners', label: 'Partners', icon: PeopleIcon },
  { path: '/chat', label: 'Chat', icon: ChatIcon, badge: true },
  { path: '/sessions', label: 'Sessions', icon: CalendarIcon },
  { path: '/profile', label: 'Profile', icon: ProfileIcon },
];

export default function BottomBar({ unreadCount = 0 }) {
  const { pathname } = useLocation();
  const isAuth = ['/login', '/register'].includes(pathname);
  if (isAuth) return null;

  return (
    <nav className={styles.bar}>
      {navItems.map(({ path, label, icon: Icon, badge }) => {
        const active = pathname === path || pathname.startsWith(path + '/');
        return (
          <Link key={path} to={path} className={`${styles.item} ${active ? styles.active : ''}`}>
            <div className={styles.iconWrap}>
              <Icon size={22} active={active} />
              {badge && unreadCount > 0 && (
                <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
              {active && <div className={styles.activePill} />}
            </div>
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// SVG Icons
function HomeIcon({ size, active }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--violet)' : 'var(--text-muted)'} strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}
function PeopleIcon({ size, active }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--violet)' : 'var(--text-muted)'} strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
      <circle cx="9" cy="7" r="4" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function ChatIcon({ size, active }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--violet)' : 'var(--text-muted)'} strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
    </svg>
  );
}
function CalendarIcon({ size, active }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--violet)' : 'var(--text-muted)'} strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
      <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
function ProfileIcon({ size, active }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--violet)' : 'var(--text-muted)'} strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
      <circle cx="12" cy="7" r="4" fill={active ? 'rgba(148,0,211,0.12)' : 'none'} />
    </svg>
  );
}
