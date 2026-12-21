function escapeCsv(val) {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function booksToCsv(books) {
  const headers = [
    "Book ID",
    "Title",
    "Author",
    "ISBN",
    "Category",
    "Publisher",
    "Publication Year",
    "Shelf Location",
    "Total Quantity",
    "Available Quantity",
    "Status",
    "Times Borrowed",
  ];

  const rows = books.map((book) => [
    book.bookId,
    book.title,
    book.author,
    book.isbn,
    book.category,
    book.publisher || "",
    book.publicationYear || "",
    book.shelfLocation || "",
    book.totalQuantity,
    book.availableQuantity,
    book.availableQuantity > 0 ? "Available" : "Issued",
    book.timesBorrowed || 0,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
}
