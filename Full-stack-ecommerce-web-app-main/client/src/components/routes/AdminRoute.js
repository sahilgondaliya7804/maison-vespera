import React from "react";
import { CrownOutlined } from "@ant-design/icons";

const AdminRoute = () => (
  <div className="vsp-container py-5">
    <div className="vsp-panel mx-auto text-center" style={{ maxWidth: 560, padding: "48px 32px" }}>
      <div style={{ fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--vsp-gold)", marginBottom: 10 }}>
        Zero-Trust Portal Isolation
      </div>
      <h1 style={{ fontSize: 34, marginBottom: 12 }}>Dedicated Admin Site Active</h1>
      <p style={{ color: "var(--vsp-ink-muted)", marginBottom: 26 }}>
        Administration has been isolated from the customer storefront onto the dedicated,
        2-step MFA secured <strong>Vespera Command Center</strong> running on its own origin.
      </p>
      <a
        href="http://localhost:8001"
        target="_blank"
        rel="noopener noreferrer"
        className="vsp-btn-gold"
      >
        <CrownOutlined /> Open Vespera Command Center (localhost:8001) &#8599;
      </a>
    </div>
  </div>
);

export default AdminRoute;
