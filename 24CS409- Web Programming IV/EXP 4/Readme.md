
# EXPERIMENT 04

## Title

User Authentication with JWT – Smart Library Management System

## Aim

To implement user registration and login functionality using JSON Web Token (JWT) authentication in the Smart Library Management System to provide secure access to registered users.

## Algorithm

1. Start the application.
2. Connect the backend application with MongoDB.
3. Create a User schema containing name, email and password.
4. Install the required packages such as Express.js, bcryptjs and jsonwebtoken.
5. Create a registration API to register new users.
6. Hash the user password using bcryptjs.
7. Store the user details in MongoDB.
8. Create a login API to verify user credentials.
9. Generate a JWT token after successful login.
10. Return the generated token to the user.
11. Display the login success message.
12. Stop the application.

## Software Required

- Visual Studio Code
- MongoDB
- Node.js
- Express.js
- Mongoose
- JWT (JSON Web Token)
- bcryptjs
- Postman
- Web Browser

## Program

### Step 1: Install Required Packages

Open the backend folder in VS Code and execute:

```bash
npm install express mongoose bcryptjs jsonwebtoken dotenv cors
```

### Step 2: Create User Model (models/User.js)

```javascript
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["student", "admin"],
        default: "student"
    }
});

module.exports = mongoose.model("User", userSchema);
```

### Step 3: Create Authentication Routes (routes/authRoutes.js)

```javascript
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();

const SECRET_KEY = process.env.JWT_SECRET;

// User Registration
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Registration Successful",
            userId: user._id
        });

    } catch (error) {
        res.status(500).json({
            message: "Server Error"
        });
    }
});

// User Login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(400).json({
                message: "Invalid password"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            SECRET_KEY,
            {
                expiresIn: "1h"
            }
        );

        res.json({
            message: "Login Successful",
            token: token,
            role: user.role
        });

    } catch (error) {
        res.status(500).json({
            message: "Server Error"
        });
    }
});

module.exports = router;
```

### Step 4: Configure Backend Server (server.js)

```javascript
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/library")
.then(() => console.log("MongoDB Connected Successfully"))
.catch(err => console.log(err));

app.use("/api/auth", authRoutes);

app.listen(5000, () => {
    console.log("Server running on port 5000");
});
```

### Step 5: Create .env File

Create a file named `.env` inside the backend folder.

```env
JWT_SECRET=your_long_random_secret_key_here
```

### Step 6: Run the Application

```bash
node server.js
```

### Step 7: Test Registration API Using Postman

Method: POST

URL:
http://localhost:5000/api/auth/register

Body (JSON):

```json
{
    "name": "Shomesh",
    "email": "student@gmail.com",
    "password": "student123"
}
```

Expected Response:

```json
{
    "message": "Registration Successful"
}
```

### Step 8: Test Login API Using Postman

Method: POST

URL:
http://localhost:5000/api/auth/login

Body (JSON):

```json
{
    "email": "student@gmail.com",
    "password": "student123"
}
```

Expected Response:

```json
{
    "message": "Login Successful",
    "token": "generated_jwt_token",
    "role": "student"
}
```

## Output

The user authentication system is executed successfully using JWT.

The output contains:

1. User registration successful message.
2. User details stored in MongoDB.
3. Password stored in hashed format.
4. Login successful message.
5. JWT token generated after successful login.
6. Invalid login credentials display an error message.

Attach screenshots of:
- User model in VS Code.
- Registration API request and response in Postman.
- Login API request and response in Postman.
- Generated JWT token.
- MongoDB user collection.

## Result

Thus, user registration and login authentication were successfully implemented using JSON Web Token (JWT) and bcryptjs in the Smart Library Management System.

## Date of Submission

DD/MM/YYYY
