import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/layout/Navbar';
import BottomBar from './components/layout/BottomBar';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Dashboard from './pages/dashboard/Dashboard';
import Partners from './pages/partners/Partners';
import { ChatList, ChatWindow } from './pages/chat/Chat';
import Sessions from './pages/sessions/Sessions';
import Profile from './pages/profile/Profile';
import VideoCall from './pages/video/VideoCall';
import { Login, Register } from './pages/auth/Auth';

function AppLayout() {
  const { pathname } = useLocation();
  const isVideo = pathname.startsWith('/video');
  const isAuth = ['/login', '/register'].includes(pathname);

  return (
    <>
      {!isVideo && <Navbar />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/partners" element={<ProtectedRoute><Partners /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatList /></ProtectedRoute>} />
        <Route path="/chat/:partnerId" element={<ProtectedRoute><ChatWindow /></ProtectedRoute>} />
        <Route path="/sessions" element={<ProtectedRoute><Sessions /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/video/:sessionId" element={<ProtectedRoute><VideoCall /></ProtectedRoute>} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      {!isVideo && !isAuth && <BottomBar />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SocketProvider>
        <AppLayout />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '14px',
              borderRadius: '12px',
              border: '1.5px solid #E8DEFF',
              background: '#fff',
              color: '#160030',
              boxShadow: '0 4px 16px rgba(100,0,180,0.12)',
            },
            success: { iconTheme: { primary: '#9400D3', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </SocketProvider>
    </BrowserRouter>
  );
}
