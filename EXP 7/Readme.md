# Experiment 7: Real-Time Web Application Using WebSockets

## Aim
To implement real-time, bi-directional communication between the Express backend and React frontend using **Socket.IO**, enabling live book availability updates, instant notifications, dashboard refresh, and multi-session communication across connected browser clients.

## Theory
Traditional HTTP follows a request–response model where clients must poll the server to discover new data. **WebSockets** establish a persistent, full-duplex TCP connection between client and server, allowing the server to push events immediately when state changes occur. **Socket.IO** builds on top of WebSockets (with HTTP long-polling fallback) and adds room-based broadcasting, automatic reconnection, and custom event names.

In the Smart Library Management System, Socket.IO organizes connected clients into rooms:
- `role:admin` — receives admin-specific notifications (e.g., new student registrations, overdue alerts)
- `student:<userId>` — receives personal loan/return/due notifications
- `library:all` — receives global catalog updates (`book:created`, `book:updated`, `book:deleted`, `dashboard:refresh`, `notification:new`)

## Algorithm
1. Create an HTTP server wrapping the Express app in `backend/server.js`.
2. Attach Socket.IO (`initSocket`) in `backend/config/socket.js` with CORS configuration.
3. On client connection, read `handshake.auth` (`userId`, `role`) and join `role:admin`, `student:<id>`, and `library:all`.
4. Emit events (`emitLibraryEvent`, `emitNotificationEvent`) whenever books are created/updated/deleted, books are issued/returned/renewed, or notifications are generated.
5. On the React client (`frontend/src/context/SocketContext.jsx`), connect with `socket.io-client`, expose `{ socket, connected }`, display the live status badge (`Live` / `Offline`) in `Layout.jsx`, and show real-time toast alerts on `notification:new`.
6. Subscribe `BooksPage.jsx` and `AdminDashboard.jsx` to `book:created`, `book:updated`, `book:deleted`, and `dashboard:refresh`.

## Procedure
1. Start the backend server: `npm run dev:server` (port `5000`).
2. Start the frontend server: `npm run dev:client` (port `5173`).
3. Confirm the green **`• Live`** Socket.IO indicator appears in the top navigation bar.
4. Run the automated multi-session Socket.IO test script to verify two simultaneous sessions (Admin + Student) receive real-time broadcasts:
   ```bash
   node backend/tests/socketRealtimeTest.js
   ```

## Program
Snapshots included in `EXP 7/Source Code/`:
- `backend/config/socket.js` — Socket.IO server initialization and room-based emitters
- `backend/tests/socketRealtimeTest.js` — Automated two-session (Admin + Student) real-time test
- `frontend/context/SocketContext.jsx` — React Socket.IO client provider & notification listener

## Execution
Verified live execution against `http://localhost:5000`:

```text
=== EXP 7: Multi-Session Socket.IO Real-Time Test (http://localhost:5000) ===

  [PASS] Session A (Admin) connected — id=swOpZp2RwoDS_S-lAAAA
  [PASS] Session B (Student) connected — id=WvCqsmPexqm7wI6HAAAB
  [PASS] Admin POST /api/books succeeded — id=88aa641c0dee7fa85f7d27cb
  [PASS] Student session received book:created
  [PASS] Student session received notification:new — title="New Book Arrival!"
  [PASS] Admin session received dashboard:refresh
  [PASS] Student session received book:updated — totalQuantity=5
  [PASS] Student session received book:deleted

=== EXP 7 Summary: 8 passed, 0 failed ===
```

Also verified Engine.IO handshake: `GET /socket.io/?EIO=4&transport=polling` returned HTTP `200` (`upgrades: ["websocket"]`).

## Output

### Live Admin Dashboard (Socket.IO `• Live` indicator & real-time analytics)
![Live Admin Dashboard with Socket.IO indicator](Output/exp7-live-dashboard.png)

### Real-Time Notifications Page
![Real-time Notifications page](Output/exp7-notifications.png)

## Result
Real-time WebSocket functionality using Socket.IO was implemented and verified. Multi-session communication between independent Admin and Student sessions passed **8/8** checks, delivering live book creation, update, deletion, dashboard refresh, and arrival notification events in real time.

## Date of Submission
DD/MM/YYYY
