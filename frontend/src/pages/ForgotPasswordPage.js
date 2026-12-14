import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Mail,
  Lock,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Rotated new recovery key returned after reset
  const [newRecoveryKey, setNewRecoveryKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  const { forgotPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await forgotPassword({
        email,
        recoveryKey: recoveryKey.trim().toUpperCase(),
        newPassword,
      });
      setNewRecoveryKey(data.newRecoveryKey);
    } catch (err) {
      setError(err.message || 'Password reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(newRecoveryKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (newRecoveryKey) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon success-icon">
              <ShieldCheck size={28} />
            </div>
            <h1>Password Reset Successful</h1>
            <p>
              Your old recovery key is now invalid. Save your{' '}
              <strong>NEW Backup Recovery Key</strong> below:
            </p>
          </div>

          <div className="recovery-box">
            <code>{newRecoveryKey}</code>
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
            <span>I have saved my new Backup Recovery Key safely.</span>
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
            <KeyRound size={28} />
          </div>
          <h1>Reset Password</h1>
          <p>Enter your account email and 12-character Backup Recovery Key</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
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
            <label>Backup Recovery Key</label>
            <div className="input-with-icon">
              <KeyRound size={17} />
              <input
                type="text"
                placeholder="WBPSC-XXXX-XXXX-XXXX"
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>New Password (min. 6 characters)</label>
            <div className="input-with-icon">
              <Lock size={17} />
              <input
                type="password"
                placeholder="Enter new password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            <span>
              {submitting ? 'Verifying & Resetting...' : 'Reset Password'}
            </span>
          </button>
        </form>

        <p className="auth-footer">
          Remembered your password? <Link to="/login">Back to Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;