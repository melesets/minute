const express = require('express');
const router = express.Router();
const minutesController = require('../controllers/minutes.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

router.get('/meeting/:meetingId', minutesController.getMinutesByMeeting);
router.post('/', authorize('admin', 'unit_head', 'secretary'), minutesController.createMinuteEntry);
router.put('/:id', authorize('admin', 'unit_head', 'secretary'), minutesController.updateMinuteEntry);
router.delete('/:id', authorize('admin', 'unit_head', 'secretary'), minutesController.deleteMinuteEntry);

module.exports = router;
