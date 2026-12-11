import { useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { createAnnouncement, listAnnouncements } from '../api';
import { formatDate } from '../data';

export default function Announcements({ user }) {
  const [announcements, setAnnouncements] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    listAnnouncements()
      .then(setAnnouncements)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);
  const publish = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError('');
    setSaving(true);
    try {
      const announcement = await createAnnouncement({
        title: String(formData.get('title')).trim(),
        description: String(formData.get('description')).trim(),
      });
      setAnnouncements((current) => [announcement, ...current]);
      form.reset();
      setMessage('Your announcement has been published.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header"><div><span className="eyebrow">CAMPUS UPDATES</span><h1>Announcements</h1><p>Important notes and updates from your faculty.</p></div></div>
      {message && <div className="form-success" role="status">{message}<button className="dismiss-message" onClick={() => setMessage('')} aria-label="Dismiss">×</button></div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {user.role === 'Faculty' && <section className="panel content-panel announcement-compose"><div className="announcement-compose-title"><span className="announcement-icon"><Megaphone size={18} /></span><div><h2>Share an update</h2><p>Publish a message for the EduTrack community.</p></div></div><form onSubmit={publish}>      <div className="form-grid"><div className="field full"><label htmlFor="announcement-title">Announcement title</label><input id="announcement-title" name="title" required maxLength="120" placeholder="Give your update a clear title" /></div><div className="field full"><label htmlFor="announcement-description">Message</label><textarea id="announcement-description" name="description" required maxLength="1500" placeholder="Write the details students should know..." /></div></div><div className="form-actions"><button type="submit" className="primary-button" disabled={saving}><Send size={15} /> {saving ? 'Publishing…' : 'Publish announcement'}</button></div></form></section>}
      <div className="section-heading"><div><h2>Latest updates</h2><p>{announcements.length} {announcements.length === 1 ? 'announcement' : 'announcements'}</p></div></div>
      {loading ? <div className="empty-state" role="status"><p>Loading announcements…</p></div> : announcements.length ? <div className="announcement-list">{announcements.map((announcement) => <article className="panel announcement-card" key={announcement.id}><div className="announcement-card-icon"><Megaphone size={17} /></div><div className="announcement-card-content"><div className="announcement-card-meta"><span>{announcement.author}</span><time>{formatDate(announcement.publishedAt, { dateStyle: 'medium', timeStyle: 'short' })}</time></div><h3>{announcement.title}</h3><p>{announcement.description}</p></div></article>)}</div> : <div className="empty-state"><Megaphone size={22} /><h3>No announcements yet</h3><p>Faculty updates will appear here when they are published.</p></div>}
    </>
  );
}
