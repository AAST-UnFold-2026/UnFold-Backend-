// Global error-handling middleware — mount LAST in server.js
module.exports = (err, req, res, _next) => {
  console.error(err.stack);
  const status = err.status || 500;
  res.status(status).json({
    error: err.code || 'server_error',
    message: err.message || 'Internal Server Error',
  });
};
