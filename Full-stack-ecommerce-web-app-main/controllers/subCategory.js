const { subs } = require('../services/dataEngine');

exports.create = async (req, res) => {
  try {
    const sub = await subs.create(req.body);
    res.json({ sub });
  } catch (error) {
    res.status(400).send(error.message || 'Creating sub-category failed');
  }
};

exports.list = async (req, res) => {
  try {
    const list = await subs.list();
    res.json(list);
  } catch (error) {
    res.status(500).send('Failed to load subcategories');
  }
};

exports.read = async (req, res) => {
  try {
    const data = await subs.read(req.params.slug);
    res.json(data);
  } catch (error) {
    res.status(500).send('Failed to load subcategory');
  }
};

exports.update = async (req, res) => {
  try {
    const updatedSub = await subs.update(req.params.slug, req.body);
    res.json(updatedSub);
  } catch (error) {
    res.status(400).send('Sub-category update failed');
  }
};

exports.remove = async (req, res) => {
  try {
    const deleted = await subs.remove(req.params.slug);
    res.json({ deleted, message: 'Sub-Category deleted' });
  } catch (error) {
    res.status(400).send('Sub-Category delete failed');
  }
};
