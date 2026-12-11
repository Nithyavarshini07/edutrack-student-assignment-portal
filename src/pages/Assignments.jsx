import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Plus, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import AssignmentCard from '../components/AssignmentCard';
import { deleteAssignment, listAssignments, listSubmissions } from '../api';
import { getSubmissionStatus } from '../data';

export default function Assignments({ user }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [subject, setSubject] = useState('All subjects');
  const [status, setStatus] = useState('All statuses');
  const [sort, setSort] = useState('deadline');
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([listAssignments(), user.role === 'Student' ? listSubmissions() : Promise.resolve([])])
      .then(([nextAssignments, nextSubmissions]) => {
        setAssignments(nextAssignments);
        setSubmissions(nextSubmissions);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [user.role, location.key]);
  const subjects = [...new Set(assignments.map((item) => item.subject))];
  const filtered = useMemo(() => assignments.filter((assignment) => {
    const matchesTarget = user.role !== 'Student' || ((!assignment.target || !user.year || assignment.target === user.year || assignment.target === 'All years') && (!assignment.targetDepartment || assignment.targetDepartment === 'All departments' || assignment.targetDepartment === user.department));
    if (!matchesTarget) return false;
    const submission = submissions.find((item) => item.assignmentId === assignment.id);
    const assignmentStatus = user.role === 'Faculty' ? 'Active' : getSubmissionStatus(assignment, submission);
    const matchesSearch = `${assignment.title} ${assignment.subject} ${assignment.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = subject === 'All subjects' || assignment.subject === subject;
    const matchesStatus = status === 'All statuses' || assignmentStatus === status;
    return matchesSearch && matchesSubject && matchesStatus;
  }).sort((a, b) => sort === 'deadline' ? new Date(a.deadline) - new Date(b.deadline) : new Date(b.deadline) - new Date(a.deadline)), [assignments, submissions, user, search, subject, status, sort]);
  return (
    <>
      {location.state?.message && <div className="form-success">{location.state.message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="page-header"><div><span className="eyebrow">COURSEWORK</span><h1>Assignments</h1><p>{user.role === 'Student' ? 'Find your coursework and keep an eye on upcoming deadlines.' : 'Create, review, and manage your classroom assignments.'}</p></div>{user.role === 'Faculty' && <Link to="/assignments/new" className="primary-button"><Plus size={16} /> New assignment</Link>}</div>
      <div className="filter-bar">
        <label className="filter-search"><Search size={16} /><input aria-label="Search assignments" placeholder="Search by title or subject..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <select aria-label="Filter by subject" value={subject} onChange={(e) => setSubject(e.target.value)}><option>All subjects</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select>
        {user.role === 'Student' && <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>{['All statuses', 'Pending', 'Submitted', 'Evaluated', 'Overdue'].map((item) => <option key={item}>{item}</option>)}</select>}
        <select aria-label="Sort by deadline" value={sort} onChange={(e) => setSort(e.target.value)}><option value="deadline">Soonest deadline</option><option value="latest">Latest deadline</option></select>
      </div>
      <div className="section-heading"><div><h2>{filtered.length} {filtered.length === 1 ? 'assignment' : 'assignments'}</h2><p>Browse and filter your coursework</p></div></div>
      {loading ? <div className="empty-state" role="status"><p>Loading assignments…</p></div> : filtered.length ? <div className="assignment-grid">{filtered.map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} role={user.role} onDelete={async (id) => {
        try {
          await deleteAssignment(id);
          setAssignments((current) => current.filter((item) => item.id !== id));
        } catch (requestError) {
          setError(requestError.message);
        }
      }} status={user.role === 'Faculty' ? 'Active' : getSubmissionStatus(assignment, submissions.find((item) => item.assignmentId === assignment.id))} />)}</div> : <div className="empty-state"><ClipboardList size={23} /><h3>No assignments found</h3><p>Try changing your search or filters.</p></div>}
    </>
  );
}
