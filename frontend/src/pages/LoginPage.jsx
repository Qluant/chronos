import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { clearAuthError, loginUser } from '../store/slices/authSlice';
import FormInput from '../components/common/FormInput';

function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, token, user } = useSelector((state) => state.auth);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (token && user) {
      navigate('/', { replace: true });
    }
  }, [token, user, navigate]);

  useEffect(() => () => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError('');

    if (!identifier.trim()) {
      setValidationError('Please enter your email or login');
      return;
    }
    if (!password) {
      setValidationError('Please enter your password');
      return;
    }

    const result = await dispatch(loginUser({ identifier: identifier.trim(), password }));
    if (loginUser.fulfilled.match(result)) {
      navigate('/');
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <CalendarDays size={22} />
          </div>
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in to access your Plan It planner</p>
        </div>

        {(validationError || error) ? (
          <div className="alert alert-error" role="alert">
            {validationError || error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <FormInput
            id="login-identifier"
            label="Email or Login"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="hernan_cortes or you@example.com"
            required
          />
          <FormInput
            id="login-password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
