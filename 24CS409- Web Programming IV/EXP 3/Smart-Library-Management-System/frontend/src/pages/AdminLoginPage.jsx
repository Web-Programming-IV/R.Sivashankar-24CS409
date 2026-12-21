import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Sparkles, BarChart3, QrCode, Bot } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your admin email and password.");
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

  const fillDemo = () => {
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
          <span className="badge badge-primary" style={{ marginBottom: 14 }}>
            <ShieldCheck size={14} /> Admin Portal
          </span>
          <h2>Administrator Sign In</h2>
          <p className="auth-sub">Sign in with any valid email ID (new emails auto-create a secure admin account in MongoDB).</p>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 15 }}>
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
