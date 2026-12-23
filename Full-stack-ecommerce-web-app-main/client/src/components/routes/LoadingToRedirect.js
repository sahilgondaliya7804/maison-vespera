import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

const LoadingToRedirect = () => {
  const [count, setCount] = useState(4);
  const navigate = useNavigate();

  useEffect(() => {
    const interval = setInterval(() => {
      setCount((c) => c - 1);
    }, 1000);
    if (count === 0) navigate("/login");
    return () => clearInterval(interval);
  }, [count, navigate]);

  return (
    <div className="vsp-container py-5 text-center">
      <div className="vsp-panel mx-auto" style={{ maxWidth: 460 }}>
        <span className="vsp-eyebrow">Protected Salon</span>
        <h2 style={{ fontSize: 30, margin: "10px 0" }}>Authorization Required</h2>
        <p style={{ color: "#a79ab7" }}>
          Redirecting you to Private Access in <strong style={{ color: "#d9bc8c" }}>{count}s</strong>...
        </p>
        <Link to="/login" className="vsp-btn-gold">Sign In Now</Link>
      </div>
    </div>
  );
};

export default LoadingToRedirect;
