import { useCallback, useEffect, useState } from "react";
import { UserPlus, Trash2, Shield } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { teamApi } from "../services/api";

const DEFAULT_INVITE = {
  name: "",
  email: "",
  password: "",
  role: "accountant",
  permissions: {
    manageTransactions: true,
    manageBudgets: true,
    manageGoals: true,
    manageTeam: false,
    editBusiness: false,
    runExports: true
  }
};

const PERMISSION_LABELS = [
  { key: "manageTransactions", label: "Transactions & Recurring" },
  { key: "manageBudgets", label: "Budgets" },
  { key: "manageGoals", label: "Financial Goals" },
  { key: "runExports", label: "Export Reports (CSV/PDF)" },
  { key: "editBusiness", label: "Edit Business Settings" }
];

export default function TeamPage({ user }) {
  const isOwner = (user.role || "owner") === "owner";
  const [members, setMembers] = useState([]);
  const [invite, setInvite] = useState(DEFAULT_INVITE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    teamApi
      .list()
      .then((res) => {
        if (active) setMembers(res.members || []);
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
  }, [refreshTick]);

  const handleInvite = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await teamApi.invite(invite);
      setInvite(DEFAULT_INVITE);
      setNotice("Team member invited and granted workspace access.");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePermission = async (member, permKey) => {
    setError("");
    try {
      const nextPerms = {
        ...member.permissions,
        [permKey]: !member.permissions?.[permKey]
      };
      const res = await teamApi.updateMember(member.id, { permissions: nextPerms });
      setMembers((prev) => prev.map((m) => (m.id === member.id ? res.member : m)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (member, nextRole) => {
    setError("");
    try {
      const res = await teamApi.updateMember(member.id, { role: nextRole });
      setMembers((prev) => prev.map((m) => (m.id === member.id ? res.member : m)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async (id) => {
    setError("");
    try {
      await teamApi.removeMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <FinSightLoader label="Loading team members & permissions..." />;

  return (
    <section className="fs-grid-2">
      <div className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Workspace Team &amp; Role Access ({members.length})</h3>
            <p>All role &amp; permission checks are enforced server-side across FinSight APIs</p>
          </div>
          <span className="fs-badge fs-badge-info">
            <Shield size={13} /> Your Role: {(user.role || "owner").toUpperCase()}
          </span>
        </div>

        {!isOwner && (
          <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>
            Only a workspace Owner can invite members, change permissions, or remove accounts.
          </div>
        )}
        {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "14px" }}>{notice}</div>}
        {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>{error}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {members.map((m) => {
            const isPrimaryOwner = String(m.id) === String(user.businessId || user.id);
            return (
              <Card3D key={m.id} intensity={2}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <strong style={{ color: "#ffffff", fontSize: "0.98rem" }}>{m.name}</strong>
                      <span className={`fs-badge ${m.role === "owner" ? "fs-badge-income" : "fs-badge-info"}`}>
                        {m.role.toUpperCase()}
                      </span>
                      {isPrimaryOwner && <span className="fs-badge fs-badge-warning">Primary Owner</span>}
                    </div>
                    <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>{m.email}</span>
                  </div>

                  {isOwner && !isPrimaryOwner && (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <select
                        className="fs-select"
                        style={{ padding: "6px 10px", fontSize: "0.8rem" }}
                        value={m.role}
                        onChange={(e) => handleRoleChange(m, e.target.value)}
                      >
                        <option value="accountant">Accountant</option>
                        <option value="owner">Owner</option>
                      </select>
                      <button
                        type="button"
                        className="fs-btn fs-btn-danger"
                        style={{ padding: "6px 9px" }}
                        onClick={() => handleRemove(m.id)}
                        title="Remove member"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {m.role === "accountant" && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "12px" }}>
                    {PERMISSION_LABELS.map((perm) => (
                      <label
                        key={perm.key}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "0.78rem",
                          color: "#cbd5e1",
                          background: "rgba(2, 6, 23, 0.55)",
                          padding: "5px 9px",
                          borderRadius: "8px",
                          border: "1px solid rgba(148, 163, 184, 0.16)"
                        }}
                      >
                        <input
                          type="checkbox"
                          disabled={!isOwner}
                          checked={Boolean(m.permissions?.[perm.key])}
                          onChange={() => handleTogglePermission(m, perm.key)}
                        />
                        {perm.label}
                      </label>
                    ))}
                  </div>
                )}
              </Card3D>
            );
          })}
        </div>
      </div>

      <Card3D intensity={3}>
        <div className="fs-card-header">
          <div>
            <h3>Invite Team Member</h3>
            <p>Create an accountant or co-owner login scoped to this business</p>
          </div>
        </div>

        <form onSubmit={handleInvite} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="fs-form-group">
            <label htmlFor="tm-name">Full Name</label>
            <input
              id="tm-name"
              className="fs-input"
              type="text"
              required
              disabled={!isOwner}
              value={invite.name}
              onChange={(e) => setInvite((s) => ({ ...s, name: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="tm-email">Work Email</label>
            <input
              id="tm-email"
              className="fs-input"
              type="email"
              required
              disabled={!isOwner}
              value={invite.email}
              onChange={(e) => setInvite((s) => ({ ...s, email: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="tm-pass">Temporary Password</label>
            <input
              id="tm-pass"
              className="fs-input"
              type="password"
              required
              disabled={!isOwner}
              value={invite.password}
              onChange={(e) => setInvite((s) => ({ ...s, password: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="tm-role">Role</label>
            <select
              id="tm-role"
              className="fs-select"
              disabled={!isOwner}
              value={invite.role}
              onChange={(e) => setInvite((s) => ({ ...s, role: e.target.value }))}
            >
              <option value="accountant">Accountant</option>
              <option value="owner">Owner</option>
            </select>
          </div>

          {invite.role === "accountant" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "10px", borderRadius: "10px", background: "rgba(2,6,23,0.45)" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#94a3b8" }}>Accountant Permissions</span>
              {PERMISSION_LABELS.map((perm) => (
                <label key={perm.key} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.82rem", color: "#cbd5e1" }}>
                  <input
                    type="checkbox"
                    disabled={!isOwner}
                    checked={Boolean(invite.permissions[perm.key])}
                    onChange={(e) =>
                      setInvite((s) => ({
                        ...s,
                        permissions: { ...s.permissions, [perm.key]: e.target.checked }
                      }))
                    }
                  />
                  {perm.label}
                </label>
              ))}
            </div>
          )}

          <button type="submit" className="fs-btn fs-btn-primary" disabled={!isOwner || saving}>
            <UserPlus size={16} /> {saving ? "Inviting..." : "Invite Member"}
          </button>
        </form>
      </Card3D>
    </section>
  );
}
