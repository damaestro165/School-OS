const { validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    success: false,
    error: 'Validation failed',
    details: result.array().map((issue) => ({
      field: issue.path,
      message: issue.msg,
    })),
  });
};

const validate = (rules = []) => [...rules, handleValidation];

module.exports = {
  handleValidation,
  validate,
};
