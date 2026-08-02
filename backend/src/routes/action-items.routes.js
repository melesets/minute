const express = require('express');
const router = express.Router();
const actionItemsController = require('../controllers/action-items.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

router.get('/meeting/:meetingId', actionItemsController.getActionItemsByMeeting);
router.post('/', authorize('admin', 'unit_head', 'secretary'), actionItemsController.createActionItem);
router.put('/:id', authorize('admin', 'unit_head', 'secretary'), actionItemsController.updateActionItem);
router.delete('/:id', authorize('admin', 'unit_head', 'secretary'), actionItemsController.deleteActionItem);

module.exports = router;
