import { useRef, useState } from "react";
import { Rotate3D } from "lucide-react";
import { formatCompactCurrency } from "../utils/formatters";

const PRESET_ANGLES = [
  { label: "Isometric", rx: 62, rz: -34 },
  { label: "Front 3D", rx: 76, rz: -12 },
  { label: "Overhead", rx: 38, rz: -42 }
];

/**
 * Interactive 3D isometric pillar stage built with CSS 3D transforms (6-face cuboids).
 * Users can drag to orbit the 3D scene or switch camera angle presets.
 */
export default function FinancialStage3D({
  title = "3D Financial Pillar Stage",
  subtitle = "Drag to rotate in 3D space",
  items = [],
  currency = "INR",
  height = 280
}) {
  const [angle, setAngle] = useState({ rx: 62, rz: -34 });
  const dragRef = useRef(null);

  const maxVal = Math.max(
    1,
    ...items.map((item) => Math.abs(Number(item.value) || 0))
  );

  const handlePointerDown = (e) => {
    dragRef.current = { x: e.clientX, y: e.clientY, rx: angle.rx, rz: angle.rz };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setAngle({
      rx: Math.max(25, Math.min(82, dragRef.current.rx - dy * 0.35)),
      rz: dragRef.current.rz + dx * 0.45
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="fs-stage-wrap">
      <div className="fs-card-header" style={{ marginBottom: "10px" }}>
        <div>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Rotate3D size={17} color="#34d399" />
            {title}
          </h3>
          <p>{subtitle}</p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {PRESET_ANGLES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="fs-btn fs-btn-secondary"
              style={{ padding: "5px 10px", fontSize: "0.75rem" }}
              onClick={() => setAngle({ rx: preset.rx, rz: preset.rz })}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="fs-stage-viewport"
        style={{ height }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="fs-stage-floor"
          style={{
            transform: `rotateX(${angle.rx}deg) rotateZ(${angle.rz}deg)`
          }}
        >
          <div className="fs-stage-grid" />

          <div className="fs-stage-pillars">
            {items.map((item) => {
              const raw = Number(item.value) || 0;
              const ratio = Math.min(1, Math.abs(raw) / maxVal);
              const pillarHeight = Math.max(22, Math.round(ratio * 102));
              const c1 = item.color || "#10b981";
              const c2 = item.darkColor || "#047857";
              const cTop = item.topColor || "#6ee7b7";

              return (
                <div key={item.label} className="fs-pillar-slot">
                  <div
                    className="fs-pillar-3d"
                    style={{
                      "--h": `${pillarHeight}px`,
                      "--c1": c1,
                      "--c2": c2,
                      "--cTop": cTop
                    }}
                  >
                    <div className="fs-face fs-face-front">
                      <span className="fs-pillar-val">
                        {formatCompactCurrency(raw, currency)}
                      </span>
                    </div>
                    <div className="fs-face fs-face-back" />
                    <div className="fs-face fs-face-right" />
                    <div className="fs-face fs-face-left" />
                    <div className="fs-face fs-face-top" />
                    <div className="fs-face fs-face-shadow" />
                  </div>
                  <div className="fs-pillar-label">{item.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
