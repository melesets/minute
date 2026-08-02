const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

// Admin only routes for creating/listing users
router.get('/', authorize('admin'), usersController.getAllUsers);
router.post('/', authorize('admin'), usersController.createUser);

// Mixed permissions based on user id vs requested id, handled in controller or by auth/roles
router.get('/:id', usersController.getUser);
router.put('/:id', authorize('admin'), usersController.updateUser);
router.delete('/:id', authorize('admin'), usersController.deleteUser);

module.exports = router;
