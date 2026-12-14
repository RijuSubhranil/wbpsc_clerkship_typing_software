import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Keyboard,
  User,
  Mail,
  Lock,
  Copy,
  Check,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SignupPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // One-time Backup Recovery Key state
  const [recoveryKey, setRecoveryKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await signup({ name, email, password });
      setRecoveryKey(data.recoveryKey);
    } catch (err) {
      setError(err.message || 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(recoveryKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Step 2: Mandatory Backup Recovery Key Display
  if (recoveryKey) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon warning-icon">
              <ShieldAlert size={28} />
            </div>
            <h1>Save Your Backup Recovery Key</h1>
            <p>
              This platform uses zero third-party email services. This key is the{' '}
              <strong>only way</strong> to reset your password and will{' '}
              <strong>never be shown again</strong>.
            </p>
          </div>

          <div className="recovery-box">
            <code>{recoveryKey}</code>
            <button
              type="button"
              onClick={handleCopyKey}
              className="btn btn-outline btn-sm"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={confirmedSaved}
              onChange={(e) => setConfirmedSaved(e.target.checked)}
            />
            <span>
              I have copied and saved my Backup Recovery Key in a safe place.
            </span>
          </label>

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!confirmedSaved}
            onClick={() => navigate('/dashboard')}
          >
            <span>Continue to Dashboard</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">
            <Keyboard size={28} />
          </div>
          <h1>Create Candidate Account</h1>
          <p>Start practicing under official WBPSC Clerkship rules</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label>Full Name</label>
            <div className="input-with-icon">
              <User size={17} />
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <div className="input-with-icon">
              <Mail size={17} />
              <input
                type="email"
                placeholder="abc@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password (min. 6 characters)</label>
            <div className="input-with-icon">
              <Lock size={17} />
              <input
                type="password"
                placeholder="Choose a strong password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default SignupPage;