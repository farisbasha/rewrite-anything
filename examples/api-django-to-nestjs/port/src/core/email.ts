import { domainToASCII, domainToUnicode } from 'url';
import { cpLen } from './text';

/**
 * pydantic.networks.validate_email (pydantic 2) on top of
 * email_validator 2.1.1 `validate_email(email, check_deliverability=False)`.
 * Returns the normalized address, or null when the address is rejected.
 */
const NAME_CHARS = "[\\p{L}\\p{N}_!#$%&'*+\\-/=?^_`{|}~]";
const PY_S = '[\\t-\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]';
const PRETTY_EMAIL = new RegExp(
  `^${PY_S}*(?:((?:${NAME_CHARS}+${PY_S}+)*${NAME_CHARS}+)|"((?:[^"]|")+)")?${PY_S}*<([^\\n]+)>${PY_S}*$`,
  'u',
);

const ATEXT = "a-zA-Z0-9_!#\\$%&'\\*\\+\\-/=\\?\\^`\\{\\|\\}~";
const DOT_ATOM_TEXT = new RegExp(`^[${ATEXT}]+(?:\\.[${ATEXT}]+)*$`);
const DOT_ATOM_TEXT_INTL = new RegExp(`^[${ATEXT}\\u{80}-\\u{10FFFF}]+(?:\\.[${ATEXT}\\u{80}-\\u{10FFFF}]+)*$`, 'u');
const QUOTED_LOCAL_PART_ADDR = /^"((?:[^"\\]|\\[^\n])*)"@([^\n]*)$/u;
const ATEXT_HOSTNAME_INTL = /^[a-zA-Z0-9\-.\u{80}-\u{10FFFF}]$/u;
const HOSTNAME_LABEL = '(?:(?:[a-zA-Z0-9][a-zA-Z0-9\\-]*)?[a-zA-Z0-9])';
const DOT_ATOM_TEXT_HOSTNAME = new RegExp(`^${HOSTNAME_LABEL}(?:\\.${HOSTNAME_LABEL})*$`);
const CASE_INSENSITIVE_MAILBOX_NAMES = [
  'info', 'marketing', 'sales', 'support', 'abuse', 'noc', 'security', 'postmaster', 'hostmaster',
  'usenet', 'news', 'webmaster', 'www', 'uucp', 'ftp',
];
const SPECIAL_USE_DOMAIN_NAMES = ['arpa', 'invalid', 'local', 'localhost', 'onion', 'test'];

const CAT_LNPS = /^[\p{L}\p{N}\p{P}\p{S}]$/u;
const CAT_M = /^\p{M}$/u;

function hasUnsafeChars(s: string, allowSpace: boolean): boolean {
  let i = 0;
  for (const c of s) {
    if (CAT_LNPS.test(c)) {
      // permitted
    } else if (CAT_M.test(c)) {
      if (i === 0) return true;
    } else if (/^\p{Zs}$/u.test(c)) {
      if (!allowSpace) return true;
    } else {
      return true;
    }
    i++;
  }
  return false;
}

function hasLoneSurrogate(s: string): boolean {
  return /\p{Cs}/u.test(s) || /[\ud800-\udfff]/.test(s.replace(/[\ud800-\udbff][\udc00-\udfff]/g, ''));
}

function emailValidator(email: string): string | null {
  // split_email
  if (QUOTED_LOCAL_PART_ADDR.test(email)) return null; // quoted local parts are not allowed
  const parts = email.split('@');
  if (parts.length !== 2) return null;
  let [local] = parts;
  const domainPart = parts[1];

  // validate_email_local_part
  if (local.length === 0) return null;
  if (cpLen(local) > 64) return null;
  let asciiLocal: string | null;
  let smtputf8 = false;
  if (DOT_ATOM_TEXT.test(local)) {
    asciiLocal = local;
  } else if (DOT_ATOM_TEXT_INTL.test(local)) {
    local = local.normalize('NFC');
    if (hasUnsafeChars(local, false)) return null;
    if (hasLoneSurrogate(local)) return null;
    asciiLocal = null;
    smtputf8 = true;
  } else {
    return null;
  }
  if (asciiLocal !== null && CASE_INSENSITIVE_MAILBOX_NAMES.includes(asciiLocal.toLowerCase())) {
    asciiLocal = asciiLocal.toLowerCase();
    local = local.toLowerCase();
  }

  // domain
  if (domainPart.length === 0) return null;
  if (domainPart.startsWith('[') && domainPart.endsWith(']')) return null; // literals not allowed
  for (const c of domainPart) if (!ATEXT_HOSTNAME_INTL.test(c)) return null;
  if (hasUnsafeChars(domainPart, false)) return null;
  // UTS-46 mapping (casefolding, NFC, alternative full stops).
  let domain = domainPart.normalize('NFC').toLowerCase().replace(/[\u3002\uff0e\uff61]/g, '.');
  if (domain.endsWith('.') || domain.startsWith('.') || domain.includes('..')) return null;
  if (domain.endsWith('-') || domain.startsWith('-') || domain.includes('.-') || domain.includes('-.')) return null;
  for (const label of domain.split('.')) {
    if (/^(?!xn)..--/i.test(label)) return null;
  }
  let asciiDomain: string;
  if (DOT_ATOM_TEXT_HOSTNAME.test(domain)) {
    asciiDomain = domain;
  } else {
    asciiDomain = domainToASCII(domain);
    if (!asciiDomain || !DOT_ATOM_TEXT_HOSTNAME.test(asciiDomain)) return null;
  }
  if (asciiDomain.length > 255) return null;
  for (const label of asciiDomain.split('.')) if (label.length > 63) return null;
  if (!asciiDomain.includes('.')) return null;
  if (!/[A-Za-z]$/.test(asciiDomain)) return null;
  for (const d of SPECIAL_USE_DOMAIN_NAMES) {
    if (asciiDomain === d || asciiDomain.endsWith('.' + d)) return null;
  }
  let domainI18n = asciiDomain.toLowerCase();
  if (/(^|\.)xn--/i.test(asciiDomain)) {
    const u = domainToUnicode(asciiDomain);
    if (!u) return null;
    if (domainToASCII(u).toLowerCase() !== asciiDomain.toLowerCase()) return null;
    domainI18n = u;
  }

  const normalized = local + '@' + domainI18n;
  if (!smtputf8) {
    const asciiEmail = (asciiLocal || '') + '@' + asciiDomain;
    if (asciiEmail.length > 254) return null;
  }
  if (Buffer.byteLength(normalized, 'utf8') > 254) return null;
  return normalized;
}

export function validateEmail(value: string): string | null {
  if (cpLen(value) > 2048) return null;
  let v = value;
  const m = PRETTY_EMAIL.exec(value);
  if (m) v = m[3];
  const email = v.replace(new RegExp(`^${PY_S}+`), '').replace(new RegExp(`${PY_S}+$`), '');
  return emailValidator(email);
}
