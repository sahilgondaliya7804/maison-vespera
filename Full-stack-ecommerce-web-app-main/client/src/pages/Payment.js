import React from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import StripeCheckout from "../components/stripe/StripeCheckout";

const stripeKey = process.env.REACT_APP_STRIPE_KEY;
const hasRealStripe = Boolean(stripeKey && stripeKey.startsWith("pk_") && !stripeKey.includes("your_"));
const stripePromise = hasRealStripe ? loadStripe(stripeKey) : null;

const Payment = () => {
  return (
    <div className="vsp-container py-5">
      <div className="text-center mb-4">
        <span className="vsp-eyebrow">UPI Instant Pay · 256-Bit Vault</span>
        <h1 className="vsp-section-title">Maison Vespera Payment Vault</h1>
      </div>

      <div className="mx-auto" style={{ maxWidth: 520 }}>
        {hasRealStripe ? (
          <Elements stripe={stripePromise}>
            <StripeCheckout useStripeElements={true} />
          </Elements>
        ) : (
          <StripeCheckout useStripeElements={false} />
        )}
      </div>
    </div>
  );
};

export default Payment;
