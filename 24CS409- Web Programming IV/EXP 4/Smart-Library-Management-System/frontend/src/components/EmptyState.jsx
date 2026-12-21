import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={28} />
      </div>
      <h4>{title}</h4>
      {message && <p>{message}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
