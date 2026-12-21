import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Student from "../models/Student.js";

export function signToken(payload) {
  const secret = process.env.JWT_SECRET || "smart_library_dev_jwt_secret_change_me";
  return jwt.sign(payload, secret, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ message: "Authentication required. Please log in." });
    }

    const secret = process.env.JWT_SECRET || "smart_library_dev_jwt_secret_change_me";
    const decoded = jwt.verify(token, secret);

    if (decoded.role === "admin") {
      const admin = await Admin.findById(decoded.id).select("-passwordHash");
      if (!admin) {
        return res.status(401).json({ message: "Admin account not found or session expired." });
      }
      req.user = { ...admin.toObject(), id: admin._id.toString(), role: "admin" };
      return next();
    }

    if (decoded.role === "student") {
      const student = await Student.findById(decoded.id).select("-passwordHash");
      if (!student || !student.isActive) {
        return res.status(401).json({ message: "Student account not found or inactive." });
      }
      req.user = { ...student.toObject(), id: student._id.toString(), role: "student" };
      return next();
    }

    return res.status(401).json({ message: "Invalid authentication role." });
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token. Please log in again." });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    next();
  };
}
