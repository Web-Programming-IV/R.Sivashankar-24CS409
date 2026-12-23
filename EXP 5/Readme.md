# Experiment 5: Form Validation and Error Handling in React

## Title
Form Validation and Error Handling in React — Client Validators, express-validator Middleware & Toast Feedback

## Aim
To implement reusable client-side form validation in React synchronized with backend `express-validator` chains, Mongoose schema validation, standardized HTTP `422` error responses, centralized Express error handling, and user-friendly toast notifications.

## Algorithm
1. Create reusable frontend validator functions in `frontend/src/utils/validators.js` (`isValidEmail`, `isValidPhone`, `validateAdminLoginForm`, `validateStudentLoginForm`, `validateStudentRegisterForm`, `validateAdminRegisterForm`, `validateBookForm`, `validateCirculationIssueForm`).
2. Add `express-validator` validation chains to auth and book routes (`backend/routes/authRoutes.js`, `backend/routes/bookRoutes.js`).
3. Collect validation errors in `backend/middleware/validateMiddleware.js` and respond with HTTP `422 Unprocessable Entity` and `{ success: false, message, errors: [{ field, message }] }`.
4. Handle `404`, Mongoose `ValidationError` (`422`), duplicate key `11000` (`409`), and invalid `ObjectId` `CastError` (`400`) in `backend/middleware/errorHandler.js`.
5. Fix the previously un-destructured `phone` parameter bug in `POST /api/auth/admin/register`.
6. Display actionable feedback through `frontend/src/context/ToastContext.jsx` and Axios error formatting in `frontend/src/api/client.js`.

## Software Required
- `express-validator`
- Express.js, Mongoose, React 19, Axios

## Program
Key files:
- `frontend/src/utils/validators.js`
- `frontend/src/context/ToastContext.jsx`
- `frontend/src/api/client.js`
- `backend/middleware/validateMiddleware.js`
- `backend/middleware/errorHandler.js`
- `backend/routes/authRoutes.js`, `backend/routes/bookRoutes.js`

## Output
- Empty/invalid book and registration payloads are rejected with structured `422` validation errors.
- Unknown routes return standardized `404` JSON responses.
- Screenshots folder: `EXP 5/Output/`

## Result
Synchronized frontend and backend validation with centralized error handling and toast notifications are implemented across the Smart Library Management System.

## Date of Submission
DD/MM/YYYY
