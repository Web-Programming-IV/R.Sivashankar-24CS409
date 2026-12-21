import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Sparkles, BarChart3, QrCode, Bot, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AdminLoginPage() {
  const { loginAdmin, registerAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regForm, setRegForm] = useState({ name: "", email: "", password: "", designation: "Librarian" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your admin email and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      await loginAdmin(email.trim(), password);
      toast.success("Welcome back, Admin!");
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.message || "Admin login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (!regForm.name.trim() || !regForm.email.trim() || !regForm.password) {
      setError("Name, email, and password are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (regForm.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      await registerAdmin(regForm);
      toast.success("Admin account created successfully!");
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err.message || "Admin registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode("login");
    setEmail("admin@smartlibrary.edu");
    setPassword("admin123");
    setError("");
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-content" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="brand-logo" style={{ width: 46, height: 46 }}>
            <Sparkles size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>Smart Library</h2>
            <span style={{ fontSize: 12, color: "rgba(226,232,255,0.75)" }}>Administrator Control Portal</span>
          </div>
        </div>

        <div className="auth-visual-content">
          <h1>Command Your Modern AI Library</h1>
          <p>
            Manage inventory, monitor real-time circulation, automate overdue alerts and fines,
            and gain actionable insights with interactive analytics.
          </p>
          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <BarChart3 size={20} color="#a5b4fc" />
              <span>Interactive analytics & print-friendly reports</span>
            </div>
            <div className="auth-feature-item">
              <QrCode size={20} color="#93c5fd" />
              <span>Unique QR code labels generated for every book</span>
            </div>
            <div className="auth-feature-item">
              <Bot size={20} color="#c4b5fd" />
              <span>Smart Library Assistant powered by live catalog data</span>
            </div>
          </div>
        </div>

        <div className="auth-visual-content" style={{ fontSize: 12.5, color: "rgba(226,232,255,0.68)" }}>
          © {new Date().getFullYear()} Smart Library Management System • Role-Based Secure Access
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <span className="badge badge-primary">
              <ShieldCheck size={14} /> Admin Portal
            </span>
            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${mode === "login" ? "active" : ""}`}
                onClick={() => { setMode("login"); setError(""); }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === "register" ? "active" : ""}`}
                onClick={() => { setMode("register"); setError(""); }}
              >
                Register
              </button>
            </div>
          </div>

          <h2>{mode === "login" ? "Administrator Sign In" : "Register Admin Account"}</h2>
          <p className="auth-sub">
            {mode === "login"
              ? "Sign in with any valid email ID (new emails auto-create a secure admin account in MongoDB)."
              : "Create a new librarian/administrator account with JWT & bcrypt security."}
          </p>

          {error && <div className="form-error">{error}</div>}

          {mode === "login" ? (
            <form onSubmit={handleLogin} style={{ display: "grid", gap: 15 }}>
              <div className="form-group">
                <label htmlFor="admin-email">Admin Email</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Mail size={16} />
                  <input
                    id="admin-email"
                    type="email"
                    className="form-control"
                    placeholder="admin@smartlibrary.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="admin-password">Password</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Lock size={16} />
                  <input
                    id="admin-password"
                    type="password"
                    className="form-control"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%", padding: 12 }}>
                {loading ? "Signing In..." : "Sign In to Admin Dashboard"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: "grid", gap: 14 }}>
              <div className="form-group">
                <label>Full Name *</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <User size={16} />
                  <input
                    className="form-control"
                    placeholder="Dr. Evelyn Harper"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Admin Email *</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Mail size={16} />
                  <input
                    type="email"
                    className="form-control"
                    placeholder="librarian@smartlibrary.edu"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Designation</label>
                <input
                  className="form-control"
                  placeholder="Librarian"
                  value={regForm.designation}
                  onChange={(e) => setRegForm({ ...regForm, designation: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Password (min 6 chars) *</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Lock size={16} />
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Create a strong password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%", padding: 12 }}>
                {loading ? "Creating Account..." : "Register Admin Account"}
              </button>
            </form>
          )}

          <div className="demo-box">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div>
                <strong>Demo Admin:</strong> admin@smartlibrary.edu / admin123
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemo}>
                Fill
              </button>
            </div>
          </div>

          <div className="portal-switch">
            Are you a student? <Link to="/login/student">Go to Student Portal →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
