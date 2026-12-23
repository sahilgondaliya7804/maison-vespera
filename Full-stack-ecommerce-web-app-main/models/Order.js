const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema;

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      index: true,
    },
    products: [
      {
        product: {
          type: ObjectId,
          ref: 'Product',
        },
        title: String,
        price: Number,
        image: String,
        brand: String,
        count: Number,
        color: String,
        size: String,
      },
    ],
    paymentIntent: {},
    shippingAddress: {
      name: String,
      email: String,
      number: String,
      address1: String,
      address2: String,
      state: String,
      city: String,
      zipcode: String,
      country: String,
    },
    giftMessage: String,
    giftWrap: {
      type: Boolean,
      default: false,
    },
    couponCode: String,
    discountAmount: {
      type: Number,
      default: 0,
    },
    orderStatus: {
      type: String,
      default: 'Not Processed',
      enum: [
        'Not Processed',
        'Processing',
        'Dispatched',
        'Cancelled',
        'Completed',
        'Cash On Delivery',
      ],
    },
    timeline: [
      {
        status: String,
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    orderdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
