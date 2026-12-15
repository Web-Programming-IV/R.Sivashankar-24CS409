
# EXPERIMENT 03

## Title

Building the Frontend with React – Smart Library Management System

## Aim

To design and develop the frontend of the Smart Library Management System using React.js with components, navigation, search functionality and book display sections.

## Algorithm

1. Start the application.
2. Create a React project using Vite.
3. Install the required dependencies.
4. Create the main application component using React.
5. Design a navigation bar with Home, Books and About sections.
6. Create a search box to search for books.
7. Create an array containing book details such as title, author and category.
8. Display the available books using React components.
9. Implement search functionality using the useState hook.
10. Apply CSS to improve the user interface.
11. Run the React application.
12. Display the Smart Library Management System in the browser.
13. Stop the application.

## Software Required

- Visual Studio Code
- Node.js
- React.js
- Vite
- HTML
- CSS
- JavaScript
- Web Browser (Google Chrome)

## Program

### Step 1: Create React Project

```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
```

### Step 2: Create App.jsx

```jsx
import { useState } from "react";
import "./App.css";

function App() {
  const [search, setSearch] = useState("");

  const books = [
    {
      id: 1,
      title: "Java Programming",
      author: "James Gosling",
      category: "Programming"
    },
    {
      id: 2,
      title: "Python Basics",
      author: "Guido van Rossum",
      category: "Programming"
    },
    {
      id: 3,
      title: "Database Management",
      author: "Raghu Ramakrishnan",
      category: "Database"
    },
    {
      id: 4,
      title: "Web Development",
      author: "Jon Duckett",
      category: "Web"
    }
  ];

  const filteredBooks = books.filter((book) =>
    book.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container">

      <h1>Smart Library Management System</h1>

      <nav>
        <a href="#home">Home</a>
        <a href="#books">Books</a>
        <a href="#about">About</a>
      </nav>

      <h2 id="home">Welcome to Our Digital Library</h2>

      <input
        type="text"
        placeholder="Search books..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <h2 id="books">Available Books</h2>

      <div className="book-list">

        {filteredBooks.map((book) => (
          <div className="book-card" key={book.id}>
            <h3>{book.title}</h3>
            <p>Author: {book.author}</p>
            <p>Category: {book.category}</p>
            <button>View Book</button>
          </div>
        ))}

        {filteredBooks.length === 0 && (
          <p>No books found.</p>
        )}

      </div>

      <p id="about">
        Manage your library easily with our system.
      </p>

    </div>
  );
}

export default App;
```

### Step 3: Create App.css

```css
body {
  margin: 0;
  font-family: Arial, sans-serif;
  background: #f1f5f9;
}

.container {
  text-align: center;
  padding: 25px;
}

h1 {
  color: #1e3a8a;
}

nav {
  background: #1e3a8a;
  padding: 15px;
}

nav a {
  color: white;
  margin: 20px;
  text-decoration: none;
}

input {
  padding: 12px;
  width: 60%;
  margin: 20px;
  border: 1px solid gray;
  border-radius: 5px;
}

.book-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 20px;
}

.book-card {
  background: white;
  width: 220px;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 2px 8px #ccc;
}

button {
  background: #2563eb;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 5px;
  cursor: pointer;
}
```

### Step 4: Run the React Application

```bash
npm run dev
```

Open the local URL displayed in the terminal, usually:

http://localhost:5173

## Output

The Smart Library Management System frontend is displayed successfully in the web browser.

The output contains:

1. Library title and navigation bar.
2. Welcome message.
3. Book search box.
4. Available book details.
5. Author and category information.
6. Search functionality to find books.

Attach screenshots of:
- React application running in VS Code.
- Smart Library Management System home page.
- Available books displayed in the browser.
- Book search functionality.

## Result

Thus, the frontend of the Smart Library Management System was successfully developed using React.js with navigation, book display and search functionality.

## Date of Submission

DD/MM/YYYY
