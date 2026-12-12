import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";
import {
  ArrowRight,
  Sparkles,
  ArrowLeftRight,
  PieChart,
  TrendingUp,
  SlidersHorizontal,
  FileBarChart2,
  Activity,
  Briefcase,
  Calculator,
  CheckCircle2,
  Mail,
  MapPin,
  Phone
} from "lucide-react";
import Hero3DShowcase from "../components/Hero3DShowcase";
import Card3D from "../components/Card3D";
import FinancialStage3D from "../components/FinancialStage3D";
import { authApi, publicApi } from "../services/api";

const ILLUSTRATIVE_PREVIEW_SERIES = [
  { month: "Jul", income: 190000, expense: 135500, net: 54500 },
  { month: "Aug", income: 208000, expense: 141500, net: 66500 },
  { month: "Sep", income: 202000, expense: 152500, net: 49500 },
  { month: "Oct", income: 271000, expense: 155200, net: 115800 },
  { month: "Nov", income: 270000, expense: 162200, net: 107800 },
  { month: "Dec", income: 284000, expense: 177800, net: 106200 }
];

const ILLUSTRATIVE_PILLARS = [
  { label: "Demo Income", value: 284000, color: "#10b981", darkColor: "#047857", topColor: "#6ee7b7" },
  { label: "Demo Out", value: 177800, color: "#f43f5e", darkColor: "#be123c", topColor: "#fda4af" },
  { label: "Demo Net", value: 106200, color: "#6366f1", darkColor: "#3730a3", topColor: "#a5b4fc" },
  { label: "6M Forecast", value: 1177623, color: "#06b6d4", darkColor: "#0e7490", topColor: "#67e8f9" }
];

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: "Transaction Management",
    desc: "Record, categorize, filter, and export daily income and expense entries with recurring schedules."
  },
  {
    icon: PieChart,
    title: "Budget Management",
    desc: "Set monthly spending caps per category with real-time 80% warning and 100% overspend alerts."
  },
  {
    icon: Activity,
    title: "Cash Flow Analytics",
    desc: "Track monthly net cash flow, profit margins, and top expense drivers through interactive charts."
  },
  {
    icon: TrendingUp,
    title: "Financial Forecasting",
    desc: "Project 3, 6, or 12 months of income, expenses, and cash runway using weighted historical trends."
  },
  {
    icon: SlidersHorizontal,
    title: "What-If Financial Simulation",
    desc: "Model +20% expense spikes, revenue drops, or fixed-cost hires before committing real capital."
  },
  {
    icon: FileBarChart2,
    title: "Financial Reports",
    desc: "Generate monthly, quarterly, and annual statements with downloadable CSV and PDF exports."
  }
];

const STEPS = [
  { step: "01", title: "Create your business profile", text: "Configure your business type, currency, financial year, and opening cash reserve." },
  { step: "02", title: "Record or import transactions", text: "Log income, expenses, and automated recurring entries in one unified ledger." },
  { step: "03", title: "Monitor budgets and cash flow", text: "Spot category overruns early with automated threshold notifications." },
  { step: "04", title: "Forecast financial performance", text: "Inspect multi-month cash trajectories and burn/runway projections." },
  { step: "05", title: "Simulate financial decisions", text: "Test best-case and stress-test scenarios side-by-side in the What-If simulator." }
];

export default function HomePage({ session, onAuthSuccess, onLogout }) {
  const navigate = useNavigate();
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", subject: "", message: "" });
  const [contactStatus, setContactStatus] = useState({ type: "", text: "" });
  const [sendingContact, setSendingContact] = useState(false);

  const handleExploreDemo = async () => {
    setLaunchingDemo(true);
    try {
      const res = await authApi.launchDemo();
      onAuthSuccess(res.token, res.user);
      navigate("/overview");
    } catch (err) {
      setContactStatus({ type: "error", text: err.message });
    } finally {
      setLaunchingDemo(false);
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    setContactStatus({ type: "", text: "" });
    try {
      const res = await publicApi.sendContact(contact);
      setContactStatus({ type: "success", text: res.message });
      setContact({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setContactStatus({ type: "error", text: err.message });
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div className="fs-public-page">
      {/* Navbar */}
      <header className="fs-public-nav">
        <div className="fs-public-nav-inner">
          <a href="#top" className="fs-brand" style={{ borderBottom: "none", padding: 0, textDecoration: "none" }}>
            <div className="fs-brand-badge">FS</div>
            <div>
              <h1 style={{ fontSize: "1.2rem" }}>FinSight</h1>
              <p>Smart Financial Analytics</p>
            </div>
          </a>

          <nav className="fs-public-links" aria-label="Public Navigation">
            <a href="#top">Home</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>

          <div className="fs-public-cta">
            {session ? (
              <>
                <Link to="/overview" className="fs-btn fs-btn-primary" style={{ textDecoration: "none" }}>
                  Open Dashboard <ArrowRight size={15} />
                </Link>
                <button type="button" className="fs-btn fs-btn-secondary" onClick={onLogout}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
                  Sign In
                </Link>
                <Link to="/register" className="fs-btn fs-btn-primary" style={{ textDecoration: "none" }}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="fs-public-section fs-public-hero">
        <div className="fs-public-hero-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <span className="fs-badge fs-badge-income" style={{ width: "fit-content" }}>
              <Sparkles size={13} /> Smart Financial Analytics &amp; Management Platform
            </span>
            <h1 className="fs-public-h1">
              Turn Small-Business Transactions into Clear Cash Flow Foresight.
            </h1>
            <p className="fs-public-lead">
              FinSight unifies daily transaction tracking, smart category budgets, multi-month
              cash flow forecasting, and interactive What-If simulation in one intuitive 3D
              workspace built for growing businesses and accountants.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
              <Link to="/register" className="fs-btn fs-btn-primary" style={{ textDecoration: "none", padding: "12px 20px" }}>
                Get Started <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none", padding: "12px 20px" }}>
                Sign In
              </Link>
              <button
                type="button"
                className="fs-btn fs-btn-indigo"
                style={{ padding: "12px 20px" }}
                onClick={handleExploreDemo}
                disabled={launchingDemo}
              >
                <Sparkles size={16} />
                {launchingDemo ? "Launching Demo..." : "Explore Demo"}
              </button>
            </div>
          </div>

          <Hero3DShowcase />
        </div>
      </section>

      {/* Live-looking Illustrative Demo Preview */}
      <section className="fs-public-section">
        <div className="fs-section-head">
          <span className="fs-badge fs-badge-info">Illustrative Demo Preview</span>
          <h2>Experience Executive Financial Visibility Before Signing Up</h2>
          <p>
            Clearly labelled sample data from <strong>BrightLeaf Studio</strong> demonstrating live
            cash flow tracking and 3D modeling.
          </p>
        </div>

        <div className="fs-card" style={{ padding: "24px" }}>
          <div className="fs-kpi-grid" style={{ marginBottom: "20px" }}>
            <Card3D>
              <div className="fs-kpi-card">
                <div className="fs-kpi-top"><span>Sample 6M Revenue</span></div>
                <div className="fs-kpi-value" style={{ color: "#34d399" }}>₹14,25,000</div>
                <div className="fs-kpi-sub">Illustrative demo figure</div>
              </div>
            </Card3D>
            <Card3D>
              <div className="fs-kpi-card">
                <div className="fs-kpi-top"><span>Sample 6M Expenses</span></div>
                <div className="fs-kpi-value" style={{ color: "#fb7185" }}>₹9,24,700</div>
                <div className="fs-kpi-sub">Illustrative demo figure</div>
              </div>
            </Card3D>
            <Card3D>
              <div className="fs-kpi-card">
                <div className="fs-kpi-top"><span>Sample Net Cash</span></div>
                <div className="fs-kpi-value" style={{ color: "#a5b4fc" }}>₹5,00,300</div>
                <div className="fs-kpi-sub">35.1% healthy margin</div>
              </div>
            </Card3D>
            <Card3D>
              <div className="fs-kpi-card">
                <div className="fs-kpi-top"><span>Projected 6M Cash</span></div>
                <div className="fs-kpi-value" style={{ color: "#67e8f9" }}>₹11,77,623</div>
                <div className="fs-kpi-sub">Weighted trend estimate</div>
              </div>
            </Card3D>
          </div>

          <div className="fs-grid-2">
            <div style={{ background: "rgba(2, 6, 23, 0.45)", borderRadius: "14px", padding: "16px", border: "1px solid rgba(148,163,184,0.14)" }}>
              <h3 style={{ margin: "0 0 4px", fontSize: "0.96rem" }}>Illustrative Cash Flow Trajectory</h3>
              <p style={{ margin: "0 0 12px", fontSize: "0.78rem", color: "#94a3b8" }}>
                Demo Income vs. Expense curve (Jul – Dec)
              </p>
              <div style={{ width: "100%", height: 250 }}>
                <ResponsiveContainer>
                  <AreaChart data={ILLUSTRATIVE_PREVIEW_SERIES}>
                    <defs>
                      <linearGradient id="pubIncGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.04} />
                      </linearGradient>
                      <linearGradient id="pubExpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="income" name="Demo Income (₹)" stroke="#34d399" fill="url(#pubIncGrad)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="expense" name="Demo Expense (₹)" stroke="#fb7185" fill="url(#pubExpGrad)" strokeWidth={2.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ background: "rgba(2, 6, 23, 0.45)", borderRadius: "14px", padding: "16px", border: "1px solid rgba(148,163,184,0.14)" }}>
              <FinancialStage3D
                title="Interactive 3D Demo Pillars"
                subtitle="Drag to orbit sample business metrics"
                items={ILLUSTRATIVE_PILLARS}
                height={235}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="fs-public-section">
        <div className="fs-section-head">
          <span className="fs-badge fs-badge-income">Core Capabilities</span>
          <h2>Everything Small Businesses Need in One Financial Suite</h2>
          <p>Six integrated modules engineered for clarity, speed, and better decisions.</p>
        </div>

        <div className="fs-public-grid-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <Card3D key={item.title} intensity={6}>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div
                    className="fs-kpi-icon"
                    style={{ background: "linear-gradient(135deg, #10b981, #4f46e5)", color: "#ffffff" }}
                  >
                    <Icon size={18} />
                  </div>
                  <h3 style={{ margin: 0, fontSize: "1.02rem", color: "#ffffff" }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.86rem", color: "#94a3b8", lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </div>
              </Card3D>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="fs-public-section">
        <div className="fs-section-head">
          <span className="fs-badge fs-badge-info">Workflow</span>
          <h2>How FinSight Works</h2>
          <p>From raw business receipts to reliable multi-month forecasts in five clear steps.</p>
        </div>

        <div className="fs-steps-grid">
          {STEPS.map((s) => (
            <div key={s.step} className="fs-card" style={{ padding: "18px" }}>
              <span className="fs-step-num">{s.step}</span>
              <h3 style={{ margin: "10px 0 6px", fontSize: "0.98rem" }}>{s.title}</h3>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "#94a3b8", lineHeight: 1.5 }}>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Target Users + Uniqueness */}
      <section className="fs-public-section">
        <div className="fs-grid-equal">
          <Card3D intensity={4}>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <span className="fs-badge fs-badge-income" style={{ width: "fit-content" }}>Target Users</span>
              <h3 style={{ margin: 0, fontSize: "1.25rem" }}>Built for Owners &amp; Accountants</h3>
              <div className="fs-auth-feature">
                <strong style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Briefcase size={16} /> Small-Business Owners
                </strong>
                <span>Monitor cash runway, prevent overspending, and simulate hiring or cost changes before acting.</span>
              </div>
              <div className="fs-auth-feature">
                <strong style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Calculator size={16} /> Accountants &amp; Finance Leads
                </strong>
                <span>Manage recurring entries, generate monthly/quarterly PDF &amp; CSV statements, and audit activity logs under role-based permissions.</span>
              </div>
            </div>
          </Card3D>

          <Card3D intensity={4}>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <span className="fs-badge fs-badge-info" style={{ width: "fit-content" }}>Benefits &amp; Uniqueness</span>
              <h3 style={{ margin: 0, fontSize: "1.25rem" }}>Why FinSight Stands Apart</h3>
              {[
                "Combines transaction tracking, budgeting, forecasting, and What-If simulation in one platform.",
                "Non-destructive What-If modeling tests +20% expense or revenue shocks without altering real ledgers.",
                "Automated budget & low-cash alerts plus recurring transaction scheduling with duplicate protection.",
                "Business-level data isolation with Owner and Accountant role enforcement across backend APIs."
              ].map((point) => (
                <div key={point} style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "0.88rem", color: "#cbd5e1", lineHeight: 1.5 }}>
                  <CheckCircle2 size={17} color="#34d399" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </Card3D>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="fs-public-section">
        <div className="fs-card" style={{ padding: "28px" }}>
          <div className="fs-grid-2" style={{ alignItems: "center" }}>
            <div>
              <span className="fs-badge fs-badge-income">About FinSight</span>
              <h2 style={{ margin: "12px 0 10px", fontSize: "1.55rem" }}>
                Making Financial Intelligence Accessible for Small Businesses
              </h2>
              <p style={{ margin: 0, color: "#94a3b8", lineHeight: 1.7, fontSize: "0.94rem" }}>
                Small businesses often rely on fragmented spreadsheets that show past expenses but
                offer zero visibility into future cash flow. FinSight solves this gap using a
                modern MERN stack (MongoDB, Express.js, React.js, Node.js) paired with Recharts
                and interactive 3D visual analytics—delivering clear budgeting, forecasting, and
                scenario planning in a single user-friendly platform.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {[
                { label: "Frontend", value: "React + Recharts" },
                { label: "Backend", value: "Node.js + Express" },
                { label: "Database", value: "MongoDB Atlas/Local" },
                { label: "Security", value: "JWT + RBAC Isolation" }
              ].map((stat) => (
                <div key={stat.label} className="fs-auth-feature" style={{ textAlign: "center" }}>
                  <small style={{ color: "#94a3b8", display: "block", fontSize: "0.75rem" }}>{stat.label}</small>
                  <strong style={{ marginTop: "4px", fontSize: "0.92rem" }}>{stat.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="fs-public-section">
        <div className="fs-grid-equal">
          <div className="fs-card" style={{ padding: "26px" }}>
            <span className="fs-badge fs-badge-info">Contact Us</span>
            <h2 style={{ margin: "12px 0 8px", fontSize: "1.45rem" }}>Get in Touch with the FinSight Team</h2>
            <p style={{ margin: "0 0 18px", color: "#94a3b8", fontSize: "0.9rem", lineHeight: 1.6 }}>
              Have questions about FinSight, demo accounts, or small-business onboarding? Send us
              a message directly.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", color: "#cbd5e1", fontSize: "0.9rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Mail size={17} color="#34d399" /> support@finsight.app
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Phone size={17} color="#34d399" /> +91 80 4123 9900
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <MapPin size={17} color="#34d399" /> Bengaluru, Karnataka, India
              </div>
            </div>
          </div>

          <div className="fs-card" style={{ padding: "26px" }}>
            <h3 style={{ margin: "0 0 14px" }}>Send a Message</h3>
            {contactStatus.text && (
              <div
                className={`fs-alert ${contactStatus.type === "error" ? "fs-alert-error" : "fs-alert-success"}`}
                style={{ marginBottom: "12px" }}
              >
                {contactStatus.text}
              </div>
            )}
            <form onSubmit={handleContactSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <input
                  className="fs-input"
                  type="text"
                  placeholder="Your Name"
                  value={contact.name}
                  onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                  required
                />
                <input
                  className="fs-input"
                  type="email"
                  placeholder="Email Address"
                  value={contact.email}
                  onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                  required
                />
              </div>
              <input
                className="fs-input"
                type="text"
                placeholder="Subject"
                value={contact.subject}
                onChange={(e) => setContact((c) => ({ ...c, subject: e.target.value }))}
              />
              <textarea
                className="fs-input"
                rows={4}
                placeholder="Write your message..."
                value={contact.message}
                onChange={(e) => setContact((c) => ({ ...c, message: e.target.value }))}
                required
              />
              <button type="submit" className="fs-btn fs-btn-primary" disabled={sendingContact}>
                {sendingContact ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="fs-public-footer">
        <div className="fs-public-footer-inner">
          <div>
            <strong style={{ color: "#ffffff" }}>FinSight</strong> — Smart Financial Analytics and Management Platform
          </div>
          <div style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
            <a href="#top">Home</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Get Started</Link>
          </div>
          <div style={{ color: "#64748b" }}>© {new Date().getFullYear()} FinSight. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
