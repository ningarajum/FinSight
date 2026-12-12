import { BookOpen, Calculator, HelpCircle, Mail } from "lucide-react";
import Card3D from "../components/Card3D";

const GUIDE_ITEMS = [
  {
    title: "1. Record & Automate Transactions",
    text: "Use Transactions to log daily income and expenses, or set up Recurring Transactions (weekly, monthly, quarterly, yearly) and click Process Due Entries without worrying about duplicates."
  },
  {
    title: "2. Monitor Budgets & Notifications",
    text: "Set monthly caps on the Budgets page. FinSight automatically raises alerts in Notifications when a category crosses your warning threshold (80%) or exceeds 100%."
  },
  {
    title: "3. Forecast & Simulate What-If Scenarios",
    text: "Inspect multi-month cash projections on Cash Flow & Forecast, then open What-If Simulator to test +20% expense spikes or revenue dips before making hiring or budget decisions."
  },
  {
    title: "4. Reports, Goals & Team Controls",
    text: "Export monthly/quarterly/annual CSV & PDF statements in Reports, track reserve milestones in Financial Goals, and invite Accountants with scoped permissions in Team Management."
  }
];

const FORMULAS = [
  {
    name: "Net Cash Flow",
    formula: "Total Income - Total Expenses",
    detail: "Positive values expand your cash reserve; negative values indicate monthly cash burn."
  },
  {
    name: "Profit Margin (%)",
    formula: "(Net Cash Flow / Total Income) × 100",
    detail: "Measures how much of every rupee earned stays as operating surplus."
  },
  {
    name: "Budget Utilization (%)",
    formula: "(Month Category Expense / Monthly Limit) × 100",
    detail: "Status is Healthy (<80%), Warning (80%–99%), or Exceeded (≥100%)."
  },
  {
    name: "Cash Flow Forecast Blend",
    formula: "0.55 × Weighted Moving Avg (3M) + 0.45 × Damped OLS Linear Trend",
    detail: "Balances recent momentum with long-term trajectory while damping extreme outliers."
  },
  {
    name: "What-If Simulation",
    formula: "Sim Net = Base Income × (1 + Rev%) - [Base Expense × (1 + Exp%) + Fixed Delta]",
    detail: "Computes non-destructive side-by-side cash curves without modifying real ledger entries."
  }
];

const FAQS = [
  {
    q: "Does the What-If Simulator alter my saved transactions?",
    a: "No. Simulations run strictly on projected baseline curves and only save scenario parameters if you click Save Scenario."
  },
  {
    q: "How does duplicate protection work on Recurring Transactions?",
    a: "Each generated transaction records a unique (recurringId, scheduledDateKey) index in MongoDB so running Process Due Entries multiple times never creates duplicates."
  },
  {
    q: "What is the difference between Owner and Accountant roles?",
    a: "Owners have full control including inviting/removing team members and editing Business Profile settings. Accountants can be granted granular access to transactions, budgets, goals, and exports."
  }
];

export default function HelpPage() {
  return (
    <>
      <section className="fs-grid-equal">
        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <BookOpen size={17} color="#34d399" /> FinSight Usage Guide
              </h3>
              <p>Quick walkthrough of your financial workspace</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {GUIDE_ITEMS.map((g) => (
              <div key={g.title} className="fs-auth-feature">
                <strong>{g.title}</strong>
                <span>{g.text}</span>
              </div>
            ))}
          </div>
        </Card3D>

        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Calculator size={17} color="#818cf8" /> Financial Calculations Explained
              </h3>
              <p>Exact formulas powering FinSight KPIs, forecasts, and simulations</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {FORMULAS.map((f) => (
              <div key={f.name} className="fs-auth-feature">
                <strong>{f.name}</strong>
                <code style={{ display: "block", color: "#67e8f9", fontSize: "0.78rem", marginBottom: "4px" }}>
                  {f.formula}
                </code>
                <span>{f.detail}</span>
              </div>
            ))}
          </div>
        </Card3D>
      </section>

      <section className="fs-grid-equal">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <HelpCircle size={17} color="#34d399" /> Frequently Asked Questions
              </h3>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {FAQS.map((item) => (
              <div key={item.q} className="fs-auth-feature">
                <strong>{item.q}</strong>
                <span>{item.a}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Mail size={17} color="#818cf8" /> Support &amp; Contact Information
              </h3>
              <p>Reach out for onboarding assistance or academic demonstration inquiries</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.9rem", color: "#cbd5e1" }}>
            <div><strong>Support Email:</strong> support@finsight.app</div>
            <div><strong>Phone Desk:</strong> +91 80 4123 9900 (Mon–Fri, 9:30 AM – 6:30 PM IST)</div>
            <div><strong>Demo Account:</strong> Use <code>demo@finsight.app</code> or click Explore Demo on the Home page.</div>
          </div>
        </div>
      </section>
    </>
  );
}
