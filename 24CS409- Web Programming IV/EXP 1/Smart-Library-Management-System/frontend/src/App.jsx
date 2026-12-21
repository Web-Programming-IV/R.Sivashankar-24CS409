import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoadingSpinner from "./components/LoadingSpinner";

import AdminLoginPage from "./pages/AdminLoginPage";
import StudentLoginPage from "./pages/StudentLoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import BooksPage from "./pages/BooksPage";
import BookDetailsPage from "./pages/BookDetailsPage";
import StudentsPage from "./pages/StudentsPage";
import CirculationPage from "./pages/CirculationPage";
import MyBooksPage from "./pages/MyBooksPage";
import AIAssistantPage from "./pages/AIAssistantPage";
import QRScannerPage from "./pages/QRScannerPage";
import NotificationsPage from "./pages/NotificationsPage";
import RewardsPage from "./pages/RewardsPage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";

function HomeRedirect() {
  const { isAuthenticated, role, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <LoadingSpinner message="Starting Smart Library..." />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login/student" replace />;
  return <Navigate to={role === "admin" ? "/admin/dashboard" : "/student/dashboard"} replace />;
}

function ProtectedPage({ allowedRoles, children }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  const { isAuthenticated, role } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/login/admin"
        element={
          isAuthenticated && role === "admin" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <AdminLoginPage />
          )
        }
      />
      <Route
        path="/login/student"
        element={
          isAuthenticated && role === "student" ? (
            <Navigate to="/student/dashboard" replace />
          ) : (
            <StudentLoginPage />
          )
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin/dashboard"
        element={<ProtectedPage allowedRoles={["admin"]}><AdminDashboard /></ProtectedPage>}
      />
      <Route
        path="/students"
        element={<ProtectedPage allowedRoles={["admin"]}><StudentsPage /></ProtectedPage>}
      />
      <Route
        path="/circulation"
        element={<ProtectedPage allowedRoles={["admin"]}><CirculationPage /></ProtectedPage>}
      />
      <Route
        path="/reports"
        element={<ProtectedPage allowedRoles={["admin"]}><ReportsPage /></ProtectedPage>}
      />

      {/* Student routes */}
      <Route
        path="/student/dashboard"
        element={<ProtectedPage allowedRoles={["student"]}><StudentDashboard /></ProtectedPage>}
      />
      <Route
        path="/my-books"
        element={<ProtectedPage allowedRoles={["student"]}><MyBooksPage /></ProtectedPage>}
      />

      {/* Shared authenticated routes */}
      <Route path="/books" element={<ProtectedPage><BooksPage /></ProtectedPage>} />
      <Route path="/books/:id" element={<ProtectedPage><BookDetailsPage /></ProtectedPage>} />
      <Route path="/assistant" element={<ProtectedPage><AIAssistantPage /></ProtectedPage>} />
      <Route path="/qr-scanner" element={<ProtectedPage><QRScannerPage /></ProtectedPage>} />
      <Route path="/notifications" element={<ProtectedPage><NotificationsPage /></ProtectedPage>} />
      <Route path="/rewards" element={<ProtectedPage><RewardsPage /></ProtectedPage>} />
      <Route path="/profile" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
