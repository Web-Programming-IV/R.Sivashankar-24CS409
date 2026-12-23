export default function StatCard({ label, value, sub, icon: Icon, gradient }) {
  return (
    <div className="stat-card" style={{ "--accent": gradient }}>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
      {Icon && (
        <div className="stat-icon">
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
