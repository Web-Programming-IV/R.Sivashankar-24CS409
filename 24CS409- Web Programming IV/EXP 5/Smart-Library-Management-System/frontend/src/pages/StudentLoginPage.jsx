import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Mail,
  Lock,
  Sparkles,
  Trophy,
  BookOpen,
  Bot,
  User,
  Phone,
  IdCard,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Artificial Intelligence & DS",
  "Electronics & Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Business Administration",
];

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"];

const INTEREST_OPTIONS = [
  "Programming",
  "Database",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Cybersecurity",
  "Software Engineering",
  "Operating Systems",
  "Computer Networks",
  "Mathematics",
  "Self-Help",
];

export default function StudentLoginPage() {
  const { loginStudent, registerStudent } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [regForm, setRegForm] = useState({
    studentId: "",
    name: "",
    email: "",
    password: "",
    department: "Computer Science",
    year: "1st Year",
    phone: "",
    readingPreferences: ["Programming", "Artificial Intelligence"],
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const togglePref = (cat) => {
    setRegForm((prev) => ({
      ...prev,
      readingPreferences: prev.readingPreferences.includes(cat)
        ? prev.readingPreferences.filter((c) => c !== cat)
        : [...prev.readingPreferences, cat],
    }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password) {
      setError("Please enter your Student ID or email and password.");
      return;
    }
    setLoading(true);
    try {
      const user = await loginStudent(identifier.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate("/student/dashboard");
    } catch (err) {
      setError(err.message || "Student login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (!regForm.studentId.trim() || !regForm.name.trim() || !regForm.email.trim() || !regForm.password) {
      setError("Please fill all required registration fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (regForm.phone && !/^[0-9+\-\s]{7,15}$/.test(regForm.phone.trim())) {
      setError("Please enter a valid phone number (7-15 digits).");
      return;
    }
    if (regForm.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    setLoading(true);
    try {
      const user = await registerStudent(regForm);
      toast.success(`Account created! Welcome, ${user.name}!`);
      navigate("/student/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode("login");
    setIdentifier("aarav@student.edu");
    setPassword("student123");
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
            <span style={{ fontSize: 12, color: "rgba(226,232,255,0.75)" }}>AI-Powered Student Portal</span>
          </div>
        </div>

        <div className="auth-visual-content">
          <h1>Discover Books Smarter, Read Better</h1>
          <p>
            Track your borrowed books, receive automatic due-date reminders, chat with the
            Smart Library Assistant, earn achievement badges, and climb the campus leaderboard.
          </p>
          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <BookOpen size={20} color="#a5b4fc" />
              <span>Personalized book recommendations based on your interests</span>
            </div>
            <div className="auth-feature-item">
              <Bot size={20} color="#c4b5fd" />
              <span>Instant AI Assistant for finding books & authors</span>
            </div>
            <div className="auth-feature-item">
              <Trophy size={20} color="#fde68a" />
              <span>Reading streaks, monthly challenges & badges</span>
            </div>
          </div>
        </div>

        <div className="auth-visual-content" style={{ fontSize: 12.5, color: "rgba(226,232,255,0.68)" }}>
          © {new Date().getFullYear()} Smart Library Management System • Student Learning Hub
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card" style={{ maxWidth: mode === "register" ? 560 : 470 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <span className="badge badge-info">
              <GraduationCap size={14} /> Student Portal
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

          <h2>{mode === "login" ? "Student Sign In" : "Create Student Account"}</h2>
          <p className="auth-sub">
            {mode === "login"
              ? "Sign in with any valid email ID (new emails auto-create a student profile) or your Student ID."
              : "Join Smart Library to track borrowings and unlock reading rewards."}
          </p>

          {error && <div className="form-error">{error}</div>}

          {mode === "login" ? (
            <form onSubmit={handleLogin} style={{ display: "grid", gap: 15 }}>
              <div className="form-group">
                <label htmlFor="stu-id">Student ID or Email</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Mail size={16} />
                  <input
                    id="stu-id"
                    className="form-control"
                    placeholder="e.g., STU-2026-001 or aarav@student.edu"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="stu-pw">Password</label>
                <div className="input-with-icon" style={{ maxWidth: "none" }}>
                  <Lock size={16} />
                  <input
                    id="stu-pw"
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
                {loading ? "Signing In..." : "Sign In to Student Dashboard"}
              </button>

              <div className="demo-box">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <strong>Demo Student:</strong> aarav@student.edu / student123
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemo}>
                    Fill
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="form-grid" style={{ marginBottom: 14 }}>
                <div className="form-group">
                  <label>Student ID *</label>
                  <div className="input-with-icon" style={{ maxWidth: "none" }}>
                    <IdCard size={16} />
                    <input
                      className="form-control"
                      placeholder="STU-2026-101"
                      value={regForm.studentId}
                      onChange={(e) => setRegForm({ ...regForm, studentId: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Full Name *</label>
                  <div className="input-with-icon" style={{ maxWidth: "none" }}>
                    <User size={16} />
                    <input
                      className="form-control"
                      placeholder="Your full name"
                      value={regForm.name}
                      onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="you@student.edu"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Password (min 6 chars) *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Create strong password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Department *</label>
                  <select
                    className="form-control"
                    value={regForm.department}
                    onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Year *</label>
                  <select
                    className="form-control"
                    value={regForm.year}
                    onChange={(e) => setRegForm({ ...regForm, year: e.target.value })}
                  >
                    {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <div className="form-group full">
                  <label>Phone (optional)</label>
                  <div className="input-with-icon" style={{ maxWidth: "none" }}>
                    <Phone size={15} />
                    <input
                      className="form-control"
                      placeholder="10-digit mobile number"
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group full">
                  <label>Reading Preferences (select your interests)</label>
                  <div className="pref-grid">
                    {INTEREST_OPTIONS.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        className={`pref-pill ${regForm.readingPreferences.includes(cat) ? "selected" : ""}`}
                        onClick={() => togglePref(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%", padding: 12 }}>
                {loading ? "Creating Account..." : "Register & Enter Smart Library"}
              </button>
            </form>
          )}

          <div className="portal-switch">
            Are you a librarian / admin? <Link to="/login/admin">Go to Admin Login →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
