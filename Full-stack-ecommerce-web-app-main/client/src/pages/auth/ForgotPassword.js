import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { forgotPasswordRequest } from "../../functions/auth";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { user } = useSelector((state) => ({ ...state }));
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.token) {
      navigate("/");
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await forgotPasswordRequest(email);
      toast.success(res.data?.message || "Recovery instructions dispatched.", { theme: "dark" });
      setEmail("");
    } catch (err) {
      toast.error(err?.response?.data?.err || "Unable to locate account.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vsp-container py-5">
      <div className="mx-auto vsp-panel" style={{ maxWidth: 440, padding: "36px 32px" }}>
        <div className="text-center mb-4">
          <span className="vsp-eyebrow">Account Concierge</span>
          <h1 style={{ fontSize: 32, margin: "8px 0 4px" }}>Reset Password</h1>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label style={{ fontSize: 12, color: "#d9bc8c" }}>Registered Email</label>
            <input
              type="email"
              placeholder="client@vespera.luxury"
              className="form-control vsp-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={!email || loading} className="vsp-btn-gold w-100 mb-3">
            {loading ? "Dispatching..." : "Send Recovery Link"}
          </button>
          <div className="text-center">
            <Link to="/login" style={{ fontSize: 13, color: "#a79ab7" }}>
              Return to Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
