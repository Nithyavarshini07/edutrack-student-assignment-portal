import { NavLink } from 'react-router-dom';
import { Award, BookOpenCheck, CalendarDays, ChevronLeft, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Megaphone, PlusCircle, Settings, UserRound } from 'lucide-react';

export default function Sidebar({ role, onLogout, collapsed, onToggle }) {
  const isFaculty = role === 'Faculty';
  const links = isFaculty
    ? [
      { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/assignments', label: 'Assignments', icon: ClipboardList },
      { to: '/assignments/new', label: 'Create assignment', icon: PlusCircle },
      { to: '/submissions', label: 'Submissions', icon: BookOpenCheck },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/profile', label: 'My profile', icon: UserRound },
      { to: '/settings', label: 'Settings', icon: Settings },
    ]
    : [
      { to: '/student', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/assignments', label: 'Assignments', icon: ClipboardList },
      { to: '/submissions', label: 'My submissions', icon: BookOpenCheck },
      { to: '/grades', label: 'Grades & feedback', icon: Award },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/profile', label: 'My profile', icon: UserRound },
      { to: '/settings', label: 'Settings', icon: Settings },
    ];

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <NavLink to={isFaculty ? '/faculty' : '/student'} className="brand">
        <span className="brand-mark"><GraduationCap size={23} /></span>
        <span className="brand-copy"><strong>EduTrack</strong><small>ASSIGNMENT PORTAL</small></span>
      </NavLink>
      <button className="sidebar-collapse" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><ChevronLeft size={17} /></button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="side-nav">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/faculty' || to === '/student'} title={collapsed ? label : undefined} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <div className="tip-icon"><GraduationCap size={18} /></div>
          <strong>Make progress every day</strong>
          <p>Small steps lead to great results.</p>
        </div>
        <button className="sidebar-logout" onClick={onLogout} title={collapsed ? 'Sign out' : undefined}><LogOut size={17} /><span>Sign out</span></button>
        <div className="sidebar-footer"><span className="online-dot" /> <span>Your workspace is ready</span></div>
      </div>
    </aside>
  );
}
