import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { auth } from "../../firebase";
import { updatePassword } from "firebase/auth";
import UserNav from "../../components/nav/UserNav";
import { updateAccountPassword, updateAccountProfile } from "../../functions/auth";

const Password = () => {
  const { user } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await updateAccountProfile({ name, phone }, user.token);
      dispatch({ type: "LOGGED_IN_USER", payload: { ...user, ...res.data } });
      toast.success("Client profile updated.", { theme: "dark" });
    } catch (err) {
      toast.error("Could not update profile.", { theme: "dark" });
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.", { theme: "dark" });
      return;
    }
    setLoading(true);
    try {
      await updateAccountPassword(password, user.token);
      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, password);
        } catch (_) {}
      }
      setPassword("");
      toast.success("Security credentials updated.", { theme: "dark" });
    } catch (error) {
      toast.error(error?.response?.data?.err || error.message, { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Account Concierge</span>
          <h1 className="vsp-section-title">Security & Client Profile</h1>
        </div>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <UserNav />
        </div>
        <div className="col-lg-9">
          <div className="row" style={{ rowGap: 24 }}>
            <div className="col-md-6">
              <form onSubmit={handleProfileSubmit} className="vsp-panel h-100">
                <h3 style={{ fontSize: 24, marginBottom: 16 }}>Client Details</h3>
                <div className="form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="form-control vsp-input"
                  />
                </div>
                <div className="form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Email</label>
                  <input
                    type="email"
                    value={user?.email || ""}
                    disabled
                    className="form-control vsp-input"
                  />
                </div>
                <div className="form-group mb-4">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Concierge Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="form-control vsp-input"
                    placeholder="+1 212 555 0194"
                  />
                </div>
                <button type="submit" className="vsp-btn-outline w-100">
                  Save Profile
                </button>
              </form>
            </div>

            <div className="col-md-6">
              <form onSubmit={handlePasswordSubmit} className="vsp-panel h-100">
                <h3 style={{ fontSize: 24, marginBottom: 16 }}>Update Password</h3>
                <div className="form-group mb-4">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>New Password (min 6 characters)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-control vsp-input"
                    placeholder="Enter new password"
                    disabled={loading}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!password || password.length < 6 || loading}
                  className="vsp-btn-gold w-100"
                >
                  {loading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Password;
