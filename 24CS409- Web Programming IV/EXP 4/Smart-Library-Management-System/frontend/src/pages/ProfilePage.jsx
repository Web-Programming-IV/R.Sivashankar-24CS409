import { useState } from "react";
import { Save, Lock, UserCircle } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Artificial Intelligence & DS",
  "Electronics & Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Business Administration",
];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"];
const CATEGORIES = [
  "Programming",
  "Database",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Computer Networks",
  "Operating Systems",
  "Cybersecurity",
  "Software Engineering",
  "Mathematics",
  "Literature",
  "Self-Help",
];

export default function ProfilePage() {
  const { user, role, refreshUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || "",
    designation: user?.designation || "Chief Librarian",
    department: user?.department || "Computer Science",
    year: user?.year || "1st Year",
    phone: user?.phone || "",
    monthlyGoal: user?.monthlyGoal || 4,
    readingPreferences: user?.readingPreferences || [],
  });
  const [saving, setSaving] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwSaving, setPwSaving] = useState(false);

  const togglePref = (cat) => {
    setProfile((prev) => ({
      ...prev,
      readingPreferences: prev.readingPreferences.includes(cat)
        ? prev.readingPreferences.filter((p) => p !== cat)
        : [...prev.readingPreferences, cat],
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/auth/profile", profile);
      await refreshUser();
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await api.put("/auth/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success(res.message);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="avatar-circle lg">{user?.name?.[0]?.toUpperCase() || "U"}</div>
            <div>
              <h3>{user?.name}</h3>
              <p>
                {role === "admin"
                  ? `${user?.designation || "Admin"} • ${user?.email}`
                  : `${user?.studentId} • ${user?.email}`}
              </p>
            </div>
          </div>
          <span className="badge badge-primary" style={{ textTransform: "capitalize" }}>{role}</span>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: "grid", gap: 14 }}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              className="form-control"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
          </div>

          {role === "admin" ? (
            <div className="form-group">
              <label>Designation</label>
              <input
                className="form-control"
                value={profile.designation}
                onChange={(e) => setProfile({ ...profile, designation: e.target.value })}
              />
            </div>
          ) : (
            <>
              <div className="form-grid">
                <div className="form-group">
                  <label>Department</label>
                  <select
                    className="form-control"
                    value={profile.department}
                    onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <select
                    className="form-control"
                    value={profile.year}
                    onChange={(e) => setProfile({ ...profile, year: e.target.value })}
                  >
                    {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    className="form-control"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Monthly Reading Goal (books)</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    className="form-control"
                    value={profile.monthlyGoal}
                    onChange={(e) => setProfile({ ...profile, monthlyGoal: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Reading Preferences (powers your smart recommendations)</label>
                <div className="pref-grid">
                  {CATEGORIES.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      className={`pref-pill ${profile.readingPreferences.includes(cat) ? "selected" : ""}`}
                      onClick={() => togglePref(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      </div>

      <div className="card" style={{ alignSelf: "start" }}>
        <div className="card-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Lock size={18} color="var(--primary)" /> Security & Password
            </h3>
            <p>Passwords are securely hashed with bcrypt in MongoDB</p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} style={{ display: "grid", gap: 14 }}>
          <div className="form-group">
            <label>Current Password</label>
            <input
              type="password"
              className="form-control"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>New Password (min 6 characters)</label>
            <input
              type="password"
              className="form-control"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              className="form-control"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={pwSaving}>
            <UserCircle size={15} /> {pwSaving ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
