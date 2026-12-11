import { useEffect, useState } from 'react';
import { Award, MessageSquareText } from 'lucide-react';
import { listSubmissions } from '../api';

export default function GradesFeedback({ user }) {
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    listSubmissions()
      .then(setSubmissions)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);
  const evaluated = submissions.filter((item) => item.marksAwarded !== null && item.marksAwarded !== undefined);
  const totalMarks = evaluated.reduce((sum, item) => sum + Number(item.marksAwarded), 0);
  const maxMarks = evaluated.reduce((sum, item) => sum + Number(item.assignment?.marks || 0), 0);
  return (
    <>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="page-header"><div><span className="eyebrow">YOUR PROGRESS</span><h1>Grades & feedback</h1><p>See how you’re doing and learn from your instructors’ feedback.</p></div></div>
      <div className="stats-grid grade-stats"><article className="stat-card"><div className="stat-icon tone-blue"><Award size={20} /></div><div className="stat-copy"><span>Evaluated</span><strong>{evaluated.length}</strong><small>Assignments graded</small></div></article><article className="stat-card"><div className="stat-icon tone-orange"><MessageSquareText size={20} /></div><div className="stat-copy"><span>Awaiting evaluation</span><strong>{submissions.length - evaluated.length}</strong><small>Still being reviewed</small></div></article><article className="stat-card"><div className="stat-icon tone-green"><Award size={20} /></div><div className="stat-copy"><span>Marks earned</span><strong>{totalMarks}<small className="marks-total"> / {maxMarks}</small></strong><small>Total across graded work</small></div></article></div>
      {maxMarks > 0 && <section className="panel grade-progress"><div><span className="eyebrow">OVERALL PERFORMANCE</span><h2>{Math.round((totalMarks / maxMarks) * 100)}% of available marks</h2><p>{totalMarks} marks earned out of {maxMarks} across evaluated work</p></div><div className="progress-track" role="progressbar" aria-label="Overall marks percentage" aria-valuenow={Math.round((totalMarks / maxMarks) * 100)} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${Math.min(100, Math.round((totalMarks / maxMarks) * 100))}%` }} /></div></section>}
      <div className="section-heading"><div><h2>Assignment results</h2><p>Your marks and instructor comments</p></div></div>
      {loading ? <div className="empty-state" role="status"><p>Loading grades…</p></div> : submissions.length ? <div className="grades-list">{submissions.map((submission) => {
        const assignment = submission.assignment;
        const isEvaluated = submission.marksAwarded !== null && submission.marksAwarded !== undefined;
        return <article className="panel grade-card" key={submission.id}><div className="grade-card-head"><div className="grade-card-icon"><Award size={17} /></div><div className="grade-card-title"><h3>{assignment?.title || 'Assignment'}</h3><p>{assignment?.subject} · Maximum {assignment?.marks} marks</p></div><span className={`status-badge ${isEvaluated ? 'status-evaluated' : 'status-pending'}`}>{isEvaluated ? 'Evaluated' : 'Pending'}</span></div>
          {isEvaluated ? <div className="grade-feedback"><div className="score-pill"><strong>{submission.marksAwarded}</strong><span> / {assignment?.marks}</span></div><div><span className="feedback-label">INSTRUCTOR FEEDBACK</span><p>{submission.feedback || 'No written feedback was provided.'}</p></div></div> : <p className="pending-feedback">Your instructor is reviewing this submission. Your grade and feedback will appear here.</p>}
        </article>;
      })}</div> : <div className="empty-state"><Award size={23} /><h3>No grades just yet</h3><p>Submit assignments to see grades and feedback here.</p></div>}
    </>
  );
}
