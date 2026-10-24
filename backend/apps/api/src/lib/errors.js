// 業務エラー。service 層から throw し、error-handler で応答に変換する。
export class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', code) {
    super(400, message, code);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', code) {
    super(401, message, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', code) {
    super(403, message, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found', code) {
    super(404, message, code);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', code) {
    super(409, message, code);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests', code) {
    super(429, message, code);
  }
}