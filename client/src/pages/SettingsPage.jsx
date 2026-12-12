import { useEffect, useState } from "react";
import { LogOut, Save, ShieldCheck } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { authApi, businessApi } from "../services/api";

export default function SettingsPage({ user, onUserUpdated, onLogout }) {
  const canEditBusiness = user.role === "owner" || user.permissions?.editBusiness;

  const [profile, setProfile] = useState({ name: user.name || "", email: user.email || "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [bizSettings, setBizSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    businessApi
      .get()
      .then((res) => {
        if (active && res.business) {
          setBizSettings({
            currency: res.business.currency || "INR",
            financialYear: res.business.financialYear || "April - March",
            startingCash: String(res.business.startingCash ?? 250000),
            notificationPrefs: {
              budgetWarning: res.business.notificationPrefs?.budgetWarning !== false,
              budgetExceeded: res.business.notificationPrefs?.budgetExceeded !== false,
              lowCashReserve: res.business.notificationPrefs?.lowCashReserve !== false,
              largeTransaction: res.business.notificationPrefs?.largeTransaction !== false,
              lowCashThreshold: String(res.business.notificationPrefs?.lowCashThreshold ?? 100000),
              largeTxThreshold: String(res.business.notificationPrefs?.largeTxThreshold ?? 50000)
            },
            securityPrefs: {
              sessionTimeoutHours: String(res.business.securityPrefs?.sessionTimeoutHours ?? 168),
              requireTwoFactorNote: Boolean(res.business.securityPrefs?.requireTwoFactorNote)
            }
          });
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
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const res = await authApi.updateProfile(profile);
      if (res.user && onUserUpdated) onUserUpdated(res.user);
      setNotice("User profile updated.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const res = await authApi.changePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      setNotice(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveBusinessPrefs = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const res = await businessApi.update({
        currency: bizSettings.currency,
        financialYear: bizSettings.financialYear,
        startingCash: Number(bizSettings.startingCash),
        notificationPrefs: {
          ...bizSettings.notificationPrefs,
          lowCashThreshold: Number(bizSettings.notificationPrefs.lowCashThreshold),
          largeTxThreshold: Number(bizSettings.notificationPrefs.largeTxThreshold)
        },
        securityPrefs: {
          sessionTimeoutHours: Number(bizSettings.securityPrefs.sessionTimeoutHours),
          requireTwoFactorNote: bizSettings.securityPrefs.requireTwoFactorNote
        }
      });
      if (res.user && onUserUpdated) onUserUpdated(res.user);
      setNotice("Currency, notification, and security preferences saved.");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading || !bizSettings) return <FinSightLoader label="Loading preferences..." />;

  return (
    <>
      {notice && <div className="fs-alert fs-alert-success">{notice}</div>}
      {error && <div className="fs-alert fs-alert-error">{error}</div>}

      <section className="fs-grid-equal">
        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3>User Profile</h3>
              <p>Update your personal display name and login email</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="fs-form-group">
              <label htmlFor="st-name">Full Name</label>
              <input
                id="st-name"
                className="fs-input"
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="fs-form-group">
              <label htmlFor="st-email">Email Address</label>
              <input
                id="st-email"
                className="fs-input"
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              />
            </div>

            <button type="submit" className="fs-btn fs-btn-primary" style={{ width: "fit-content" }}>
              <Save size={15} /> Save Profile
            </button>
          </form>
        </Card3D>

        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3>Change Password</h3>
              <p>Keep your FinSight account credentials secure</p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="fs-form-group">
              <label htmlFor="st-cur-pw">Current Password</label>
              <input
                id="st-cur-pw"
                className="fs-input"
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>

            <div className="fs-form-group">
              <label htmlFor="st-new-pw">New Password (min 6 chars)</label>
              <input
                id="st-new-pw"
                className="fs-input"
                type="password"
                minLength={6}
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>

            <button type="submit" className="fs-btn fs-btn-indigo" style={{ width: "fit-content" }}>
              <ShieldCheck size={15} /> Update Password
            </button>
          </form>
        </Card3D>
      </section>

      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Business, Notification &amp; Security Preferences</h3>
            <p>Configure currency defaults, alert thresholds, and session security</p>
          </div>
          <button type="button" className="fs-btn fs-btn-danger" onClick={onLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>

        <form onSubmit={handleSaveBusinessPrefs} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="fs-kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            <div className="fs-form-group">
              <label htmlFor="sp-ccy">Currency Preference</label>
              <select
                id="sp-ccy"
                className="fs-select"
                disabled={!canEditBusiness}
                value={bizSettings.currency}
                onChange={(e) => setBizSettings((s) => ({ ...s, currency: e.target.value }))}
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </select>
            </div>

            <div className="fs-form-group">
              <label htmlFor="sp-fy">Financial Year</label>
              <select
                id="sp-fy"
                className="fs-select"
                disabled={!canEditBusiness}
                value={bizSettings.financialYear}
                onChange={(e) => setBizSettings((s) => ({ ...s, financialYear: e.target.value }))}
              >
                <option value="April - March">April - March</option>
                <option value="January - December">January - December</option>
              </select>
            </div>

            <div className="fs-form-group">
              <label htmlFor="sp-cash">Opening Cash Balance</label>
              <input
                id="sp-cash"
                className="fs-input"
                type="number"
                min="0"
                disabled={!canEditBusiness}
                value={bizSettings.startingCash}
                onChange={(e) => setBizSettings((s) => ({ ...s, startingCash: e.target.value }))}
              />
            </div>
          </div>

          <div className="fs-grid-equal">
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "14px", borderRadius: "12px", background: "rgba(2,6,23,0.45)" }}>
              <strong style={{ fontSize: "0.9rem" }}>Notification Preferences</strong>
              {[
                { key: "budgetWarning", label: "Budget threshold warning alerts (e.g. 80%)" },
                { key: "budgetExceeded", label: "Overspending / exceeded budget alerts" },
                { key: "lowCashReserve", label: "Low cash reserve alerts" },
                { key: "largeTransaction", label: "Large transaction alerts" }
              ].map((item) => (
                <label key={item.key} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", color: "#cbd5e1" }}>
                  <input
                    type="checkbox"
                    disabled={!canEditBusiness}
                    checked={Boolean(bizSettings.notificationPrefs[item.key])}
                    onChange={(e) =>
                      setBizSettings((s) => ({
                        ...s,
                        notificationPrefs: { ...s.notificationPrefs, [item.key]: e.target.checked }
                      }))
                    }
                  />
                  {item.label}
                </label>
              ))}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "6px" }}>
                <div className="fs-form-group">
                  <label htmlFor="sp-low">Low Cash Threshold</label>
                  <input
                    id="sp-low"
                    className="fs-input"
                    type="number"
                    min="0"
                    disabled={!canEditBusiness}
                    value={bizSettings.notificationPrefs.lowCashThreshold}
                    onChange={(e) =>
                      setBizSettings((s) => ({
                        ...s,
                        notificationPrefs: { ...s.notificationPrefs, lowCashThreshold: e.target.value }
                      }))
                    }
                  />
                </div>
                <div className="fs-form-group">
                  <label htmlFor="sp-large">Large Tx Threshold</label>
                  <input
                    id="sp-large"
                    className="fs-input"
                    type="number"
                    min="1"
                    disabled={!canEditBusiness}
                    value={bizSettings.notificationPrefs.largeTxThreshold}
                    onChange={(e) =>
                      setBizSettings((s) => ({
                        ...s,
                        notificationPrefs: { ...s.notificationPrefs, largeTxThreshold: e.target.value }
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "14px", borderRadius: "12px", background: "rgba(2,6,23,0.45)" }}>
              <strong style={{ fontSize: "0.9rem" }}>Security Settings</strong>
              <div className="fs-form-group">
                <label htmlFor="sp-timeout">Session Lifetime (Hours)</label>
                <input
                  id="sp-timeout"
                  className="fs-input"
                  type="number"
                  min="1"
                  max="720"
                  disabled={!canEditBusiness}
                  value={bizSettings.securityPrefs.sessionTimeoutHours}
                  onChange={(e) =>
                    setBizSettings((s) => ({
                      ...s,
                      securityPrefs: { ...s.securityPrefs, sessionTimeoutHours: e.target.value }
                    }))
                  }
                />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", color: "#cbd5e1" }}>
                <input
                  type="checkbox"
                  disabled={!canEditBusiness}
                  checked={bizSettings.securityPrefs.requireTwoFactorNote}
                  onChange={(e) =>
                    setBizSettings((s) => ({
                      ...s,
                      securityPrefs: { ...s.securityPrefs, requireTwoFactorNote: e.target.checked }
                    }))
                  }
                />
                Enforce role-based audit logging on all financial exports
              </label>
            </div>
          </div>

          {canEditBusiness && (
            <div>
              <button type="submit" className="fs-btn fs-btn-primary">
                <Save size={16} /> Save Preferences
              </button>
            </div>
          )}
        </form>
      </section>
    </>
  );
}
