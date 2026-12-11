import { useState } from 'react';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { registerAccount } from '../api';
import '../styles/Auth.css';

export default function Register({ onRegister }) {
  const [role, setRole] = useState('Student');
  const [form, setForm] = useState({ name: '', email: '', identifier: '', department: '', year: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Choose a password with at least 8 characters.');
    if (form.password !== form.confirm) return setError('Your passwords don’t match.');
    setLoading(true);
    try {
      const session = await registerAccount({
        name: form.name.trim(),
        email: form.email.trim(),
        identifier: form.identifier.trim(),
        role,
        department: form.department,
        year: role === 'Student' ? form.year : '',
        password: form.password,
      });
      onRegister(session);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-page">
      <aside className="auth-aside"><div className="auth-brand"><span className="brand-mark"><GraduationCap size={22} /></span>EduTrack</div><div className="auth-aside-copy"><span className="eyebrow">A BETTER WAY TO LEARN</span><h1>Start your next chapter here.</h1><p>Join your classroom to organize assignments, share your work, and celebrate your progress.</p></div><div className="auth-aside-foot">One account. A more focused learning journey.</div></aside>
      <main className="auth-main"><div className="auth-form-wrap">
        <span className="eyebrow">GET STARTED</span><h2>Create your account</h2><p className="auth-subtitle">A few details and you’ll be ready to go.</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field"><label>I am registering as</label><div className="role-toggle">{['Student', 'Faculty'].map((item) => <button type="button" className={`role-option${role === item ? ' selected' : ''}`} key={item} onClick={() => setRole(item)}>{item}</button>)}</div></div>
          <div className="form-grid">
            <div className="field full"><label htmlFor="reg-name">Full name</label><input id="reg-name" required value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Your full name" /></div>
            <div className="field full"><label htmlFor="reg-email">Email address</label><input id="reg-email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@college.edu" /></div>
            <div className="field full"><label htmlFor="reg-id">{role === 'Student' ? 'Register number' : 'Faculty ID'}</label><input id="reg-id" required value={form.identifier} onChange={(e) => update('identifier', e.target.value)} placeholder={role === 'Student' ? 'e.g. STU2024018' : 'e.g. FAC1042'} /></div>
            <div className="field"><label htmlFor="reg-dept">Department</label><select id="reg-dept" required value={form.department} onChange={(e) => update('department', e.target.value)}><option value="">Select department</option>{['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Business'].map((d) => <option key={d}>{d}</option>)}</select></div>
            {role === 'Student' && <div className="field"><label htmlFor="reg-year">Year of study</label><select id="reg-year" required value={form.year} onChange={(e) => update('year', e.target.value)}><option value="">Select year</option>{['1st Year', '2nd Year', '3rd Year', '4th Year'].map((y) => <option key={y}>{y}</option>)}</select></div>}
            <div className="field"><label htmlFor="reg-password">Password</label><div className="password-input"><input id="reg-password" type={showPassword ? 'text' : 'password'} minLength="8" required value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="At least 8 characters" /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></div>
            <div className="field"><label htmlFor="reg-confirm">Confirm password</label><input id="reg-confirm" type={showPassword ? 'text' : 'password'} required value={form.confirm} onChange={(e) => update('confirm', e.target.value)} placeholder="Re-enter password" /></div>
          </div>
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </div></main>
    </div>
  );
}
