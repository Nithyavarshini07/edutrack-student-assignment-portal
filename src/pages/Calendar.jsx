import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listAssignments } from '../api';
import { formatDate } from '../data';

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export default function Calendar({ user }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [allAssignments, setAllAssignments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    listAssignments()
      .then(setAllAssignments)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);
  const assignments = allAssignments.filter((assignment) => user.role === 'Faculty' || (
    (!assignment.target || !user.year || assignment.target === user.year || assignment.target === 'All years') &&
    (!assignment.targetDepartment || assignment.targetDepartment === 'All departments' || assignment.targetDepartment === user.department)
  ));
  const assignmentsByDay = useMemo(() => assignments.reduce((days, assignment) => {
    const deadline = new Date(assignment.deadline);
    if (!Number.isNaN(deadline.getTime())) {
      const key = dayKey(deadline);
      days[key] = [...(days[key] || []), assignment];
    }
    return days;
  }, {}), [assignments]);
  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(month);
  const upcoming = assignments.filter((assignment) => new Date(assignment.deadline) >= new Date())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 4);

  return (
    <>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="page-header"><div><span className="eyebrow">YOUR SCHEDULE</span><h1>Calendar</h1><p>Keep upcoming coursework deadlines in view.</p></div></div>
      <section className="panel calendar-panel">
        <div className="calendar-toolbar"><div><span className="eyebrow">DEADLINES</span><h2>{monthLabel}</h2></div><div className="calendar-controls"><button className="icon-button" aria-label="Previous month" onClick={() => setMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}><ChevronLeft size={18} /></button><button className="secondary-button calendar-today" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</button><button className="icon-button" aria-label="Next month" onClick={() => setMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}><ChevronRight size={18} /></button></div></div>
        <div className="calendar-grid" role="grid" aria-label={`${monthLabel} assignment calendar`}>
          {weekDays.map((day) => <div className="calendar-weekday" role="columnheader" key={day}>{day}</div>)}
          {calendarDays.map((date) => {
            const dayAssignments = assignmentsByDay[dayKey(date)] || [];
            const inMonth = date.getMonth() === month.getMonth();
            return <div className={`calendar-day${inMonth ? '' : ' outside-month'}${dayKey(date) === dayKey(new Date()) ? ' is-today' : ''}`} role="gridcell" key={dayKey(date)}>
              <span className="calendar-day-number">{date.getDate()}</span>
              <div className="calendar-events">{dayAssignments.slice(0, 2).map((assignment) => <Link key={assignment.id} title={assignment.title} to={user.role === 'Student' ? `/assignments/${assignment.id}/submit` : `/assignments/${assignment.id}/edit`} className="calendar-event">{assignment.title}</Link>)}{dayAssignments.length > 2 && <span className="calendar-more">+{dayAssignments.length - 2} more</span>}</div>
            </div>;
          })}
        </div>
      </section>
      <div className="section-heading"><div><h2>Next deadlines</h2><p>Your next assignment due dates</p></div><Link to="/assignments" className="text-link">View assignments <ChevronRight size={15} /></Link></div>
      {loading ? <div className="empty-state" role="status"><p>Loading deadlines…</p></div> : upcoming.length ? <div className="calendar-upcoming">{upcoming.map((assignment) => <Link className="panel calendar-upcoming-item" key={assignment.id} to={user.role === 'Student' ? `/assignments/${assignment.id}/submit` : `/assignments/${assignment.id}/edit`}><span><strong>{assignment.title}</strong><small>{assignment.subject}</small></span><time>{formatDate(assignment.deadline, { dateStyle: 'medium', timeStyle: 'short' })}</time></Link>)}</div> : <div className="empty-state"><h3>No upcoming deadlines</h3><p>New assignment deadlines will appear here.</p></div>}
    </>
  );
}
