import { useEffect, useState } from 'react';
import { ArrowLeft, Paperclip } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createAssignment, getAssignment, updateAssignment } from '../api';

export default function CreateAssignment({ user }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const editing = Boolean(existing);
  const [form, setForm] = useState({ title: '', subject: '', description: '', deadline: '', marks: '', target: user.year || 'All years', targetDepartment: user.department || 'All departments' });
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentName, setAttachmentName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    getAssignment(id)
      .then((assignment) => {
        setExisting(assignment);
        setForm({
          title: assignment.title,
          subject: assignment.subject,
          description: assignment.description,
          deadline: new Date(new Date(assignment.deadline).getTime() - new Date(assignment.deadline).getTimezoneOffset() * 60000).toISOString().slice(0, 16),
          marks: assignment.marks,
          target: assignment.target,
          targetDepartment: assignment.targetDepartment || 'All departments',
        });
        setAttachmentName(assignment.attachment?.name || '');
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editing && new Date(form.deadline) <= new Date()) return setError('Please choose a deadline in the future.');
    setError('');
    setSaving(true);
    const body = new FormData();
    body.set('title', form.title.trim());
    body.set('subject', form.subject);
    body.set('description', form.description.trim());
    body.set('deadline', new Date(form.deadline).toISOString());
    body.set('maxMarks', String(Number(form.marks)));
    body.set('targetYear', form.target);
    body.set('targetDepartment', form.targetDepartment);
    body.set('status', existing?.status || 'published');
    if (attachmentFile) body.set('attachment', attachmentFile);
    try {
      if (editing) await updateAssignment(existing.id, body);
      else await createAssignment(body);
      navigate('/assignments', { state: { message: editing ? 'Your assignment has been updated.' : 'Your assignment has been published.' } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="empty-state"><p>Loading assignment…</p></div>;
  if (id && !existing) return <div className="empty-state"><h3>{error ? 'Unable to load assignment' : 'Assignment not found'}</h3><p>{error || 'This assignment may have been removed.'}</p><Link className="text-link" to="/assignments">Back to assignments</Link></div>;
  return (
    <>
      <div className="page-header"><div><span className="eyebrow">EDUTRACK</span><h1>{editing ? 'Edit assignment' : 'Create assignment'}</h1><p>{editing ? 'Update the details and instructions for your students.' : 'Share a new task with your students.'}</p></div><Link to="/assignments" className="secondary-button"><ArrowLeft size={15} /> Back</Link></div>
      <section className="panel content-panel">
        {error && <div className="form-error" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field full"><label htmlFor="assignment-title">Assignment title</label><input id="assignment-title" required maxLength="100" placeholder="e.g. Introduction to Data Structures" value={form.title} onChange={(e) => update('title', e.target.value)} /></div>
            <div className="field"><label htmlFor="assignment-subject">Subject</label><select id="assignment-subject" required value={form.subject} onChange={(e) => update('subject', e.target.value)}><option value="">Choose a subject</option>{['Data Structures', 'Database Systems', 'Web Development', 'Computer Networks', 'Software Engineering', 'Other'].map((subject) => <option key={subject}>{subject}</option>)}</select></div>
            <div className="field"><label htmlFor="assignment-target">Target class / year</label><select id="assignment-target" required value={form.target} onChange={(e) => update('target', e.target.value)}>{['1st Year', '2nd Year', '3rd Year', '4th Year', 'All years'].map((year) => <option key={year}>{year}</option>)}</select></div>
            <div className="field"><label htmlFor="assignment-department">Target department</label><select id="assignment-department" required value={form.targetDepartment} onChange={(e) => update('targetDepartment', e.target.value)}>{['All departments', 'Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Business'].map((department) => <option key={department}>{department}</option>)}</select></div>
            <div className="field full"><label htmlFor="assignment-description">Instructions</label><textarea id="assignment-description" required maxLength="1500" placeholder="Describe the task, requirements, and anything students should know..." value={form.description} onChange={(e) => update('description', e.target.value)} /></div>
            <div className="field"><label htmlFor="assignment-deadline">Deadline</label><input id="assignment-deadline" type="datetime-local" required min={new Date().toISOString().slice(0, 16)} value={form.deadline} onChange={(e) => update('deadline', e.target.value)} /></div>
            <div className="field"><label htmlFor="assignment-marks">Maximum marks</label><input id="assignment-marks" type="number" min="1" max="1000" required placeholder="e.g. 100" value={form.marks} onChange={(e) => update('marks', e.target.value)} /></div>
            <div className="field full"><label htmlFor="assignment-attachment">Reference attachment <span className="field-hint">(optional, up to 5 MB)</span></label><input className="file-input" id="assignment-attachment" type="file" accept=".pdf,.doc,.docx" onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 5 * 1024 * 1024) { setError('The attachment must be 5 MB or smaller.'); e.target.value = ''; return; }
              setAttachmentFile(file);
              setAttachmentName(file.name);
              setError('');
            }} /><span className="field-hint">{attachmentName || 'PDF, DOC, or DOCX'}</span></div>
          </div>
          <div className="form-actions"><Link to="/assignments" className="secondary-button">Cancel</Link><button className="primary-button" type="submit" disabled={saving}><Paperclip size={15} /> {saving ? 'Saving…' : editing ? 'Save changes' : 'Publish assignment'}</button></div>
        </form>
      </section>
    </>
  );
}
