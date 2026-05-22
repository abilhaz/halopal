import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import useAuthStore from '../store/authStore';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuthStore();
  // Use state instead of ref so consumers re-render when socket connects
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [incomingCall, setIncomingCall] = useState(null);

  useEffect(() => {
    if (!user) return;

    const s = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    s.on('connect', () => {
      console.log('🔌 Socket connected:', s.id);
      s.emit('user:online', user._id);
      setSocket(s); // set AFTER connect so it's ready
    });

    s.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message);
    });

    s.on('users:online', (users) => setOnlineUsers(users));

    s.on('call:offer', ({ offer, from }) => {
      setIncomingCall({ offer, from });
    });

    s.on('disconnect', () => {
      console.log('Socket disconnected');
      setSocket(null);
    });

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, incomingCall, setIncomingCall }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
