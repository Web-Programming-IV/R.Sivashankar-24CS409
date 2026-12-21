import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, Send, Sparkles, User, RotateCcw } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

const INITIAL_PROMPTS = [
  "Show available books",
  "Recommend AI books",
  "Find Python books",
  "Books by Robert Martin",
  "Show most popular books",
  "How do I borrow a book?",
  "How do I return a book?",
  "What are late return fines?",
];

function formatBoldText(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default function AIAssistantPage() {
  const { user, role } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "bot",
      text: `Hi ${user?.name?.split(" ")[0] || "there"}! I'm **Smart Library Assistant**. Ask me to search books, find titles by author, check availability, recommend categories, ${role === "student" ? "check your due dates, " : ""}or explain how borrowing, returns, QR codes, and reading rewards work.`,
      books: [],
      suggestions: INITIAL_PROMPTS.slice(0, 4),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState({ mode: "catalog-ai" });
  const endRef = useRef(null);

  useEffect(() => {
    api.get("/ai/status").then(setAiStatus).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textOverride) => {
    const query = String(textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg = { id: Date.now() + "u", sender: "user", text: query };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.post("/ai/chat", { message: query });
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + "b",
          sender: "bot",
          text: res.reply,
          books: res.books || [],
          suggestions: res.suggestions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + "e",
          sender: "bot",
          text: `Sorry, I encountered an error: ${err.message}. Please try again.`,
          books: [],
          suggestions: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome-" + Date.now(),
        sender: "bot",
        text: "Chat cleared! How can I help you explore the Smart Library today?",
        books: [],
        suggestions: INITIAL_PROMPTS.slice(0, 4),
      },
    ]);
  };

  return (
    <div className="chat-layout">
      <div className="card chat-card">
        <div className="chat-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Bot size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: 16.5, fontWeight: 800 }}>Smart Library Assistant</h3>
              <span style={{ fontSize: 12, opacity: 0.88 }}>
                {aiStatus.externalAiEnabled
                  ? "Hybrid AI • Live MongoDB Catalog"
                  : "Live Catalog AI • Instant Real-Time Results"}
              </span>
            </div>
          </div>
          <button className="btn btn-ghost-light btn-sm" onClick={resetChat}>
            <RotateCcw size={14} /> Clear
          </button>
        </div>

        <div className="chat-messages">
          {messages.map((m) => (
            <div key={m.id} className={`chat-bubble-row ${m.sender}`}>
              <div className={`chat-avatar ${m.sender}`}>
                {m.sender === "bot" ? <Sparkles size={17} /> : <User size={17} />}
              </div>
              <div style={{ maxWidth: "100%" }}>
                <div className="chat-bubble">{formatBoldText(m.text)}</div>

                {m.books?.length > 0 && (
                  <div className="chat-books-grid">
                    {m.books.map((book) => (
                      <Link key={book._id} to={`/books/${book._id}`} className="chat-mini-book">
                        <img src={book.coverImage} alt={book.title} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ fontSize: 13, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {book.title}
                          </strong>
                          <span style={{ fontSize: 11.5, color: "var(--text-secondary)", display: "block" }}>
                            {book.author}
                          </span>
                          <div style={{ marginTop: 4, display: "flex", gap: 4, flexWrap: "wrap" }}>
                            <span className={`badge ${book.availableQuantity > 0 ? "badge-success" : "badge-warning"}`} style={{ fontSize: 10, padding: "2px 6px" }}>
                              {book.availableQuantity > 0 ? `${book.availableQuantity} Avail` : "Issued"}
                            </span>
                            <span className="badge badge-primary" style={{ fontSize: 10, padding: "2px 6px" }}>
                              {book.shelfLocation}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {m.sender === "bot" && m.suggestions?.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    {m.suggestions.map((s) => (
                      <button key={s} className="prompt-chip" onClick={() => sendMessage(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-bubble-row bot">
              <div className="chat-avatar"><Sparkles size={17} /></div>
              <div className="chat-bubble" style={{ color: "var(--text-muted)" }}>
                Searching catalog & thinking...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          className="chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            className="form-control"
            placeholder="Ask about books, authors, availability, borrowing rules..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
            <Send size={16} /> Send
          </button>
        </form>
      </div>

      <aside className="card" style={{ display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
        <div>
          <h3 style={{ fontSize: 15.5, marginBottom: 4 }}>Try Asking</h3>
          <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
            Powered directly by your live MongoDB library records — no API key required.
          </p>
        </div>

        <div style={{ display: "grid", gap: 8 }}>
          {INITIAL_PROMPTS.map((p) => (
            <button key={p} className="prompt-chip" onClick={() => sendMessage(p)}>
              {p}
            </button>
          ))}
          {role === "student" && (
            <button className="prompt-chip" onClick={() => sendMessage("Show my borrowed books")}>
              Show my borrowed books
            </button>
          )}
        </div>

        <div className="demo-box" style={{ marginTop: "auto" }}>
          <strong>What I Can Do:</strong>
          <ul style={{ paddingLeft: 16, marginTop: 6, display: "grid", gap: 4 }}>
            <li>Search books by title, topic, or ISBN</li>
            <li>Find books written by an author</li>
            <li>Filter currently available books</li>
            <li>Recommend books by category</li>
            <li>Explain borrowing, returns & fines</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
