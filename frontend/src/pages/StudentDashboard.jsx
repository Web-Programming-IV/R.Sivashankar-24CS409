import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookMarked,
  Flame,
  Trophy,
  Award,
  Bot,
  QrCode,
  Sparkles,
  Clock,
  RefreshCw,
} from "lucide-react";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatCard from "../components/StatCard";
import BookCard from "../components/BookCard";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

export default function StudentDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [renewingId, setRenewingId] = useState(null);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/dashboard/student");
      setData(res);
    } catch (err) {
      toast.error(err.message || "Failed to load student dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleRenew = async (recordId) => {
    setRenewingId(recordId);
    try {
      const res = await api.post(`/circulation/${recordId}/renew`);
      toast.success(res.message);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRenewingId(null);
    }
  };

  if (loading) return <LoadingSpinner message="Preparing your personalized reading hub..." />;
  if (!data) return <div className="form-error">Unable to load dashboard data.</div>;

  const { student, stats, currentBorrowed, recommendedBooks, recentlyAdded, leaderboard } = data;
  const challengePct = Math.min(100, Math.round((stats.returnedThisMonth / (stats.monthlyGoal || 4)) * 100));

  return (
    <div>
      <section className="hero-banner">
        <div>
          <h2>Hello, {student?.name?.split(" ")[0]}! Ready to explore? 📚</h2>
          <p>
            {student?.studentId} • {student?.department} ({student?.year}).
            {stats.pendingFines > 0
              ? ` You have ₹${stats.pendingFines} in pending late fines.`
              : " You're in great standing — keep your reading streak alive!"}
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/assistant" className="btn btn-white">
            <Bot size={16} /> Ask AI Assistant
          </Link>
          <Link to="/qr-scanner" className="btn btn-ghost-light">
            <QrCode size={16} /> Scan Book QR
          </Link>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard
          label="Currently Borrowed"
          value={stats.currentlyBorrowed}
          sub={stats.overdueCount > 0 ? `${stats.overdueCount} overdue!` : "All on schedule"}
          icon={BookMarked}
          gradient={stats.overdueCount > 0 ? "var(--gradient-rose)" : "var(--gradient-blue)"}
        />
        <StatCard
          label="Reading Points"
          value={stats.readingPoints}
          sub={stats.rank ? `Rank #${stats.rank} on leaderboard` : "Earn points on returns"}
          icon={Trophy}
          gradient="var(--gradient-purple)"
        />
        <StatCard
          label="Reading Streak"
          value={`${stats.currentStreak}x`}
          sub={`${stats.totalBooksReturned} total books returned`}
          icon={Flame}
          gradient="var(--gradient-amber)"
        />
        <StatCard
          label="Badges Earned"
          value={stats.badgeCount}
          sub="View rewards & progress"
          icon={Award}
          gradient="var(--gradient-emerald)"
        />
      </section>

      <section className="grid-charts">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Currently Borrowed Books</h3>
              <p>Keep track of due dates and renew eligible loans</p>
            </div>
            <Link to="/my-books" className="btn btn-secondary btn-sm">Full History</Link>
          </div>

          {currentBorrowed.length === 0 ? (
            <EmptyState
              icon={BookMarked}
              title="No active loans"
              message="Browse the catalog or ask the Smart Library Assistant to find your next great read."
              action={<Link to="/books" className="btn btn-primary btn-sm">Browse Books</Link>}
            />
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {currentBorrowed.map((rec) => {
                const isOverdue = rec.status === "overdue";
                const daysDiff = Math.ceil(
                  (new Date(rec.dueDate).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) /
                    (1000 * 60 * 60 * 24)
                );
                return (
                  <div
                    key={rec._id}
                    className="chat-mini-book"
                    style={{ alignItems: "center", padding: 12 }}
                  >
                    <img src={rec.book?.coverImage} alt={rec.book?.title} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link to={`/books/${rec.book?._id}`} style={{ fontWeight: 700, fontSize: 14.5 }}>
                        {rec.book?.title}
                      </Link>
                      <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
                        {rec.book?.author} • Due {new Date(rec.dueDate).toLocaleDateString()}
                      </div>
                      <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {isOverdue ? (
                          <span className="badge badge-danger">
                            Overdue by {Math.abs(daysDiff)}d • Fine: ₹{rec.fineAmount}
                          </span>
                        ) : (
                          <span className={`badge ${daysDiff <= 3 ? "badge-warning" : "badge-info"}`}>
                            <Clock size={12} /> {daysDiff === 0 ? "Due today" : `${daysDiff} day(s) left`}
                          </span>
                        )}
                      </div>
                    </div>
                    {!isOverdue && (
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={renewingId === rec._id}
                        onClick={() => handleRenew(rec._id)}
                      >
                        <RefreshCw size={13} /> {renewingId === rec._id ? "..." : "Renew"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: "grid", gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Monthly Reading Challenge</h3>
                <p>{stats.returnedThisMonth} of {stats.monthlyGoal} books completed this month</p>
              </div>
              <span className="badge badge-primary">{challengePct}%</span>
            </div>
            <div className="progress-track" style={{ marginBottom: 12 }}>
              <div className="progress-fill" style={{ width: `${challengePct}%` }} />
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              Return books on time for +30 reading points and keep your streak growing.
            </p>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3>Top Readers</h3>
                <p>Campus leaderboard preview</p>
              </div>
              <Link to="/rewards" className="btn btn-secondary btn-sm">See All</Link>
            </div>
            <div style={{ display: "grid", gap: 9 }}>
              {leaderboard.map((entry) => (
                <div
                  key={entry._id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: String(entry._id) === String(student?._id) ? "var(--primary-soft)" : "var(--bg-surface-alt)",
                  }}
                >
                  <strong style={{ width: 24, color: entry.rank <= 3 ? "var(--primary)" : "var(--text-muted)" }}>
                    #{entry.rank}
                  </strong>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{entry.name}</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{entry.department}</div>
                  </div>
                  <span className="badge badge-primary">{entry.readingPoints} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={19} color="var(--primary)" /> Recommended For You
            </h3>
            <p>
              Curated from your reading interests:{" "}
              {student?.readingPreferences?.length ? student.readingPreferences.join(", ") : "Most Popular Books"}
            </p>
          </div>
          <Link to="/profile" className="btn btn-secondary btn-sm">Edit Interests</Link>
        </div>
        <div className="books-grid">
          {recommendedBooks.map((book) => (
            <BookCard key={book._id} book={book} />
          ))}
        </div>
      </section>

      <section>
        <div className="card-header">
          <div>
            <h3>Recently Added Books</h3>
            <p>Fresh arrivals in our Smart Library</p>
          </div>
          <Link to="/books" className="btn btn-secondary btn-sm">Explore Catalog</Link>
        </div>
        <div className="books-grid">
          {recentlyAdded.map((book) => (
            <BookCard key={book._id} book={book} />
          ))}
        </div>
      </section>
    </div>
  );
}
