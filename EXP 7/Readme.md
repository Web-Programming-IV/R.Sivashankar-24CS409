# Experiment 7: Real-Time Web Application using WebSockets

## Title
Real-Time Web Application using WebSockets — Socket.IO Live Updates & Notifications

## Aim
To integrate bi-directional real-time communication using Socket.IO between the Express server and React client so book stock changes, circulation events, notifications, and dashboard analytics refresh instantaneously without manual page reloads.

## Algorithm
1. Attach a Socket.IO server to the Node.js HTTP server in `backend/config/socket.js` with CORS configuration.
2. Authenticate socket connections and join role/user rooms (`admin`, `student:<id>`).
3. Emit domain events from controllers:
   - `book:created`, `book:updated`, `book:deleted`
   - `circulation:issued`, `circulation:returned`, `circulation:renewed`, `circulation:fine_paid`
   - `notification:new`
   - `dashboard:refresh`
4. Create `frontend/src/context/SocketContext.jsx` to manage the `socket.io-client` lifecycle, track connection status, increment unread notification counts, and trigger live toast alerts.
5. Subscribe dashboards and catalog pages to Socket.IO events for instant UI synchronization.

## Software Required
- `socket.io` (backend)
- `socket.io-client` (frontend)
- Express.js, React 19, Node.js

## Program
Key files:
- `backend/config/socket.js`
- `backend/server.js`
- `frontend/src/context/SocketContext.jsx`
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/BooksPage.jsx`

## Output
- **Live Socket.IO Handshake Verified:** `GET http://localhost:5000/socket.io/?EIO=4&transport=polling` returned HTTP `200` with Engine.IO v4 session payload (`upgrades: ["websocket"]`).
- `GET /api/notifications` — **PASSED** in E2E suite.
- Screenshots folder: `EXP 7/Output/`

## Result
Real-time Socket.IO communication is wired on both backend and frontend, and the live Engine.IO/WebSocket handshake endpoint responds with HTTP `200`.

## Date of Submission
DD/MM/YYYY
