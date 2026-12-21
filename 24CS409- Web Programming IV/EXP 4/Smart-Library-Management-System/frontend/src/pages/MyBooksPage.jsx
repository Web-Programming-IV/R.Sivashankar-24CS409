import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookMarked, Clock, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

export default function MyBooksPage() {
  const toast = useToast();
  const [data, setData] = useState({ currentBorrowed: [], returnedHistory: [] });
  const [tab, setTab] = useState("current");
  const [loading, setLoading] = useState(true);
  const [renewingId, setRenewingId] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students/me/history");
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleRenew = async (recId) => {
    setRenewingId(recId);
    try {
      const res = await api.post(`/circulation/${recId}/renew`);
      toast.success(res.message);
      await loadHistory();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRenewingId(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your borrowing records..." />;

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="tabs">
            <button
              className={`tab-btn ${tab === "current" ? "active" : ""}`}
              onClick={() => setTab("current")}
            >
              Currently Borrowed ({data.currentBorrowed.length})
            </button>
            <button
              className={`tab-btn ${tab === "history" ? "active" : ""}`}
              onClick={() => setTab("history")}
            >
              Borrowing History ({data.returnedHistory.length})
            </button>
          </div>
          <Link to="/books" className="btn btn-primary btn-sm">Browse More Books</Link>
        </div>
      </div>

      {tab === "current" ? (
        data.currentBorrowed.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={BookMarked}
              title="No books currently borrowed"
              message="Visit the catalog or ask the AI Assistant to discover great reads!"
              action={<Link to="/books" className="btn btn-primary btn-sm">Explore Catalog</Link>}
            />
          </div>
        ) : (
          <div className="grid-2">
            {data.currentBorrowed.map((r) => {
              const isOverdue = r.status === "overdue";
              const daysLeft = Math.ceil(
                (new Date(r.dueDate).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000
              );
              return (
                <div key={r._id} className="card" style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <img
                    src={r.book?.coverImage}
                    alt={r.book?.title}
                    style={{ width: 82, height: 112, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span className="badge badge-primary" style={{ marginBottom: 6 }}>
                      {r.recordId}
                    </span>
                    <Link to={`/books/${r.book?._id}`} style={{ display: "block", fontSize: 17, fontWeight: 700, marginBottom: 3 }}>
                      {r.book?.title}
                    </Link>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 8 }}>
                      by {r.book?.author} • Shelf {r.book?.shelfLocation}
                    </p>
                    <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>
                      Issued: {new Date(r.issueDate).toLocaleDateString()} • Due: <strong>{new Date(r.dueDate).toLocaleDateString()}</strong>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {isOverdue ? (
                        <span className="badge badge-danger">
                          <AlertTriangle size={12} /> Overdue ({Math.abs(daysLeft)}d) • Fine ₹{r.fineAmount}
                        </span>
                      ) : (
                        <>
                          <span className={`badge ${daysLeft <= 3 ? "badge-warning" : "badge-info"}`}>
                            <Clock size={12} /> {daysLeft === 0 ? "Due today" : `${daysLeft} day(s) remaining`}
                          </span>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={renewingId === r._id || r.renewalCount >= 2}
                            onClick={() => handleRenew(r._id)}
                          >
                            <RefreshCw size={13} /> {r.renewalCount >= 2 ? "Max Renewed" : "Renew +7d"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="card">
          {data.returnedHistory.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No returned books yet" message="Books you return will appear in your history along with points earned." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Book</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Returned Date</th>
                    <th>Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {data.returnedHistory.map((r) => (
                    <tr key={r._id}>
                      <td><strong>{r.recordId}</strong></td>
                      <td>
                        <Link to={`/books/${r.book?._id}`} style={{ fontWeight: 600 }}>
                          {r.book?.title}
                        </Link>
                      </td>
                      <td>{new Date(r.issueDate).toLocaleDateString()}</td>
                      <td>{new Date(r.dueDate).toLocaleDateString()}</td>
                      <td>{r.returnDate ? new Date(r.returnDate).toLocaleDateString() : "—"}</td>
                      <td>
                        {r.fineAmount > 0 ? (
                          <span className={`badge ${r.finePaid ? "badge-success" : "badge-danger"}`}>
                            ₹{r.fineAmount} {r.finePaid ? "Paid" : "Pending"}
                          </span>
                        ) : (
                          <span className="badge badge-success">On Time</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
