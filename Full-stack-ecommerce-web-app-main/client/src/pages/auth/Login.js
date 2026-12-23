import React, { useState, useEffect } from "react";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { toast } from "react-toastify";
import { GoogleOutlined, CrownOutlined, LockOutlined, UserOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { auth, googleAuthprovider } from "../../firebase";
import { createOrUpdateUser, loginUser, demoLoginUser } from "../../functions/auth";
import { getWishlist } from "../../functions/user";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => ({ ...state }));

  useEffect(() => {
    if (user && user.token) {
      navigate("/");
    }
  }, [user, navigate]);

  const completeSession = async (userData) => {
    localStorage.setItem("vespera_auth", JSON.stringify({ token: userData.token }));
    dispatch({ type: "LOGGED_IN_USER", payload: userData });
    try {
      const w = await getWishlist(userData.token);
      if (w.data?.wishlist) {
        dispatch({ type: "SET_WISHLIST", payload: w.data.wishlist });
      }
    } catch (_) {}
    toast.success(`Welcome back, ${userData.name || userData.email}`, { theme: "dark" });
    if (userData.role === "admin") {
      navigate("/admin/dashboard");
    } else {
      navigate("/");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // 1. Try Vespera Atelier Auth first
      const res = await loginUser({ email, password });
      await completeSession(res.data);
    } catch (vesperaErr) {
      // 2. Fallback to Firebase Auth if registered via Firebase
      try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const idTokenResult = await result.user.getIdTokenResult();
        const fbRes = await createOrUpdateUser(idTokenResult.token);
        await completeSession({ ...fbRes.data, token: idTokenResult.token });
      } catch (fbErr) {
        toast.error(vesperaErr?.response?.data?.err || "Invalid email or password.", { theme: "dark" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = async (role) => {
    setLoading(true);
    try {
      const res = await demoLoginUser(role);
      await completeSession(res.data);
    } catch (err) {
      toast.error("Unable to start demo session.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleAuthprovider);
      const idTokenResult = await result.user.getIdTokenResult();
      const res = await createOrUpdateUser(idTokenResult.token);
      await completeSession({ ...res.data, token: res.data.token || idTokenResult.token });
    } catch (error) {
      if (error?.code === "auth/popup-closed-by-user") {
        toast.info("Google sign-in popup was closed. You can retry or use Email / One-Click access.", {
          theme: "dark",
        });
      } else {
        toast.error(error?.response?.data?.err || error.message || "Google sign-in failed.", {
          theme: "dark",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vsp-container py-5">
      <div className="mx-auto vsp-panel" style={{ maxWidth: 480, padding: "36px 32px" }}>
        <div className="text-center mb-4">
          <span className="vsp-eyebrow">Private Access</span>
          <h1 style={{ fontSize: 36, margin: "8px 0 4px" }}>Maison Vespera</h1>
          <p style={{ color: "#a79ab7", fontSize: 13.5, margin: 0 }}>
            Sign in to access your acquisitions, wishlist, and atelier concierge.
          </p>
        </div>

        {/* One-Click VIP Client Preview Access (Admin is strictly isolated on separate portal) */}
        <div className="mb-4 p-3" style={{ borderRadius: 10, border: "1px solid rgba(217,188,140,0.22)", background: "rgba(217,188,140,0.06)" }}>
          <div style={{ fontSize: 11, color: "#d9bc8c", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 10, textAlign: "center" }}>
            Instant Client Preview &amp; Executive Portal
          </div>
          <div className="d-flex" style={{ gap: 8 }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoAccess("subscriber")}
              className="vsp-btn-outline flex-grow-1"
              style={{ padding: "9px 10px", fontSize: 11 }}
            >
              <UserOutlined /> VIP Client Preview
            </button>
            <a
              href="http://localhost:8001"
              target="_blank"
              rel="noopener noreferrer"
              className="vsp-btn-gold flex-grow-1 text-center"
              style={{ padding: "9px 10px", fontSize: 11 }}
            >
              <CrownOutlined /> Admin Site &#8599;
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "#d9bc8c" }}>Email Address</label>
            <input
              type="email"
              className="form-control vsp-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@vespera.luxury"
              required
            />
          </div>

          <div className="form-group mb-4">
            <div className="d-flex justify-content-between">
              <label style={{ fontSize: 12, color: "#d9bc8c" }}>Password</label>
              <Link to="/forgot/password" style={{ fontSize: 12, color: "#a79ab7" }}>
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              className="form-control vsp-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" disabled={loading || !email || password.length < 6} className="vsp-btn-gold w-100 mb-3">
            <LockOutlined /> {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <button type="button" onClick={googleLogin} className="vsp-btn-outline w-100 mb-3">
          <GoogleOutlined /> Continue with Google
        </button>

        <div className="text-center" style={{ fontSize: 13, color: "#a79ab7" }}>
          New to Maison Vespera?{" "}
          <Link to="/register" style={{ color: "#d9bc8c", fontWeight: 600 }}>
            Create Private Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
