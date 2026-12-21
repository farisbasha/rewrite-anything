// The three functional interceptors of app.config.ts, in their order, as one fetch wrapper (http.01).
//   apiInterceptor   : prefix every path with the API address (http.02)
//   tokenInterceptor : `Authorization: Token <jwt>` when a token is stored (http.03)
//   errorInterceptor : 401 on anything but /user signs the visitor out; errors are re-thrown as { ...body, status } (http.04)
import { jwt } from '../stores/jwt';

const API = `${import.meta.env.VITE_API_HOST ?? 'http://127.0.0.1:18095'}/api`;

export interface HttpError {
  errors: Record<string, string | string[]>;
  status: number;
}

// The store registers its purgeAuth here, so this module does not import the store (no cycle).
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

export async function request<T>(method: string, path: string, body?: unknown, params?: Record<string, unknown>): Promise<T> {
  let url = `${API}${path}`;
  if (params) {
    // HttpParams.set in the order of the filters object (http.05)
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, String(v));
    const s = q.toString();
    if (s) url += `?${s}`;
  }
  const token = jwt.getToken();
  const headers: Record<string, string> = { Accept: 'application/json, text/plain, */*' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Token ${token}`;
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw { errors: { network: ['Unable to connect. Please check your internet connection.'] }, status: 0 } as HttpError;
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    if (res.status === 401 && !path.endsWith('/user')) onUnauthorized();
    const errBody =
      data && typeof data === 'object' && 'errors' in data
        ? (data as object)
        : { errors: { network: ['Unable to connect. Please check your internet connection.'] } };
    throw { ...errBody, status: res.status } as HttpError;
  }
  return data as T;
}
