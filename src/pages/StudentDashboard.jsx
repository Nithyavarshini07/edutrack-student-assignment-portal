import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Award, BookOpenCheck, CalendarClock, ClipboardList, FilePlus2, ListChecks, Upload } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import AssignmentCard from '../components/AssignmentCard';
import StatCard from '../components/StatCard';
import { listAssignments, listSubmissions } from '../api';
import { formatDate, getSubmissionStatus } from '../data';

export default function StudentDashboard({ user }) {
  const location = useLocation();
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([listAssignments(), listSubmissions()])
      .then(([nextAssignments, nextSubmissions]) => {
        setAssignments(nextAssignments);
        setSubmissions(nextSubmissions);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [location.key]);
  const applicable = assignments.filter((item) => !item.target || !user.year || item.target === user.year || item.target === 'All years');
  const upcoming = useMemo(() => applicable.filter((a) => new Date(a.deadline) >= new Date()).sort((a, b) => new Date(a.deadline) - new Date(b.deadline)), [applicable]);
  const counts = applicable.reduce((result, assignment) => {
    const status = getSubmissionStatus(assignment, submissions.find((item) => item.assignmentId === assignment.id));
    if (status === 'Evaluated') {
      result.evaluated += 1;
      result.submitted += 1;
    } else result[status.toLowerCase()] += 1;
    return result;
  }, { pending: 0, submitted: 0, evaluated: 0, overdue: 0 });
  const progress = applicable.length ? Math.min(100, Math.round((counts.submitted / applicable.length) * 100)) : 0;
  const recent = [...submissions].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).slice(0, 3);
  if (loading) return <div className="empty-state" role="status"><p>Loading your coursework…</p></div>;
  return (
    <>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="page-header"><div><span className="eyebrow">STUDENT WORKSPACE</span><h1>Good to see you, {user.name.split(' ')[0]} <span aria-hidden="true">✦</span></h1><p>Here’s what’s happening with your coursework today.</p></div><Link to="/assignments" className="primary-button"><ClipboardList size={15} /> Browse assignments</Link></div>
      <div className="stats-grid">
        <StatCard label="Total assignments" value={applicable.length} note="Across all your subjects" icon={ClipboardList} tone="blue" />
        <StatCard label="Pending" value={counts.pending} note="Ready when you are" icon={CalendarClock} tone="orange" />
        <StatCard label="Submitted" value={counts.submitted} note="Work turned in" icon={BookOpenCheck} tone="green" />
        <StatCard label="Overdue" value={counts.overdue} note="Check these assignments" icon={Award} tone="purple" />
      </div>
      <section className="panel progress-panel">
        <div><span className="eyebrow">YOUR PROGRESS</span><h2>Assignment completion</h2><p>{counts.submitted} of {applicable.length} assignments submitted</p></div>
        <div className="progress-track" role="progressbar" aria-label="Assignment completion" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${progress}%` }} /></div>
        <strong className="progress-value">{progress}%</strong>
      </section>
      <div className="section-heading"><div><h2>Coming up next</h2><p>Stay ahead of your deadlines</p></div><Link to="/assignments" className="text-link">All assignments <ArrowRight size={14} /></Link></div>
      {upcoming.length ? <div className="assignment-grid">{upcoming.slice(0, 3).map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} status={getSubmissionStatus(assignment, submissions.find((s) => s.assignmentId === assignment.id))} />)}</div> : <div className="empty-state"><CalendarClock size={23} /><h3>You’re all caught up</h3><p>New assignment deadlines will show up here.</p></div>}
      <div className="section-heading"><div><h2>Your workspace</h2><p>Quick links and recent activity</p></div></div>
      <div className="dashboard-two-col">
        <section className="panel"><div className="section-heading panel-section-heading"><div><h2>Recent submissions</h2><p>Your latest assignment activity</p></div><Link to="/submissions" className="text-link">View all <ArrowRight size={14} /></Link></div>
          {recent.length ? <div className="activity-list">{recent.map((submission) => {
            const assignment = assignments.find((item) => item.id === submission.assignmentId);
            return <div className="activity-item" key={submission.id}><span className="activity-icon"><Upload size={15} /></span><div className="activity-body"><strong>{assignment?.title || 'Assignment submission'}</strong><p>Submitted on {formatDate(submission.submittedAt, { dateStyle: 'medium' })}</p></div><span className="status-badge status-submitted">Submitted</span></div>;
          })}</div> : <div className="empty-state compact-empty"><ListChecks size={21} /><h3>No submissions yet</h3><p>Your submitted work will appear here.</p></div>}
        </section>
        <section className="panel"><div className="section-heading panel-section-heading"><div><h2>Quick actions</h2><p>Jump right into your work</p></div></div><div className="quick-actions">
          <Link className="quick-action" to="/assignments"><span className="quick-action-icon"><ClipboardList size={16} /></span>Explore assignments</Link>
          <Link className="quick-action" to="/submissions"><span className="quick-action-icon"><FilePlus2 size={16} /></span>Review my submissions</Link>
          <Link className="quick-action" to="/grades"><span className="quick-action-icon"><Award size={16} /></span>Check grades & feedback</Link>
        </div></section>
      </div>
    </>
  );
}
