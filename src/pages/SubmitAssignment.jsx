import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Download, FileUp, Send } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { createSubmission, downloadFile, getAssignment, listSubmissions } from '../api';
import { formatDate, getSubmissionStatus } from '../data';

const maxFileSize = 5 * 1024 * 1024;
const allowedFileName = /\.(pdf|doc|docx)$/i;

function formatFileSize(size) {
  if (size < 1024) return `${size} B`;
  return size < 1024 * 1024
    ? `${Math.round(size / 1024)} KB`
    : `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SubmitAssignment({ user }) {
  const { id } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [fileInput, setFileInput] = useState(null);
  const savingRef = useRef(false);

  useEffect(() => {
    Promise.all([getAssignment(id), listSubmissions()])
      .then(([nextAssignment, submissions]) => {
        setAssignment(nextAssignment);
        setSubmission(submissions.find((item) => item.assignmentId === id) || null);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="empty-state"><p>Loading assignment…</p></div>;
  if (!assignment) return <div className="empty-state"><h3>{error ? 'Unable to load assignment' : 'Assignment not found'}</h3><p>{error || 'It may have been removed or the link is incorrect.'}</p><Link className="text-link" to="/assignments">Back to assignments</Link></div>;
  const status = getSubmissionStatus(assignment, submission);
  const readFile = (selected) => {
    if (!selected) return;
    setError('');
    setSuccess('');
    if (!allowedFileName.test(selected.name)) {
      setFile(null);
      setError('Only PDF, DOC, or DOCX files are accepted.');
      if (fileInput) fileInput.value = '';
      return;
    }
    if (selected.size === 0) {
      setFile(null);
      setError('The selected file is empty. Choose a non-empty file.');
      if (fileInput) fileInput.value = '';
      return;
    }
    if (selected.size > maxFileSize) {
      setFile(null);
      setError('The file must be 5 MB or smaller.');
      if (fileInput) fileInput.value = '';
      return;
    }
    setFile(selected);
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;
    if (!file) return setError('Please choose a PDF, DOC, or DOCX file to submit.');
    if (new Date(assignment.deadline) < new Date()) return setError('This assignment deadline has passed and submissions are closed.');
    savingRef.current = true;
    setError('');
    setSuccess('');
    setSaving(true);
    const body = new FormData();
    body.set('assignmentId', id);
    body.set('comment', comment.trim());
    body.set('file', file);
    try {
      const savedSubmission = await createSubmission(body);
      setSubmission(savedSubmission);
      setFile(null);
      if (fileInput) fileInput.value = '';
      setComment('');
      setSuccess('Your assignment was submitted successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header"><div><span className="eyebrow">{assignment.subject}</span><h1>Assignment details</h1><p>Review the instructions and submit your work below.</p></div><Link to="/assignments" className="secondary-button"><ArrowLeft size={15} /> Back</Link></div>
      <div className="detail-layout">
        <section className="panel detail-card">
          <div className="assignment-card-top"><span className="subject-chip">{assignment.subject}</span><span className={`status-badge status-${status.toLowerCase()}`}>{status}</span></div>
          <h2 className="detail-title">{assignment.title}</h2><p className="detail-description">{assignment.description}</p>
          <div className="detail-meta"><div className="detail-meta-item"><small><CalendarDays size={12} /> Deadline</small><strong>{formatDate(assignment.deadline)}</strong></div><div className="detail-meta-item"><small>Maximum marks</small><strong>{assignment.marks} marks</strong></div><div className="detail-meta-item"><small>Target class</small><strong>{assignment.target}</strong></div><div className="detail-meta-item"><small>Target department</small><strong>{assignment.targetDepartment || 'All departments'}</strong></div><div className="detail-meta-item"><small>Assigned by</small><strong>{assignment.createdBy}</strong></div></div>
          {assignment.attachment && <button className="secondary-button attachment-link" type="button" onClick={() => downloadFile(assignment.attachment.url, assignment.attachment.name).catch((requestError) => setError(requestError.message))}><Download size={15} /> Download {assignment.attachment.name}</button>}
        </section>
        <aside className="panel detail-card">
          {error && <div className="form-error" role="alert">{error}</div>}
          {success && <div className="form-success" role="status">{success}</div>}
          <h2 className="section-title-small">{submission ? 'Your submission' : 'Submit your work'}</h2>
          {submission ? <><div className="form-success">Submitted on {formatDate(submission.submittedAt)}</div><p className="submission-file"><FileUp size={16} />{submission.fileName}</p><button className="text-link" type="button" onClick={() => downloadFile(submission.fileData, submission.fileName).catch((requestError) => setError(requestError.message))}><Download size={14} /> Download submitted file</button>{submission.marksAwarded != null && <div className="submission-result"><strong>{submission.marksAwarded} / {assignment.marks}</strong><span>{submission.feedback || 'Your submission has been evaluated.'}</span></div>}{submission.comment && <p className="detail-description">“{submission.comment}”</p>}</> :
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="submission-file">Your file</label>
                <div className="upload-area">
                  <input
                    className="upload-input"
                    id="submission-file"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    aria-label="Choose a PDF, DOC, or DOCX file"
                    onChange={(event) => readFile(event.target.files?.[0])}
                    ref={setFileInput}
                  />
                  <label
                    className={`upload-dropzone${dragging ? ' is-dragging' : ''}`}
                    htmlFor="submission-file"
                    onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                    onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setDragging(true); }}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragging(false);
                      readFile(event.dataTransfer.files?.[0]);
                    }}
                  >
                    <FileUp size={21} />
                    <strong>{file ? file.name : 'Drop your assignment here'}</strong>
                    <span>{file ? formatFileSize(file.size) : 'or browse files · PDF, DOC, DOCX · max 5 MB'}</span>
                  </label>
                  {file && <button type="button" className="secondary-button" onClick={() => {
                    setFile(null);
                    setError('');
                    setSuccess('');
                    if (fileInput) fileInput.value = '';
                  }}>Remove selected file</button>}
                </div>
              </div>
              <div className="field comment-field"><label htmlFor="submission-comment">Comments <span className="field-hint">(optional)</span></label><textarea id="submission-comment" placeholder="Add a note for your instructor..." maxLength="500" value={comment} onChange={(e) => setComment(e.target.value)} /></div>
              <button type="submit" className="primary-button submit-button" disabled={status === 'Overdue' || saving}><Send size={14} /> {saving ? 'Submitting…' : 'Submit assignment'}</button>
              {status === 'Overdue' && <p className="field-hint">The deadline has passed.</p>}
            </form>}
        </aside>
      </div>
    </>
  );
}
