import { Db } from '../core/db';
import {
  ApiError,
  AuthenticationError,
  AuthorizationError,
  Http404,
  HttpError,
  NinjaValidationError,
  SuspiciousOperation,
} from '../core/errors';
import { jsonResp, Req, Resp } from '../core/http';
import { decodeJsonBytes, pyJsonDumps, pyJsonLoads, PyValue } from '../core/pyjson';
import { tokenAuth, jwtAuth } from '../core/auth';

/** config/urls.py:_resource_from_path */
export function resourceFromPath(path: string): string {
  if (path.includes('/comments/')) return 'comment';
  if (path.includes('/profiles/')) return 'profile';
  if (path.includes('/articles/')) return 'article';
  return 'resource';
}

/** NinjaAPI.create_response with the JSON renderer. */
export function apiResponse(status: number, data: unknown): Resp {
  return jsonResp(status, pyJsonDumps(data));
}

/**
 * NinjaAPI.on_exception with the handlers registered in config/urls.py.
 * Anything without a handler falls to ninja's default Exception handler,
 * which re-raises when DEBUG is off (Django then answers 500/400).
 */
export function ninjaHandle(req: Req, e: unknown): Resp {
  if (e instanceof NinjaValidationError) {
    const errors: Record<string, string[]> = {};
    for (const err of e.errors) {
      const field = err.loc.length ? String(err.loc[err.loc.length - 1]) : 'unknown';
      let msg = err.msg;
      for (const prefix of ['Value error, ', 'Assertion failed, ']) if (msg.startsWith(prefix)) msg = msg.slice(prefix.length);
      (errors[field] ||= []).push(msg);
    }
    return apiResponse(422, { errors });
  }
  if (e instanceof Http404) {
    const resource = e.resource ?? resourceFromPath(req.path);
    return apiResponse(404, { errors: { [resource]: ['not found'] } });
  }
  if (e instanceof AuthorizationError) {
    return apiResponse(403, { errors: { [resourceFromPath(req.path)]: ['forbidden'] } });
  }
  if (e instanceof HttpError) {
    if (e.status === 401) return apiResponse(401, { errors: { token: ['is missing'] } });
    return apiResponse(e.status, { detail: e.message });
  }
  throw e;
}

export const DATA_UPLOAD_MAX_MEMORY_SIZE = 2621440;

/**
 * BodyModel.get_request_data: `None` when the body is empty, otherwise the
 * parsed JSON (content type is ignored). Parse failures are HttpError(400).
 */
export function readJsonBody(req: Req): { present: false } | { present: true; value: PyValue } {
  const cl = req.header('content-length');
  if (cl && /^\s*[+-]?\d+\s*$/.test(cl) && parseInt(cl, 10) > DATA_UPLOAD_MAX_MEMORY_SIZE) {
    throw new SuspiciousOperation('Request body exceeded settings.DATA_UPLOAD_MAX_MEMORY_SIZE.');
  }
  if (req.body.length === 0) return { present: false };
  try {
    return { present: true, value: pyJsonLoads(decodeJsonBytes(req.body)) };
  } catch {
    throw new HttpError(400, 'Cannot parse request body');
  }
}

export type AuthMode = 'none' | 'token' | 'token_pass' | 'jwt';

export interface Operation {
  method: string;
  auth: AuthMode;
  /** The view including parameter validation; may throw ninja exceptions. */
  handler: (req: Req, params: Record<string, string>) => Promise<Resp>;
}

/** Operation.run: authentication, then values + view, with ninja's exception handling. */
export async function runOperation(db: Db, op: Operation, req: Req, params: Record<string, string>): Promise<Resp> {
  if (op.auth !== 'none') {
    let result: unknown;
    try {
      if (op.auth === 'jwt') result = await jwtAuth(db, req);
      else result = await tokenAuth(db, req, op.auth === 'token_pass');
    } catch (e) {
      return ninjaHandle(req, e);
    }
    if (!result) return ninjaHandle(req, new AuthenticationError());
  }
  try {
    return await op.handler(req, params);
  } catch (e) {
    return ninjaHandle(req, e);
  }
}

export { ApiError };
