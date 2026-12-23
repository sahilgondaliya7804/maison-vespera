const { coupons } = require('../services/dataEngine');

exports.create = async (req, res) => {
  try {
    const payload = req.body.coupon || req.body;
    const coupon = await coupons.create(payload);
    res.json(coupon);
  } catch (error) {
    res.status(400).json({ err: error.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const deleted = await coupons.remove(req.params.couponId);
    res.json(deleted);
  } catch (error) {
    res.status(400).json({ err: error.message });
  }
};

exports.list = async (req, res) => {
  try {
    const list = await coupons.list();
    res.json(list);
  } catch (error) {
    res.status(500).json({ err: error.message });
  }
};
