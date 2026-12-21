import { Router } from "express";
import Book from "../models/Book.js";
import BorrowRecord from "../models/BorrowRecord.js";
import { authenticate } from "../middleware/auth.js";
import { BOOK_CATEGORIES, LIBRARY_FAQS } from "../config/constants.js";

const router = Router();

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchingCategories(text) {
  const lower = text.toLowerCase();
  const aliases = {
    Programming: ["programming", "coding", "code", "java", "python", "c++", "javascript", "algorithm"],
    Database: ["database", "dbms", "sql", "mongodb", "nosql", "data base"],
    "Web Development": ["web", "html", "css", "react", "node", "frontend", "backend", "fullstack"],
    "Artificial Intelligence": ["ai", "artificial intelligence", "machine learning", "ml", "deep learning", "neural"],
    "Data Science": ["data science", "analytics", "statistics", "pandas", "data mining"],
    "Computer Networks": ["network", "networking", "tcp", "http", "protocol"],
    "Operating Systems": ["operating system", "os", "linux", "kernel", "concurrency"],
    Cybersecurity: ["security", "cyber", "hacking", "cryptography", "infosec"],
    "Software Engineering": ["software", "design pattern", "agile", "architecture", "clean code"],
    Mathematics: ["math", "calculus", "linear algebra", "discrete"],
    Physics: ["physics", "quantum", "mechanics"],
    Literature: ["literature", "novel", "fiction", "classic"],
    "Business & Management": ["business", "management", "startup", "leadership", "finance"],
    "Self-Help": ["self-help", "self help", "habit", "productivity", "mindset"],
  };

  const matched = [];
  for (const cat of BOOK_CATEGORIES) {
    if (lower.includes(cat.toLowerCase())) {
      matched.push(cat);
      continue;
    }
    const list = aliases[cat] || [];
    if (list.some((alias) => lower.includes(alias))) {
      matched.push(cat);
    }
  }
  return Array.from(new Set(matched));
}

async function generateLocalReply(message, user) {
  const q = message.toLowerCase().trim();
  const matchedBooks = [];
  let reply = "";
  let suggestions = [];

  // 1. Greeting
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(q) && q.split(" ").length <= 4) {
    const firstName = user?.name?.split(" ")[0] || "there";
    return {
      reply: `Hello ${firstName}! I'm your **Smart Library Assistant**. I can help you search books, find titles by author, check what's currently available, recommend books by category, or answer questions about borrowing, returns, fines, QR codes, and rewards.`,
      books: [],
      suggestions: [
        "Show available books",
        "Recommend AI books",
        "How do I borrow a book?",
        "What are the late return fines?",
      ],
      source: "local-ai",
    };
  }

  // 2. Check student's own borrowed books / due dates
  if (user?.role === "student" && /(my book|my loan|borrowed|due date|overdue|my fine)/.test(q)) {
    const active = await BorrowRecord.find({
      student: user.id,
      status: { $in: ["borrowed", "overdue"] },
    })
      .populate("book", "bookId title author category coverImage availableQuantity totalQuantity shelfLocation")
      .sort({ dueDate: 1 });

    if (active.length === 0) {
      return {
        reply: "You currently have no borrowed books. Would you like me to recommend something popular or available to borrow?",
        books: [],
        suggestions: ["Show available books", "Show most popular books", "Recommend Programming books"],
        source: "local-ai",
      };
    }

    const lines = active.map((r) => {
      const statusText = r.status === "overdue" ? `OVERDUE (Fine: ₹${r.fineAmount})` : "Due";
      return `• **${r.book?.title}** — ${statusText} ${new Date(r.dueDate).toLocaleDateString()}`;
    });

    return {
      reply: `You currently have **${active.length}** borrowed book(s):\n${lines.join("\n")}\n\nVisit *My Borrowed Books* to renew eligible loans or check return details.`,
      books: active.map((r) => r.book).filter(Boolean),
      suggestions: ["How do I renew a book?", "How do I return a book?", "Recommend similar books"],
      source: "local-ai",
    };
  }

  // 3. Author search: "books by X" / "author X" / "written by X"
  const authorMatch = message.match(/(?:books?\s+by|written\s+by|author)\s+([a-zA-Z0-9 .'-]{2,50})/i);
  if (authorMatch) {
    const authorTerm = authorMatch[1].replace(/[?.!,]+$/, "").trim();
    const regex = new RegExp(escapeRegex(authorTerm), "i");
    const books = await Book.find({ author: regex }).limit(6).select("-qrCodeData");
    if (books.length > 0) {
      return {
        reply: `I found **${books.length}** book(s) matching author **${authorTerm}**:`,
        books,
        suggestions: ["Show available books", "How do I borrow a book?"],
        source: "local-ai",
      };
    }
    return {
      reply: `I couldn't find any books by **"${authorTerm}"** in our catalog yet. Try checking the spelling or ask me to browse by category!`,
      books: [],
      suggestions: ["Show available books", "Recommend Programming books", "Show most popular books"],
      source: "local-ai",
    };
  }

  // 4. Library FAQs (borrow, return, fine, hours, renew, limit, QR, rewards)
  for (const faq of LIBRARY_FAQS) {
    if (faq.keywords.some((kw) => q.includes(kw))) {
      const catHits = findMatchingCategories(q);
      if (catHits.length === 0) {
        return {
          reply: faq.answer,
          books: [],
          suggestions: ["Show available books", "Recommend AI books", "Show most popular books"],
          source: "local-ai",
        };
      }
    }
  }

  // 5. Most popular / trending / top borrowed
  if (/(popular|trending|top|best|most borrowed)/.test(q)) {
    const books = await Book.find().sort({ timesBorrowed: -1, availableQuantity: -1 }).limit(6).select("-qrCodeData");
    return {
      reply: `Here are the **most popular books** in our Smart Library right now, ranked by total borrows:`,
      books,
      suggestions: ["Show available books", "Recommend Database books", "Recently added books"],
      source: "local-ai",
    };
  }

  // 6. Recently added / new arrivals
  if (/(recent|new arrival|latest|newly added|new book)/.test(q)) {
    const books = await Book.find().sort({ createdAt: -1 }).limit(6).select("-qrCodeData");
    return {
      reply: `Here are the **latest additions** to our library catalog:`,
      books,
      suggestions: ["Show available books", "Show most popular books"],
      source: "local-ai",
    };
  }

  // 7. Available books query
  const wantsAvailableOnly = /\b(available|in stock|ready to borrow|can i borrow|free to issue)\b/.test(q);
  const matchedCategories = findMatchingCategories(q);

  if (matchedCategories.length > 0) {
    const filter = { category: { $in: matchedCategories } };
    if (wantsAvailableOnly) filter.availableQuantity = { $gt: 0 };
    const books = await Book.find(filter).sort({ timesBorrowed: -1, availableQuantity: -1 }).limit(6).select("-qrCodeData");
    if (books.length > 0) {
      reply = wantsAvailableOnly
        ? `Here are **${books.length} available book(s)** in **${matchedCategories.join(", ")}**:`
        : `Based on **${matchedCategories.join(", ")}**, here are my top recommendations for you:`;
      return {
        reply,
        books,
        suggestions: ["Show available books", "How do I borrow a book?", "Show most popular books"],
        source: "local-ai",
      };
    }
  }

  if (wantsAvailableOnly) {
    const books = await Book.find({ availableQuantity: { $gt: 0 } })
      .sort({ timesBorrowed: -1 })
      .limit(6)
      .select("-qrCodeData");
    return {
      reply: `Here are **${books.length}** popular books that are **currently available** to borrow right now:`,
      books,
      suggestions: ["Recommend Programming books", "Recommend AI books", "How do I borrow a book?"],
      source: "local-ai",
    };
  }

  // 8. Recommend general / personalized
  if (/(recommend|suggest|what should i read|reading list)/.test(q)) {
    const prefs = user?.readingPreferences || [];
    let books = [];
    if (prefs.length > 0) {
      books = await Book.find({ category: { $in: prefs }, availableQuantity: { $gt: 0 } })
        .sort({ timesBorrowed: -1 })
        .limit(6)
        .select("-qrCodeData");
    }
    if (books.length === 0) {
      books = await Book.find({ availableQuantity: { $gt: 0 } })
        .sort({ timesBorrowed: -1 })
        .limit(6)
        .select("-qrCodeData");
    }
    const intro = prefs.length > 0
      ? `Based on your reading interests (**${prefs.join(", ")}**), here are my personalized recommendations:`
      : `Here are some highly recommended available books from across our library:`;
    return {
      reply: intro,
      books,
      suggestions: ["Recommend Database books", "Show most popular books", "How do rewards work?"],
      source: "local-ai",
    };
  }

  // 9. Keyword / title / author / ISBN / tag search fallback
  const stopWords = new Set(["find", "search", "show", "me", "for", "a", "an", "the", "book", "books", "about", "on", "in", "of", "please", "have", "do", "you", "is", "are", "any", "with", "called", "titled", "looking"]);
  const tokens = q
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length > 0) {
    const regexList = tokens.map((t) => new RegExp(escapeRegex(t), "i"));
    const books = await Book.find({
      $or: [
        { title: { $in: regexList } },
        { author: { $in: regexList } },
        { category: { $in: regexList } },
        { isbn: { $in: regexList } },
        { bookId: { $in: regexList } },
        { tags: { $in: regexList } },
        { description: { $in: regexList } },
      ],
    })
      .sort({ timesBorrowed: -1 })
      .limit(6)
      .select("-qrCodeData");

    if (books.length > 0) {
      return {
        reply: `I found **${books.length}** book(s) matching your query:`,
        books,
        suggestions: ["Show available books", "How do I borrow a book?"],
        source: "local-ai",
      };
    }
  }

  // 10. Catalog summary fallback
  const totalBooks = await Book.countDocuments();
  const availableTitles = await Book.countDocuments({ availableQuantity: { $gt: 0 } });
  const popularCats = await Book.aggregate([
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
  ]);

  suggestions = [
    "Show available books",
    "Recommend AI books",
    "Show most popular books",
    "How do I borrow a book?",
  ];

  return {
    reply: `I'm not sure I caught that specific request, so here's a quick snapshot: our library holds **${totalBooks}** titles (**${availableTitles}** currently available). Top categories include ${popularCats.map((c) => `**${c._id}**`).join(", ")}.\n\nTry asking: *"Find Python books"*, *"Books by Robert Martin"*, *"Show available books"*, or *"What are late return fines?"*`,
    books: matchedBooks,
    suggestions,
    source: "local-ai",
  };
}

// POST /api/ai/chat
router.post("/chat", authenticate, async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: "Please enter a message for the assistant." });
    }

    const cleanMessage = String(message).trim().slice(0, 500);
    const localResult = await generateLocalReply(cleanMessage, req.user);

    // Optional server-side external AI enhancement (only if API key is configured on backend)
    const openAiKey = process.env.OPENAI_API_KEY;
    if (openAiKey && req.body.useExternalAI !== false && localResult.books.length === 0 && localResult.reply.startsWith("I'm not sure")) {
      try {
        const catalogSample = await Book.find()
          .select("bookId title author category availableQuantity shelfLocation")
          .limit(25)
          .lean();

        const apiRes = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are the Smart Library Assistant for a college library. Answer concisely and only recommend books from this catalog when asked for books: ${JSON.stringify(catalogSample)}`,
              },
              { role: "user", content: cleanMessage },
            ],
            max_tokens: 260,
          }),
        });

        if (apiRes.ok) {
          const data = await apiRes.json();
          const aiText = data?.choices?.[0]?.message?.content?.trim();
          if (aiText) {
            return res.json({ ...localResult, reply: aiText, source: "openai" });
          }
        }
      } catch {
        // Gracefully fall back to local catalog assistant
      }
    }

    res.json(localResult);
  } catch (err) {
    next(err);
  }
});

// GET /api/ai/status
router.get("/status", authenticate, (_req, res) => {
  res.json({
    name: "Smart Library Assistant",
    mode: process.env.OPENAI_API_KEY ? "hybrid-ai" : "catalog-ai",
    externalAiEnabled: Boolean(process.env.OPENAI_API_KEY),
  });
});

export default router;
