import * as nodemailer from 'nodemailer';
import { pyJsonDumps } from './pyjson';

/**
 * helpers/effects.py: synchronous side effects. Any failure propagates and the
 * request ends with Django's 500 page (rows written before stay written).
 */

const MAIL_HOST = process.env.MAIL_HOST || '127.0.0.1';
const MAIL_PORT = parseInt(process.env.MAIL_PORT || '25', 10);
const MAIL_FROM = process.env.MAIL_FROM || 'Conduit <conduit@example.test>';
const WEBHOOK_URL = process.env.WEBHOOK_URL || '';

/** django.core.mail.send_mail(subject, message, None, [to]) over plain SMTP. */
export async function sendMail(subject: string, body: string, to: string): Promise<void> {
  const transport = nodemailer.createTransport({
    host: MAIL_HOST,
    port: MAIL_PORT,
    secure: false,
    ignoreTLS: true,
    tls: { rejectUnauthorized: false },
  });
  try {
    await transport.sendMail({ from: MAIL_FROM, to: [to], subject, text: body });
  } finally {
    transport.close();
  }
}

export async function authorFollowed(author: { username: string; email: string }, follower: { username: string }): Promise<void> {
  await sendMail(
    `${follower.username} is now following you`,
    `Hi ${author.username},\n\n${follower.username} is now following you.\n`,
    author.email,
  );
}

export async function commentPosted(
  owner: { id: number; username: string; email: string },
  commentAuthor: { id: number; username: string },
  articleTitle: string,
  content: string,
): Promise<void> {
  // authors are not told about their own comments
  if (Number(owner.id) === Number(commentAuthor.id)) return;
  await sendMail(
    `New comment on "${articleTitle}"`,
    `Hi ${owner.username},\n\n${commentAuthor.username} commented on "${articleTitle}":\n\n${content}`,
    owner.email,
  );
}

/**
 * urllib.request.urlopen(Request(url, data=json.dumps(payload).encode(), method="POST"), timeout=3).read()
 * Non-2xx answers raise HTTPError; 301/302/303 are followed as GET without a body,
 * 307/308 on a POST raise.
 */
export async function articlePublished(article: { slug: string; title: string; author: string }): Promise<void> {
  if (!WEBHOOK_URL) return;
  const payload = { event: 'article.published', slug: article.slug, title: article.title, author: article.author };
  const data = Buffer.from(pyJsonDumps(payload), 'utf8');
  let url = WEBHOOK_URL;
  let method = 'POST';
  let body: Buffer | undefined = data;
  const signal = AbortSignal.timeout(3000);
  for (let redirects = 0; ; redirects++) {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'Python-urllib/3.12',
      'Accept-Encoding': 'identity',
    };
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(url, { method, headers, body, redirect: 'manual', signal });
    if (res.status >= 200 && res.status < 300) {
      await res.arrayBuffer();
      return;
    }
    const location = res.headers.get('location') || res.headers.get('uri');
    await res.arrayBuffer().catch(() => undefined);
    const followable =
      location &&
      redirects < 10 &&
      ([301, 302, 303].includes(res.status) || ([307, 308].includes(res.status) && (method === 'GET' || method === 'HEAD')));
    if (!followable) throw new Error(`HTTP Error ${res.status}`);
    url = new URL(location!, url).toString();
    method = 'GET';
    body = undefined;
  }
}
