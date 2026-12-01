const express = require('express');
const { getHolidays, getCountries } = require('../controllers/holidayController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/countries', getCountries);
router.get('/', authMiddleware, getHolidays);

module.exports = router;
