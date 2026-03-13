import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

export function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedEmail = form.email.trim();
    const trimmedPassword = form.password.trim();
    if (!trimmedEmail || !trimmedPassword) return;
    // here you would call your real login API and store auth state/token
    navigate("/app");
  }

  return (
    <div className="auth-root">
      <div className="auth-card">
        <div className="auth-logo-row">
          <div className="app-logo-mark">
            <img src="/logo.png" alt="App logo" className="app-logo-image" />
          </div>
        </div>
        <h1 className="auth-title">Log in</h1>
        <p className="auth-subtitle">Access your candidate assistant.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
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
              placeholder="Your password"
            />
          </label>
          <button type="submit" className="primary-button auth-submit">
            Log in
          </button>
        </form>
        <p className="auth-footer">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

