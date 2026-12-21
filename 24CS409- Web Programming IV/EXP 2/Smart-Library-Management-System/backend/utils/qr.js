import QRCode from "qrcode";

export async function generateBookQRDataUrl(book) {
  const payload = JSON.stringify({
    type: "SMART_LIBRARY_BOOK",
    bookId: book.bookId,
    isbn: book.isbn,
    title: book.title,
  });

  return QRCode.toDataURL(payload, {
    width: 280,
    margin: 2,
    color: {
      dark: "#2d1f6e",
      light: "#ffffff",
    },
  });
}

export function extractBookIdFromQR(rawInput) {
  if (!rawInput) return "";
  const trimmed = String(rawInput).trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.bookId) return String(parsed.bookId).toUpperCase().trim();
    if (parsed && parsed.isbn) return String(parsed.isbn).trim();
  } catch {
    // plain text Book ID or ISBN or URL containing /books/BK-1001
  }
  const urlMatch = trimmed.match(/\/books\/([A-Za-z0-9-]+)/);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.toUpperCase();
}
