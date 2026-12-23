const { orders } = require('../services/dataEngine');

exports.orders = async (req, res) => {
  try {
    const allOrders = await orders.listAll();
    res.json(allOrders);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.orderStatus = async (req, res) => {
  try {
    const { orderId, orderStatus } = req.body;
    const updated = await orders.updateStatus(orderId, orderStatus);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.analytics = async (req, res) => {
  try {
    const metrics = await orders.getAnalytics();
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};
