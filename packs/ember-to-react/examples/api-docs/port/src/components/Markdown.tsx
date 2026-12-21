import DOMPurify from 'dompurify';
import { markdownToHtml } from '../lib/markdown';

/**
 * `<MarkdownToHtml @markdown=...>` of ember-cli-showdown: `<div>{{this.html}}</div>` (tpl.09). The converter's HTML goes through
 * DOMPurify first: showdown 2.1.0 has an open advisory (GHSA-22g5-r2x5-97cx) and no fixed release (tpl.12).
 */
export function MarkdownToHtml({ markdown }: { markdown: string | undefined }) {
  const html = markdownToHtml(markdown);
  // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitised HTML of the documentation's own Markdown
  return <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html ?? '') }} />;
}

/** components/import-example: a one-line code block. */
export function ImportExample({ item, pkg }: { item: string; pkg: string }) {
  const md = `\`\`\`js
import ${item} from '${pkg}';
\`\`\``;
  return <MarkdownToHtml markdown={md} />;
}
