import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Clock,
  BookOpen,
  IndianRupee,
  Trophy,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const TYPE_STYLES = {
  overdue: { icon: AlertTriangle, bg: "var(--danger-soft)", color: "#dc2626", label: "Overdue" },
  due_soon: { icon: Clock, bg: "var(--warning-soft)", color: "#d97706", label: "Due Soon" },
  issue: { icon: BookOpen, bg: "var(--info-soft)", color: "#2563eb", label: "Book Issued" },
  return: { icon: CheckCircle2, bg: "var(--success-soft)", color: "#059669", label: "Returned" },
  new_book: { icon: Sparkles, bg: "var(--primary-soft)", color: "var(--primary)", label: "New Arrival" },
  fine: { icon: IndianRupee, bg: "var(--danger-soft)", color: "#e11d48", label: "Fine Status" },
  reward: { icon: Trophy, bg: "var(--warning-soft)", color: "#d97706", label: "Reward" },
  system: { icon: Bell, bg: "var(--primary-soft)", color: "var(--primary)", label: "Update" },
};

export default function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get("/notifications");
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeNotif = async (id) => {
    try {
      const target = notifications.find((n) => n._id === id);
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtered =
    filter === "unread"
      ? notifications.filter((n) => !n.isRead)
      : filter === "all"
        ? notifications
        : notifications.filter((n) => n.type === filter);

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="tabs">
            {[
              { k: "all", l: "All" },
              { k: "unread", l: "Unread" },
              { k: "overdue", l: "Overdue" },
              { k: "due_soon", l: "Due Soon" },
              { k: "issue", l: "Issued" },
              { k: "return", l: "Returned" },
              { k: "new_book", l: "New Books" },
            ].map((t) => (
              <button
                key={t.k}
                className={`tab-btn ${filter === t.k ? "active" : ""}`}
                onClick={() => setFilter(t.k)}
              >
                {t.l}
              </button>
            ))}
          </div>

          <button className="btn btn-secondary btn-sm" onClick={markAllRead}>
            <CheckCheck size={15} /> Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading notifications..." />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title="You're all caught up!"
            message="No notifications found for this filter."
          />
        </div>
      ) : (
        <div>
          {filtered.map((n) => {
            const meta = TYPE_STYLES[n.type] || TYPE_STYLES.system;
            const Icon = meta.icon;
            return (
              <div key={n._id} className={`notif-item ${!n.isRead ? "unread" : ""}`}>
                <div className="notif-icon" style={{ background: meta.bg, color: meta.color }}>
                  <Icon size={19} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                    <strong style={{ fontSize: 14.5 }}>{n.title}</strong>
                    <span className="badge badge-primary" style={{ fontSize: 10.5 }}>{meta.label}</span>
                    {!n.isRead && <span className="badge badge-danger" style={{ fontSize: 10 }}>New</span>}
                  </div>
                  <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 6 }}>
                    {n.message}
                  </p>
                  <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 12, color: "var(--text-muted)" }}>
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {n.relatedBook && (
                      <Link to={`/books/${n.relatedBook._id}`} style={{ color: "var(--primary)", fontWeight: 600 }}>
                        View Book →
                      </Link>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                  {!n.isRead && (
                    <button className="btn btn-secondary btn-sm" onClick={() => markRead(n._id)} title="Mark read">
                      <CheckCheck size={14} />
                    </button>
                  )}
                  <button className="btn btn-danger btn-sm" onClick={() => removeNotif(n._id)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
