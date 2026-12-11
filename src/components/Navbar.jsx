import { Bell, ChevronDown, LogOut, Menu, Search, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getInitials } from '../data';

export default function Navbar({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const pageName = {
    '/student': 'Dashboard', '/faculty': 'Dashboard', '/assignments': 'Assignments',
    '/submissions': user.role === 'Faculty' ? 'Student submissions' : 'My submissions',
    '/grades': 'Grades & feedback', '/profile': 'My profile', '/settings': 'Settings', '/calendar': 'Calendar', '/announcements': 'Announcements',
  }[location.pathname] || (location.pathname.includes('/submit') ? 'Assignment details' : location.pathname.includes('/edit') || location.pathname.includes('/new') ? 'Create assignment' : 'Workspace');
  useEffect(() => {
    setSidebarOpen(false);
    document.body.classList.remove('mobile-nav-open');
  }, [location.pathname]);
  const toggleSidebar = () => {
    const nextOpen = !sidebarOpen;
    setSidebarOpen(nextOpen);
    document.body.classList.toggle('mobile-nav-open', nextOpen);
  };
  const closeSidebar = () => {
    setSidebarOpen(false);
    document.body.classList.remove('mobile-nav-open');
  };
  return (
    <>
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={closeSidebar} />}
      <header className="topbar">
        <button className="icon-button mobile-menu-button" onClick={toggleSidebar} aria-label="Toggle navigation"><Menu size={20} /></button>
        <div className="breadcrumb"><span>{user.role} portal</span><span className="crumb-slash">/</span><strong>{pageName}</strong></div>
        <div className="topbar-actions">
          <label className="top-search"><Search size={16} /><input placeholder="Search assignments..." aria-label="Search assignments" onKeyDown={(event) => {
            if (event.key === 'Enter' && event.currentTarget.value.trim()) navigate(`/assignments?search=${encodeURIComponent(event.currentTarget.value.trim())}`);
          }} /></label>
          <Link className="icon-button notification-button" to="/announcements" aria-label="View announcements"><Bell size={18} /></Link>
          <div className="user-menu-wrap">
            <button className="user-menu" onClick={() => setMenuOpen((open) => !open)}>
              <span className="avatar">{getInitials(user.name)}</span><span className="user-menu-name"><strong>{user.name}</strong><small>{user.role}</small></span><ChevronDown size={15} />
            </button>
            {menuOpen && <div className="user-dropdown"><Link to="/profile" onClick={() => setMenuOpen(false)}><UserRound size={16} />My profile</Link><button onClick={onLogout}><LogOut size={16} />Sign out</button></div>}
          </div>
        </div>
      </header>
    </>
  );
}
