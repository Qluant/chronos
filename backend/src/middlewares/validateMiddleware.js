const { validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0].msg,
      details: errors.array().map((item) => ({
        field: item.path,
        message: item.msg
      }))
    });
  }
  return next();
};

module.exports = validateRequest;
