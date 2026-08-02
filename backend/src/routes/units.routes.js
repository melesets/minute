const express = require('express');
const router = express.Router();
const unitsController = require('../controllers/units.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

router.get('/', unitsController.getAllUnits);
router.post('/', authorize('admin'), unitsController.createUnit);
router.get('/:id', unitsController.getUnit);
router.put('/:id', authorize('admin'), unitsController.updateUnit);
router.delete('/:id', authorize('admin'), unitsController.deleteUnit);

module.exports = router;
