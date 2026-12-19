import mongoose from 'mongoose';

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  if (error.name === 'ZodError' || error.status === 400) {
    return response.status(400).json({ error: { code: 'invalid_input', message: 'Request input is invalid', details: error.issues ?? undefined } });
  }

  if (error.code === 11000) {
    const indexName = error.message?.match(/index: ([^ ]+)/)?.[1];
    const serviceIdentity = indexName === 'uniq_service_name_environment'
      || (error.keyPattern?.name === 1 && error.keyPattern?.environment === 1);
    if (serviceIdentity) return response.status(409).json({ error: { code: 'duplicate_service', message: 'A service with this name and environment already exists' } });
  }

  if (error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ error: { code: 'invalid_input', message: 'Request input is invalid' } });
  }

  if (error.name === 'MongoServerSelectionError' || error.name === 'MongooseServerSelectionError' || error.name === 'MongoNetworkError') {
    return response.status(503).json({ error: { code: 'database_unavailable', message: 'Database is unavailable' } });
  }

  return response.status(error.statusCode ?? 500).json({
    error: { code: error.code ?? 'internal_error', message: error.statusCode ? error.message : 'An unexpected error occurred' },
  });
}
