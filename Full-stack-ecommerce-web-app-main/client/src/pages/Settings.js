import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Switch } from "antd";
import {
  BgColorsOutlined,
  GlobalOutlined,
  EnvironmentOutlined,
  CreditCardOutlined,
  WalletOutlined,
  QrcodeOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  PlusOutlined,
  CrownOutlined,
  BellOutlined,
} from "@ant-design/icons";
import { toast } from "react-toastify";
import { CURRENCIES, LUXURY_THEMES, formatPrice } from "../functions/apiConfig";
import {
  addSavedAddress,
  setDefaultSavedAddress,
  removeSavedAddress,
  addSavedPaymentMethod,
  setDefaultPaymentMethod,
  removeSavedPaymentMethod,
} from "../functions/user";

const TABS = [
  { id: "appearance", label: "Theme & Glass", icon: <BgColorsOutlined /> },
  { id: "currency", label: "Currency & Alerts", icon: <GlobalOutlined /> },
  { id: "addresses", label: "Saved Locations", icon: <EnvironmentOutlined /> },
  { id: "wallet", label: "Wallet, UPI & Cards", icon: <WalletOutlined /> },
];

const Settings = () => {
  const dispatch = useDispatch();
  const { prefs, currency, user } = useSelector((state) => ({ ...state }));
  const [activeTab, setActiveTab] = useState("appearance");

  // Local fallback + server synced lists
  const [addresses, setAddresses] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);

  const [newAddr, setNewAddr] = useState({
    label: "",
    name: user?.name || "",
    number: "+91 98252 65692",
    address1: "",
    address2: "",
    city: "Ahmedabad",
    state: "Gujarat",
    zipcode: "380054",
    country: "India",
    isDefault: true,
  });

  const [pmKind, setPmKind] = useState("upi");
  const [newPm, setNewPm] = useState({
    label: "",
    upiId: "",
    provider: "Google Pay",
    walletName: "PhonePe / Paytm Wallet",
    handle: "+91 98252 65692",
    balanceUsd: 1000,
    brand: "Visa Infinite",
    last4: "",
    expiry: "",
    holder: user?.name || "",
    isDefault: true,
  });

  useEffect(() => {
    if (user?.savedAddresses?.length) {
      setAddresses(user.savedAddresses);
    } else {
      try {
        const local = JSON.parse(localStorage.getItem("vespera_saved_addresses"));
        if (Array.isArray(local)) setAddresses(local);
      } catch (_) {}
    }

    if (user?.savedPaymentMethods?.length) {
      setPaymentMethods(user.savedPaymentMethods);
    } else {
      try {
        const local = JSON.parse(localStorage.getItem("vespera_saved_pms"));
        if (Array.isArray(local)) setPaymentMethods(local);
      } catch (_) {}
    }
  }, [user]);

  const syncUserLists = (key, list) => {
    if (key === "savedAddresses") {
      setAddresses(list);
      localStorage.setItem("vespera_saved_addresses", JSON.stringify(list));
    } else {
      setPaymentMethods(list);
      localStorage.setItem("vespera_saved_pms", JSON.stringify(list));
    }
    if (user && user.token) {
      dispatch({ type: "LOGGED_IN_USER", payload: { ...user, [key]: list } });
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!newAddr.address1.trim()) return;
    try {
      let updated;
      if (user && user.token) {
        const res = await addSavedAddress(newAddr, user.token);
        updated = res.data;
      } else {
        const created = { ...newAddr, _id: `local_addr_${Date.now()}` };
        updated = [created, ...addresses.map((a) => (newAddr.isDefault ? { ...a, isDefault: false } : a))];
      }
      syncUserLists("savedAddresses", updated);
      setNewAddr((prev) => ({ ...prev, label: "", address1: "", address2: "" }));
      toast.success("Location saved to your address book.", { theme: "dark" });
    } catch (_) {
      toast.error("Unable to save location.", { theme: "dark" });
    }
  };

  const handleDefaultAddress = async (id) => {
    try {
      let updated;
      if (user && user.token) {
        const res = await setDefaultSavedAddress(id, user.token);
        updated = res.data;
      } else {
        updated = addresses.map((a) => ({ ...a, isDefault: a._id === id }));
      }
      syncUserLists("savedAddresses", updated);
      toast.success("Default delivery location updated.", { theme: "dark" });
    } catch (_) {}
  };

  const handleRemoveAddress = async (id) => {
    try {
      let updated;
      if (user && user.token) {
        const res = await removeSavedAddress(id, user.token);
        updated = res.data;
      } else {
        updated = addresses.filter((a) => a._id !== id);
      }
      syncUserLists("savedAddresses", updated);
      toast.info("Location removed.", { theme: "dark" });
    } catch (_) {}
  };

  const handleAddPm = async (e) => {
    e.preventDefault();
    const payload = { ...newPm, kind: pmKind };
    if (pmKind === "card" && (!payload.last4 || payload.last4.length < 4)) {
      toast.error("Enter the last 4 digits of your card.", { theme: "dark" });
      return;
    }
    if (pmKind === "upi" && !payload.upiId.includes("@")) {
      toast.error("Enter a valid UPI ID (e.g. sahil@okaxis).", { theme: "dark" });
      return;
    }
    try {
      let updated;
      if (user && user.token) {
        const res = await addSavedPaymentMethod(payload, user.token);
        updated = res.data;
      } else {
        const created = { ...payload, _id: `local_pm_${Date.now()}` };
        updated = [created, ...paymentMethods.map((p) => (payload.isDefault ? { ...p, isDefault: false } : p))];
      }
      syncUserLists("savedPaymentMethods", updated);
      setNewPm((prev) => ({ ...prev, label: "", upiId: "", last4: "", expiry: "" }));
      toast.success("Saved to your Vespera Vault.", { theme: "dark" });
    } catch (_) {
      toast.error("Could not save payment method.", { theme: "dark" });
    }
  };

  const handleDefaultPm = async (id) => {
    try {
      let updated;
      if (user && user.token) {
        const res = await setDefaultPaymentMethod(id, user.token);
        updated = res.data;
      } else {
        updated = paymentMethods.map((p) => ({ ...p, isDefault: p._id === id }));
      }
      syncUserLists("savedPaymentMethods", updated);
      toast.success("Primary payment method updated.", { theme: "dark" });
    } catch (_) {}
  };

  const handleRemovePm = async (id) => {
    try {
      let updated;
      if (user && user.token) {
        const res = await removeSavedPaymentMethod(id, user.token);
        updated = res.data;
      } else {
        updated = paymentMethods.filter((p) => p._id !== id);
      }
      syncUserLists("savedPaymentMethods", updated);
      toast.info("Payment method removed.", { theme: "dark" });
    } catch (_) {}
  };

  return (
    <div className="vsp-container py-4">
      <div className="vsp-section-head">
        <div>
          <span className="vsp-eyebrow">Atelier Control Center</span>
          <h1 className="vsp-section-title">Maison Settings &amp; Private Vault</h1>
        </div>
        <Link to="/shop" className="vsp-btn-outline">
          Explore Collection
        </Link>
      </div>

      {/* Tabbed Navigation Bar */}
      <div className="vsp-panel mb-4 p-2 d-flex flex-wrap" style={{ gap: 8, borderRadius: 999 }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={activeTab === t.id ? "vsp-btn-gold" : "vsp-btn-outline"}
            style={{
              flex: "1 1 180px",
              padding: "10px 18px",
              border: activeTab === t.id ? undefined : "1px solid transparent",
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: THEME & GLASS STUDIO */}
      {activeTab === "appearance" && (
        <div className="row" style={{ rowGap: 24 }}>
          <div className="col-lg-8">
            <div className="vsp-panel h-100">
              <h3 style={{ fontSize: 28, marginBottom: 6 }}>Ambient Theme &amp; Palette</h3>
              <p style={{ color: "var(--vsp-ink-muted)", fontSize: 13.5, marginBottom: 22 }}>
                Every card, frosted drawer, and aurora gradient updates live across the entire storefront.
              </p>

              <div className="row mb-4" style={{ rowGap: 16 }}>
                {Object.values(LUXURY_THEMES).map((t) => {
                  const active = (prefs?.theme || "noir") === t.id;
                  return (
                    <div key={t.id} className="col-md-6">
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: "SET_PREFS", payload: { theme: t.id } });
                          toast.success(`Theme switched to ${t.name}`, { theme: "dark" });
                        }}
                        className="w-100 text-left"
                        style={{
                          padding: 18,
                          borderRadius: 16,
                          cursor: "pointer",
                          background: active ? "rgba(217,188,140,0.14)" : "rgba(255,255,255,0.03)",
                          border: active ? "1px solid var(--vsp-gold)" : "1px solid var(--vsp-border)",
                          transition: "var(--vsp-transition)",
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <div className="d-flex" style={{ gap: 7 }}>
                            {t.preview.map((hex, i) => (
                              <span
                                key={i}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: "50%",
                                  background: hex,
                                  border: "1px solid rgba(255,255,255,0.3)",
                                }}
                              />
                            ))}
                          </div>
                          {active && <CheckCircleOutlined style={{ color: "var(--vsp-gold)", fontSize: 18 }} />}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 15, color: "var(--vsp-ink)" }}>{t.name}</div>
                        <div style={{ fontSize: 12.5, color: "var(--vsp-ink-muted)", marginTop: 4 }}>{t.desc}</div>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3" style={{ borderTop: "1px solid var(--vsp-border)" }}>
                <div style={{ fontSize: 12, color: "var(--vsp-gold)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 12 }}>
                  Glassmorphism Blur Depth
                </div>
                <div className="d-flex flex-wrap" style={{ gap: 10 }}>
                  {[
                    { id: "subtle", label: "Crystal Subtle (12px)" },
                    { id: "high", label: "Atelier Frosted (28px)" },
                    { id: "ultra", label: "Ultra Deep Glass (40px)" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        dispatch({ type: "SET_PREFS", payload: { glass: opt.id } });
                        toast.info(`Glass depth set to ${opt.label}`, { theme: "dark" });
                      }}
                      className={(prefs?.glass || "high") === opt.id ? "vsp-btn-gold" : "vsp-btn-outline"}
                      style={{ padding: "9px 18px", fontSize: 11.5 }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="vsp-panel h-100 d-flex flex-column justify-content-between">
              <div>
                <span className="vsp-eyebrow">Live Preview</span>
                <h4 style={{ fontSize: 24, margin: "8px 0 14px" }}>Glass &amp; Specular Card</h4>
                <div className="vsp-vault-card mb-3">
                  <div style={{ fontSize: 10.5, color: "var(--vsp-gold)", letterSpacing: "0.2em" }}>MAISON VESPERA PRIVÉ</div>
                  <div style={{ fontFamily: "var(--vsp-font-display)", fontSize: 24, margin: "12px 0 4px" }}>
                    {user?.name || "Sahil Gondaliya"}
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 13, color: "var(--vsp-ink-muted)" }}>
                    Ahmedabad Flagship · +91 98252 65692
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12.5, color: "var(--vsp-ink-muted)", borderTop: "1px solid var(--vsp-border)", paddingTop: 14 }}>
                <CrownOutlined style={{ color: "var(--vsp-gold)", marginRight: 6 }} />
                Developed by <strong style={{ color: "var(--vsp-gold-bright)" }}>Sahil Gondaliya</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PREFERRED CURRENCY & NOTIFICATIONS */}
      {activeTab === "currency" && (
        <div className="row" style={{ rowGap: 24 }}>
          <div className="col-lg-7">
            <div className="vsp-panel h-100">
              <h3 style={{ fontSize: 28, marginBottom: 6 }}>Preferred Currency</h3>
              <p style={{ color: "var(--vsp-ink-muted)", fontSize: 13.5, marginBottom: 20 }}>
                Select your display &amp; settlement currency. Indian Rupees (`INR ₹`) uses native lakh formatting.
              </p>

              <div className="row" style={{ rowGap: 12 }}>
                {Object.values(CURRENCIES).map((c) => {
                  const active = currency === c.code;
                  return (
                    <div key={c.code} className="col-sm-6">
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: "SET_CURRENCY", payload: c.code });
                          toast.success(`Currency switched to ${c.label}`, { theme: "dark" });
                        }}
                        className="w-100 d-flex justify-content-between align-items-center"
                        style={{
                          padding: "16px 18px",
                          borderRadius: 14,
                          cursor: "pointer",
                          background: active ? "rgba(217,188,140,0.16)" : "rgba(255,255,255,0.03)",
                          border: active ? "1px solid var(--vsp-gold)" : "1px solid var(--vsp-border)",
                        }}
                      >
                        <div className="text-left">
                          <div style={{ fontWeight: 600, fontSize: 15, color: "var(--vsp-ink)" }}>{c.label}</div>
                          <div className="tabular-nums" style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>
                            Sample: {formatPrice(2490, c.code)}
                          </div>
                        </div>
                        {active && <CheckCircleOutlined style={{ color: "var(--vsp-gold)", fontSize: 18 }} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="vsp-panel h-100">
              <div className="d-flex align-items-center mb-3" style={{ gap: 10 }}>
                <BellOutlined style={{ fontSize: 20, color: "var(--vsp-gold)" }} />
                <h3 style={{ fontSize: 26, margin: 0 }}>Concierge Alerts</h3>
              </div>

              <div className="d-flex justify-content-between align-items-center py-3" style={{ borderBottom: "1px solid var(--vsp-border)" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Order Confirmation HTML Emails</div>
                  <div style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>Auto-dispatch full itemized receipt after checkout</div>
                </div>
                <Switch
                  checked={prefs?.notifications !== false}
                  onChange={(v) => dispatch({ type: "SET_PREFS", payload: { notifications: v } })}
                />
              </div>

              <div className="py-3" style={{ fontSize: 13, color: "var(--vsp-ink-muted)" }}>
                <strong style={{ color: "var(--vsp-gold)" }}>Ahmedabad Flagship Salon:</strong>
                <div className="mt-1">Sindhu Bhavan Marg, Bodakdev, Ahmedabad 380054</div>
                <div>CG Road, Navrangpura, Ahmedabad, Gujarat</div>
                <div>concierge@vespera.luxury · +91 98252 65692</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SAVED LOCATIONS / ADDRESSES */}
      {activeTab === "addresses" && (
        <div className="row" style={{ rowGap: 24 }}>
          <div className="col-lg-7">
            <div className="vsp-panel h-100">
              <h3 style={{ fontSize: 26, marginBottom: 16 }}>Saved Delivery Locations ({addresses.length})</h3>
              {addresses.length === 0 ? (
                <p style={{ color: "var(--vsp-ink-muted)" }}>No saved locations yet. Add your primary delivery address on the right.</p>
              ) : (
                <div className="d-flex flex-column" style={{ gap: 14 }}>
                  {addresses.map((addr) => (
                    <div
                      key={addr._id}
                      style={{
                        padding: 18,
                        borderRadius: 14,
                        background: addr.isDefault ? "rgba(217,188,140,0.1)" : "rgba(255,255,255,0.03)",
                        border: addr.isDefault ? "1px solid var(--vsp-gold)" : "1px solid var(--vsp-border)",
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <span className="vsp-badge mr-2">{addr.label || "Location"}</span>
                          {addr.isDefault && (
                            <span style={{ fontSize: 11, color: "#44c496", fontWeight: 600 }}>● Default Destination</span>
                          )}
                        </div>
                        <div className="d-flex" style={{ gap: 8 }}>
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleDefaultAddress(addr._id)}
                              className="vsp-btn-outline"
                              style={{ padding: "4px 10px", fontSize: 10.5 }}
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveAddress(addr._id)}
                            className="vsp-btn-outline"
                            style={{ padding: "4px 10px", fontSize: 10.5, borderColor: "#e86b7d", color: "#e86b7d" }}
                          >
                            <DeleteOutlined />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{addr.name} · {addr.number}</div>
                      <div style={{ fontSize: 13.5, color: "var(--vsp-ink-muted)" }}>
                        {addr.address1}{addr.address2 ? `, ${addr.address2}` : ""} — {addr.city}, {addr.state} {addr.zipcode}, {addr.country || "India"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-5">
            <div className="vsp-panel">
              <h3 style={{ fontSize: 24, marginBottom: 14 }}>
                <PlusOutlined style={{ color: "var(--vsp-gold)", marginRight: 8 }} />
                Add New Location
              </h3>
              <form onSubmit={handleAddAddress}>
                <div className="form-group mb-2">
                  <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Location Label</label>
                  <input
                    type="text"
                    className="form-control vsp-input"
                    placeholder="e.g. Bodakdev Home / Prahlad Nagar Office"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    required
                  />
                </div>
                <div className="row">
                  <div className="col-6 form-group mb-2">
                    <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Recipient</label>
                    <input
                      type="text"
                      className="form-control vsp-input"
                      value={newAddr.name}
                      onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6 form-group mb-2">
                    <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Phone</label>
                    <input
                      type="text"
                      className="form-control vsp-input"
                      value={newAddr.number}
                      onChange={(e) => setNewAddr({ ...newAddr, number: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group mb-2">
                  <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Street Address</label>
                  <input
                    type="text"
                    className="form-control vsp-input"
                    placeholder="Sindhu Bhavan Marg, Bodakdev"
                    value={newAddr.address1}
                    onChange={(e) => setNewAddr({ ...newAddr, address1: e.target.value })}
                    required
                  />
                </div>
                <div className="row">
                  <div className="col-4 form-group mb-2">
                    <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>City</label>
                    <input
                      type="text"
                      className="form-control vsp-input"
                      value={newAddr.city}
                      onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-4 form-group mb-2">
                    <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>State</label>
                    <input
                      type="text"
                      className="form-control vsp-input"
                      value={newAddr.state}
                      onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-4 form-group mb-3">
                    <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>PIN Code</label>
                    <input
                      type="text"
                      className="form-control vsp-input"
                      value={newAddr.zipcode}
                      onChange={(e) => setNewAddr({ ...newAddr, zipcode: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="vsp-btn-gold w-100">Save Location</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SAVED WALLET, UPI & CARDS */}
      {activeTab === "wallet" && (
        <div className="row" style={{ rowGap: 24 }}>
          <div className="col-lg-7">
            <div className="vsp-panel h-100">
              <h3 style={{ fontSize: 26, marginBottom: 16 }}>Saved Wallets, UPI IDs &amp; Cards ({paymentMethods.length})</h3>
              {paymentMethods.length === 0 ? (
                <p style={{ color: "var(--vsp-ink-muted)" }}>No payment instruments saved yet.</p>
              ) : (
                <div className="row" style={{ rowGap: 16 }}>
                  {paymentMethods.map((pm) => (
                    <div key={pm._id} className="col-md-6">
                      <div className="vsp-vault-card h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="vsp-badge">
                              {pm.kind === "upi" ? "UPI" : pm.kind === "wallet" ? "Wallet" : pm.brand || "Card"}
                            </span>
                            {pm.isDefault && (
                              <span style={{ fontSize: 11, color: "#44c496", fontWeight: 600 }}>● Primary</span>
                            )}
                          </div>
                          <div style={{ fontWeight: 600, fontSize: 15.5, color: "var(--vsp-ink)" }}>{pm.label}</div>
                          {pm.kind === "upi" && (
                            <div style={{ fontSize: 13, color: "var(--vsp-gold)", marginTop: 4 }}>
                              {pm.upiId} · {pm.provider}
                            </div>
                          )}
                          {pm.kind === "wallet" && (
                            <div className="tabular-nums" style={{ fontSize: 13, color: "var(--vsp-gold)", marginTop: 4 }}>
                              {pm.walletName} · Balance {formatPrice(pm.balanceUsd || 500, currency)}
                            </div>
                          )}
                          {pm.kind === "card" && (
                            <div className="tabular-nums" style={{ fontSize: 13, color: "var(--vsp-gold)", marginTop: 4 }}>
                              •••• •••• •••• {pm.last4} · Exp {pm.expiry}
                            </div>
                          )}
                        </div>

                        <div className="d-flex mt-3 pt-2" style={{ gap: 8, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                          {!pm.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleDefaultPm(pm._id)}
                              className="vsp-btn-outline flex-grow-1"
                              style={{ padding: "5px 10px", fontSize: 10.5 }}
                            >
                              Set Primary
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePm(pm._id)}
                            className="vsp-btn-outline"
                            style={{ padding: "5px 10px", fontSize: 10.5, borderColor: "#e86b7d", color: "#e86b7d" }}
                          >
                            <DeleteOutlined />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-5">
            <div className="vsp-panel">
              <h3 style={{ fontSize: 24, marginBottom: 14 }}>Add to Private Vault</h3>

              <div className="d-flex mb-3" style={{ gap: 6 }}>
                {[
                  { id: "upi", label: "UPI ID", icon: <QrcodeOutlined /> },
                  { id: "wallet", label: "Wallet", icon: <WalletOutlined /> },
                  { id: "card", label: "Card", icon: <CreditCardOutlined /> },
                ].map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setPmKind(k.id)}
                    className={pmKind === k.id ? "vsp-btn-gold flex-grow-1" : "vsp-btn-outline flex-grow-1"}
                    style={{ padding: "8px 10px", fontSize: 11 }}
                  >
                    {k.icon} {k.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAddPm}>
                <div className="form-group mb-2">
                  <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Nickname</label>
                  <input
                    type="text"
                    className="form-control vsp-input"
                    placeholder={pmKind === "upi" ? "Personal Google Pay" : pmKind === "wallet" ? "My Paytm Wallet" : "HDFC Infinia Metal"}
                    value={newPm.label}
                    onChange={(e) => setNewPm({ ...newPm, label: e.target.value })}
                    required
                  />
                </div>

                {pmKind === "upi" && (
                  <>
                    <div className="form-group mb-2">
                      <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>UPI ID</label>
                      <input
                        type="text"
                        className="form-control vsp-input"
                        placeholder="9825265692@upi"
                        value={newPm.upiId}
                        onChange={(e) => setNewPm({ ...newPm, upiId: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group mb-3">
                      <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>App Provider</label>
                      <select
                        className="form-control vsp-input"
                        value={newPm.provider}
                        onChange={(e) => setNewPm({ ...newPm, provider: e.target.value })}
                      >
                        <option value="Google Pay">Google Pay</option>
                        <option value="PhonePe">PhonePe</option>
                        <option value="Paytm">Paytm</option>
                        <option value="BHIM UPI">BHIM UPI</option>
                      </select>
                    </div>
                  </>
                )}

                {pmKind === "wallet" && (
                  <>
                    <div className="form-group mb-2">
                      <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Wallet Provider</label>
                      <select
                        className="form-control vsp-input"
                        value={newPm.walletName}
                        onChange={(e) => setNewPm({ ...newPm, walletName: e.target.value })}
                      >
                        <option value="PhonePe / Paytm Wallet">PhonePe / Paytm Wallet</option>
                        <option value="Amazon Pay Balance">Amazon Pay Balance</option>
                        <option value="Vespera Privé Credits">Vespera Privé Credits</option>
                      </select>
                    </div>
                    <div className="form-group mb-3">
                      <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Linked Phone / Handle</label>
                      <input
                        type="text"
                        className="form-control vsp-input"
                        value={newPm.handle}
                        onChange={(e) => setNewPm({ ...newPm, handle: e.target.value })}
                        required
                      />
                    </div>
                  </>
                )}

                {pmKind === "card" && (
                  <>
                    <div className="row">
                      <div className="col-6 form-group mb-2">
                        <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Network</label>
                        <select
                          className="form-control vsp-input"
                          value={newPm.brand}
                          onChange={(e) => setNewPm({ ...newPm, brand: e.target.value })}
                        >
                          <option value="Visa Infinite">Visa Infinite</option>
                          <option value="Mastercard World">Mastercard World</option>
                          <option value="Amex Platinum">Amex Platinum</option>
                          <option value="RuPay Select">RuPay Select</option>
                        </select>
                      </div>
                      <div className="col-6 form-group mb-2">
                        <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Last 4 Digits</label>
                        <input
                          type="text"
                          maxLength={4}
                          className="form-control vsp-input tabular-nums"
                          placeholder="4242"
                          value={newPm.last4}
                          onChange={(e) => setNewPm({ ...newPm, last4: e.target.value.replace(/\D/g, "") })}
                          required
                        />
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-6 form-group">
                        <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Expiry</label>
                        <input
                          type="text"
                          className="form-control vsp-input tabular-nums"
                          placeholder="09/29"
                          value={newPm.expiry}
                          onChange={(e) => setNewPm({ ...newPm, expiry: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-6 form-group">
                        <label style={{ fontSize: 11.5, color: "var(--vsp-gold)" }}>Cardholder</label>
                        <input
                          type="text"
                          className="form-control vsp-input"
                          value={newPm.holder}
                          onChange={(e) => setNewPm({ ...newPm, holder: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}

                <button type="submit" className="vsp-btn-gold w-100">Save to Vault</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
