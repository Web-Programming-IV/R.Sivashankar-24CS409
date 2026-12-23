import { useEffect, useState } from "react";
import {
  Trophy,
  Flame,
  Award,
  BookOpen,
  BookmarkCheck,
  GraduationCap,
  Clock,
  Compass,
  Target,
  Lock,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import StatCard from "../components/StatCard";
import LoadingSpinner from "../components/LoadingSpinner";

const ICON_MAP = {
  BookOpen,
  BookmarkCheck,
  GraduationCap,
  Clock,
  Flame,
  Compass,
  Trophy,
  Award,
};

export default function RewardsPage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/rewards/me");
        setData(res);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner message="Loading rewards & leaderboard..." />;
  if (!data) return null;

  return (
    <div>
      {!data.isAdminView && data.stats && (
        <>
          <section className="stats-grid">
            <StatCard
              label="Total Reading Points"
              value={data.stats.readingPoints}
              sub={data.stats.rank ? `Rank #${data.stats.rank} overall` : "Keep reading!"}
              icon={Trophy}
              gradient="var(--gradient-purple)"
            />
            <StatCard
              label="Current Streak"
              value={`${data.stats.currentStreak}x`}
              sub={`Best streak: ${data.stats.longestStreak}x`}
              icon={Flame}
              gradient="var(--gradient-amber)"
            />
            <StatCard
              label="Books Completed"
              value={data.stats.totalBooksReturned}
              sub={`${data.stats.onTimeReturns} returned on time`}
              icon={BookOpen}
              gradient="var(--gradient-blue)"
            />
            <StatCard
              label="Badges Unlocked"
              value={`${data.achievements.length} / ${data.badgeCatalog.length}`}
              sub="Earn bonus points"
              icon={Award}
              gradient="var(--gradient-emerald)"
            />
          </section>

          <section className="card" style={{ marginBottom: 22 }}>
            <div className="card-header">
              <div>
                <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Target size={19} color="var(--primary)" /> Monthly Reading Challenge
                </h3>
                <p>
                  {data.stats.returnedThisMonth} of {data.stats.monthlyGoal} books returned this month
                </p>
              </div>
              <span className="badge badge-primary">{data.stats.monthlyChallengeProgress}% Complete</span>
            </div>
            <div className="progress-track" style={{ height: 14 }}>
              <div className="progress-fill" style={{ width: `${data.stats.monthlyChallengeProgress}%` }} />
            </div>
          </section>
        </>
      )}

      {data.isAdminView && data.summary && (
        <section className="stats-grid">
          <StatCard
            label="Total Points Awarded"
            value={data.summary.totalPointsAwarded}
            sub="Across all students"
            icon={Trophy}
            gradient="var(--gradient-purple)"
          />
          <StatCard
            label="Badges Earned"
            value={data.summary.totalBadgesEarned}
            sub="Achievements unlocked"
            icon={Award}
            gradient="var(--gradient-emerald)"
          />
          <StatCard
            label="Active Readers"
            value={data.summary.activeReaders}
            sub="Ranked on leaderboard"
            icon={GraduationCap}
            gradient="var(--gradient-blue)"
          />
        </section>
      )}

      <section className="card" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h3>Achievement Badges</h3>
            <p>Unlock badges automatically when you return books and build streaks</p>
          </div>
        </div>
        <div className="badges-grid">
          {data.badgeCatalog.map((b) => {
            const Icon = ICON_MAP[b.icon] || Award;
            return (
              <div key={b.code} className={`badge-card ${data.isAdminView || b.earned ? "earned" : "locked"}`}>
                <div className="badge-icon-wrap">
                  {!data.isAdminView && !b.earned ? <Lock size={22} /> : <Icon size={24} />}
                </div>
                <strong style={{ display: "block", fontSize: 15, marginBottom: 4 }}>{b.title}</strong>
                <p style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 10 }}>{b.description}</p>
                <span className={`badge ${b.earned ? "badge-success" : "badge-primary"}`}>
                  {b.earned ? "Unlocked" : `+${b.points} pts`}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Trophy size={19} color="#f59e0b" /> Top Readers Leaderboard
            </h3>
            <p>Ranked by reading points, completed books, and punctuality</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Department</th>
                <th>Books Returned</th>
                <th>Streak</th>
                <th>Badges</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {data.leaderboard.map((entry) => {
                const isMe = role === "student" && String(entry._id) === String(user?.id);
                return (
                  <tr key={entry._id} style={isMe ? { background: "var(--primary-soft)" } : undefined}>
                    <td>
                      <strong style={{ fontSize: 16 }}>
                        {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : `#${entry.rank}`}
                      </strong>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar-circle">{entry.name[0]}</div>
                        <div>
                          <strong>{entry.name} {isMe && <span className="badge badge-primary">You</span>}</strong>
                          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{entry.studentId}</div>
                        </div>
                      </div>
                    </td>
                    <td>{entry.department}</td>
                    <td>{entry.totalBooksReturned}</td>
                    <td><span className="badge badge-warning">🔥 {entry.currentStreak}x</span></td>
                    <td><span className="badge badge-info">{entry.badgeCount} badges</span></td>
                    <td><strong style={{ color: "var(--primary)", fontSize: 15 }}>{entry.readingPoints} pts</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
