const express = require('express');
const {
    createTest,
    getMyTests,
    getTestById,
    downloadTestPdf,
    startTest,
    submitTest,
} = require('../controllers/testController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.route('/').post(createTest).get(getMyTests);
router.get('/:id', getTestById);
router.get('/:id/pdf', downloadTestPdf);
router.post('/:id/start', startTest);
router.post('/:id/submit', submitTest);

module.exports = router;