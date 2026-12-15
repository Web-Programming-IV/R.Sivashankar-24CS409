
# EXPERIMENT 05

## Title
Form Validation and Error Handling in React

## Aim
To develop a registration form for the Smart Library Management System using React and implement form validation and error handling to ensure that users enter valid information.

## Algorithm
1. Create a React application.
2. Create a registration form with Name, Email and Password fields.
3. Use the useState hook to store the form values.
4. Validate the user inputs.
5. Check whether all fields are filled.
6. Check whether the email format is valid.
7. Check whether the password contains at least 6 characters.
8. Display error messages for invalid inputs.
9. Display a success message when all inputs are valid.
10. Run the React application and test the form.

## Software Required
- Visual Studio Code
- Node.js
- React.js
- Web Browser

## Program

### App.jsx

```jsx
import React, { useState } from "react";
import "./App.css";

function App() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
    ) {
      newErrors.email = "Enter a valid email";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must contain at least 6 characters";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage("");

    if (validateForm()) {
      setMessage("Registration Successful!");
      setFormData({
        name: "",
        email: "",
        password: ""
      });
    }
  };

  return (
    <div className="container">
      <h1>Smart Library Management System</h1>
      <h2>Student Registration</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder="Enter Name"
          value={formData.name}
          onChange={handleChange}
        />
        {errors.name && <p className="error">{errors.name}</p>}

        <input
          type="text"
          name="email"
          placeholder="Enter Email"
          value={formData.email}
          onChange={handleChange}
        />
        {errors.email && <p className="error">{errors.email}</p>}

        <input
          type="password"
          name="password"
          placeholder="Enter Password"
          value={formData.password}
          onChange={handleChange}
        />
        {errors.password && <p className="error">{errors.password}</p>}

        <button type="submit">Register</button>
      </form>

      {message && <p className="success">{message}</p>}
    </div>
  );
}

export default App;
```

### App.css

```css
body {
  font-family: Arial, sans-serif;
  background-color: #f0f4f8;
}

.container {
  width: 350px;
  margin: 80px auto;
  padding: 25px;
  background-color: white;
  border-radius: 10px;
  box-shadow: 0 0 10px #ccc;
  text-align: center;
}

h1 {
  color: #1e3a8a;
  font-size: 22px;
}

h2 {
  color: #333;
}

input {
  width: 90%;
  padding: 12px;
  margin: 10px 0;
  border: 1px solid #aaa;
  border-radius: 5px;
}

button {
  width: 97%;
  padding: 12px;
  background-color: #2563eb;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

button:hover {
  background-color: #1d4ed8;
}

.error {
  color: red;
  font-size: 13px;
  text-align: left;
  margin-left: 5px;
}

.success {
  color: green;
  font-weight: bold;
}
```

## Output
The registration form is displayed with Name, Email and Password fields.

- If the name is empty, an error message is displayed.
- If the email format is incorrect, an error message is displayed.
- If the password contains fewer than 6 characters, an error message is displayed.
- If all details are valid, the message "Registration Successful!" is displayed.

## Result
Thus, the Smart Library Management System registration form was successfully developed using React with form validation and error handling.

## Date of Submission
DD/MM/YYYY
```
