import { useRef, useState } from "react";

/**
 * Interactive 3D perspective container with cursor-tracked tilt and dynamic specular sheen.
 */
export default function Card3D({ children, className = "", style = {}, intensity = 7 }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const ry = (x - 0.5) * intensity * 2;
    const rx = (0.5 - y) * intensity * 2;
    setTilt({ rx, ry, mx: x * 100, my: y * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  return (
    <div
      ref={cardRef}
      className={`fs-card-3d ${tilt.active ? "is-tilting" : ""} ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        transform: `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(${tilt.active ? "6px" : "0px"})`,
        "--mx": `${tilt.mx}%`,
        "--my": `${tilt.my}%`
      }}
    >
      <div className="fs-card-3d-glare" aria-hidden="true" />
      <div className="fs-card-3d-inner">{children}</div>
    </div>
  );
}
