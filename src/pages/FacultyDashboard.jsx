import { ArrowRight, BookOpenCheck, CalendarDays, ClipboardList, FilePlus2, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import AssignmentCard from '../components/AssignmentCard';
import StatCard from '../components/StatCard';
import { useEffect, useState } from 'react';
import { listAssignments, listStudents, listSubmissions } from '../api';
import { formatDate } from '../data';

export default function FacultyDashboard({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([listAssignments(), listSubmissions(), listStudents()])
      .then(([nextAssignments, nextSubmissions, nextStudents]) => {
        setAssignments(nextAssignments);
        setSubmissions(nextSubmissions);
        setStudents(nextStudents);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);
  const recent = [...submissions].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).slice(0, 4);
  const expectedSubmissions = assignments.length * students.length;
  const submissionRate = expectedSubmissions ? Math.min(100, Math.round((submissions.length / expectedSubmissions) * 100)) : 0;
  if (loading) return <div className="empty-state" role="status"><p>Loading your classroom…</p></div>;
  return (
    <>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="page-header"><div><span className="eyebrow">FACULTY WORKSPACE</span><h1>Welcome back, {user.name.split(' ')[0]}</h1><p>Here’s a snapshot of your classroom and student progress.</p></div><Link to="/assignments/new" className="primary-button"><FilePlus2 size={15} /> Create assignment</Link></div>
      <div className="stats-grid">
        <StatCard label="Assignments created" value={assignments.length} note="Across all your classes" icon={ClipboardList} tone="blue" />
        <StatCard label="Your students" value={students.length} note="Registered in the portal" icon={UsersRound} tone="purple" />
        <StatCard label="Submissions received" value={submissions.length} note="Student work turned in" icon={BookOpenCheck} tone="green" />
        <StatCard label="Awaiting evaluation" value={submissions.filter((s) => s.marksAwarded === null || s.marksAwarded === undefined).length} note="Ready for your review" icon={CalendarDays} tone="orange" />
      </div>
      <section className="panel faculty-progress">
        <div><span className="eyebrow">CLASSROOM OVERVIEW</span><h2>Submission activity</h2><p>Submitted work across your current assignments</p></div>
        <div className="progress-track" role="progressbar" aria-label="Submission activity" aria-valuenow={submissionRate} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${submissionRate}%` }} /></div>
        <strong className="progress-value">{submissionRate}%</strong>
      </section>
      <div className="section-heading"><div><h2>Recently created</h2><p>Your latest assignments at a glance</p></div><Link to="/assignments" className="text-link">Manage assignments <ArrowRight size={14} /></Link></div>
      {assignments.length ? <div className="assignment-grid">{[...assignments].slice(-3).reverse().map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} status="Active" role="Faculty" />)}</div> : <div className="empty-state"><ClipboardList size={23} /><h3>No assignments yet</h3><p>Create your first assignment to get started.</p></div>}
      <div className="section-heading"><div><h2>Recent student submissions</h2><p>Latest work received from your class</p></div><Link to="/submissions" className="text-link">View submissions <ArrowRight size={14} /></Link></div>
      <section className="panel">
        {recent.length ? <div className="activity-list">{recent.map((submission) => {
          const assignment = assignments.find((item) => item.id === submission.assignmentId);
          const student = students.find((item) => item.id === submission.studentId);
          return <div className="activity-item" key={submission.id}><span className="activity-icon"><BookOpenCheck size={15} /></span><div className="activity-body"><strong>{student?.name || 'Student'} submitted {assignment?.title || 'an assignment'}</strong><p>{student?.identifier || ''} · {formatDate(submission.submittedAt, { dateStyle: 'medium', timeStyle: 'short' })}</p></div><span className={`status-badge ${submission.marksAwarded == null ? 'status-pending' : 'status-evaluated'}`}>{submission.marksAwarded == null ? 'Needs review' : 'Evaluated'}</span></div>;
        })}</div> : <div className="empty-state compact-empty"><BookOpenCheck size={21} /><h3>No submissions received yet</h3><p>Student submissions will show up here.</p></div>}
      </section>
    </>
  );
}
