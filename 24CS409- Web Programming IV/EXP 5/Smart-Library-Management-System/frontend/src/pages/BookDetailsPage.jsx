import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  Printer,
  Trash2,
  ArrowLeftRight,
  Sparkles,
  QrCode,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import BookCard from "../components/BookCard";
import ConfirmModal from "../components/ConfirmModal";
import LoadingSpinner from "../components/LoadingSpinner";

export default function BookDetailsPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const toast = useToast();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [similarBooks, setSimilarBooks] = useState([]);
  const [activeBorrowCount, setActiveBorrowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const res = await api.get(`/books/${id}`);
        setBook(res.book);
        setSimilarBooks(res.similarBooks || []);
        setActiveBorrowCount(res.activeBorrowCount || 0);
      } catch (err) {
        toast.error(err.message || "Book not found.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const downloadQr = () => {
    if (!book?.qrCodeData) return;
    const link = document.createElement("a");
    link.href = book.qrCodeData;
    link.download = `${book.bookId}-QR.png`;
    link.click();
    toast.success(`Downloaded QR label for ${book.bookId}`);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/books/${book._id}`);
      toast.success("Book deleted.");
      navigate("/books");
    } catch (err) {
      toast.error(err.message);
      setConfirmOpen(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading book details & QR code..." />;
  if (!book) {
    return (
      <div className="card">
        <p>Book not found.</p>
        <Link to="/books" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
          Back to Catalog
        </Link>
      </div>
    );
  }

  const isAvailable = book.availableQuantity > 0;
  const stockPct = Math.round((book.availableQuantity / Math.max(1, book.totalQuantity)) * 100);
  const qrPayload = JSON.stringify({
    type: "SMART_LIBRARY_BOOK",
    bookId: book.bookId,
    isbn: book.isbn,
    title: book.title,
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 }} className="no-print">
        <Link to="/books" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Books
        </Link>
        {isAdmin && (
          <div style={{ display: "flex", gap: 8 }}>
            <Link to={`/circulation?bookId=${book._id}`} className="btn btn-primary btn-sm">
              <ArrowLeftRight size={15} /> Issue This Book
            </Link>
            <button className="btn btn-danger btn-sm" onClick={() => setConfirmOpen(true)}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="book-details-hero">
          <img src={book.coverImage} alt={book.title} className="book-cover-large" />

          <div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <span className="badge badge-primary">{book.category}</span>
              <span className="badge badge-info">{book.bookId}</span>
              <span className={`badge ${isAvailable ? "badge-success" : "badge-warning"}`}>
                {isAvailable ? "Available for Borrowing" : "Currently All Issued"}
              </span>
            </div>

            <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 6 }}>{book.title}</h2>
            <p style={{ fontSize: 16, color: "var(--text-secondary)", marginBottom: 16 }}>
              by <strong style={{ color: "var(--text-primary)" }}>{book.author}</strong>
            </p>

            <p style={{ color: "var(--text-secondary)", fontSize: 14.5, lineHeight: 1.65, marginBottom: 18 }}>
              {book.description || "No detailed description provided yet for this title."}
            </p>

            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                <span>Stock Availability</span>
                <strong>
                  {book.availableQuantity} of {book.totalQuantity} copies available ({activeBorrowCount} currently issued)
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${stockPct}%`,
                    background: isAvailable ? "var(--gradient-emerald)" : "var(--gradient-amber)",
                  }}
                />
              </div>
            </div>

            <div className="meta-chips">
              <div className="meta-chip">
                <span>ISBN</span>
                <strong>{book.isbn}</strong>
              </div>
              <div className="meta-chip">
                <span>Publisher</span>
                <strong>{book.publisher || "Academic Press"}</strong>
              </div>
              <div className="meta-chip">
                <span>Year</span>
                <strong>{book.publicationYear || "—"}</strong>
              </div>
              <div className="meta-chip">
                <span>Pages</span>
                <strong>{book.pages || "—"}</strong>
              </div>
              <div className="meta-chip">
                <span>Shelf Location</span>
                <strong>{book.shelfLocation || "A-101"}</strong>
              </div>
              <div className="meta-chip">
                <span>Total Borrows</span>
                <strong>{book.timesBorrowed || 0}</strong>
              </div>
            </div>

            {book.tags?.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {book.tags.map((tag) => (
                  <span key={tag} className="pref-pill" style={{ cursor: "default" }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="qr-panel">
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
              <QrCode size={17} color="var(--primary)" /> Unique Book QR Code
            </div>
            <div className="qr-box">
              <QRCodeSVG value={qrPayload} size={168} fgColor="#2d1f6e" level="M" />
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: "0.06em" }}>{book.bookId}</div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", margin: "6px 0 14px" }}>
              Scan with the Smart Library QR Scanner to open this book immediately.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }} className="no-print">
              <button className="btn btn-primary btn-sm" onClick={downloadQr}>
                <Download size={14} /> PNG
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print
              </button>
            </div>
          </div>
        </div>
      </div>

      {similarBooks.length > 0 && (
        <section>
          <div className="card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={18} color="var(--primary)" /> Similar Recommended Books
              </h3>
              <p>Based on category and author</p>
            </div>
          </div>
          <div className="books-grid">
            {similarBooks.map((sb) => (
              <BookCard key={sb._id} book={sb} />
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="Delete Book"
        message={`Are you sure you want to delete "${book.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
