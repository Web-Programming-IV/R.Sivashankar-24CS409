import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  ArrowLeftRight,
  Bot,
  QrCode,
  Bell,
  Trophy,
  UserCircle,
  FileBarChart2,
  LogOut,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  BookMarked,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useSocket } from "../context/SocketContext";
import GlobalSearchModal from "./GlobalSearchModal";

const PAGE_META = {
  "/admin/dashboard": { title: "Admin Dashboard", sub: "Real-time library analytics, circulation & insights" },
  "/student/dashboard": { title: "Student Dashboard", sub: "Your loans, personalized recommendations & rewards" },
  "/books": { title: "Book Catalog", sub: "Browse, search, filter, and manage library collection" },
  "/students": { title: "Student Management", sub: "Manage student accounts, history & preferences" },
  "/circulation": { title: "Issue & Return", sub: "Smart circulation, due-date tracking & fines" },
  "/my-books": { title: "My Borrowed Books", sub: "Active loans, renewals & reading history" },
  "/assistant": { title: "Smart Library Assistant", sub: "AI-powered catalog search & library help" },
  "/qr-scanner": { title: "QR Code Scanner", sub: "Scan book QR labels or lookup by Book ID" },
  "/notifications": { title: "Notifications", sub: "Reminders, overdue alerts & updates" },
  "/rewards": { title: "Reading Rewards", sub: "Points, streaks, badges & top readers leaderboard" },
  "/reports": { title: "Library Reports", sub: "Print-friendly summaries & CSV exports" },
  "/profile": { title: "My Profile", sub: "Account details, reading interests & security" },
};

export default function Layout({ children }) {
  const { user, role, logout, unreadCount, refreshUnreadCount } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { connected } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    refreshUnreadCount();
  }, [location.pathname, refreshUnreadCount]);

  const adminNav = [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/books", label: "Books Catalog", icon: BookOpen },
    { to: "/students", label: "Students", icon: Users },
    { to: "/circulation", label: "Issue & Return", icon: ArrowLeftRight },
    { to: "/reports", label: "Reports & Export", icon: FileBarChart2 },
  ];

  const studentNav = [
    { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/books", label: "Browse Books", icon: BookOpen },
    { to: "/my-books", label: "My Borrowed Books", icon: BookMarked },
    { to: "/rewards", label: "Reading Rewards", icon: Trophy },
  ];

  const sharedNav = [
    { to: "/assistant", label: "AI Assistant", icon: Bot },
    { to: "/qr-scanner", label: "QR Scanner", icon: QrCode },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    ...(role === "admin" ? [{ to: "/rewards", label: "Leaderboard", icon: Trophy }] : []),
    { to: "/profile", label: "Profile & Security", icon: UserCircle },
  ];

  const currentMeta =
    PAGE_META[location.pathname] ||
    (location.pathname.startsWith("/books/")
      ? { title: "Book Details", sub: "Full metadata, QR label & similar recommendations" }
      : { title: "Smart Library", sub: "AI-Powered Library Management System" });

  const handleLogout = () => {
    logout();
    navigate(role === "admin" ? "/login/admin" : "/login/student");
  };

  return (
    <div className="app-shell">
      <div
        className={`mobile-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <Sparkles size={21} />
          </div>
          <div className="brand-text">
            <h2>Smart Library</h2>
            <span>AI Management System</span>
          </div>
          <button
            className="mobile-menu-btn"
            style={{ marginLeft: "auto", background: "rgba(255,255,255,0.12)", color: "#fff", border: "none" }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">
            {role === "admin" ? "Administration" : "Student Portal"}
          </div>
          {(role === "admin" ? adminNav : studentNav).map((item) => (
            <NavLink key={item.to} to={item.to} className="nav-item" onClick={() => setSidebarOpen(false)}>
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="sidebar-section-label" style={{ marginTop: 10 }}>
            Smart Features
          </div>
          {sharedNav.map((item) => (
            <NavLink key={item.to} to={item.to} className="nav-item" onClick={() => setSidebarOpen(false)}>
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="avatar-circle">{user?.name?.[0]?.toUpperCase() || "U"}</div>
            <div className="sidebar-user-meta">
              <strong>{user?.name || "User"}</strong>
              <span>{role === "admin" ? user?.designation || "Admin" : user?.studentId || "Student"}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-title">
              <h1>{currentMeta.title}</h1>
              <p>{currentMeta.sub}</p>
            </div>
          </div>

          <div className="topbar-right">
            <span
              className={`badge ${connected ? "badge-success" : "badge-warning"}`}
              title={connected ? "Real-time Socket.IO connected" : "Waiting for real-time connection"}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: connected ? "#10b981" : "#f59e0b",
                }}
              />
              {connected ? "Live" : "Offline"}
            </span>

            <button
              className="global-search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="Global Search"
            >
              <Search size={16} />
              <span>Search books, ISBN, students...</span>
              <kbd>Ctrl K</kbd>
            </button>

            <button
              className="icon-btn"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              className="icon-btn"
              onClick={() => navigate("/notifications")}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="dot-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </button>

            <button
              className="topbar-profile-pill"
              onClick={() => navigate("/profile")}
              title="View Profile"
            >
              <div className="avatar-circle" style={{ width: 28, height: 28, fontSize: 12 }}>
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
              <span>{user?.name?.split(" ")[0] || "Account"}</span>
            </button>
          </div>
        </header>

        <main className="page-container">{children}</main>
      </div>

      {location.pathname !== "/assistant" && (
        <button
          className="ai-fab no-print"
          onClick={() => navigate("/assistant")}
          title="Ask Smart Library Assistant"
        >
          <Bot size={19} />
          <span>Ask AI</span>
        </button>
      )}

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
