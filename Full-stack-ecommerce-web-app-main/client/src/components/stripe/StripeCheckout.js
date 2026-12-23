import React, { useState, useEffect } from "react";
import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { useSelector, useDispatch } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import {
  CheckCircleOutlined,
  LockOutlined,
  CreditCardOutlined,
  QrcodeOutlined,
  MailOutlined,
} from "@ant-design/icons";
import { toast } from "react-toastify";
import { createPaymentIntent } from "../../functions/stripe";
import { createOrder, createUpiOrderForUser, emptyUserCart } from "../../functions/user";
import { formatPrice } from "../../functions/apiConfig";
import EmailPreviewModal from "../order/EmailPreviewModal";

const UpiQrGraphic = ({ amountInr }) => (
  <svg width="144" height="144" viewBox="0 0 120 120" style={{ background: "#fff", padding: 8, borderRadius: 10 }}>
    <rect x="6" y="6" width="32" height="32" fill="none" stroke="#110c19" strokeWidth="6" />
    <rect x="15" y="15" width="14" height="14" fill="#110c19" />
    <rect x="82" y="6" width="32" height="32" fill="none" stroke="#110c19" strokeWidth="6" />
    <rect x="91" y="15" width="14" height="14" fill="#110c19" />
    <rect x="6" y="82" width="32" height="32" fill="none" stroke="#110c19" strokeWidth="6" />
    <rect x="15" y="91" width="14" height="14" fill="#110c19" />
    <rect x="46" y="10" width="8" height="8" fill="#110c19" />
    <rect x="62" y="10" width="10" height="8" fill="#110c19" />
    <rect x="46" y="26" width="16" height="8" fill="#110c19" />
    <rect x="10" y="48" width="10" height="10" fill="#110c19" />
    <rect x="28" y="48" width="12" height="12" fill="#110c19" />
    <rect x="48" y="46" width="24" height="24" rx="4" fill="#b89258" />
    <text x="60" y="62" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">UPI</text>
    <rect x="80" y="48" width="10" height="14" fill="#110c19" />
    <rect x="98" y="48" width="12" height="10" fill="#110c19" />
    <rect x="48" y="80" width="12" height="10" fill="#110c19" />
    <rect x="68" y="80" width="14" height="12" fill="#110c19" />
    <rect x="90" y="82" width="20" height="10" fill="#110c19" />
    <rect x="48" y="98" width="20" height="12" fill="#110c19" />
    <rect x="78" y="100" width="14" height="10" fill="#110c19" />
    <rect x="98" y="98" width="12" height="12" fill="#110c19" />
  </svg>
);

const StripeElementsInner = ({ clientSecret, payable, onOrderSuccess }) => {
  const [processing, setProcessing] = useState(false);
  const [disabled, setDisabled] = useState(true);
  const [error, setError] = useState("");
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    const payload = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: elements.getElement(CardElement) },
    });
    if (payload.error) {
      setError(`Payment failed: ${payload.error.message}`);
      setProcessing(false);
    } else {
      await onOrderSuccess(payload.paymentIntent);
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="p-3 mb-3" style={{ background: "#f6f2ea", borderRadius: 8 }}>
        <CardElement
          onChange={(e) => {
            setDisabled(e.empty);
            setError(e.error ? e.error.message : "");
          }}
        />
      </div>
      {error && <div className="mb-3" style={{ color: "#e36576", fontSize: 13 }}>{error}</div>}
      <button type="submit" disabled={processing || disabled} className="vsp-btn-gold w-100">
        {processing ? "Authorizing..." : `Authorize ${formatPrice(payable / 100, "INR")}`}
      </button>
    </form>
  );
};

const StripeCheckout = ({ useStripeElements = false }) => {
  const [paymentMode, setPaymentMode] = useState("upi"); // 'upi' | 'card'
  const [succeeded, setSucceeded] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [emailDispatch, setEmailDispatch] = useState(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);

  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const [cartTotal, setCartTotal] = useState(0);
  const [totalAfterDiscount, setTotalAfterDiscount] = useState(0);
  const [payable, setPayable] = useState(0);

  // UPI State
  const [upiId, setUpiId] = useState("9825265692@upi");
  const [upiApp, setUpiApp] = useState("Google Pay");

  // Vault Card State
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");

  const { user, coupon, currency } = useSelector((state) => ({ ...state }));
  const dispatch = useDispatch();
  const location = useLocation();
  const giftExtras = location.state || {};
  const savedPms = user?.savedPaymentMethods || [];
  const savedUpisAndWallets = savedPms.filter((p) => p.kind === "upi" || p.kind === "wallet");
  const savedCards = savedPms.filter((p) => p.kind === "card");

  useEffect(() => {
    if (!user || !user.token) return;
    setCardName(user.name || "Elena Vance");
    createPaymentIntent(coupon, user.token)
      .then((res) => {
        setClientSecret(res.data.clientSecret);
        setCartTotal(res.data.cartTotal);
        setTotalAfterDiscount(res.data.totalAfterDiscount);
        setPayable(res.data.payable);
      })
      .catch((err) => {
        setError(err?.response?.data?.err || "Unable to initialize payment intent.");
      });
  }, [coupon, user]);

  const handleSuccessCleanup = async (order, emailData) => {
    if (typeof window !== "undefined") localStorage.removeItem("cart");
    dispatch({ type: "ADD_TO_CART", payload: [] });
    dispatch({ type: "COUPON_APPLIED", payload: false });
    await emptyUserCart(user.token);
    setCompletedOrder(order);
    setEmailDispatch(emailData || null);
    setSucceeded(true);
    toast.success(`Acquisition confirmed! Order email sent to ${emailData?.to || user.email}.`, {
      theme: "dark",
    });
  };

  const finalizeCardOrder = async (paymentIntent) => {
    const res = await createOrder(
      { paymentIntent: { ...paymentIntent, displayCurrency: currency } },
      user.token,
      giftExtras
    );
    if (res.data?.ok) {
      await handleSuccessCleanup(res.data.order, res.data.emailDispatch);
    }
  };

  const handleUpiSubmit = async (e) => {
    e.preventDefault();
    if (!upiId.includes("@")) {
      setError("Please enter a valid UPI ID (e.g. name@okaxis or 9825265692@upi).");
      return;
    }
    setError("");
    setProcessing(true);
    setTimeout(async () => {
      try {
        const res = await createUpiOrderForUser(user.token, {
          upiId: `${upiId} (${upiApp})`,
          couponApplied: coupon,
          displayCurrency: currency,
          ...giftExtras,
        });
        if (res.data?.ok) {
          await handleSuccessCleanup(res.data.order, res.data.emailDispatch);
        }
      } catch (err) {
        setError(err?.response?.data?.err || "UPI verification failed.");
      } finally {
        setProcessing(false);
      }
    }, 650);
  };

  const fillDemoCard = () => {
    setCardName(user?.name || "Elena Vance");
    setCardNumber("4532 8910 2204 4242");
    setExpiry("09/29");
    setCvc("842");
    setError("");
  };

  const handleVaultSubmit = async (e) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\s+/g, "");
    if (digits.length < 13 || !expiry.includes("/") || cvc.length < 3) {
      setError("Please enter valid card details or click Auto-Fill Test Card.");
      return;
    }
    setError("");
    setProcessing(true);
    setTimeout(async () => {
      try {
        await finalizeCardOrder({
          id: `pi_vsp_${Date.now().toString(36)}`,
          amount: payable,
          currency: "usd",
          displayCurrency: currency,
          status: "succeeded",
          created: Math.floor(Date.now() / 1000),
          payment_method_types: ["card"],
          brand: `Card •••• ${digits.slice(-4)}`,
        });
      } catch (err) {
        setError(err?.response?.data?.err || "Authorization failed.");
      } finally {
        setProcessing(false);
      }
    }, 650);
  };

  if (succeeded) {
    return (
      <div className="vsp-panel text-center py-5">
        <CheckCircleOutlined style={{ fontSize: 52, color: "#44c496", marginBottom: 16 }} />
        <h2 style={{ fontSize: 34 }}>Acquisition Confirmed</h2>
        <p style={{ color: "var(--vsp-ink-muted)", maxWidth: 400, margin: "10px auto 20px" }}>
          Order <strong style={{ color: "var(--vsp-gold)" }}>{completedOrder?.orderNumber || completedOrder?._id}</strong>{" "}
          is confirmed. A detailed confirmation email has been dispatched to{" "}
          <strong style={{ color: "var(--vsp-ink)" }}>{emailDispatch?.to || user?.email}</strong>.
        </p>

        <div className="d-flex justify-content-center flex-wrap" style={{ gap: 10 }}>
          {emailDispatch && (
            <button type="button" onClick={() => setEmailModalOpen(true)} className="vsp-btn-gold">
              <MailOutlined /> View Confirmation Email
            </button>
          )}
          <Link to="/user/history" className="vsp-btn-outline">
            Orders & PDF Invoice
          </Link>
        </div>

        <EmailPreviewModal
          emailData={emailDispatch}
          open={emailModalOpen}
          onClose={() => setEmailModalOpen(false)}
        />
      </div>
    );
  }

  const amountInr = Math.round((payable / 100) * 84);

  return (
    <div className="vsp-panel">
      <div className="d-flex justify-content-between align-items-center mb-3 pb-3" style={{ borderBottom: "1px solid var(--vsp-border)" }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.14em", textTransform: "uppercase" }}>
            Total Payable
          </div>
          <div className="tabular-nums" style={{ fontSize: 28, fontWeight: 600, color: "var(--vsp-gold-bright)" }}>
            {formatPrice(payable / 100, currency)}
          </div>
        </div>
        <div className="text-right" style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>
          <div>Bag Total: {formatPrice(cartTotal, currency)}</div>
          {totalAfterDiscount > 0 && <div style={{ color: "#44c496" }}>Privilege Applied</div>}
        </div>
      </div>

      {/* Payment Mode Tabs */}
      <div className="d-flex mb-4" style={{ gap: 8 }}>
        <button
          type="button"
          onClick={() => {
            setPaymentMode("upi");
            setError("");
          }}
          className={paymentMode === "upi" ? "vsp-btn-gold flex-grow-1" : "vsp-btn-outline flex-grow-1"}
          style={{ padding: "10px 12px", fontSize: 11.5 }}
        >
          <QrcodeOutlined /> UPI Instant Pay
        </button>
        <button
          type="button"
          onClick={() => {
            setPaymentMode("card");
            setError("");
          }}
          className={paymentMode === "card" ? "vsp-btn-gold flex-grow-1" : "vsp-btn-outline flex-grow-1"}
          style={{ padding: "10px 12px", fontSize: 11.5 }}
        >
          <CreditCardOutlined /> Card Vault
        </button>
      </div>

      {paymentMode === "upi" ? (
        <form onSubmit={handleUpiSubmit}>
          <div
            className="p-3 mb-3 text-center"
            style={{
              borderRadius: 12,
              border: "1px solid var(--vsp-border)",
              background: "rgba(255,255,255,0.03)",
            }}
          >
            <UpiQrGraphic amountInr={amountInr} />
            <div className="mt-2" style={{ fontSize: 12.5, color: "var(--vsp-gold-bright)" }}>
              Scan with GPay · PhonePe · Paytm · BHIM
            </div>
            <div style={{ fontSize: 11.5, color: "var(--vsp-ink-muted)" }}>
              Merchant VPA: <strong>9825265692@upi</strong> · ₹{amountInr.toLocaleString("en-IN")}
            </div>
          </div>

          <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
            {["Google Pay", "PhonePe", "Paytm", "BHIM"].map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => setUpiApp(app)}
                className={upiApp === app ? "vsp-btn-gold" : "vsp-pill"}
                style={{ cursor: "pointer", padding: "5px 12px", fontSize: 11 }}
              >
                {app}
              </button>
            ))}
          </div>

          {savedUpisAndWallets.length > 0 && (
            <div className="mb-3">
              <div style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>
                Saved Vault UPI &amp; Wallets
              </div>
              <div className="d-flex flex-wrap" style={{ gap: 6 }}>
                {savedUpisAndWallets.map((pm) => (
                  <button
                    key={pm._id}
                    type="button"
                    onClick={() => {
                      setUpiId(pm.upiId || pm.handle || "9825265692@upi");
                      setUpiApp(pm.provider || pm.walletName || "Wallet");
                    }}
                    className="vsp-pill"
                    style={{ cursor: "pointer", fontSize: 11 }}
                  >
                    {pm.label} ({pm.upiId || pm.handle})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "var(--vsp-gold)" }}>Enter Your UPI ID</label>
            <input
              type="text"
              className="form-control vsp-input"
              placeholder="sahil@okaxis or 9825265692@upi"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              required
            />
          </div>

          {error && <div className="mb-3" style={{ color: "#e36576", fontSize: 13 }}>{error}</div>}

          <button type="submit" disabled={processing || !payable} className="vsp-btn-gold w-100">
            <LockOutlined />
            {processing ? "Verifying UPI Mandate..." : `Pay ${formatPrice(payable / 100, currency)} via ${upiApp}`}
          </button>
        </form>
      ) : useStripeElements ? (
        <StripeElementsInner clientSecret={clientSecret} payable={payable} onOrderSuccess={finalizeCardOrder} />
      ) : (
        <form onSubmit={handleVaultSubmit}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span style={{ fontSize: 12.5, color: "var(--vsp-gold)" }}>
              <CreditCardOutlined style={{ marginRight: 6 }} />
              Private Vault Card Terminal
            </span>
            <button type="button" onClick={fillDemoCard} className="vsp-pill" style={{ cursor: "pointer", fontSize: 11 }}>
              Auto-Fill Test Card
            </button>
          </div>

          {savedCards.length > 0 && (
            <div className="mb-3">
              <div style={{ fontSize: 11, color: "var(--vsp-gold)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>
                Saved Vault Cards
              </div>
              <div className="d-flex flex-wrap" style={{ gap: 6 }}>
                {savedCards.map((sc) => (
                  <button
                    key={sc._id}
                    type="button"
                    onClick={() => {
                      setCardName(sc.holder || user?.name || "Elena Vance");
                      setCardNumber(`4532 8910 2204 ${sc.last4 || "4242"}`);
                      setExpiry(sc.expiry || "09/29");
                      setCvc("842");
                    }}
                    className="vsp-pill"
                    style={{ cursor: "pointer", fontSize: 11 }}
                  >
                    {sc.label} (•••• {sc.last4})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>Cardholder Name</label>
            <input
              type="text"
              className="form-control vsp-input"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              required
            />
          </div>

          <div className="form-group mb-3">
            <label style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>Card Number</label>
            <input
              type="text"
              className="form-control vsp-input tabular-nums"
              placeholder="4532 •••• •••• 4242"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              required
            />
          </div>

          <div className="row mb-3">
            <div className="col-6">
              <label style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>Expiry</label>
              <input
                type="text"
                className="form-control vsp-input tabular-nums"
                placeholder="MM/YY"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                required
              />
            </div>
            <div className="col-6">
              <label style={{ fontSize: 12, color: "var(--vsp-ink-muted)" }}>CVC</label>
              <input
                type="password"
                className="form-control vsp-input tabular-nums"
                placeholder="•••"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <div className="mb-3" style={{ color: "#e36576", fontSize: 13 }}>{error}</div>}

          <button type="submit" disabled={processing || !payable} className="vsp-btn-gold w-100">
            <LockOutlined />
            {processing ? "Authorizing Vault Transaction..." : `Pay ${formatPrice(payable / 100, currency)}`}
          </button>
        </form>
      )}
    </div>
  );
};

export default StripeCheckout;
