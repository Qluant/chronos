import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { clearAuthError, registerUser } from '../store/slices/authSlice';
import { fetchCountries } from '../store/slices/calendarSlice';
import FormInput from '../components/common/FormInput';

const DEFAULT_COUNTRIES = [
  { countryCode: 'UA', name: 'Ukraine' },
  { countryCode: 'US', name: 'United States' },
  { countryCode: 'GB', name: 'United Kingdom' },
  { countryCode: 'DE', name: 'Germany' },
  { countryCode: 'PL', name: 'Poland' },
  { countryCode: 'FR', name: 'France' },
  { countryCode: 'CA', name: 'Canada' }
];

function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, token, user } = useSelector((state) => state.auth);
  const { countries } = useSelector((state) => state.calendars);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState('UA');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (token && user) {
      navigate('/', { replace: true });
    }
  }, [token, user, navigate]);

  useEffect(() => {
    if (countries.length === 0) {
      dispatch(fetchCountries());
    }
    return () => {
      dispatch(clearAuthError());
    };
  }, [countries.length, dispatch]);

  const countryOptions = countries.length > 0 ? countries : DEFAULT_COUNTRIES;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError('');

    if (username.trim() && username.trim().length < 2) {
      setValidationError('Login must be at least 2 characters');
      return;
    }
    if (name.trim().length < 2 && username.trim().length < 2) {
      setValidationError('Please enter your login or full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setValidationError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters');
      return;
    }

    const payload = {
      name: (name.trim() || username.trim()),
      email: email.trim(),
      password,
      region
    };
    if (username.trim()) {
      payload.username = username.trim();
    }

    const result = await dispatch(registerUser(payload));
    if (registerUser.fulfilled.match(result)) {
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
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Start managing your schedules with Plan It</p>
        </div>

        {(validationError || error) ? (
          <div className="alert alert-error" role="alert">
            {validationError || error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <FormInput
            id="register-username"
            label="Login (Username)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your login"
          />
          <FormInput
            id="register-name"
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Hernan Cortes"
            required
          />
          <FormInput
            id="register-email"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <FormInput
            id="register-password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
          <div className="form-field">
            <label className="form-label" htmlFor="register-region">
              Country / Region (for National Holidays)
            </label>
            <select
              id="register-region"
              className="form-select"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {countryOptions.map((item) => (
                <option key={item.countryCode} value={item.countryCode}>
                  {item.name} ({item.countryCode})
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
