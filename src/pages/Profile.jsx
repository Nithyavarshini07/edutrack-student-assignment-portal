import { useState } from 'react';
import { updateCurrentUser, updateSessionUser } from '../api';
import { getInitials } from '../data';

export default function Profile({ user, onUpdate }) {
  const [form, setForm] = useState({ name: user.name || '', email: user.email || '', identifier: user.identifier || '', department: user.department || '', year: user.year || '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const handleSubmit = async (event) => {
    event.preventDefault(); setMessage(''); setError('');
    try {
      const updatedUser = await updateCurrentUser({
        name: form.name.trim(),
        email: form.email.trim(),
        identifier: form.identifier.trim(),
        department: form.department,
        year: user.role === 'Student' ? form.year : '',
      });
      updateSessionUser(updatedUser);
      onUpdate(updatedUser);
      setMessage('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  return (
    <>
      <div className="page-header"><div><span className="eyebrow">ACCOUNT SETTINGS</span><h1>My profile</h1><p>Manage your personal and academic information.</p></div></div>
      <section className="panel content-panel profile-panel">
        <div className="profile-header"><span className="profile-avatar">{getInitials(user.name)}</span><div><h2>{user.name}</h2><p>{user.role} · {user.department || 'Department not set'}</p></div></div>
        {message && <div className="form-success">{message}</div>}{error && <div className="form-error" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}><div className="form-grid">
          <div className="field"><label htmlFor="profile-name">Full name</label><input id="profile-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="field"><label htmlFor="profile-id">{user.role === 'Student' ? 'Register number' : 'Faculty ID'}</label><input id="profile-id" required value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} /></div>
          <div className="field"><label htmlFor="profile-department">Department</label><select id="profile-department" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Business'].map((department) => <option key={department}>{department}</option>)}</select></div>
          {user.role === 'Student' && <div className="field"><label htmlFor="profile-year">Year of study</label><select id="profile-year" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>{['1st Year', '2nd Year', '3rd Year', '4th Year'].map((year) => <option key={year}>{year}</option>)}</select></div>}
        </div><div className="form-actions"><button type="submit" className="primary-button">Save changes</button></div></form>
      </section>
    </>
  );
}
