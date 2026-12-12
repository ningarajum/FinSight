import { useState } from "react";
import { TrendingUp, ShieldCheck, ArrowUpRight } from "lucide-react";

const HERO_BARS = [
  { label: "Jul", inc: 58, exp: 38 },
  { label: "Aug", inc: 66, exp: 42 },
  { label: "Sep", inc: 72, exp: 46 },
  { label: "Oct", inc: 82, exp: 49 },
  { label: "Nov", inc: 91, exp: 52 },
  { label: "Dec", inc: 100, exp: 55 }
];

const PARTICLES = [
  { id: 1, symbol: "₹", left: "8%", top: "14%", delay: "0s" },
  { id: 2, symbol: "₹", left: "86%", top: "18%", delay: "1.1s" },
  { id: 3, symbol: "●", left: "16%", top: "82%", delay: "0.6s" },
  { id: 4, symbol: "₹", left: "78%", top: "78%", delay: "1.8s" },
  { id: 5, symbol: "●", left: "50%", top: "8%", delay: "2.3s" }
];

/**
 * Interactive 3D Homepage Hero Visualization with mouse-tracked parallax,
 * floating 3D dashboard panel, animated income/expense bars, rotating 3D analytics ring,
 * floating telemetry cards, and subtle currency particles.
 */
export default function Hero3DShowcase() {
  const [parallax, setParallax] = useState({ rx: 6, ry: -8 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({
      rx: Number((6 - y * 14).toFixed(2)),
      ry: Number((-6 + x * 16).toFixed(2))
    });
  };

  const handleMouseLeave = () => {
    setParallax({ rx: 6, ry: -8 });
  };

  return (
    <div
      className="fs-hero3d-scene"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Floating currency particles (pointer-events: none) */}
      <div className="fs-hero3d-particles" aria-hidden="true">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className={`fs-coin-particle ${p.symbol === "₹" ? "is-rupee" : "is-orb"}`}
            style={{ left: p.left, top: p.top, animationDelay: p.delay }}
          >
            {p.symbol}
          </span>
        ))}
      </div>

      <div
        className="fs-hero3d-rig"
        style={{
          transform: `perspective(1200px) rotateX(${parallax.rx}deg) rotateY(${parallax.ry}deg)`
        }}
      >
        {/* Main Floating 3D Dashboard Board */}
        <div className="fs-hero3d-board">
          <div className="fs-hero3d-board-top">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="fs-dot-live" />
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#e2e8f0" }}>
                LIVE CASH FLOW INTELLIGENCE
              </span>
            </div>
            <span className="fs-badge fs-badge-income">
              <ArrowUpRight size={12} /> +24.8% YoY
            </span>
          </div>

          <div className="fs-hero3d-body">
            {/* Animated Income vs Expense 3D Bars */}
            <div className="fs-hero3d-bars-box">
              <div className="fs-hero3d-mini-title">Income vs. Expense Trend</div>
              <div className="fs-hero3d-bars">
                {HERO_BARS.map((b, idx) => (
                  <div key={b.label} className="fs-hero3d-bar-pair">
                    <div className="fs-hero3d-bar-col">
                      <div
                        className="fs-hero3d-bar fs-bar-inc"
                        style={{ height: `${b.inc}%`, animationDelay: `${idx * 0.12}s` }}
                      />
                      <div
                        className="fs-hero3d-bar fs-bar-exp"
                        style={{ height: `${b.exp}%`, animationDelay: `${idx * 0.12 + 0.08}s` }}
                      />
                    </div>
                    <span>{b.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rotating 3D Analytics Ring */}
            <div className="fs-hero3d-ring-box">
              <div className="fs-hero3d-ring-tilt">
                <div className="fs-hero3d-ring" />
                <div className="fs-hero3d-ring-center">
                  <span>₹</span>
                  <small>Margin 37%</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Z-Lifted Data Cards */}
        <div className="fs-hero3d-float-card fs-float-top-right">
          <div className="fs-float-icon emerald">
            <TrendingUp size={15} />
          </div>
          <div>
            <small>Net Cash Flow</small>
            <strong>+₹1,06,200</strong>
          </div>
        </div>

        <div className="fs-hero3d-float-card fs-float-bottom-left">
          <div className="fs-float-icon indigo">
            <ShieldCheck size={15} />
          </div>
          <div>
            <small>What-If Cushion</small>
            <strong>Runway Safe</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
