import { useState } from 'react';
import { ApiError, api } from '../../lib/api';

export function LoginForm({ message, onLogin }: { message: string; onLogin: (token: string) => void }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(message);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      const { token } = await api('/api/login', { method: 'POST', body: JSON.stringify({ password }) });
      setPassword('');
      onLogin(token);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      setErr(
        status === 404
          ? 'The login service is not available here. Run "netlify dev" or use the deployed site.'
          : e instanceof Error
            ? e.message
            : 'Login failed.',
      );
    }
  }

  return (
    <div className="login">
      <form onSubmit={submit}>
        <div className="logo">
          CLAUDE CODE <em>on Earth</em>
        </div>
        <h1>Admin</h1>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            autoFocus
          />
        </label>
        <button className="primary" type="submit">
          Log in
        </button>
        <p className="err">{err}</p>
      </form>
    </div>
  );
}
