// One error shape for every answer (docs/api/README.md → Error shape).
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const badRequest = (fields, message = 'Some fields are not valid.') =>
  new ApiError(400, 'VALIDATION_ERROR', message, fields);
export const unauthenticated = (message = 'Sign in to continue.') => new ApiError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = 'You are not allowed to do this.') => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Not found.') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (message) => new ApiError(409, 'CONFLICT', message);

export function notFoundHandler(req, res, next) {
  next(notFound(`No endpoint ${req.method} ${req.baseUrl}${req.path}.`));
}

// Last middleware. Never sends a stack trace or a database message to the client.
// Express recognises an error handler by its four parameters, so _next stays.
export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    err = badRequest({ body: 'Send a valid JSON body.' }, 'The request body is not valid JSON.');
  } else if (err.type === 'entity.too.large') {
    err = badRequest({ body: 'The request body is too large.' });
  }
  if (!(err instanceof ApiError)) {
    console.error(err);
    err = new ApiError(500, 'SERVER_ERROR', 'Something went wrong on the server.');
  }
  const body = { error: { code: err.code, message: err.message } };
  if (err.status === 400 && err.fields) body.error.fields = err.fields;
  res.status(err.status).json(body);
}
