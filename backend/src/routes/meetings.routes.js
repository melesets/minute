const express = require('express');
const router = express.Router();
const meetingsController = require('../controllers/meetings.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

router.get('/', meetingsController.getMeetings);
router.post('/', authorize('admin', 'unit_head', 'secretary'), meetingsController.createMeeting);
router.get('/:id', meetingsController.getMeeting);
router.put('/:id', authorize('admin', 'unit_head', 'secretary'), meetingsController.updateMeeting);
router.delete('/:id', authorize('admin'), meetingsController.deleteMeeting);

router.post('/:id/participants', authorize('admin', 'unit_head', 'secretary'), meetingsController.updateParticipants);
router.get('/:id/export/pdf', meetingsController.exportPdf);

module.exports = router;
