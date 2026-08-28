import type { ActivityEvent } from "@resumemate/shared";

export function ActivityLog({ events }: { events: ActivityEvent[] }) {
  return (
    <aside className="activity-log">
      <div className="activity-heading">
        <h2>Recent changes</h2>
        <span>{events.length} events</span>
      </div>
      {events.length === 0 && (
        <div className="empty-activity">
          <h3>No activity yet</h3>
          <p>Updates from you and your AI collaborator will appear here.</p>
        </div>
      )}
      <ul>
        {events.map((event) => (
          <li key={event.id} className={`activity-${event.actor}`}>
            <span className="activity-avatar" aria-hidden="true">{event.actor === "agent" ? "AI" : "Y"}</span>
            <span className="activity-copy">
              <span className="activity-actor">{event.actor === "agent" ? "AI collaborator" : "You"}</span>
              <span className="activity-summary">{event.summary}</span>
              <time className="activity-time" dateTime={event.createdAt}>
                {new Date(event.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </time>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
