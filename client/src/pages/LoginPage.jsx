import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function LoginPage() {
  const { token, checking, notice, login, register } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [registered, setRegistered] = useState(false);
  const creating = mode === 'register';

  if (checking) return <main className="login-panel">Checking your session…</main>;
  if (token) return <Navigate to={location.state?.from || '/books'} replace />;

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setRegistered(false);
    try {
      if (creating) {
        await register(email, password);
        setRegistered(true);
        setMode('login');
      } else {
        await login(email, password);
      }
      setPassword('');
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
    }
  }

  function switchMode() {
    setMode(creating ? 'login' : 'register');
    setPassword('');
    setError(null);
    setRegistered(false);
  }

  return (
    <main className="login-panel panel">
      <h1>Reading List</h1>
      {notice && <p role="status">{notice}</p>}
      {registered && <p role="status">Account created. Sign in to continue.</p>}
      <ErrorMessage error={error} />
      <h2>{creating ? 'Create an account' : 'Sign in'}</h2>
      <form className="form-grid" onSubmit={submit}>
        <label>Email
          <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>Password
          <input type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button type="submit" disabled={pending}>{pending ? 'Please wait…' : creating ? 'Register' : 'Sign in'}</button>
      </form>
      <button type="button" className="secondary switch" onClick={switchMode} disabled={pending}>
        {creating ? 'Back to sign in' : 'Create an account'}
      </button>
    </main>
  );
}
