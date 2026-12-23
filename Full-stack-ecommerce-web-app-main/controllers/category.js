const { categories } = require('../services/dataEngine');

exports.create = async (req, res) => {
  try {
    const category = await categories.create(req.body);
    res.json({ category });
  } catch (error) {
    res.status(400).send(error.message || 'Creating category failed');
  }
};

exports.list = async (req, res) => {
  try {
    const list = await categories.list();
    res.json(list);
  } catch (error) {
    res.status(500).send('Failed to load categories');
  }
};

exports.read = async (req, res) => {
  try {
    const data = await categories.read(req.params.slug);
    res.json(data);
  } catch (error) {
    res.status(500).send('Failed to read category');
  }
};

exports.update = async (req, res) => {
  try {
    const updatedCategory = await categories.update(req.params.slug, req.body);
    res.json(updatedCategory);
  } catch (error) {
    res.status(400).send('Category update failed');
  }
};

exports.remove = async (req, res) => {
  try {
    const deleted = await categories.remove(req.params.slug);
    res.json({ deleted, message: 'Category deleted' });
  } catch (error) {
    res.status(400).send('Category delete failed');
  }
};

exports.getSubs = async (req, res) => {
  try {
    const subList = await categories.getSubs(req.params._id);
    res.json(subList);
  } catch (error) {
    res.status(500).send('Failed to load subcategories');
  }
};
