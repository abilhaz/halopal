import { Link, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { Avatar } from '../ui/UI';
import styles from './Navbar.module.css';

const Navbar = () => {
  const { user } = useAuthStore();
  const location = useLocation();
  const isAuth = ['/login', '/register'].includes(location.pathname);
  if (isAuth) return null;

  return (
    <header className={styles.navbar}>
      <Link to="/dashboard" className={styles.logo}>
        <div className={styles.logoIcon}>👋</div>
        <span>HaloPal</span>
      </Link>

      <div className={styles.right}>
        <Link to="/profile" className={styles.userInfo}>
          <div className={styles.userMeta}>
            <span className={styles.userName}>{user?.name?.split(' ')[0]}</span>
            <span className={styles.userXp}>⚡ {user?.xp || 0} XP</span>
          </div>
          <Avatar src={user?.avatar} name={user?.name || ''} size={38} />
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
