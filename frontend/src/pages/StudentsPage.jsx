import { useEffect, useState } from "react";
import { Search, Plus, Eye, Edit3, Trash2, X, Users, BookOpen } from "lucide-react";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LoadingSpinner from "../components/LoadingSpinner";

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

const EMPTY_FORM = {
  studentId: "",
  name: "",
  email: "",
  password: "",
  department: "Computer Science",
  year: "1st Year",
  phone: "",
  readingPreferences: "",
};

export default function StudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [year, setYear] = useState("all");
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [detailData, setDetailData] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search: search.trim(), department, year });
      const data = await api.get(`/students?${params.toString()}`);
      setStudents(data.students || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchStudents, 200);
    return () => clearTimeout(t);
  }, [search, department, year]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      studentId: s.studentId,
      name: s.name,
      email: s.email,
      password: "",
      department: s.department,
      year: s.year,
      phone: s.phone || "",
      readingPreferences: (s.readingPreferences || []).join(", "),
    });
    setFormError("");
    setFormOpen(true);
  };

  const viewDetails = async (s) => {
    try {
      const data = await api.get(`/students/${s._id}`);
      setDetailData(data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      if (editing) {
        const payload = { ...form };
        delete payload.password;
        await api.put(`/students/${editing._id}`, payload);
        toast.success("Student updated.");
      } else {
        await api.post("/students", form);
        toast.success("Student registered.");
      }
      setFormOpen(false);
      await fetchStudents();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/students/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await fetchStudents();
    } catch (err) {
      toast.error(err.message);
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="toolbar">
          <div className="filter-group">
            <div className="input-with-icon">
              <Search size={16} />
              <input
                className="form-control"
                placeholder="Search name, Student ID, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-control compact"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="all">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select
              className="form-control compact"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="all">All Years</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            <Plus size={15} /> Add Student
          </button>
        </div>
        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Showing <strong>{students.length}</strong> registered student(s)
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner message="Loading students..." />
        ) : students.length === 0 ? (
          <EmptyState icon={Users} title="No students found" message="Add a student or adjust your search filters." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Active Loans</th>
                  <th>Points</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar-circle">{s.name[0]?.toUpperCase()}</div>
                        <div>
                          <strong style={{ display: "block" }}>{s.name}</strong>
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{s.email}</span>
                        </div>
                      </div>
                    </td>
                    <td><strong>{s.studentId}</strong></td>
                    <td>{s.department}</td>
                    <td><span className="badge badge-info">{s.year}</span></td>
                    <td>
                      <span className={`badge ${s.activeBorrowedCount > 0 ? "badge-warning" : "badge-success"}`}>
                        {s.activeBorrowedCount} active
                      </span>
                    </td>
                    <td><span className="badge badge-primary">{s.readingPoints} pts</span></td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => viewDetails(s)} title="View Profile & History">
                          <Eye size={14} />
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)} title="Edit">
                          <Edit3 size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(s)} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="modal-backdrop" onClick={() => setFormOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editing ? `Edit Student (${editing.studentId})` : "Register New Student"}</h3>
              <button className="icon-btn" onClick={() => setFormOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && <div className="form-error">{formError}</div>}
                <div className="form-grid">
                  <div className="form-group">
                    <label>Student ID *</label>
                    <input
                      className="form-control"
                      placeholder="STU-2026-010"
                      value={form.studentId}
                      disabled={Boolean(editing)}
                      onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Full Name *</label>
                    <input
                      className="form-control"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                  {!editing && (
                    <div className="form-group">
                      <label>Password (min 6 chars) *</label>
                      <input
                        type="password"
                        className="form-control"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                      />
                    </div>
                  )}
                  <div className="form-group">
                    <label>Department *</label>
                    <select
                      className="form-control"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                    >
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Year *</label>
                    <select
                      className="form-control"
                      value={form.year}
                      onChange={(e) => setForm({ ...form, year: e.target.value })}
                    >
                      {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label>Phone</label>
                    <input
                      className="form-control"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label>Reading Preferences (comma separated)</label>
                    <input
                      className="form-control"
                      placeholder="Programming, Artificial Intelligence, Database"
                      value={form.readingPreferences}
                      onChange={(e) => setForm({ ...form, readingPreferences: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Update Student" : "Add Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {detailData && (
        <div className="modal-backdrop" onClick={() => setDetailData(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="avatar-circle">{detailData.student.name[0]}</div>
                <div>
                  <h3>{detailData.student.name}</h3>
                  <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    {detailData.student.studentId} • {detailData.student.department} ({detailData.student.year})
                  </span>
                </div>
              </div>
              <button className="icon-btn" onClick={() => setDetailData(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="meta-chips" style={{ marginTop: 0 }}>
                <div className="meta-chip">
                  <span>Email</span>
                  <strong>{detailData.student.email}</strong>
                </div>
                <div className="meta-chip">
                  <span>Reading Points</span>
                  <strong>{detailData.student.readingPoints} pts</strong>
                </div>
                <div className="meta-chip">
                  <span>Books Returned</span>
                  <strong>{detailData.student.totalBooksReturned}</strong>
                </div>
                <div className="meta-chip">
                  <span>Badges Earned</span>
                  <strong>{detailData.achievements.length}</strong>
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <strong style={{ fontSize: 13, display: "block", marginBottom: 6 }}>Reading Preferences:</strong>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {detailData.student.readingPreferences?.length
                    ? detailData.student.readingPreferences.map((p) => (
                        <span key={p} className="badge badge-primary">{p}</span>
                      ))
                    : <span style={{ fontSize: 13, color: "var(--text-muted)" }}>None selected</span>}
                </div>
              </div>

              <h4 style={{ fontSize: 14, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <BookOpen size={15} /> Borrowing History ({detailData.records.length})
              </h4>
              {detailData.records.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No borrowing records yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Record</th>
                        <th>Book</th>
                        <th>Issued</th>
                        <th>Due</th>
                        <th>Status</th>
                        <th>Fine</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailData.records.map((r) => (
                        <tr key={r._id}>
                          <td>{r.recordId}</td>
                          <td>{r.book?.title || "—"}</td>
                          <td>{new Date(r.issueDate).toLocaleDateString()}</td>
                          <td>{new Date(r.dueDate).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${r.status === "returned" ? "badge-success" : r.status === "overdue" ? "badge-danger" : "badge-info"}`}>
                              {r.status}
                            </span>
                          </td>
                          <td>{r.fineAmount > 0 ? `₹${r.fineAmount}` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Student"
        message={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.studentId})?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
