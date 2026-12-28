export class AppError extends Error {
  constructor(code, status = 400, details = {}) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const notFound = (what) => new AppError('not_found', 404, { what });
export const conflict = (code, details) => new AppError(code, 409, details);
export const invalid = (field) => new AppError('invalid_field', 400, { field });

export function describeError(error, texts) {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        ok: false,
        code: error.code,
        message: texts.error[error.code] || error.code,
        ...error.details,
      },
    };
  }
  return { status: 500, body: { ok: false, code: 'internal', message: texts.error.internal } };
}
