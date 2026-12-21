import { useEffect, useState } from "react";
import { Printer, Download, FileBarChart2 } from "lucide-react";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ReportsPage() {
  const toast = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [circulation, setCirculation] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [d, c] = await Promise.all([
          api.get("/dashboard/admin"),
          api.get("/circulation"),
        ]);
        setDashboard(d);
        setCirculation(c.records || []);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const exportCsv = async () => {
    try {
      await api.downloadCsv("/books/export/csv", "smart-library-inventory-report.csv");
      toast.success("Inventory CSV exported!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner message="Generating library reports..." />;
  if (!dashboard) return null;

  const { stats, categoryDistribution, popularBooks } = dashboard;
  const overdueList = circulation.filter((r) => r.status === "overdue");

  return (
    <div>
      <div className="card no-print" style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <FileBarChart2 size={19} color="var(--primary)" /> Print-Friendly Library Reports
            </h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Generated on {new Date().toLocaleString()}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={exportCsv}>
              <Download size={15} /> Export Books CSV
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Print Report
            </button>
          </div>
        </div>
      </div>

      <div className="card report-section" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 22, marginBottom: 4 }}>Smart Library Executive Summary</h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 18 }}>
          Report Date: {new Date().toLocaleDateString()}
        </p>
        <div className="meta-chips" style={{ margin: 0 }}>
          <div className="meta-chip"><span>Unique Titles</span><strong>{stats.totalBookTitles}</strong></div>
          <div className="meta-chip"><span>Total Copies</span><strong>{stats.totalCopies}</strong></div>
          <div className="meta-chip"><span>Available Copies</span><strong>{stats.availableBooks}</strong></div>
          <div className="meta-chip"><span>Currently Issued</span><strong>{stats.issuedBooks}</strong></div>
          <div className="meta-chip"><span>Registered Students</span><strong>{stats.totalStudents}</strong></div>
          <div className="meta-chip"><span>Overdue Books</span><strong>{stats.overdueBooks}</strong></div>
          <div className="meta-chip"><span>Fines Collected</span><strong>₹{stats.totalFineCollected}</strong></div>
          <div className="meta-chip"><span>Pending Fines</span><strong>₹{stats.pendingFineAmount}</strong></div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card report-section">
          <h3 style={{ marginBottom: 14 }}>Category Inventory Breakdown</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Titles</th>
                  <th>Total Copies</th>
                  <th>Available</th>
                </tr>
              </thead>
              <tbody>
                {categoryDistribution.map((c) => (
                  <tr key={c.category}>
                    <td><strong>{c.category}</strong></td>
                    <td>{c.titles}</td>
                    <td>{c.copies}</td>
                    <td>{c.available}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card report-section">
          <h3 style={{ marginBottom: 14 }}>Most Borrowed Books</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Category</th>
                  <th>Borrows</th>
                </tr>
              </thead>
              <tbody>
                {popularBooks.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <strong>{b.title}</strong>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{b.author}</div>
                    </td>
                    <td>{b.category}</td>
                    <td><strong>{b.timesBorrowed}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card report-section">
        <h3 style={{ marginBottom: 14 }}>Overdue Books & Fine Status ({overdueList.length})</h3>
        {overdueList.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No overdue books at this time.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Book</th>
                  <th>Student</th>
                  <th>Due Date</th>
                  <th>Fine Amount</th>
                  <th>Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {overdueList.map((r) => (
                  <tr key={r._id}>
                    <td>{r.recordId}</td>
                    <td>{r.book?.title}</td>
                    <td>{r.student?.name} ({r.student?.studentId})</td>
                    <td>{new Date(r.dueDate).toLocaleDateString()}</td>
                    <td><strong>₹{r.fineAmount}</strong></td>
                    <td>{r.finePaid ? "Paid" : "Pending"}</td>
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
