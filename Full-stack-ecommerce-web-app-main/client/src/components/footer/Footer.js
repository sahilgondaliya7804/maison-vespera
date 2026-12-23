import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { subscribeNewsletter } from "../../functions/user";

const Footer = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await subscribeNewsletter(email.trim());
      toast.success("Welcome to the Maison Vespera Private Circle.", { theme: "dark" });
      setEmail("");
    } catch (err) {
      toast.error(err?.response?.data?.err || "Please enter a valid email.", { theme: "dark" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="vsp-footer">
      <div className="vsp-container">
        <div
          className="vsp-panel mb-5"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <div>
            <span className="vsp-eyebrow">Private Client Circle</span>
            <h3 style={{ fontSize: 28, margin: "8px 0 4px" }}>
              Receive numbered trunk releases &amp; private salon previews
            </h3>
            <p style={{ color: "var(--vsp-ink-muted)", margin: 0, fontSize: 14 }}>
              Complimentary concierge access · Ahmedabad Flagship Salon invitations.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="d-flex flex-wrap" style={{ gap: 10, minWidth: 280, flex: "1 1 340px", maxWidth: 460 }}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your private email"
              className="form-control vsp-input"
              style={{ flex: 1 }}
              required
            />
            <button type="submit" disabled={submitting} className="vsp-btn-gold">
              {submitting ? "Joining..." : "Join Circle"}
            </button>
          </form>
        </div>

        <div className="row" style={{ rowGap: 32 }}>
          <div className="col-lg-4 col-md-6">
            <div className="vsp-brand mb-3">
              <img src="/logo.svg" alt="Vespera" />
              <div>
                <span className="vsp-brand-title">Vespera</span>
                <span className="vsp-brand-sub">Ahmedabad · India</span>
              </div>
            </div>
            <p style={{ color: "var(--vsp-ink-muted)", fontSize: 14, maxWidth: 340 }}>
              Considered objects, Swiss horology, Florentine leather, and Kashmiri cashmere
              curated from our Ahmedabad Flagship Salon.
            </p>
            <div className="vsp-pill mt-2" style={{ fontSize: 11.5 }}>
              Developed by <strong style={{ color: "var(--vsp-gold)" }}>Sahil Gondaliya</strong>
            </div>
          </div>

          <div className="col-lg-2 col-md-6">
            <h6 style={{ color: "var(--vsp-gold)", letterSpacing: "0.16em", fontSize: 11.5, textTransform: "uppercase", marginBottom: 16 }}>
              Collections
            </h6>
            <div className="d-flex flex-column" style={{ gap: 10, fontSize: 14, color: "var(--vsp-ink-muted)" }}>
              <Link to="/shop">All Editions (18)</Link>
              <Link to="/category/horology">Horology</Link>
              <Link to="/category/fine-leather">Fine Leather</Link>
              <Link to="/category/evening-tailoring">Evening Tailoring</Link>
              <Link to="/category/haute-parfumerie">Haute Parfumerie</Link>
            </div>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 style={{ color: "var(--vsp-gold)", letterSpacing: "0.16em", fontSize: 11.5, textTransform: "uppercase", marginBottom: 16 }}>
              Client Services
            </h6>
            <div className="d-flex flex-column" style={{ gap: 10, fontSize: 14, color: "var(--vsp-ink-muted)" }}>
              <Link to="/user/history">Order Tracking &amp; Emails</Link>
              <Link to="/user/wishlist">Private Wishlist</Link>
              <Link to="/settings">Settings &amp; Theme Studio</Link>
              <Link to="/cart">Shopping Bag &amp; UPI Pay</Link>
              <Link to="/login">Client Portal</Link>
            </div>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 style={{ color: "var(--vsp-gold)", letterSpacing: "0.16em", fontSize: 11.5, textTransform: "uppercase", marginBottom: 16 }}>
              India Flagship Salons
            </h6>
            <div style={{ fontSize: 14, color: "var(--vsp-ink-muted)", lineHeight: 1.8 }}>
              <div>Sindhu Bhavan Marg, Bodakdev, Ahmedabad 380054</div>
              <div>CG Road, Navrangpura, Ahmedabad, India</div>
              <div>concierge@vespera.luxury</div>
              <div style={{ color: "var(--vsp-gold-bright)", fontWeight: 600 }}>+91 98252 65692</div>
            </div>
          </div>
        </div>

        <div
          className="mt-5 pt-4 d-flex flex-wrap justify-content-between align-items-center"
          style={{ borderTop: "1px solid var(--vsp-border)", fontSize: 12.5, color: "var(--vsp-ink-muted)", gap: 12 }}
        >
          <div>
            © {new Date().getFullYear()} Maison Vespera India · Developed by{" "}
            <strong style={{ color: "var(--vsp-gold-bright)" }}>Sahil Gondaliya</strong>
          </div>
          <div className="d-flex flex-wrap" style={{ gap: 14 }}>
            <span>INR ₹ &amp; Multi-Currency</span>
            <span>·</span>
            <span>UPI Instant Pay</span>
            <span>·</span>
            <span>Automated Email Receipts</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
