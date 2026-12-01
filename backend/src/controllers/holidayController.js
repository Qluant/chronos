const {
  fetchHolidaysByYearAndCountry,
  getAvailableCountries
} = require('../utils/holidayClient');

const getHolidays = async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const countryCode = req.query.countryCode || (req.user && req.user.region) || 'UA';
    const holidays = await fetchHolidaysByYearAndCountry(year, countryCode);
    return res.status(200).json({
      year,
      countryCode: String(countryCode).toUpperCase().slice(0, 2),
      holidays
    });
  } catch (err) {
    return next(err);
  }
};

const getCountries = async (req, res, next) => {
  try {
    const countries = await getAvailableCountries();
    return res.status(200).json({ countries });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getHolidays, getCountries };
