const { carts } = require('../services/dataEngine');

exports.createPaymentIntent = async (req, res) => {
  try {
    const { couponApplied } = req.body;
    const cart = await carts.getUserCart(req.user.email);

    if (!cart || !cart.cartTotal) {
      return res.status(400).json({ err: 'Your bag is empty.' });
    }

    const { cartTotal, totalAfterDiscount } = cart;
    const finalDollars = couponApplied && totalAfterDiscount ? totalAfterDiscount : cartTotal;
    const finalAmount = Math.ceil(Number(finalDollars) * 100);

    if (process.env.STRIPE_SECRET && !process.env.STRIPE_SECRET.includes('your_')) {
      const stripe = require('stripe')(process.env.STRIPE_SECRET);
      const paymentIntent = await stripe.paymentIntents.create({
        amount: finalAmount,
        currency: 'usd',
      });
      return res.send({
        clientSecret: paymentIntent.client_secret,
        cartTotal,
        totalAfterDiscount,
        payable: finalAmount,
        mode: 'stripe',
      });
    }

    // Vespera Private Vault simulated payment intent when Stripe key is not configured
    return res.send({
      clientSecret: `vsp_vault_secret_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      cartTotal,
      totalAfterDiscount,
      payable: finalAmount,
      mode: 'vault',
    });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};
