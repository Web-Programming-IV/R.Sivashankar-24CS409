import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode, Camera, CameraOff, Search, Eye, MapPin } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { api } from "../api/client";
import { useToast } from "../context/ToastContext";

export default function QRScannerPage() {
  const toast = useToast();
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [manualId, setManualId] = useState("");
  const [foundBook, setFoundBook] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [loading, setLoading] = useState(false);

  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
    } catch {
      // ignore stop errors
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const lookupCode = async (rawCode) => {
    const code = String(rawCode || "").trim();
    if (!code) return;
    setLoading(true);
    setLookupError("");
    try {
      const res = await api.get(`/books/lookup/qr?code=${encodeURIComponent(code)}`);
      setFoundBook(res.book);
      toast.success(`Found "${res.book.title}"!`);
    } catch (err) {
      setFoundBook(null);
      setLookupError(err.message || "Book not found.");
    } finally {
      setLoading(false);
    }
  };

  const startScanner = async () => {
    setCameraError("");
    setLookupError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Please use manual Book ID lookup.");
      return;
    }

    try {
      const scanner = new Html5Qrcode("slms-qr-reader");
      scannerRef.current = scanner;
      setScanning(true);

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopScanner();
          await lookupCode(decodedText);
        },
        () => {
          // ignore per-frame scan misses
        }
      );
    } catch {
      setScanning(false);
      setCameraError(
        "Unable to access camera (permission denied or no camera available). You can use the manual Book ID fallback!"
      );
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    lookupCode(manualId);
  };

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <QrCode size={19} color="var(--primary)" /> Camera QR Scanner
            </h3>
            <p>Point your device camera at any Smart Library book QR code</p>
          </div>
          {!scanning ? (
            <button className="btn btn-primary btn-sm" onClick={startScanner}>
              <Camera size={15} /> Start Camera
            </button>
          ) : (
            <button className="btn btn-danger btn-sm" onClick={stopScanner}>
              <CameraOff size={15} /> Stop Camera
            </button>
          )}
        </div>

        <div className="qr-reader-box">
          <div id="slms-qr-reader" style={{ width: "100%" }} />
          {!scanning && (
            <div style={{ textAlign: "center", padding: 24, color: "var(--text-muted)", position: "absolute" }}>
              <QrCode size={48} style={{ opacity: 0.45, marginBottom: 10 }} />
              <p style={{ fontSize: 13.5 }}>Click <strong>Start Camera</strong> to scan a book QR label</p>
            </div>
          )}
        </div>

        {cameraError && (
          <div className="form-error" style={{ marginTop: 14 }}>
            {cameraError}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Manual Book ID / ISBN Fallback</h3>
              <p>Type a Book ID (e.g., BK-1001) or ISBN to look up instantly</p>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} style={{ display: "flex", gap: 10 }}>
            <div className="input-with-icon" style={{ maxWidth: "none" }}>
              <Search size={16} />
              <input
                className="form-control"
                placeholder="e.g., BK-1001 or 978-0-13-468599-1"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading || !manualId.trim()}>
              {loading ? "..." : "Lookup"}
            </button>
          </form>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
            {["BK-1001", "BK-1002", "BK-1005", "BK-1006"].map((id) => (
              <button
                key={id}
                className="prompt-chip"
                onClick={() => {
                  setManualId(id);
                  lookupCode(id);
                }}
              >
                Try {id}
              </button>
            ))}
          </div>

          {lookupError && <div className="form-error" style={{ marginTop: 14 }}>{lookupError}</div>}
        </div>

        {foundBook && (
          <div className="card" style={{ animation: "fadeInUp 0.25s ease" }}>
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <img
                src={foundBook.coverImage}
                alt={foundBook.title}
                style={{ width: 96, height: 132, borderRadius: 12, objectFit: "cover", flexShrink: 0, boxShadow: "var(--shadow-md)" }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                  <span className="badge badge-primary">{foundBook.bookId}</span>
                  <span className={`badge ${foundBook.availableQuantity > 0 ? "badge-success" : "badge-warning"}`}>
                    {foundBook.availableQuantity > 0
                      ? `${foundBook.availableQuantity} Available`
                      : "All Issued"}
                  </span>
                </div>
                <h3 style={{ fontSize: 19, marginBottom: 3 }}>{foundBook.title}</h3>
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 8 }}>
                  by {foundBook.author} • {foundBook.category}
                </p>
                <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 12, display: "flex", alignItems: "center", gap: 5 }}>
                  <MapPin size={14} /> Shelf {foundBook.shelfLocation} • ISBN: {foundBook.isbn}
                </p>
                <Link to={`/books/${foundBook._id}`} className="btn btn-primary btn-sm">
                  <Eye size={14} /> Open Full Details & QR
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
