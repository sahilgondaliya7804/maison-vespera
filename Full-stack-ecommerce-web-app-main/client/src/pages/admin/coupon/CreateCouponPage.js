import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { DatePicker } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import AdminNav from "../../../components/nav/AdminNav";
import { getCoupons, removeCoupon, createCoupon } from "../../../functions/coupon";

const CreateCouponPage = () => {
  const [name, setName] = useState("");
  const [expiry, setExpiry] = useState(null);
  const [discount, setDiscount] = useState("");
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState([]);
  const { user } = useSelector((state) => ({ ...state }));

  const loadAllCoupons = () => {
    getCoupons()
      .then((res) => setCoupons(res.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAllCoupons();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!expiry) {
      toast.error("Please select an expiry date.", { theme: "dark" });
      return;
    }
    setLoading(true);
    try {
      const expiryIso = expiry.toDate ? expiry.toDate().toISOString() : new Date(expiry).toISOString();
      const res = await createCoupon({ name, discount: Number(discount), expiry: expiryIso }, user.token);
      setName("");
      setDiscount("");
      setExpiry(null);
      loadAllCoupons();
      toast.success(`Privilege code ${res.data.name} created.`, { theme: "dark" });
    } catch (err) {
      toast.error(err?.response?.data?.err || "Could not create privilege code.", { theme: "dark" });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (couponId) => {
    if (!window.confirm("Remove this privilege code?")) return;
    setLoading(true);
    try {
      await removeCoupon(couponId, user.token);
      loadAllCoupons();
      toast.info("Privilege code removed.", { theme: "dark" });
    } catch (_) {
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Privileges</span>
          <h1 className="vsp-section-title">Privilege & Promo Codes</h1>
        </div>
      </div>

      <div className="row" style={{ rowGap: 24 }}>
        <div className="col-lg-3">
          <AdminNav />
        </div>

        <div className="col-lg-9">
          <div className="vsp-panel mb-4">
            <h3 style={{ fontSize: 24, marginBottom: 18 }}>Issue New Privilege Code</h3>
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Code (6–12 chars)</label>
                  <input
                    type="text"
                    className="form-control vsp-input"
                    onChange={(e) => setName(e.target.value.toUpperCase())}
                    value={name}
                    placeholder="VESPERA25"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Discount %</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    className="form-control vsp-input"
                    onChange={(e) => setDiscount(e.target.value)}
                    value={discount}
                    placeholder="20"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Expiration Date</label>
                  <DatePicker
                    value={expiry}
                    onChange={(date) => setExpiry(date)}
                    placeholder="Select expiry date"
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="vsp-btn-gold">
                {loading ? "Saving..." : "Issue Privilege Code"}
              </button>
            </form>
          </div>

          <div className="vsp-panel p-0" style={{ overflowX: "auto" }}>
            <table className="vsp-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th className="text-center">Remove</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const expired = new Date(c.expiry) < new Date();
                  return (
                    <tr key={c._id}>
                      <td style={{ fontWeight: 600, letterSpacing: "0.08em" }}>{c.name}</td>
                      <td className="tabular-nums">{c.discount}%</td>
                      <td>{new Date(c.expiry).toLocaleDateString()}</td>
                      <td>
                        <span
                          className="vsp-badge"
                          style={{
                            borderColor: expired ? "#e36576" : "#44c496",
                            color: expired ? "#e36576" : "#44c496",
                          }}
                        >
                          {expired ? "Expired" : "Active"}
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          onClick={() => handleRemove(c._id)}
                          style={{ background: "transparent", color: "#e36576", cursor: "pointer" }}
                        >
                          <DeleteOutlined />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateCouponPage;
