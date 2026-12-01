const notFoundHandler = (req, res) => {
  res.status(404).json({ error: 'Route not found' });
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      error: messages[0] || 'Validation failed',
      details: messages
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ error: `A record with this ${field} already exists` });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const statusCode = err.status || 500;
  return res.status(statusCode).json({
    error: err.message || 'Internal Server Error'
  });
};

module.exports = { notFoundHandler, errorHandler };
