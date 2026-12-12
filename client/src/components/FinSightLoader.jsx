export default function FinSightLoader({ label = "Loading financial intelligence..." }) {
  return (
    <div className="fs-loader-card" role="status" aria-live="polite">
      <div className="fs-loader-orbit">
        <div className="fs-loader-ring fs-loader-ring-1" />
        <div className="fs-loader-ring fs-loader-ring-2" />
        <div className="fs-loader-core">₹</div>
      </div>
      <div className="fs-loader-text">
        <strong>FinSight Analytics</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
