/** django.http.Http404; `resource` set means helpers.exceptions.ResourceNotFound. */
export class Http404 extends Error {
  constructor(public resource?: string) {
    super(resource ? `${resource} not found` : 'Not Found');
  }
}

/** ninja.errors.HttpError */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** ninja.errors.AuthenticationError */
export class AuthenticationError extends HttpError {
  constructor() {
    super(401, 'Unauthorized');
  }
}

/** ninja.errors.AuthorizationError */
export class AuthorizationError extends HttpError {
  constructor() {
    super(403, 'Forbidden');
  }
}

export interface ErrorItem {
  loc: Array<string | number>;
  msg: string;
}

/** ninja.errors.ValidationError (locations already prefixed with the parameter source). */
export class NinjaValidationError extends Error {
  constructor(public errors: ErrorItem[]) {
    super('validation');
  }
}

/** jwt_ninja.errors.APIError: no handler is registered for it, so it ends as a 500. */
export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

/** django.core.exceptions.SuspiciousOperation family: answered with the 400 page. */
export class SuspiciousOperation extends Error {}
