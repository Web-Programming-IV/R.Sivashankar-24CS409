
# EXPERIMENT 02

## Title

Building REST APIs with Express.js and MongoDB – Smart Library Management System

## Aim

To develop REST APIs using Express.js and MongoDB to perform book management operations such as adding, viewing, updating and deleting books in the Smart Library Management System.

## Algorithm

1. Start the application.
2. Create a Node.js project using npm.
3. Install Express.js, Mongoose and CORS packages.
4. Connect the application to MongoDB.
5. Create a Book schema using Mongoose.
6. Create a POST API to add new books.
7. Create a GET API to display all available books.
8. Create a PUT API to update book details.
9. Create a DELETE API to remove books.
10. Test all REST APIs using Postman.
11. Display the API responses.
12. Stop the application.

## Software Required

- Visual Studio Code
- MongoDB
- Node.js
- Express.js
- Mongoose
- Postman
- Web Browser

## Program

### Step 1: Install Required Packages

```bash
npm install express mongoose cors dotenv
```

### Step 2: Create Book Model (models/Book.js)

```javascript
const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
    title: String,
    author: String,
    category: String,
    quantity: Number
});

module.exports = mongoose.model("Book", bookSchema);
```

### Step 3: Create Server Program (server.js)

```javascript
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const Book = require("./models/Book");

const app = express();

app.use(cors());
app.use(express.json());

// Connect MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/library")
.then(() => console.log("MongoDB Connected Successfully"))
.catch(err => console.log(err));

// Add Book API
app.post("/books", async (req, res) => {
    try {
        const book = await Book.create(req.body);
        res.status(201).json(book);
    } catch (error) {
        res.status(500).json({ message: "Error adding book" });
    }
});

// View All Books API
app.get("/books", async (req, res) => {
    try {
        const books = await Book.find();
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: "Error fetching books" });
    }
});

// Update Book API
app.put("/books/:id", async (req, res) => {
    try {
        const book = await Book.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }

        res.json(book);
    } catch (error) {
        res.status(500).json({ message: "Error updating book" });
    }
});

// Delete Book API
app.delete("/books/:id", async (req, res) => {
    try {
        const book = await Book.findByIdAndDelete(req.params.id);

        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }

        res.json({ message: "Book Deleted Successfully" });
    } catch (error) {
        res.status(500).json({ message: "Error deleting book" });
    }
});

// Start Server
app.listen(5000, () => {
    console.log("Server running on port 5000");
});
```

### Step 4: Run the Server

```bash
node server.js
```

### Step 5: Test REST APIs Using Postman

**1. Add Book (POST)**

URL:
http://localhost:5000/books

Body (JSON):

```json
{
    "title": "Java Programming",
    "author": "James Gosling",
    "category": "Programming",
    "quantity": 10
}
```

**2. View Books (GET)**

URL:
http://localhost:5000/books

**3. Update Book (PUT)**

URL:
http://localhost:5000/books/BOOK_ID

Body (JSON):

```json
{
    "quantity": 15
}
```

Replace BOOK_ID with the actual MongoDB book ID.

**4. Delete Book (DELETE)**

URL:
http://localhost:5000/books/BOOK_ID

Replace BOOK_ID with the actual MongoDB book ID.

## Output

The REST APIs are executed successfully using Express.js and MongoDB.

Expected outputs:

1. MongoDB Connected Successfully.
2. Book added successfully.
3. All books displayed successfully.
4. Book details updated successfully.
5. Book deleted successfully.

Attach screenshots of:
- MongoDB connection in VS Code.
- POST request adding a book in Postman.
- GET request displaying books.
- PUT request updating book details.
- DELETE request deleting a book.

## Result

Thus, REST APIs were successfully developed using Express.js and MongoDB for adding, viewing, updating and deleting book records in the Smart Library Management System.

## Date of Submission

DD/MM/YYYY
