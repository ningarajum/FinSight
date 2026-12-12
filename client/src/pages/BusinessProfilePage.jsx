import { useEffect, useState } from "react";
import { Save, Building2 } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { businessApi } from "../services/api";

export default function BusinessProfilePage({ user, onUserUpdated }) {
  const canEdit = user.role === "owner" || user.permissions?.editBusiness;
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    businessApi
      .get()
      .then((res) => {
        if (active && res.business) {
          setForm({
            businessName: res.business.businessName || "",
            businessType: res.business.businessType || "",
            ownerName: res.business.ownerName || "",
            contactEmail: res.business.contactEmail || "",
            contactPhone: res.business.contactPhone || "",
            address: res.business.address || "",
            currency: res.business.currency || "INR",
            financialYear: res.business.financialYear || "April - March",
            startingCash: String(res.business.startingCash ?? 250000)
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await businessApi.update({
        ...form,
        startingCash: Number(form.startingCash)
      });
      if (res.user && onUserUpdated) {
        onUserUpdated(res.user);
      }
      setNotice("Business profile saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <FinSightLoader label="Loading business profile..." />;

  return (
    <Card3D intensity={2}>
      <div className="fs-card-header">
        <div>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Building2 size={18} color="#34d399" /> Business Identity &amp; Accounting Setup
          </h3>
          <p>Manage company details, currency, financial year, and opening cash reserve</p>
        </div>
      </div>

      {!canEdit && (
        <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>
          You have read-only access to Business Profile. Ask your Owner for edit permission.
        </div>
      )}
      {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "14px" }}>{notice}</div>}
      {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className="fs-grid-equal">
          <div className="fs-form-group">
            <label htmlFor="bp-name">Business Name</label>
            <input
              id="bp-name"
              className="fs-input"
              type="text"
              required
              disabled={!canEdit}
              value={form.businessName}
              onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="bp-type">Business Type</label>
            <input
              id="bp-type"
              className="fs-input"
              type="text"
              placeholder="e.g. Retail, Consulting, SaaS"
              disabled={!canEdit}
              value={form.businessType}
              onChange={(e) => setForm((f) => ({ ...f, businessType: e.target.value }))}
            />
          </div>
        </div>

        <div className="fs-grid-equal">
          <div className="fs-form-group">
            <label htmlFor="bp-owner">Owner Name</label>
            <input
              id="bp-owner"
              className="fs-input"
              type="text"
              disabled={!canEdit}
              value={form.ownerName}
              onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="bp-email">Contact Email</label>
            <input
              id="bp-email"
              className="fs-input"
              type="email"
              disabled={!canEdit}
              value={form.contactEmail}
              onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
            />
          </div>
        </div>

        <div className="fs-grid-equal">
          <div className="fs-form-group">
            <label htmlFor="bp-phone">Contact Phone</label>
            <input
              id="bp-phone"
              className="fs-input"
              type="text"
              disabled={!canEdit}
              value={form.contactPhone}
              onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
            />
          </div>

          <div className="fs-form-group">
            <label htmlFor="bp-address">Business Address</label>
            <input
              id="bp-address"
              className="fs-input"
              type="text"
              disabled={!canEdit}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
        </div>

        <div className="fs-kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          <div className="fs-form-group">
            <label htmlFor="bp-ccy">Currency</label>
            <select
              id="bp-ccy"
              className="fs-select"
              disabled={!canEdit}
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
            >
              <option value="INR">Indian Rupee (₹ INR)</option>
              <option value="USD">US Dollar ($ USD)</option>
            </select>
          </div>

          <div className="fs-form-group">
            <label htmlFor="bp-fy">Financial Year</label>
            <select
              id="bp-fy"
              className="fs-select"
              disabled={!canEdit}
              value={form.financialYear}
              onChange={(e) => setForm((f) => ({ ...f, financialYear: e.target.value }))}
            >
              <option value="April - March">April - March (India FY)</option>
              <option value="January - December">January - December (Calendar FY)</option>
            </select>
          </div>

          <div className="fs-form-group">
            <label htmlFor="bp-cash">Opening Cash Balance</label>
            <input
              id="bp-cash"
              className="fs-input"
              type="number"
              min="0"
              disabled={!canEdit}
              value={form.startingCash}
              onChange={(e) => setForm((f) => ({ ...f, startingCash: e.target.value }))}
            />
          </div>
        </div>

        {canEdit && (
          <div>
            <button type="submit" className="fs-btn fs-btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Business Profile"}
            </button>
          </div>
        )}
      </form>
    </Card3D>
  );
}
