
# EXPERIMENT 01

## Title
Introduction to MERN Stack – Smart Library Management System

## Aim
To develop a basic Smart Library Management System using the MERN Stack (MongoDB, Express.js, React.js and Node.js) and understand the basic structure and working of a MERN Stack application.

## Algorithm
1. Start the application.
2. Create a project folder named Smart-Library-Management.
3. Create a React frontend using Vite.
4. Create a backend using Node.js and Express.js.
5. Install the required dependencies.
6. Configure the Express server.
7. Create a welcome page using React.
8. Run the frontend and backend servers.
9. Verify the application in the web browser.
10. Stop the application.

## Software Required
- Visual Studio Code
- MongoDB
- Node.js
- Express.js
- React.js
- Web Browser (Google Chrome)

## Program

### Backend Program (server.js)

```javascript
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Smart Library Management System is Running!");
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});
```

### Frontend Program (App.jsx)

```jsx
function App() {
  return (
    <div style={{ textAlign: "center", padding: "50px" }}>
      <h1>Smart Library Management System</h1>

      <h2>Welcome to Our Digital Library</h2>

      <p>Search, Borrow and Manage Books Easily.</p>

      <button>Explore Books</button>
    </div>
  );
}

export default App;
```

## Output

The Smart Library Management System welcome page is displayed successfully in the web browser.

**Expected Output:**

- Smart Library Management System
- Welcome to Our Digital Library
- Search, Borrow and Manage Books Easily.
- Explore Books button

Attach screenshots of:
1. Backend server running successfully in VS Code.
2. React frontend running in the web browser.
3. Backend welcome message displayed in the browser.

## Result

Thus, the basic Smart Library Management System was successfully developed using the MERN Stack. The React frontend and Express backend were executed successfully.

## Date of Submission

DD/MM/YYYY
