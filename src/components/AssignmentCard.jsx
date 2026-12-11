import { ArrowUpRight, CalendarDays, Clock3, FileText, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate } from '../data';

export default function AssignmentCard({ assignment, status = 'Pending', role = 'Student', onDelete }) {
  const removeAssignment = async () => {
    if (!window.confirm(`Delete "${assignment.title}"? This will also remove student submissions for it.`)) return;
    if (onDelete) await onDelete(assignment.id);
  };
  return (
    <article className="assignment-card">
      <div className="assignment-card-top">
        <span className="subject-chip">{assignment.subject}</span>
        <span className={`status-badge status-${status.toLowerCase()}`}>{status}</span>
      </div>
      <Link to={role === 'Student' ? `/assignments/${assignment.id}/submit` : '/assignments'} className="assignment-title-link">
        <h3>{assignment.title}</h3>
      </Link>
      <p className="assignment-description">{assignment.description}</p>
      <div className="assignment-meta">
        <span><CalendarDays size={15} />{formatDate(assignment.deadline, { dateStyle: 'medium' })}</span>
        <span><FileText size={15} />{assignment.marks} marks</span>
      </div>
      <div className="assignment-card-bottom">
        <span className="deadline-copy"><Clock3 size={14} />Due {formatDate(assignment.deadline, { dateStyle: 'short', timeStyle: 'short' })}</span>
        {role === 'Student' ? <Link className="text-link" to={`/assignments/${assignment.id}/submit`}>View assignment <ArrowUpRight size={15} /></Link> :
          <div className="card-actions">
            <Link className="text-link" to={`/assignments/${assignment.id}/edit`}><Pencil size={14} /> Edit</Link>
            <button type="button" className="card-delete" onClick={removeAssignment} aria-label={`Delete ${assignment.title}`}><Trash2 size={14} /></button>
          </div>}
      </div>
    </article>
  );
}
