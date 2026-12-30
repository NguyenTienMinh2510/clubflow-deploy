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
export const unauthenticated = (message = 'Sign in first.') => new ApiError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = 'Your role may not do this.') => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Not found.') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (message) => new ApiError(409, 'CONFLICT', message);

export function notFoundHandler(req, res, next) {
  next(notFound(`No endpoint ${req.method} ${req.baseUrl}${req.path}.`));
}

// Unique values that another request can take between our check and our write.
const TAKEN = {
  campaigns_interview_date_key: { interviewDate: 'Another campaign already interviews on this date.' },
  interview_windows_pkey: { interviewWindows: 'Another campaign already uses one of these window IDs.' },
};

// Last middleware. Never sends a stack trace or a database message to the client.
// Express recognises an error handler by its four parameters, so _next stays.
export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    err = badRequest({}, 'The body is not valid JSON.');
  } else if (err.type === 'entity.too.large') {
    err = badRequest({ body: 'The request body is too large.' });
  } else if (err.code === '22021' || err.code === '22P05') {
    // PostgreSQL cannot store a NUL character (or another character it cannot convert): the input is wrong.
    err = badRequest({}, 'The request contains a character that cannot be stored.');
  } else if (err.code === '23505' && TAKEN[err.constraint]) {
    err = badRequest(TAKEN[err.constraint]);
  }
  if (!(err instanceof ApiError)) {
    console.error(err);
    err = new ApiError(500, 'SERVER_ERROR', 'Something went wrong on the server.');
  }
  const body = { error: { code: err.code, message: err.message } };
  if (err.status === 400 && err.fields) body.error.fields = err.fields;
  res.status(err.status).json(body);
}
