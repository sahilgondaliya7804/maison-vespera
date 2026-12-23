import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { CheckCircleOutlined, GiftOutlined, TagOutlined } from "@ant-design/icons";
import {
  getUserCart,
  emptyUserCart,
  saveUserAddress,
  applyCoupon,
  createCashOrderForUser,
} from "../functions/user";
import { formatPrice } from "../functions/apiConfig";

const initialState = {
  name: "",
  email: "",
  number: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  zipcode: "",
  country: "India",
};

const Checkout = () => {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [address, setAddress] = useState(initialState);
  const [addressSaved, setAddressSaved] = useState(false);
  const [couponForCheckout, setCouponForCheckout] = useState("");
  const [totalAfterDiscount, setTotalAfterDiscount] = useState(0);
  const [discountInfo, setDiscountInfo] = useState(null);
  const [discountError, setDiscountError] = useState("");
  const [giftWrap, setGiftWrap] = useState(true);
  const [giftMessage, setGiftMessage] = useState("");
  const [placing, setPlacing] = useState(false);

  const { user, COD, coupon, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const savedAddresses = user?.savedAddresses || [];

  useEffect(() => {
    if (user?.address && user.address.address1) {
      setAddress((prev) => ({ ...prev, ...user.address }));
      setAddressSaved(true);
    } else if (user) {
      setAddress((prev) => ({
        ...prev,
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!user || !user.token) return;
    getUserCart(user.token)
      .then((res) => {
        setProducts(res.data.products || []);
        setTotal(res.data.cartTotal || 0);
        if (res.data.totalAfterDiscount) {
          setTotalAfterDiscount(res.data.totalAfterDiscount);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleAddressChanged = (e) => {
    setAddress({ ...address, [e.target.name]: e.target.value });
    setAddressSaved(false);
  };

  const emptyCart = async () => {
    if (typeof window !== "undefined") localStorage.removeItem("cart");
    dispatch({ type: "ADD_TO_CART", payload: [] });
    dispatch({ type: "COUPON_APPLIED", payload: false });
    await emptyUserCart(user.token);
    setProducts([]);
    setTotal(0);
    setTotalAfterDiscount(0);
    toast.info("Your bag has been cleared.", { theme: "dark" });
  };

  const saveAddressToDb = async (e) => {
    e.preventDefault();
    try {
      const res = await saveUserAddress(address, user.token);
      if (res.data?.ok) {
        setAddressSaved(true);
        dispatch({ type: "LOGGED_IN_USER", payload: { ...user, address } });
        toast.success("Delivery address confirmed for dispatch.", { theme: "dark" });
      }
    } catch (err) {
      toast.error("Failed to save delivery address.", { theme: "dark" });
    }
  };

  const applyDiscountCoupon = async (codeOverride) => {
    const code = (codeOverride || couponForCheckout).trim();
    if (!code) return;
    try {
      const res = await applyCoupon(code, user.token);
      if (res.data?.err) {
        setDiscountError(res.data.err);
        setTotalAfterDiscount(0);
        setDiscountInfo(null);
        dispatch({ type: "COUPON_APPLIED", payload: false });
      } else {
        const discounted =
          typeof res.data === "object" ? res.data.totalAfterDiscount : Number(res.data);
        setTotalAfterDiscount(Number(discounted));
        setDiscountInfo(typeof res.data === "object" ? res.data : { couponCode: code.toUpperCase() });
        setDiscountError("");
        dispatch({ type: "COUPON_APPLIED", payload: true });
        toast.success(`Privilege code ${code.toUpperCase()} applied!`, { theme: "dark" });
      }
    } catch (err) {
      setDiscountError("Unable to validate privilege code.");
    }
  };

  const createCashOrder = async () => {
    setPlacing(true);
    try {
      const res = await createCashOrderForUser(user.token, COD, coupon, { giftWrap, giftMessage });
      if (res.data?.ok) {
        if (typeof window !== "undefined") localStorage.removeItem("cart");
        dispatch({ type: "ADD_TO_CART", payload: [] });
        dispatch({ type: "COUPON_APPLIED", payload: false });
        dispatch({ type: "COD", payload: false });
        await emptyUserCart(user.token);
        toast.success(
          `Cash on Delivery confirmed! Email sent to ${res.data.emailDispatch?.to || user.email}.`,
          { theme: "dark" }
        );
        navigate("/user/history");
      }
    } catch (err) {
      toast.error("Order placement failed.", { theme: "dark" });
    } finally {
      setPlacing(false);
    }
  };

  const addressValid =
    address.name && address.email && address.number && address.address1 && address.city && address.state && address.zipcode;

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Client Concierge</span>
          <h1 className="vsp-section-title">Delivery & Privilege Checkout</h1>
        </div>
      </div>

      <div className="row" style={{ rowGap: 28 }}>
        <div className="col-lg-8">
          {/* Delivery Address */}
          <div className="vsp-panel mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 style={{ fontSize: 24, margin: 0 }}>1. Insured Delivery Address</h3>
              {addressSaved && (
                <span style={{ color: "#44c496", fontSize: 12.5 }}>
                  <CheckCircleOutlined /> Confirmed
                </span>
              )}
            </div>

            {savedAddresses.length > 0 && (
              <div className="mb-3">
                <div style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 8 }}>
                  Saved Locations (from Settings)
                </div>
                <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                  {savedAddresses.map((sa) => (
                    <button
                      key={sa._id}
                      type="button"
                      onClick={() => {
                        setAddress(sa);
                        setAddressSaved(true);
                        saveUserAddress(sa, user.token).catch(() => {});
                        toast.info(`Selected ${sa.label}`, { theme: "dark" });
                      }}
                      className={address.address1 === sa.address1 ? "vsp-btn-gold" : "vsp-pill"}
                      style={{ cursor: "pointer", padding: "6px 12px", fontSize: 11.5 }}
                    >
                      {sa.label || sa.city} ({sa.city})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={saveAddressToDb}>
              <div className="row">
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Recipient Name</label>
                  <input
                    value={address.name}
                    onChange={handleAddressChanged}
                    name="name"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Full Name"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Email</label>
                  <input
                    value={address.email}
                    onChange={handleAddressChanged}
                    name="email"
                    type="email"
                    className="form-control vsp-input"
                    placeholder="Email"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Concierge Phone</label>
                  <input
                    value={address.number}
                    onChange={handleAddressChanged}
                    name="number"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="+91 98252 65692"
                    required
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Street Address</label>
                  <input
                    value={address.address1}
                    onChange={handleAddressChanged}
                    name="address1"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Sindhu Bhavan Marg, Bodakdev"
                    required
                  />
                </div>
                <div className="col-md-6 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Suite / Residence</label>
                  <input
                    value={address.address2}
                    onChange={handleAddressChanged}
                    name="address2"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Suite / Floor (optional)"
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>City</label>
                  <input
                    value={address.city}
                    onChange={handleAddressChanged}
                    name="city"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Ahmedabad"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>State / Region</label>
                  <input
                    value={address.state}
                    onChange={handleAddressChanged}
                    name="state"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Gujarat"
                    required
                  />
                </div>
                <div className="col-md-4 form-group mb-3">
                  <label style={{ fontSize: 12, color: "#d9bc8c" }}>Postal Code</label>
                  <input
                    value={address.zipcode}
                    onChange={handleAddressChanged}
                    name="zipcode"
                    type="text"
                    className="form-control vsp-input"
                    placeholder="380054"
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={!addressValid} className="vsp-btn-outline mt-2">
                {addressSaved ? "Update Delivery Address" : "Confirm Delivery Address"}
              </button>
            </form>
          </div>

          {/* Gift Wrap & Privilege Code */}
          <div className="row" style={{ rowGap: 20 }}>
            <div className="col-md-6">
              <div className="vsp-panel h-100">
                <h4 style={{ fontSize: 21, marginBottom: 12 }}>
                  <TagOutlined style={{ color: "#d9bc8c", marginRight: 8 }} />
                  2. Privilege Code
                </h4>
                <div className="d-flex" style={{ gap: 8 }}>
                  <input
                    type="text"
                    placeholder="e.g. VESPERA20"
                    className="form-control vsp-input"
                    value={couponForCheckout}
                    onChange={(e) => {
                      setCouponForCheckout(e.target.value);
                      setDiscountError("");
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => applyDiscountCoupon()}
                    className="vsp-btn-gold"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Apply
                  </button>
                </div>
                <div className="d-flex flex-wrap mt-2" style={{ gap: 6 }}>
                  {["VESPERA20", "ATELIER15"].map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="vsp-pill"
                      style={{ cursor: "pointer", fontSize: 11 }}
                      onClick={() => {
                        setCouponForCheckout(code);
                        applyDiscountCoupon(code);
                      }}
                    >
                      Use {code}
                    </button>
                  ))}
                </div>
                {discountError && (
                  <div className="mt-2" style={{ color: "#e36576", fontSize: 12.5 }}>{discountError}</div>
                )}
              </div>
            </div>

            <div className="col-md-6">
              <div className="vsp-panel h-100">
                <h4 style={{ fontSize: 21, marginBottom: 12 }}>
                  <GiftOutlined style={{ color: "#d9bc8c", marginRight: 8 }} />
                  3. Atelier Presentation
                </h4>
                <label className="d-flex align-items-center mb-2" style={{ gap: 8, cursor: "pointer", fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={giftWrap}
                    onChange={(e) => setGiftWrap(e.target.checked)}
                  />
                  Complimentary Velvet Coffret & Wax Seal
                </label>
                <input
                  type="text"
                  className="form-control vsp-input"
                  placeholder="Optional handwritten calligraphy note..."
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary Column */}
        <div className="col-lg-4">
          <div className="vsp-panel" style={{ position: "sticky", top: 96 }}>
            <span className="vsp-eyebrow">Acquisition Summary</span>
            <h3 style={{ fontSize: 26, margin: "8px 0 18px" }}>
              {products.length} {products.length === 1 ? "Piece" : "Pieces"}
            </h3>

            <div className="d-flex flex-column mb-3" style={{ gap: 10 }}>
              {products.map((p, i) => (
                <div key={i} className="d-flex justify-content-between" style={{ fontSize: 13.5 }}>
                  <span style={{ color: "#cfc5dc" }}>
                    {p?.product?.title || p.title} ({p.color}) × {p.count}
                  </span>
                  <span className="tabular-nums" style={{ color: "#f6f2ea" }}>
                    {formatPrice((p?.product?.price || p.price) * p.count, currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="py-3 my-3" style={{ borderTop: "1px solid rgba(217,188,140,0.16)", borderBottom: "1px solid rgba(217,188,140,0.16)" }}>
              <div className="d-flex justify-content-between mb-1">
                <span style={{ color: "#a79ab7" }}>Subtotal</span>
                <span className="tabular-nums">{formatPrice(total, currency)}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span style={{ color: "#a79ab7" }}>Insured Courier</span>
                <span style={{ color: "#44c496" }}>Complimentary</span>
              </div>
              {totalAfterDiscount > 0 && (
                <div className="d-flex justify-content-between mt-2" style={{ color: "#44c496", fontWeight: 600 }}>
                  <span>Privilege ({discountInfo?.couponCode || "Applied"})</span>
                  <span className="tabular-nums">−{formatPrice(total - totalAfterDiscount, currency)}</span>
                </div>
              )}
              <div className="d-flex justify-content-between align-items-center mt-3 pt-2" style={{ borderTop: "1px solid rgba(217,188,140,0.1)" }}>
                <span style={{ textTransform: "uppercase", fontSize: 12, letterSpacing: "0.12em", color: "#d9bc8c" }}>
                  Total Payable
                </span>
                <span className="tabular-nums" style={{ fontSize: 24, fontWeight: 600, color: "#efe1c6" }}>
                  {formatPrice(totalAfterDiscount > 0 ? totalAfterDiscount : total, currency)}
                </span>
              </div>
            </div>

            <div className="d-flex flex-column" style={{ gap: 10 }}>
              {COD ? (
                <button
                  type="button"
                  onClick={createCashOrder}
                  disabled={!addressSaved || !products.length || placing}
                  className="vsp-btn-gold w-100"
                >
                  {placing ? "Confirming..." : "Confirm Cash on Delivery"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/payment", { state: { giftWrap, giftMessage } })}
                  disabled={!addressSaved || !products.length}
                  className="vsp-btn-gold w-100"
                >
                  Continue to UPI / Card Vault
                </button>
              )}

              {!addressSaved && (
                <div style={{ fontSize: 12, color: "#d9bc8c", textAlign: "center" }}>
                  Please confirm your delivery address to unlock payment.
                </div>
              )}

              <button
                type="button"
                disabled={!products.length}
                onClick={emptyCart}
                className="vsp-btn-outline w-100"
              >
                Empty Bag
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
