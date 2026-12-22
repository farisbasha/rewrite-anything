import { isIPv6 } from 'net';
import { Resp } from '../core/http';

/** django.utils.cache.patch_vary_headers */
export function patchVary(resp: Resp, names: string[]) {
  const existing = (resp.get('Vary') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
  if (existing.includes('*')) return;
  const lower = existing.map((s) => s.toLowerCase());
  for (const n of names) {
    if (n === '*') {
      resp.set('Vary', '*');
      return;
    }
    if (!lower.includes(n.toLowerCase())) {
      existing.push(n);
      lower.push(n.toLowerCase());
    }
  }
  resp.set('Vary', existing.join(', '));
}

export const httpDate = (ms: number) => new Date(Math.floor(ms / 1000) * 1000).toUTCString();

/** django.utils.cache.add_never_cache_headers */
export function neverCache(resp: Resp) {
  if (!resp.has('Expires')) resp.set('Expires', httpDate(Date.now()));
  resp.set('Cache-Control', 'max-age=0, no-cache, no-store, must-revalidate, private');
}

/** HttpResponsePermanentRedirect / HttpResponseRedirect */
export function redirect(status: 301 | 302, location: string): Resp {
  const r = new Resp(status, '');
  r.set('Location', location);
  return r;
}

/** urllib.parse.urlsplit validity (only what CORS and the admin login need). */
export function pyUrlsplit(url: string): { scheme: string; netloc: string } | null {
  let u = url.replace(/^[\x00-\x20]+/, '').replace(/[\t\r\n]/g, '');
  let scheme = '';
  const i = u.indexOf(':');
  if (i > 0 && /^[A-Za-z]/.test(u) && /^[A-Za-z0-9+\-.]+$/.test(u.slice(0, i))) {
    scheme = u.slice(0, i).toLowerCase();
    u = u.slice(i + 1);
  }
  let netloc = '';
  if (u.startsWith('//')) {
    let end = u.length;
    for (const c of '/?#') {
      const w = u.indexOf(c, 2);
      if (w >= 0) end = Math.min(end, w);
    }
    netloc = u.slice(2, end);
    const hasL = netloc.includes('[');
    const hasR = netloc.includes(']');
    if (hasL !== hasR) return null;
    if (hasL && hasR) {
      const host = netloc.split('[')[1].split(']')[0];
      if (host.startsWith('v')) {
        if (!/^v[a-fA-F0-9]+\..+$/s.test(host)) return null;
      } else if (!isIPv6(host.split('%')[0])) return null;
    }
    if (!/^[\x00-\x7f]*$/.test(netloc)) {
      const n = netloc.replace(/[@:#?]/g, '');
      const n2 = n.normalize('NFKC');
      if (n !== n2 && /[/?#@:]/.test(n2)) return null;
    }
  }
  return { scheme, netloc };
}
