const { users, carts, orders } = require('../services/dataEngine');

exports.userCart = async (req, res) => {
  try {
    const result = await carts.saveUserCart(req.user.email, req.body.cart || []);
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.getUserCart = async (req, res) => {
  try {
    const result = await carts.getUserCart(req.user.email);
    res.json(result);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.emptyCart = async (req, res) => {
  try {
    const cart = await carts.emptyUserCart(req.user.email);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.saveAddress = async (req, res) => {
  try {
    const result = await users.saveAddress(req.user.email, req.body.address);
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.addSavedAddress = async (req, res) => {
  try {
    const list = await users.addSavedAddress(req.user.email, req.body);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.setDefaultAddress = async (req, res) => {
  try {
    const list = await users.setDefaultAddress(req.user.email, req.params.id);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.removeSavedAddress = async (req, res) => {
  try {
    const list = await users.removeSavedAddress(req.user.email, req.params.id);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.addSavedPaymentMethod = async (req, res) => {
  try {
    const list = await users.addSavedPaymentMethod(req.user.email, req.body);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.setDefaultPaymentMethod = async (req, res) => {
  try {
    const list = await users.setDefaultPaymentMethod(req.user.email, req.params.id);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.removeSavedPaymentMethod = async (req, res) => {
  try {
    const list = await users.removeSavedPaymentMethod(req.user.email, req.params.id);
    res.json(list);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.applyCouponToUserCart = async (req, res) => {
  try {
    const result = await carts.applyCoupon(req.user.email, req.body.coupon);
    if (result.err) return res.json({ err: result.err });
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const { paymentIntent } = req.body.stripeResponse || req.body;
    const { giftWrap, giftMessage } = req.body;
    const { order, emailDispatch } = await orders.createStripeOrVaultOrder(req.user.email, {
      paymentIntent,
      giftWrap,
      giftMessage,
    });
    res.json({ ok: true, order, emailDispatch });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.createCashOrder = async (req, res) => {
  try {
    const { order, emailDispatch } = await orders.createCashOrder(req.user.email, req.body);
    res.json({ ok: true, order, emailDispatch });
  } catch (err) {
    res.status(400).send(err.message || 'Create cash order failed.');
  }
};

exports.createUpiOrder = async (req, res) => {
  try {
    const { order, emailDispatch } = await orders.createUpiOrder(req.user.email, req.body);
    res.json({ ok: true, order, emailDispatch });
  } catch (err) {
    res.status(400).json({ err: err.message || 'UPI order failed.' });
  }
};

exports.userEmails = async (req, res) => {
  try {
    const list = await orders.listEmailsByUser(req.user.email);
    res.json(list);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.orders = async (req, res) => {
  try {
    const userOrders = await orders.listByUser(req.user.email);
    res.json(userOrders);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    const result = await users.addToWishlist(req.user.email, req.body.productId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.wishlist = async (req, res) => {
  try {
    const list = await users.getWishlist(req.user.email);
    res.json(list);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const result = await users.removeFromWishlist(req.user.email, req.params.productId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};
