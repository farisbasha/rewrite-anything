// $http and auth.interceptor.js in one fetch wrapper (rules http.01 to http.04).
//  - resolves with { data, status } for 2xx and rejects with { data, status } otherwise, as $http's response object;
//  - interceptor `request`: `Authorization: Token <jwt>` when the URL starts with the API address and a token is stored;
//  - interceptor `responseError`: on 401 the token is removed and the page reloaded, then the rejection goes on;
//  - $http's default headers: `Accept: application/json, text/plain, */*` on every request, and
//    `Content-Type: application/json;charset=utf-8` only when there is a body (angular.js 1.5.11 $HttpProvider defaults);
//  - `params` serialised as $httpParamSerializer does: keys sorted, null/undefined skipped, encodeUriQuery.
import { AppConstants } from '../config.js';
import { JWT } from './jwt.js';

// angular.js encodeUriQuery(val, pctEncodeSpaces) with pctEncodeSpaces false
function encodeUriQuery(val) {
  return encodeURIComponent(val)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%20/g, '+');
}

function serializeValue(v) {
  if (v !== null && typeof v === 'object') {
    return Object.prototype.toString.call(v) === '[object Date]' ? v.toISOString() : JSON.stringify(v);
  }
  return v;
}

// $httpParamSerializer: forEachSorted over the params
function serializeParams(params) {
  if (!params) return '';
  const parts = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined || typeof value === 'function') continue;
    const values = Array.isArray(value) ? value : [value];
    for (const v of values) parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(v)));
  }
  return parts.join('&');
}

// angular.toJson: JSON.stringify without the keys starting with '$$'
function toJson(data) {
  return JSON.stringify(data, (key, value) =>
    typeof key === 'string' && key.charAt(0) === '$' && key.charAt(1) === '$' ? undefined : value,
  );
}

export async function http({ url, method = 'GET', data, params, headers = {} }) {
  const query = serializeParams(params);
  if (query) url += (url.indexOf('?') === -1 ? '?' : '&') + query;

  const reqHeaders = { Accept: 'application/json, text/plain, */*', ...headers };
  let body;
  if (data !== undefined) {
    body = toJson(data);
    reqHeaders['Content-Type'] = 'application/json;charset=utf-8';
  }
  // auth.interceptor.js request()
  if (url.indexOf(AppConstants.api) === 0 && JWT.get()) {
    reqHeaders.Authorization = 'Token ' + JWT.get();
  }

  let response;
  try {
    response = await fetch(url, { method, headers: reqHeaders, body });
  } catch (e) {
    // $http rejects a network failure with status -1 (angular 1.5: status 0 mapped to -1)
    throw { status: -1, data: null };
  }
  const text = await response.text();
  // $http's defaultHttpResponseTransform: JSON when the content type says so or the text looks like JSON
  let parsed = text;
  const trimmed = text.trim();
  if (trimmed) {
    const type = response.headers.get('content-type');
    const start = trimmed.match(/^\[|^\{(?!\{)/);
    const jsonLike = start && (start[0] === '[' ? /]$/ : /}$/).test(trimmed);
    if ((type && type.indexOf('application/json') === 0) || jsonLike) parsed = JSON.parse(trimmed);
  }
  const result = { data: parsed, status: response.status };
  if (response.status >= 200 && response.status < 300) return result;

  // auth.interceptor.js responseError()
  if (response.status === 401) {
    JWT.destroy();
    window.location.reload();
  }
  throw result;
}
