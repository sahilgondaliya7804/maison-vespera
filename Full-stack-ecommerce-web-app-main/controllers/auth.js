const { users } = require('../services/dataEngine');
const { signVesperaToken } = require('../middlewares/auth');

exports.createOrUpdateUser = async (req, res) => {
  try {
    const { name, email, picture } = req.user;
    const user = await users.createOrUpdateFromOAuth({ name, email, picture });
    const token = signVesperaToken(user);
    res.json({ ...user, token });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.currentUser = async (req, res) => {
  try {
    const user = await users.findByEmail(req.user.email);
    if (!user) return res.status(404).json({ err: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.registerWithPassword = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ err: 'Valid email and password (min 6 characters) required.' });
    }
    const user = await users.register({ name, email, password });
    const token = signVesperaToken(user);
    res.status(201).json({ ...user, token });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.loginWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ err: 'Email and password are required.' });
    }
    const user = await users.authenticate(email, password);
    if (!user) {
      return res.status(401).json({ err: 'Invalid email or password.' });
    }
    const token = signVesperaToken(user);
    res.json({ ...user, token });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.demoLogin = async (req, res) => {
  try {
    const { role } = req.body;
    if (role === 'admin') {
      return res.status(403).json({
        err: 'Admin access is isolated from the storefront. Use the dedicated Vespera Command Portal (http://localhost:8001) with 2-step authentication.',
      });
    }
    const targetEmail = 'client@vespera.luxury';
    const user = await users.findByEmail(targetEmail);
    if (!user) {
      return res.status(404).json({ err: 'Demo account unavailable.' });
    }
    const token = signVesperaToken(user);
    res.json({ ...user, token });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.forgotPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ err: 'Email is required.' });
    const user = await users.findByEmail(email);
    if (!user) {
      return res.status(404).json({ err: 'No Maison Vespera account found for that email.' });
    }
    res.json({
      ok: true,
      message: `Concierge recovery instructions dispatched to ${email}.`,
    });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.updateUserPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ err: 'Password must be at least 6 characters.' });
    }
    const updated = await users.updatePassword(req.user.email, password);
    if (!updated) return res.status(404).json({ err: 'Account not found.' });
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};

exports.updateUserProfile = async (req, res) => {
  try {
    const updated = await users.updateProfile(req.user.email, req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
};
