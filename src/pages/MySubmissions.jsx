import { useEffect, useState } from 'react';
import { BookOpenCheck, Download, Eye, FileText, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { downloadFile, listSubmissions, saveEvaluation } from '../api';
import { formatDate } from '../data';

export default function MySubmissions({ user }) {
  const location = useLocation();
  const isFaculty = user.role === 'Faculty';
  const [message, setMessage] = useState(location.state?.message || '');
  const [allSubmissions, setAllSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [evaluation, setEvaluation] = useState(null);
  const [evaluationError, setEvaluationError] = useState('');
  const [saving, setSaving] = useState(false);

  const refreshSubmissions = () => listSubmissions().then(setAllSubmissions);
  useEffect(() => {
    refreshSubmissions()
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const submissions = allSubmissions.filter((item) => isFaculty || item.studentId === user.id)
    .filter((item) => {
      const matchesSearch = `${item.assignment?.title || ''} ${item.assignment?.subject || ''} ${item.student?.name || ''} ${item.fileName || ''}`.toLowerCase().includes(search.toLowerCase());
      const itemStatus = item.marksAwarded == null ? 'Awaiting review' : 'Evaluated';
      return matchesSearch && (statusFilter === 'All statuses' || statusFilter === itemStatus);
    }).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

  const handleEvaluation = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const marksAwarded = Number(formData.get('marks'));
    const maxMarks = Number(evaluation.assignment?.marks);
    if (!Number.isFinite(marksAwarded) || marksAwarded < 0 || marksAwarded > maxMarks) {
      setEvaluationError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }
    setSaving(true);
    setEvaluationError('');
    try {
      await saveEvaluation(evaluation.id, { marksAwarded, feedback: String(formData.get('feedback')).trim() });
      await refreshSubmissions();
      setEvaluation(null);
      setMessage('Evaluation saved successfully.');
    } catch (requestError) {
      setEvaluationError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header"><div><span className="eyebrow">{isFaculty ? 'EDUTRACK' : 'YOUR COURSEWORK'}</span><h1>{isFaculty ? 'Student submissions' : 'My submissions'}</h1><p>{isFaculty ? 'Review submitted work and share marks with your students.' : 'A record of your submitted assignments and their progress.'}</p></div></div>
      {message && <div className="form-success">{message}<button className="dismiss-message" onClick={() => setMessage('')} aria-label="Dismiss">×</button></div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="filter-bar submissions-filter">
        <label className="filter-search"><Search size={16} /><input aria-label="Search submissions" placeholder="Search assignments, students, or files..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select aria-label="Filter submissions by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>{['All statuses', 'Awaiting review', 'Evaluated'].map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <section className="panel table-wrap">
        <table className="data-table"><thead><tr>{isFaculty && <th>Student</th>}<th>Assignment</th><th>Submitted</th><th>Status</th>{!isFaculty && <th>Marks</th>}<th>File</th>{isFaculty && <th>Action</th>}</tr></thead><tbody>
          {submissions.map((submission) => {
            const assignment = submission.assignment;
            const student = submission.student;
            return <tr key={submission.id}>{isFaculty && <td><strong>{student?.name || 'Student'}</strong><small>{student?.identifier || ''}</small></td>}<td><strong>{assignment?.title || 'Assignment removed'}</strong><small>{assignment?.subject}</small></td><td>{formatDate(submission.submittedAt, { dateStyle: 'medium', timeStyle: 'short' })}</td><td><span className={`status-badge ${submission.marksAwarded == null ? 'status-pending' : 'status-evaluated'}`}>{submission.marksAwarded == null ? 'Awaiting review' : 'Evaluated'}</span></td>{!isFaculty && <td>{submission.marksAwarded == null ? '—' : `${submission.marksAwarded} / ${assignment?.marks || '—'}`}</td>}<td><button className="text-link" type="button" onClick={() => downloadFile(submission.fileData, submission.fileName).catch((requestError) => setError(requestError.message))}><FileText size={14} />{submission.fileName}</button></td>{isFaculty && <td><button className="secondary-button table-button" onClick={() => { setEvaluation(submission); setEvaluationError(''); }}><Eye size={14} />{submission.marksAwarded == null ? 'Evaluate' : 'Edit grade'}</button></td>}</tr>;
          })}
          {!submissions.length && <tr><td className="table-empty" colSpan={isFaculty ? 6 : 5}><BookOpenCheck size={20} /><p>{loading ? 'Loading submissions…' : search || statusFilter !== 'All statuses' ? 'No submissions match your filters.' : isFaculty ? 'No student submissions to review yet.' : 'You haven’t submitted any assignments yet.'}</p></td></tr>}
        </tbody></table>
      </section>
      {evaluation && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setEvaluation(null); }}><section className="evaluation-modal panel" role="dialog" aria-modal="true" aria-labelledby="evaluation-title">
        <button className="modal-close" onClick={() => setEvaluation(null)} aria-label="Close">×</button><span className="eyebrow">EVALUATION</span><h2 id="evaluation-title">Review submission</h2><p className="modal-subtitle">{evaluation.assignment?.title}</p>
        <p><button className="text-link" type="button" onClick={() => downloadFile(evaluation.fileData, evaluation.fileName).catch((requestError) => setEvaluationError(requestError.message))}><Download size={14} /> Download {evaluation.fileName}</button></p>{evaluation.comment && <blockquote className="submission-quote">“{evaluation.comment}”</blockquote>}
        <form onSubmit={handleEvaluation} className="auth-form">
          {evaluationError && <div className="form-error" role="alert">{evaluationError}</div>}
          <div className="field"><label htmlFor="marks">Marks awarded (maximum {evaluation.assignment?.marks})</label><input id="marks" name="marks" type="number" min="0" max={evaluation.assignment?.marks} required defaultValue={evaluation.marksAwarded ?? ''} /></div>
          <div className="field"><label htmlFor="feedback">Feedback for student</label><textarea id="feedback" name="feedback" maxLength="1000" placeholder="Share constructive feedback..." defaultValue={evaluation.feedback} /></div>
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save evaluation'}</button>
        </form>
      </section></div>}
    </>
  );
}
