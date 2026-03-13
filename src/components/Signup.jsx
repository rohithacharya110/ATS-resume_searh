import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

export function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPassword = form.password.trim();
    const trimmedConfirm = form.confirmPassword.trim();
    if (!trimmedName || !trimmedEmail || !trimmedPassword || !trimmedConfirm)
      return;
    if (trimmedPassword !== trimmedConfirm) return;
    // here you would call your real signup API
    navigate("/login");
  }

  return (
    <div className="auth-root">
      <div className="auth-card">
        <div className="auth-logo-row">
          <div className="app-logo-mark">
            <img src="/logo.png" alt="App logo" className="app-logo-image" />
          </div>
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Sign up to use the candidate assistant.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-label">
            Name
            <input
              className="auth-input"
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
            />
          </label>
          <label className="auth-label">
            Email
            <input
              className="auth-input"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />
          </label>
          <label className="auth-label">
            Password
            <input
              className="auth-input"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Choose a strong password"
            />
          </label>
          <label className="auth-label">
            Confirm password
            <input
              className="auth-input"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter your password"
            />
          </label>
          <button type="submit" className="primary-button auth-submit">
            Sign up
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

