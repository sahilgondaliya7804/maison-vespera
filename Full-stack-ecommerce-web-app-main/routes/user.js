const express = require('express');
const router = express.Router();
const {
  userCart,
  getUserCart,
  emptyCart,
  saveAddress,
  addSavedAddress,
  setDefaultAddress,
  removeSavedAddress,
  addSavedPaymentMethod,
  setDefaultPaymentMethod,
  removeSavedPaymentMethod,
  applyCouponToUserCart,
  createOrder,
  createCashOrder,
  createUpiOrder,
  userEmails,
  orders,
  addToWishlist,
  wishlist,
  removeFromWishlist,
} = require('../controllers/user');
const { authCheck } = require('../middlewares/auth');

router.post('/user/cart', authCheck, userCart);
router.get('/user/cart', authCheck, getUserCart);
router.delete('/user/cart', authCheck, emptyCart);
router.post('/user/address', authCheck, saveAddress);
router.post('/user/addresses', authCheck, addSavedAddress);
router.put('/user/addresses/:id/default', authCheck, setDefaultAddress);
router.delete('/user/addresses/:id', authCheck, removeSavedAddress);
router.post('/user/payment-methods', authCheck, addSavedPaymentMethod);
router.put('/user/payment-methods/:id/default', authCheck, setDefaultPaymentMethod);
router.delete('/user/payment-methods/:id', authCheck, removeSavedPaymentMethod);
router.post('/user/cart/coupon', authCheck, applyCouponToUserCart);
router.post('/user/order', authCheck, createOrder);
router.post('/user/cash-order', authCheck, createCashOrder);
router.post('/user/upi-order', authCheck, createUpiOrder);
router.get('/user/emails', authCheck, userEmails);
router.get('/user/orders', authCheck, orders);
router.post('/user/wishlist', authCheck, addToWishlist);
router.get('/user/wishlist', authCheck, wishlist);
router.put('/user/wishlist/:productId', authCheck, removeFromWishlist);

module.exports = router;
