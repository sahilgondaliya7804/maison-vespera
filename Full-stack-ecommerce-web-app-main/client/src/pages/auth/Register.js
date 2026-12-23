import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../../functions/auth";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { user } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.token) {
      navigate("/");
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.", { theme: "dark" });
      return;
    }
    setLoading(true);
    try {
      const res = await registerUser({ name, email, password });
      localStorage.setItem("vespera_auth", JSON.stringify({ token: res.data.token }));
      dispatch({ type: "LOGGED_IN_USER", payload: res.data });
      toast.success("Welcome to Maison Vespera Private Circle.", { theme: "dark" });
      navigate("/");
    } catch (err) {
      toast.error(err?.response?.data?.err || "Registration failed.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vsp-container py-5">
      <div className="mx-auto vsp-panel" style={{ maxWidth: 460, padding: "36px 32px" }}>
        <div className="text-center mb-4">
          <span className="vsp-eyebrow">Private Registration</span>
          <h1 style={{ fontSize: 34, margin: "8px 0 4px" }}>Join Maison Vespera</h1>
          <p style={{ color: "#a79ab7", fontSize: 13.5, margin: 0 }}>
            Create your account for private acquisitions, order tracking, and wishlists.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "#d9bc8c" }}>Full Name</label>
            <input
              type="text"
              className="form-control vsp-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Elena Vance"
              required
            />
          </div>

          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "#d9bc8c" }}>Email Address</label>
            <input
              type="email"
              className="form-control vsp-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              required
            />
          </div>

          <div className="form-group mb-4">
            <label style={{ fontSize: 12, color: "#d9bc8c" }}>Password (min 6 characters)</label>
            <input
              type="password"
              className="form-control vsp-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a secure password"
              required
            />
          </div>

          <button type="submit" disabled={loading || !email || password.length < 6} className="vsp-btn-gold w-100 mb-3">
            {loading ? "Creating Account..." : "Create Private Account"}
          </button>
        </form>

        <div className="text-center" style={{ fontSize: 13, color: "#a79ab7" }}>
          Already a member?{" "}
          <Link to="/login" style={{ color: "#d9bc8c", fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
