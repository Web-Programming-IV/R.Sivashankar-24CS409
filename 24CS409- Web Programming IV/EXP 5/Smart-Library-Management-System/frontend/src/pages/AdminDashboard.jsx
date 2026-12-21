import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  BookCheck,
  ArrowLeftRight,
  Users,
  AlertTriangle,
  IndianRupee,
  Plus,
  TrendingUp,
  Clock,
  FileBarChart2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import StatCard from "../components/StatCard";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const CHART_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#2563eb",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#4338ca",
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get("/dashboard/admin");
        setData(res);
      } catch (err) {
        setError(err.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();

    if (!socket) return undefined;
    socket.on("dashboard:refresh", loadDashboard);
    return () => {
      socket.off("dashboard:refresh", loadDashboard);
    };
  }, [socket]);

  if (loading) return <LoadingSpinner message="Loading live library analytics..." />;
  if (error) return <div className="form-error">{error}</div>;

  const { stats, monthlyStats, categoryDistribution, popularBooks, recentlyAdded, recentActivity } = data;

  return (
    <div>
      <section className="hero-banner">
        <div>
          <h2>Welcome back, {user?.name || "Admin"} 👋</h2>
          <p>
            Here is your live Smart Library overview across {stats.totalBookTitles} book titles
            ({stats.totalCopies} total copies), {stats.totalStudents} students, and active circulation.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/circulation" className="btn btn-white">
            <ArrowLeftRight size={16} /> Issue / Return Book
          </Link>
          <Link to="/books" className="btn btn-ghost-light">
            <Plus size={16} /> Manage Books
          </Link>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard
          label="Total Books"
          value={stats.totalCopies}
          sub={`${stats.totalBookTitles} unique titles`}
          icon={BookOpen}
          gradient="var(--gradient-purple)"
        />
        <StatCard
          label="Available Books"
          value={stats.availableBooks}
          sub="Ready to issue now"
          icon={BookCheck}
          gradient="var(--gradient-emerald)"
        />
        <StatCard
          label="Issued Books"
          value={stats.issuedBooks}
          sub="Currently borrowed"
          icon={ArrowLeftRight}
          gradient="var(--gradient-blue)"
        />
        <StatCard
          label="Registered Students"
          value={stats.totalStudents}
          sub="Active library members"
          icon={Users}
          gradient="var(--gradient-cyan)"
        />
        <StatCard
          label="Overdue Books"
          value={stats.overdueBooks}
          sub="Needs follow-up"
          icon={AlertTriangle}
          gradient="var(--gradient-rose)"
        />
        <StatCard
          label="Fine Collection"
          value={`₹${stats.totalFineCollected}`}
          sub={`₹${stats.pendingFineAmount} pending`}
          icon={IndianRupee}
          gradient="var(--gradient-amber)"
        />
      </section>

      <section className="grid-charts">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Monthly Book Issue Statistics</h3>
              <p>Issued vs. returned trend over the last 6 months</p>
            </div>
            <Link to="/reports" className="btn btn-secondary btn-sm">
              <FileBarChart2 size={14} /> Reports
            </Link>
          </div>
          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer>
              <AreaChart data={monthlyStats} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="issuedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="returnedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-color)",
                    borderRadius: 12,
                    color: "var(--text-primary)",
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="issued"
                  name="Books Issued"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#issuedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="returned"
                  name="Books Returned"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#returnedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Category-wise Distribution</h3>
              <p>Titles across library subjects</p>
            </div>
          </div>
          {categoryDistribution.length === 0 ? (
            <EmptyState title="No categories yet" message="Add books to visualize distribution." />
          ) : (
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={categoryDistribution.slice(0, 8)}
                    dataKey="titles"
                    nameKey="category"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {categoryDistribution.slice(0, 8).map((entry, index) => (
                      <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-color)",
                      borderRadius: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <TrendingUp size={18} color="var(--primary)" /> Most Popular Books
              </h3>
              <p>Highest borrowing demand across students</p>
            </div>
            <Link to="/books" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {popularBooks.map((book, idx) => (
              <Link
                key={book._id}
                to={`/books/${book._id}`}
                className="chat-mini-book"
                style={{ alignItems: "center" }}
              >
                <span style={{ width: 24, fontWeight: 800, color: "var(--primary)", textAlign: "center" }}>
                  #{idx + 1}
                </span>
                <img src={book.coverImage} alt={book.title} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, display: "block" }}>{book.title}</strong>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {book.author} • {book.category}
                  </span>
                </div>
                <span className="badge badge-primary">{book.timesBorrowed} borrows</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Clock size={18} color="var(--primary)" /> Recently Added Books
              </h3>
              <p>Latest additions to the collection</p>
            </div>
            <Link to="/books" className="btn btn-secondary btn-sm">Catalog</Link>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {recentlyAdded.map((book) => (
              <Link
                key={book._id}
                to={`/books/${book._id}`}
                className="chat-mini-book"
                style={{ alignItems: "center" }}
              >
                <img src={book.coverImage} alt={book.title} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, display: "block" }}>{book.title}</strong>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {book.bookId} • {book.author}
                  </span>
                </div>
                <span className={`badge ${book.availableQuantity > 0 ? "badge-success" : "badge-warning"}`}>
                  {book.availableQuantity}/{book.totalQuantity} avail
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Recent Circulation Activity</h3>
            <p>Latest book issue and return transactions</p>
          </div>
          <Link to="/circulation" className="btn btn-secondary btn-sm">Manage Circulation</Link>
        </div>
        {recentActivity.length === 0 ? (
          <EmptyState title="No transactions yet" message="Issue a book to see circulation activity here." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Record ID</th>
                  <th>Book</th>
                  <th>Student</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Fine</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((rec) => (
                  <tr key={rec._id}>
                    <td><strong>{rec.recordId}</strong></td>
                    <td>{rec.book?.title || "—"}</td>
                    <td>{rec.student?.name || "—"}</td>
                    <td>{new Date(rec.issueDate).toLocaleDateString()}</td>
                    <td>{new Date(rec.dueDate).toLocaleDateString()}</td>
                    <td>
                      <span
                        className={`badge ${
                          rec.status === "returned"
                            ? "badge-success"
                            : rec.status === "overdue"
                              ? "badge-danger"
                              : "badge-info"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td>{rec.fineAmount > 0 ? `₹${rec.fineAmount}${rec.finePaid ? " (Paid)" : ""}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
