import { Link } from "react-router-dom";
import { Eye, MapPin, TrendingUp } from "lucide-react";

export default function BookCard({ book, actions }) {
  const isAvailable = (book.availableQuantity ?? 0) > 0;

  return (
    <div className="book-card">
      <div className="book-card-cover">
        <img src={book.coverImage} alt={book.title} loading="lazy" />
        <div className="book-card-badges">
          <span className="badge badge-solid-dark">{book.bookId}</span>
          <span className={`badge ${isAvailable ? "badge-success" : "badge-warning"}`} style={{ background: isAvailable ? "rgba(16,185,129,0.92)" : "rgba(245,158,11,0.94)", color: "#fff" }}>
            {isAvailable ? `${book.availableQuantity} Avail` : "Issued"}
          </span>
        </div>
      </div>
      <div className="book-card-body">
        <div className="book-card-category">{book.category}</div>
        <div className="book-card-title" title={book.title}>
          {book.title}
        </div>
        <div className="book-card-author">by {book.author}</div>

        <div className="book-card-meta">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <MapPin size={13} /> {book.shelfLocation || "A-101"}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <TrendingUp size={13} /> {book.timesBorrowed || 0} borrows
          </span>
        </div>

        <div className="book-card-actions">
          <Link to={`/books/${book._id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            <Eye size={14} /> View Details
          </Link>
          {actions}
        </div>
      </div>
    </div>
  );
}
