import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, ArrowLeft } from "lucide-react";
import Card3D from "../components/Card3D";
import Hero3DShowcase from "../components/Hero3DShowcase";
import { authApi } from "../services/api";

export default function AuthPage({ initialMode = "login", onAuthSuccess }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "register"
          ? await authApi.register({ name, businessName, email, password, currency })
          : await authApi.login({ email, password });
      onAuthSuccess(res.token, res.user);
      navigate("/overview", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLaunch = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await authApi.launchDemo();
      onAuthSuccess(res.token, res.user);
      navigate("/overview", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fs-auth-page">
      <section className="fs-auth-hero">
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div className="fs-brand" style={{ borderBottom: "none", padding: 0 }}>
              <div className="fs-brand-badge">FS</div>
              <div>
                <h1 style={{ fontSize: "1.5rem" }}>FinSight</h1>
                <p>Smart Financial Analytics &amp; 3D Management Platform</p>
              </div>
            </div>
            <Link to="/" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
              <ArrowLeft size={15} /> Back to Home
            </Link>
          </div>

          <h2 style={{ fontSize: "2.1rem", lineHeight: 1.18, marginTop: "26px", marginBottom: "12px" }}>
            Turn Small-Business Transactions into Clear Cash Flow Foresight.
          </h2>
          <p style={{ color: "#94a3b8", fontSize: "0.95rem", maxWidth: "560px", lineHeight: 1.6 }}>
            Track every rupee of income and expense, catch budget overruns early, forecast future
            cash flow, and stress-test What-If scenarios in real time.
          </p>

          <div style={{ marginTop: "18px" }}>
            <Hero3DShowcase />
          </div>
        </div>

        <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "20px" }}>
          Built with React.js, Recharts, Node.js, Express.js &amp; MongoDB
        </p>
      </section>

      <section className="fs-auth-panel">
        <Card3D className="fs-auth-card" intensity={4}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.35rem", color: "#ffffff" }}>
                {mode === "login" ? "Sign in to FinSight" : "Create your Business Workspace"}
              </h2>
              <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "#94a3b8" }}>
                {mode === "login"
                  ? "Access your ledger, forecasts, and scenario models."
                  : "Start tracking small-business finances in seconds."}
              </p>
            </div>

            <button
              type="button"
              className="fs-btn fs-btn-indigo"
              onClick={handleDemoLaunch}
              disabled={loading}
              style={{ width: "100%", padding: "12px 16px" }}
            >
              <Sparkles size={17} />
              Explore Demo Business (BrightLeaf Studio)
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#64748b", fontSize: "0.78rem" }}>
              <div style={{ flex: 1, height: "1px", background: "rgba(148, 163, 184, 0.2)" }} />
              <span>OR USE ACCOUNT</span>
              <div style={{ flex: 1, height: "1px", background: "rgba(148, 163, 184, 0.2)" }} />
            </div>

            {error && <div className="fs-alert fs-alert-error">{error}</div>}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {mode === "register" && (
                <>
                  <div className="fs-form-group">
                    <label htmlFor="fs-name">Your Name</label>
                    <input
                      id="fs-name"
                      className="fs-input"
                      type="text"
                      placeholder="e.g. Ningaraju M"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="fs-form-group">
                    <label htmlFor="fs-biz">Business Name</label>
                    <input
                      id="fs-biz"
                      className="fs-input"
                      type="text"
                      placeholder="e.g. BrightLeaf Studio"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              <div className="fs-form-group">
                <label htmlFor="fs-email">Email Address</label>
                <input
                  id="fs-email"
                  className="fs-input"
                  type="email"
                  placeholder="owner@business.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="fs-form-group">
                <label htmlFor="fs-pass">Password</label>
                <input
                  id="fs-pass"
                  className="fs-input"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {mode === "register" && (
                <div className="fs-form-group">
                  <label htmlFor="fs-currency">Default Currency</label>
                  <select
                    id="fs-currency"
                    className="fs-select"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="INR">Indian Rupee (₹ INR)</option>
                    <option value="USD">US Dollar ($ USD)</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="fs-btn fs-btn-primary"
                disabled={loading}
                style={{ width: "100%", marginTop: "4px", padding: "12px 16px" }}
              >
                {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
                <ArrowRight size={16} />
              </button>
            </form>

            <p style={{ margin: 0, textAlign: "center", fontSize: "0.84rem", color: "#94a3b8" }}>
              {mode === "login" ? "New to FinSight? " : "Already have a workspace? "}
              <button
                type="button"
                onClick={() => {
                  const next = mode === "login" ? "register" : "login";
                  setMode(next);
                  setError("");
                  navigate(next === "register" ? "/register" : "/login", { replace: true });
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#34d399",
                  fontWeight: 700,
                  cursor: "pointer",
                  padding: 0
                }}
              >
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </Card3D>
      </section>
    </div>
  );
}
