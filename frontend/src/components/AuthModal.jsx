import React, { useState } from "react";
import { X } from "lucide-react";
import { api, setStoredToken } from "../api.js";

export default function AuthModal({ onClose, onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data =
        mode === "register"
          ? await api.register({ username, email, password })
          : await api.login({ identifier, password });
      setStoredToken(data.token);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
            {mode === "login" ? "Sign in to SkyPulse" : "Create a free account"}
          </h2>
          <button className="btn" style={{ padding: 6 }} onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p className="muted-text" style={{ marginTop: 0, marginBottom: 14 }}>
          Logging in is optional. An account lets you pin cities to watch, save unit preferences, and track your activity checks.
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "register" ? (
            <>
              <div className="form-field">
                <label>Username</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  placeholder="e.g. giabao"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Email</label>
                <input
                  type="email"
                  required
                  placeholder="student@neu.edu.vn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="form-field">
              <label>Username or Email</label>
              <input
                type="text"
                required
                placeholder="Enter username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label>Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="error-text">{error}</div>}

          <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div style={{ marginTop: 14, textAlign: "center", fontSize: "0.86rem" }}>
          {mode === "login" ? (
            <span className="muted-text">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 700, cursor: "pointer" }}
              >
                Create one
              </button>
            </span>
          ) : (
            <span className="muted-text">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 700, cursor: "pointer" }}
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
