import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();

  // LoginRequestDto fields: emailOrUsername, password
  const [form, setForm] = useState({ emailOrUsername: '', password: '' });

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(form.emailOrUsername, form.password);
    if (result.success) {
      navigate('/products'); // Redirect to protected area
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Login</h2>

      {/* Show server-side error messages from AuthResponseDto.message */}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <input
        name="emailOrUsername"
        placeholder="Email or Username"
        value={form.emailOrUsername}
        onChange={handleChange}
        required
      />
      <input
        name="password"
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={handleChange}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in…' : 'Login'}
      </button>

      <p>
        No account? <a href="/register">Register</a>
      </p>
    </form>
  );
}