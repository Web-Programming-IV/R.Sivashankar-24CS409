import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeftRight,
  Search,
  CheckCircle2,
  IndianRupee,
  BellRing,
  Printer,
  RefreshCw,
} from "lucide-react";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";
import { useSocket } from "../context/SocketContext";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

export default function CirculationPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const { socket } = useSocket();

  const [records, setRecords] = useState([]);
  const [books, setBooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [finePerDay, setFinePerDay] = useState(10);
  const [loading, setLoading] = useState(true);

  const [defaultDue] = useState(() =>
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [minDueDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [issueForm, setIssueForm] = useState({
    bookId: searchParams.get("bookId") || "",
    studentId: "",
    dueDate: defaultDue,
    notes: "",
  });
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [recRes, bookRes, stuRes] = await Promise.all([
        api.get(`/circulation?status=${statusFilter}&search=${encodeURIComponent(search.trim())}`),
        api.get("/books"),
        api.get("/students"),
      ]);
      setRecords(recRes.records || []);
      setFinePerDay(recRes.finePerDay || 10);
      setBooks(bookRes.books || []);
      setStudents(stuRes.students || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadData, 180);
    return () => clearTimeout(t);
  }, [statusFilter, search]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData();
    socket.on("circulation:issued", refresh);
    socket.on("circulation:returned", refresh);
    socket.on("circulation:renewed", refresh);
    socket.on("circulation:fine_paid", refresh);
    return () => {
      socket.off("circulation:issued", refresh);
      socket.off("circulation:returned", refresh);
      socket.off("circulation:renewed", refresh);
      socket.off("circulation:fine_paid", refresh);
    };
  }, [socket, statusFilter, search]);

  const handleIssue = async (e) => {
    e.preventDefault();
    setIssueError("");
    if (!issueForm.bookId || !issueForm.studentId) {
      setIssueError("Please select both a book and a student.");
      return;
    }
    if (!issueForm.dueDate || new Date(issueForm.dueDate) <= new Date()) {
      setIssueError("Please select a valid future return due date.");
      return;
    }
    setIssuing(true);
    try {
      const res = await api.post("/circulation/issue", issueForm);
      toast.success(res.message);
      setIssueForm({ bookId: "", studentId: "", dueDate: defaultDue, notes: "" });
      await loadData();
    } catch (err) {
      setIssueError(err.message);
    } finally {
      setIssuing(false);
    }
  };

  const handleReturn = async (rec, finePaid = false) => {
    try {
      const res = await api.post(`/circulation/${rec._id}/return`, { finePaid });
      toast.success(res.message);
      if (res.rewardSummary?.newBadges?.length > 0) {
        toast.info(`Student unlocked ${res.rewardSummary.newBadges.length} new badge(s)!`);
      }
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePayFine = async (rec) => {
    try {
      const res = await api.post(`/circulation/${rec._id}/pay-fine`);
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRenew = async (rec) => {
    try {
      const res = await api.post(`/circulation/${rec._id}/renew`);
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSyncReminders = async () => {
    try {
      const res = await api.post("/circulation/sync-reminders");
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const selectedBook = books.find((b) => b._id === issueForm.bookId);

  return (
    <div>
      {/* Issue Book Card */}
      <div className="card no-print" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ArrowLeftRight size={19} color="var(--primary)" /> Issue a Book
            </h3>
            <p>
              Available quantity updates automatically. Late fine rate: <strong>₹{finePerDay}/day</strong>.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={handleSyncReminders}>
            <BellRing size={14} /> Run Due-Date Reminders
          </button>
        </div>

        {issueError && <div className="form-error">{issueError}</div>}

        <form onSubmit={handleIssue}>
          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label>Select Book *</label>
              <select
                className="form-control"
                value={issueForm.bookId}
                onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
                required
              >
                <option value="">— Choose a book —</option>
                {books.map((b) => (
                  <option key={b._id} value={b._id} disabled={b.availableQuantity <= 0}>
                    {b.bookId} — {b.title} ({b.availableQuantity > 0 ? `${b.availableQuantity} avail` : "Unavailable"})
                  </option>
                ))}
              </select>
              {selectedBook && (
                <span style={{ fontSize: 12, color: selectedBook.availableQuantity > 0 ? "#059669" : "#dc2626" }}>
                  {selectedBook.availableQuantity > 0
                    ? `${selectedBook.availableQuantity} of ${selectedBook.totalQuantity} copies in stock • Shelf ${selectedBook.shelfLocation}`
                    : "Out of stock — cannot be issued"}
                </span>
              )}
            </div>

            <div className="form-group">
              <label>Select Student *</label>
              <select
                className="form-control"
                value={issueForm.studentId}
                onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}
                required
              >
                <option value="">— Choose a student —</option>
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.studentId} — {s.name} ({s.department})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Return Due Date *</label>
              <input
                type="date"
                className="form-control"
                value={issueForm.dueDate}
                min={minDueDate}
                onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Notes (optional)</label>
              <input
                className="form-control"
                placeholder="Exam prep, lab reference..."
                value={issueForm.notes}
                onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={issuing}>
            <ArrowLeftRight size={15} /> {issuing ? "Issuing..." : "Issue Book Now"}
          </button>
        </form>
      </div>

      {/* Circulation Table */}
      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <div className="tabs">
              {[
                { key: "all", label: "All" },
                { key: "borrowed", label: "Borrowed" },
                { key: "overdue", label: "Overdue" },
                { key: "returned", label: "Returned" },
              ].map((t) => (
                <button
                  key={t.key}
                  className={`tab-btn ${statusFilter === t.key ? "active" : ""}`}
                  onClick={() => setStatusFilter(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="input-with-icon">
              <Search size={16} />
              <input
                className="form-control"
                placeholder="Search record, book, or student..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <button className="btn btn-secondary btn-sm no-print" onClick={() => window.print()}>
            <Printer size={14} /> Print Report
          </button>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading circulation records..." />
        ) : records.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No circulation records"
            message="No issue or return records match this filter."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Book</th>
                  <th>Student</th>
                  <th>Issued</th>
                  <th>Due Date</th>
                  <th>Returned</th>
                  <th>Status</th>
                  <th>Fine</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id}>
                    <td><strong>{r.recordId}</strong></td>
                    <td>
                      <strong style={{ display: "block" }}>{r.book?.title || "—"}</strong>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.book?.bookId}</span>
                    </td>
                    <td>
                      <strong style={{ display: "block" }}>{r.student?.name || "—"}</strong>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.student?.studentId}</span>
                    </td>
                    <td>{new Date(r.issueDate).toLocaleDateString()}</td>
                    <td>{new Date(r.dueDate).toLocaleDateString()}</td>
                    <td>{r.returnDate ? new Date(r.returnDate).toLocaleDateString() : "—"}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === "returned"
                            ? "badge-success"
                            : r.status === "overdue"
                              ? "badge-danger"
                              : "badge-info"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.fineAmount > 0 ? (
                        <span className={`badge ${r.finePaid ? "badge-success" : "badge-danger"}`}>
                          ₹{r.fineAmount} {r.finePaid ? "Paid" : "Unpaid"}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="no-print">
                      <div className="table-actions">
                        {r.status !== "returned" && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleReturn(r, r.fineAmount > 0)}
                              title="Mark Returned"
                            >
                              <CheckCircle2 size={14} /> Return
                            </button>
                            {r.status === "borrowed" && (
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleRenew(r)}
                                title="Renew +7 days"
                              >
                                <RefreshCw size={13} />
                              </button>
                            )}
                          </>
                        )}
                        {r.fineAmount > 0 && !r.finePaid && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handlePayFine(r)}
                            title="Mark Fine Paid"
                          >
                            <IndianRupee size={13} /> Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
