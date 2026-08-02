const express = require('express');
const router = express.Router();
const signaturesController = require('../controllers/signatures.controller');
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');

router.use(auth);

router.post('/', authorize('admin', 'unit_head', 'secretary'), signaturesController.signMeeting);
router.get('/meeting/:meetingId', signaturesController.getSignatures);

module.exports = router;
