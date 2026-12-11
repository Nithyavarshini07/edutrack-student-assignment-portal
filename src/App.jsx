import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import Assignments from './pages/Assignments';
import CreateAssignment from './pages/CreateAssignment';
import SubmitAssignment from './pages/SubmitAssignment';
import MySubmissions from './pages/MySubmissions';
import GradesFeedback from './pages/GradesFeedback';
import Profile from './pages/Profile';
import Calendar from './pages/Calendar';
import Announcements from './pages/Announcements';
import { fetchCurrentUser, getAccessToken, saveSession } from './api';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    if (!getAccessToken()) {
      setReady(true);
      return () => { active = false; };
    }
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (error.status === 401 || error.status === 404) saveSession(null);
        if (active) setAuthError(error.message);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => { active = false; };
  }, []);

  const handleLogin = (session, remember = true) => {
    saveSession(session, remember);
    setUser(session.user);
    setAuthError('');
    navigate(session.user.role === 'Faculty' ? '/faculty' : '/student', { replace: true });
  };

  const handleLogout = () => {
    saveSession(null);
    setUser(null);
    navigate('/login', { replace: true });
  };

  if (!ready) return <div className="auth-page"><main className="auth-main"><p role="status">Connecting to EduTrack...</p></main></div>;

  const isAuthPage = ['/login', '/register'].includes(location.pathname);
  const protectedPage = (element, role) => {
    if (!user) return <Navigate to="/login" replace />;
    if (role && user.role !== role) return <Navigate to={user.role === 'Faculty' ? '/faculty' : '/student'} replace />;
    return element;
  };

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'Faculty' ? '/faculty' : '/student'} replace /> : <Login onLogin={handleLogin} initialError={authError} />} />
      <Route path="/register" element={user ? <Navigate to={user.role === 'Faculty' ? '/faculty' : '/student'} replace /> : <Register onRegister={handleLogin} />} />
      <Route path="*" element={
        user ? (
          <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
            <Sidebar role={user.role} onLogout={handleLogout} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((value) => !value)} />
            <div className="main-column">
              <Navbar user={user} onLogout={handleLogout} />
              <main className="page-content">
                <Routes>
                  <Route path="/" element={<Navigate to={user.role === 'Faculty' ? '/faculty' : '/student'} replace />} />
                  <Route path="/student" element={protectedPage(<StudentDashboard user={user} />, 'Student')} />
                  <Route path="/faculty" element={protectedPage(<FacultyDashboard user={user} />, 'Faculty')} />
                  <Route path="/assignments" element={protectedPage(<Assignments user={user} />)} />
                  <Route path="/assignments/new" element={protectedPage(<CreateAssignment user={user} />, 'Faculty')} />
                  <Route path="/assignments/:id/edit" element={protectedPage(<CreateAssignment user={user} />, 'Faculty')} />
                  <Route path="/assignments/:id/submit" element={protectedPage(<SubmitAssignment user={user} />, 'Student')} />
                  <Route path="/submissions" element={protectedPage(<MySubmissions user={user} />)} />
                  <Route path="/grades" element={protectedPage(<GradesFeedback user={user} />, 'Student')} />
                  <Route path="/profile" element={protectedPage(<Profile user={user} onUpdate={setUser} />)} />
                  <Route path="/settings" element={protectedPage(<Profile user={user} onUpdate={setUser} />)} />
                  <Route path="/calendar" element={protectedPage(<Calendar user={user} />)} />
                  <Route path="/announcements" element={protectedPage(<Announcements user={user} />)} />
                  <Route path="*" element={<Navigate to={isAuthPage ? '/login' : '/'} replace />} />
                </Routes>
                <Footer />
              </main>
            </div>
          </div>
        ) : <Navigate to="/login" replace />
      } />
    </Routes>
  );
}
