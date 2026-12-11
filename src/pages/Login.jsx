import { useState } from 'react';
import { Check, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { login } from '../api';
import '../styles/Auth.css';

export default function Login({ onLogin, initialError = '' }) {
  const [form, setForm] = useState({ email: '', password: '', role: 'Student', remember: true });
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login({ email: form.email.trim(), password: form.password, role: form.role });
      onLogin(session, form.remember);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="auth-brand"><span className="brand-mark"><GraduationCap size={22} /></span>EduTrack</div>
        <div className="auth-aside-copy">
          <span className="eyebrow">YOUR LEARNING, IN ONE PLACE</span>
          <h1>Make every assignment count.</h1>
          <p>A simpler way to stay on top of coursework, deadlines, and feedback — all in one calm, organized space.</p>
          <div className="auth-points">{['Keep track of every deadline', 'Submit work with confidence', 'Learn from meaningful feedback'].map((item) => <div className="auth-point" key={item}><span><Check size={14} /></span>{item}</div>)}</div>
        </div>
        <div className="auth-aside-foot">A little more organized. A lot more accomplished.</div>
      </aside>
      <main className="auth-main">
        <div className="auth-form-wrap">
          <span className="eyebrow">WELCOME BACK</span><h2>Sign in to your account</h2><p className="auth-subtitle">Enter your details to continue to your workspace.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field"><label htmlFor="login-email">Email address</label><div className="input-with-icon"><Mail size={16} /><input id="login-email" type="email" placeholder="you@college.edu" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div></div>
            <div className="field"><label htmlFor="login-password">Password</label><div className="input-with-icon"><LockKeyhole size={16} /><input id="login-password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></div>
            <div className="field"><label>I am signing in as</label><div className="role-toggle">{['Student', 'Faculty'].map((role) => <button type="button" className={`role-option${form.role === role ? ' selected' : ''}`} key={role} onClick={() => setForm({ ...form, role })}>{role}</button>)}</div></div>
            <label className="remember-option"><input type="checkbox" checked={form.remember} onChange={(event) => setForm({ ...form, remember: event.target.checked })} /><span>Remember me</span></label>
            <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'} {!loading && <Sparkles size={15} />}</button>
          </form>
          <p className="auth-switch">New to EduTrack? <Link to="/register">Create an account</Link></p>
        </div>
      </main>
    </div>
  );
}
