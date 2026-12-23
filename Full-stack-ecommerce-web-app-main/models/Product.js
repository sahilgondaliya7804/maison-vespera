const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema;

const productSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, required: true, maxlength: 140, text: true },
    subtitle: { type: String, trim: true, maxlength: 200 },
    sku: { type: String, trim: true, uppercase: true },
    slug: { type: String, unique: true, lowercase: true, index: true },
    gender: { type: String, default: 'Unisex' },
    section: { type: String },
    description: { type: String, required: true, maxlength: 4000, text: true },
    craftsmanship: { type: String, maxlength: 2000 },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    badge: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    category: { type: ObjectId, ref: 'Category' },
    subs: [{ type: ObjectId, ref: 'SubCategory' }],
    quantity: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
    images: { type: Array, default: [] },
    shipping: { type: String, default: 'Yes' },
    color: { type: String },
    colors: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    brand: { type: String },
    specs: [{ label: String, value: String }],
    ratings: [
      {
        star: Number,
        title: String,
        comment: String,
        userName: String,
        verifiedPurchase: { type: Boolean, default: true },
        postedBy: { type: ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
