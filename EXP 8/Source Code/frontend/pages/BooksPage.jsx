import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Download,
  Printer,
  LayoutGrid,
  List,
  Edit3,
  Trash2,
  Eye,
  X,
  BookOpen,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSocket } from "../context/SocketContext";
import BookCard from "../components/BookCard";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LoadingSpinner from "../components/LoadingSpinner";

const EMPTY_BOOK = {
  bookId: "",
  title: "",
  author: "",
  isbn: "",
  category: "Programming",
  publisher: "",
  publicationYear: new Date().getFullYear(),
  pages: 300,
  shelfLocation: "A-101",
  totalQuantity: 3,
  coverImage: "",
  description: "",
  tags: "",
};

export default function BooksPage() {
  const { role } = useAuth();
  const { socket } = useSocket();
  const isAdmin = role === "admin";
  const toast = useToast();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalItems: 0, hasNextPage: false, hasPrevPage: false });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(EMPTY_BOOK);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      const data = await api.get("/books/meta/categories");
      setCategories(data.categories || []);
    } catch {
      // ignore
    }
  };

  const fetchBooks = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        category,
        availability,
        sort,
        page: String(targetPage),
        limit: "12",
      });
      const data = await api.get(`/books?${params.toString()}`);
      setBooks(data.books || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      toast.error(err.message || "Failed to load books.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchBooks(page), 200);
    return () => clearTimeout(timer);
  }, [search, category, availability, sort, page]);

  useEffect(() => {
    if (!socket) return undefined;
    const onBookUpdated = ({ book }) => {
      if (!book?._id) return;
      setBooks((prev) => prev.map((b) => (b._id === book._id ? { ...b, ...book } : b)));
    };
    const onCatalogChange = () => fetchBooks(page);
    socket.on("book:updated", onBookUpdated);
    socket.on("book:created", onCatalogChange);
    socket.on("book:deleted", onCatalogChange);
    return () => {
      socket.off("book:updated", onBookUpdated);
      socket.off("book:created", onCatalogChange);
      socket.off("book:deleted", onCatalogChange);
    };
  }, [socket, page]);

  const openAdd = () => {
    setEditingBook(null);
    setForm(EMPTY_BOOK);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingBook(book);
    setForm({
      bookId: book.bookId,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      publisher: book.publisher || "",
      publicationYear: book.publicationYear || new Date().getFullYear(),
      pages: book.pages || 300,
      shelfLocation: book.shelfLocation || "",
      totalQuantity: book.totalQuantity || 1,
      coverImage: book.coverImage || "",
      description: book.description || "",
      tags: (book.tags || []).join(", "),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.title.trim() || !form.author.trim() || !form.isbn.trim() || !form.category.trim()) {
      setFormError("Title, author, ISBN, and category are required.");
      return;
    }
    if (Number(form.totalQuantity) < 1 || !Number.isInteger(Number(form.totalQuantity))) {
      setFormError("Total quantity must be a positive whole number (at least 1).");
      return;
    }
    setSaving(true);
    try {
      if (editingBook) {
        await api.put(`/books/${editingBook._id}`, form);
        toast.success("Book updated successfully!");
      } else {
        await api.post("/books", form);
        toast.success("New book added with QR code!");
      }
      setModalOpen(false);
      await Promise.all([fetchBooks(), fetchCategories()]);
    } catch (err) {
      setFormError(err.message || "Could not save book.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/books/${deleteTarget._id}`);
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await fetchBooks();
    } catch (err) {
      toast.error(err.message || "Failed to delete book.");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await api.downloadCsv("/books/export/csv", "smart-library-books.csv");
      toast.success("Books exported to CSV!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: 22 }}>
        <div className="toolbar">
          <div className="filter-group">
            <div className="input-with-icon">
              <Search size={16} />
              <input
                className="form-control"
                placeholder="Search title, author, ISBN, Book ID..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>

            <select
              className="form-control compact"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              className="form-control compact"
              value={availability}
              onChange={(e) => { setAvailability(e.target.value); setPage(1); }}
            >
              <option value="all">All Availability</option>
              <option value="available">Available Only</option>
              <option value="unavailable">All Issued</option>
            </select>

            <select
              className="form-control compact"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
            >
              <option value="newest">Recently Added</option>
              <option value="popular">Most Borrowed</option>
              <option value="title">Title (A-Z)</option>
              <option value="author">Author (A-Z)</option>
            </select>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} className="no-print">
            <div className="tabs">
              <button
                className={`tab-btn ${viewMode === "grid" ? "active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid View"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                className={`tab-btn ${viewMode === "table" ? "active" : ""}`}
                onClick={() => setViewMode("table")}
                title="Table View"
              >
                <List size={15} />
              </button>
            </div>

            {isAdmin && (
              <>
                <button className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
                  <Download size={15} /> Export CSV
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
                <button className="btn btn-primary btn-sm" onClick={openAdd}>
                  <Plus size={15} /> Add Book
                </button>
              </>
            )}
          </div>
        </div>

        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Showing <strong>{books.length}</strong> of <strong>{pagination.totalItems || books.length}</strong> book(s) • Page {pagination.currentPage} of {pagination.totalPages}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading book catalog..." />
      ) : books.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title="No books match your filters"
            message="Try adjusting your search query, category, or availability filter."
            action={
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setAvailability("all");
                }}
              >
                Reset Filters
              </button>
            }
          />
        </div>
      ) : viewMode === "grid" ? (
        <div className="books-grid">
          {books.map((book) => (
            <BookCard
              key={book._id}
              book={book}
              actions={
                isAdmin && (
                  <>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEdit(book)}
                      title="Edit Book"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteTarget(book)}
                      title="Delete Book"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )
              }
            />
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Book ID</th>
                  <th>ISBN</th>
                  <th>Category</th>
                  <th>Shelf</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book._id}>
                    <td>
                      <div className="book-cell">
                        <img src={book.coverImage} alt={book.title} className="book-thumb" />
                        <div>
                          <strong style={{ display: "block" }}>{book.title}</strong>
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{book.author}</span>
                        </div>
                      </div>
                    </td>
                    <td><strong>{book.bookId}</strong></td>
                    <td>{book.isbn}</td>
                    <td><span className="badge badge-primary">{book.category}</span></td>
                    <td>{book.shelfLocation}</td>
                    <td>{book.availableQuantity} / {book.totalQuantity}</td>
                    <td>
                      <span className={`badge ${book.availableQuantity > 0 ? "badge-success" : "badge-warning"}`}>
                        {book.availableQuantity > 0 ? "Available" : "Issued"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link to={`/books/${book._id}`} className="btn btn-secondary btn-sm" title="View Details">
                          <Eye size={14} />
                        </Link>
                        {isAdmin && (
                          <>
                            <button className="btn btn-secondary btn-sm" onClick={() => openEdit(book)} title="Edit">
                              <Edit3 size={14} />
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(book)} title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingBook ? `Edit Book (${editingBook.bookId})` : "Add New Book"}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && <div className="form-error">{formError}</div>}
                <div className="form-grid">
                  <div className="form-group">
                    <label>Book Title *</label>
                    <input
                      className="form-control"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Author Name *</label>
                    <input
                      className="form-control"
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>ISBN *</label>
                    <input
                      className="form-control"
                      placeholder="978-0-13-468599-1"
                      value={form.isbn}
                      onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Category *</label>
                    <select
                      className="form-control"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Unique Book ID (auto-generated if blank)</label>
                    <input
                      className="form-control"
                      placeholder="BK-1020"
                      value={form.bookId}
                      disabled={Boolean(editingBook)}
                      onChange={(e) => setForm({ ...form, bookId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Total Quantity *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      value={form.totalQuantity}
                      onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Publisher</label>
                    <input
                      className="form-control"
                      value={form.publisher}
                      onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Shelf Location</label>
                    <input
                      className="form-control"
                      placeholder="A-101"
                      value={form.shelfLocation}
                      onChange={(e) => setForm({ ...form, shelfLocation: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Publication Year</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.publicationYear}
                      onChange={(e) => setForm({ ...form, publicationYear: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Pages</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.pages}
                      onChange={(e) => setForm({ ...form, pages: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label>Cover Image URL (leave blank for stylish auto-generated cover)</label>
                    <input
                      className="form-control"
                      placeholder="https://..."
                      value={form.coverImage}
                      onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label>Tags (comma separated)</label>
                    <input
                      className="form-control"
                      placeholder="java, oop, backend"
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label>Description</label>
                    <textarea
                      rows="3"
                      className="form-control"
                      placeholder="Brief summary of the book..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingBook ? "Update Book" : "Add Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Book"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}" (${deleteTarget?.bookId})?`}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {pagination.totalPages > 1 && (
        <div className="card no-print" style={{ marginTop: 20, padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Page <strong>{pagination.currentPage}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.totalItems} total books)
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              className="btn btn-primary btn-sm"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
