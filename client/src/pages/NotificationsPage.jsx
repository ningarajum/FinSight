import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { notificationApi } from "../services/api";
import { formatDateShort } from "../utils/formatters";

export default function NotificationsPage({ onUnreadChange }) {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  const syncUnread = useCallback(
    (list) => {
      if (onUnreadChange) {
        onUnreadChange(list.filter((n) => !n.isRead).length);
      }
    },
    [onUnreadChange]
  );

  useEffect(() => {
    let active = true;
    notificationApi
      .list()
      .then((res) => {
        if (active) {
          const items = res.notifications || [];
          setNotifications(items);
          syncUnread(items);
        }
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
  }, [syncUnread]);

  const handleSync = async () => {
    setSyncing(true);
    setError("");
    try {
      const res = await notificationApi.sync();
      const items = res.notifications || [];
      setNotifications(items);
      syncUnread(items);
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleRead = async (item) => {
    try {
      const res = await notificationApi.markRead(item._id, !item.isRead);
      const next = notifications.map((n) => (n._id === item._id ? res.notification : n));
      setNotifications(next);
      syncUnread(next);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      const next = notifications.map((n) => ({ ...n, isRead: true }));
      setNotifications(next);
      syncUnread(next);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationApi.remove(id);
      const next = notifications.filter((n) => n._id !== id);
      setNotifications(next);
      syncUnread(next);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <FinSightLoader label="Checking budget & cash alerts..." />;

  const visible = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    if (filter === "critical") return n.severity === "critical";
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Alert Center ({unreadCount} unread)</h3>
            <p>Automated budget warnings, overspending, low cash reserve, and large transaction alerts</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button type="button" className="fs-btn fs-btn-secondary" onClick={handleSync} disabled={syncing}>
              <RefreshCw size={15} /> {syncing ? "Scanning..." : "Scan Now"}
            </button>
            <button
              type="button"
              className="fs-btn fs-btn-primary"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={15} /> Mark All Read
            </button>
          </div>
        </div>

        <div className="fs-filter-bar" style={{ marginBottom: "16px" }}>
          {[
            { id: "all", label: `All (${notifications.length})` },
            { id: "unread", label: `Unread (${unreadCount})` },
            { id: "critical", label: "Critical" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`fs-btn ${filter === tab.id ? "fs-btn-indigo" : "fs-btn-secondary"}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>{error}</div>}

        {visible.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px", color: "#94a3b8" }}>
            <Bell size={28} style={{ marginBottom: "8px", opacity: 0.7 }} />
            <p style={{ margin: 0 }}>No notifications in this view. Your finances are looking calm!</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {visible.map((item) => {
              const badgeCls =
                item.severity === "critical"
                  ? "fs-badge-exceeded"
                  : item.severity === "warning"
                    ? "fs-badge-warning"
                    : "fs-badge-info";

              return (
                <Card3D key={item._id} intensity={2}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: "240px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                        <span className={`fs-badge ${badgeCls}`}>{item.severity.toUpperCase()}</span>
                        {!item.isRead && <span className="fs-badge fs-badge-income">NEW</span>}
                        <strong style={{ color: "#ffffff", fontSize: "0.96rem" }}>{item.title}</strong>
                      </div>
                      <p style={{ margin: 0, color: "#cbd5e1", fontSize: "0.88rem", lineHeight: 1.5 }}>
                        {item.message}
                      </p>
                      <small style={{ display: "block", marginTop: "6px", color: "#64748b" }}>
                        {formatDateShort(item.createdAt)}
                      </small>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        className="fs-btn fs-btn-secondary"
                        style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                        onClick={() => handleToggleRead(item)}
                      >
                        {item.isRead ? "Mark Unread" : "Mark Read"}
                      </button>
                      <button
                        type="button"
                        className="fs-btn fs-btn-danger"
                        style={{ padding: "6px 9px" }}
                        onClick={() => handleDelete(item._id)}
                        title="Dismiss"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </Card3D>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
