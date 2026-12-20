const sendError = (err, res) => {
  let status = err.status || 500;
  let message = err.message || 'Internal Server Error';

  if (status === 500) message = 'Internal Server Error';

  res.status(status).json({ message });
};

export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  if ((err.status || 500) >= 500) {
    console.error(err);
  }

  if (err.name === 'ValidationError') {
    return sendError({
      status: 400,
      message: Object.values(err.errors).map((e) => e.message).join(', ')
    }, res);
  }

  if (err.code === 11000) {
    return sendError({ status: 400, message: 'Duplicate field value' }, res);
  }

  return sendError({ status: err.status || 500, message: err.message }, res);
};
