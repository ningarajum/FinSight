import { useEffect, useState } from "react";
import { History } from "lucide-react";
import FinSightLoader from "../components/FinSightLoader";
import { activityApi } from "../services/api";

const ENTITY_FILTERS = [
  "all",
  "Transaction",
  "Budget",
  "Scenario",
  "RecurringTransaction",
  "FinancialGoal",
  "Team",
  "Business",
  "Settings"
];

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [entityType, setEntityType] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    activityApi
      .list(entityType)
      .then((res) => {
        if (active) setActivities(res.activities || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entityType]);

  if (loading) return <FinSightLoader label="Loading activity audit timeline..." />;

  return (
    <section className="fs-card">
      <div className="fs-card-header">
        <div>
          <h3>Financial Activity Timeline</h3>
          <p>Chronological audit log of transactions, budgets, scenarios, and workspace settings</p>
        </div>
        <select
          className="fs-select"
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
        >
          {ENTITY_FILTERS.map((f) => (
            <option key={f} value={f}>
              {f === "all" ? "All Activity Types" : f}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>{error}</div>}

      {activities.length === 0 ? (
        <div style={{ textAlign: "center", padding: "32px", color: "#94a3b8" }}>
          <History size={28} style={{ marginBottom: "8px", opacity: 0.7 }} />
          <p style={{ margin: 0 }}>No activity records found for this filter.</p>
        </div>
      ) : (
        <div className="fs-timeline">
          {activities.map((item) => (
            <div key={item._id} className="fs-timeline-item">
              <span className="fs-timeline-dot" />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ color: "#ffffff", fontSize: "0.92rem" }}>{item.summary}</strong>
                    <span className="fs-badge fs-badge-info">{item.entityType}</span>
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                    {new Date(item.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                <div style={{ marginTop: "6px", fontSize: "0.8rem", color: "#94a3b8" }}>
                  Performed by <strong style={{ color: "#cbd5e1" }}>{item.actorName}</strong> ({item.actorRole}) • Action:{" "}
                  <code>{item.action}</code>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
