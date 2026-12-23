const { products } = require('../services/dataEngine');

exports.create = async (req, res) => {
  try {
    const product = await products.create(req.body);
    res.status(201).json({
      success: true,
      data: product,
      message: 'Product created successfully',
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(400).json({
      success: false,
      message: 'Create Product Failed',
      error: error.message,
    });
  }
};

exports.listAll = async (req, res) => {
  try {
    const list = await products.listAll(req.params.count);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const deleted = await products.remove(req.params.slug);
    res.json(deleted);
  } catch (error) {
    res.status(400).send('Product delete failed');
  }
};

exports.read = async (req, res) => {
  try {
    const product = await products.read(req.params.slug);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const updated = await products.update(req.params.slug, req.body);
    if (!updated) return res.status(404).json({ err: 'Product not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.list = async (req, res) => {
  try {
    const list = await products.list(req.body || {});
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.productsCount = async (req, res) => {
  try {
    const total = await products.count();
    res.json(total);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.productStar = async (req, res) => {
  try {
    const { star, title, comment } = req.body;
    const updated = await products.rate(req.params.productId, req.user.email, {
      star,
      title,
      comment,
    });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ err: error.message });
  }
};

exports.listRelated = async (req, res) => {
  try {
    const related = await products.related(req.params.productId);
    res.json(related);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.searchFilters = async (req, res) => {
  try {
    const results = await products.searchFilters(req.body || {});
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
