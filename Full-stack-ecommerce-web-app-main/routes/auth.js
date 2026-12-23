const express = require('express');
const router = express.Router();
const {
  createOrUpdateUser,
  currentUser,
  registerWithPassword,
  loginWithPassword,
  demoLogin,
  forgotPasswordReset,
  updateUserPassword,
  updateUserProfile,
} = require('../controllers/auth');
const { authCheck, adminCheck } = require('../middlewares/auth');

router.post('/create-or-update-user', authCheck, createOrUpdateUser);
router.post('/current-user', authCheck, currentUser);
router.post('/current-admin', authCheck, adminCheck, currentUser);

router.post('/auth/register', registerWithPassword);
router.post('/auth/login', loginWithPassword);
router.post('/auth/demo-login', demoLogin);
router.post('/auth/forgot-password', forgotPasswordReset);
router.put('/auth/password', authCheck, updateUserPassword);
router.put('/user/profile', authCheck, updateUserProfile);

module.exports = router;
