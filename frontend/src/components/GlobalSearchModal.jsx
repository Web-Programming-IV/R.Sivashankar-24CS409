import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X, BookOpen, GraduationCap } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function GlobalSearchModal({ open, onClose }) {
  const { role } = useAuth();
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState("all");
  const [category, setCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [results, setResults] = useState({ books: [], students: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    api.get("/books/meta/categories").then((d) => setCategories(d.categories || [])).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      if (!query.trim() && availability === "all" && category === "all") {
        setResults({ books: [], students: [] });
        return;
      }
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: query.trim(),
          availability,
          category,
        });
        const data = await api.get(`/search?${params.toString()}`);
        setResults({ books: data.books || [], students: data.students || [] });
      } catch {
        setResults({ books: [], students: [] });
      } finally {
        setLoading(false);
      }
    }, 240);
    return () => clearTimeout(handle);
  }, [query, availability, category, open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Search size={19} color="var(--primary)" />
            <h3>Global Library Search</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <div className="filter-group" style={{ marginBottom: 16 }}>
            <div className="input-with-icon" style={{ maxWidth: "none" }}>
              <Search size={16} />
              <input
                autoFocus
                className="form-control"
                placeholder="Search title, author, ISBN, Book ID, category, or student..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="form-control compact"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              className="form-control compact"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option value="all">Any Status</option>
              <option value="available">Available Only</option>
              <option value="issued">Unavailable / Issued</option>
            </select>
          </div>

          {loading && <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Searching library records...</p>}

          {!loading && results.books.length === 0 && results.students.length === 0 && (
            <p style={{ textAlign: "center", padding: "30px 10px", color: "var(--text-muted)", fontSize: 14 }}>
              {query.trim() || category !== "all" || availability !== "all"
                ? "No matching books or students found."
                : "Type a keyword above to search books, authors, ISBN, categories, or students."}
            </p>
          )}

          {results.books.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <h4 style={{ fontSize: 12.5, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <BookOpen size={14} /> Books ({results.books.length})
              </h4>
              <div style={{ display: "grid", gap: 8 }}>
                {results.books.map((b) => (
                  <Link
                    key={b._id}
                    to={`/books/${b._id}`}
                    onClick={onClose}
                    className="chat-mini-book"
                    style={{ alignItems: "center" }}
                  >
                    <img src={b.coverImage} alt={b.title} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ fontSize: 14, display: "block" }}>{b.title}</strong>
                      <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {b.author} • {b.category} • ISBN: {b.isbn}
                      </span>
                    </div>
                    <span className={`badge ${b.availableQuantity > 0 ? "badge-success" : "badge-warning"}`}>
                      {b.availableQuantity > 0 ? `${b.availableQuantity} Available` : "Issued"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {role === "admin" && results.students.length > 0 && (
            <div>
              <h4 style={{ fontSize: 12.5, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <GraduationCap size={14} /> Students ({results.students.length})
              </h4>
              <div style={{ display: "grid", gap: 8 }}>
                {results.students.map((s) => (
                  <Link
                    key={s._id}
                    to="/students"
                    onClick={onClose}
                    className="chat-mini-book"
                    style={{ alignItems: "center" }}
                  >
                    <div className="avatar-circle">{s.name[0]}</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ fontSize: 14, display: "block" }}>{s.name}</strong>
                      <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {s.studentId} • {s.department} ({s.year})
                      </span>
                    </div>
                    <span className="badge badge-primary">{s.readingPoints} pts</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
