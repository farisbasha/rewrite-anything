import { markdownToHtml } from '../lib/markdown';

/** `<MarkdownToHtml @markdown=...>` of ember-cli-showdown: `<div>{{this.html}}</div>` (tpl.09). */
export function MarkdownToHtml({ markdown }: { markdown: string | undefined }) {
  const html = markdownToHtml(markdown);
  // biome-ignore lint/security/noDangerouslySetInnerHtml: the documentation's own Markdown, as the original renders it
  return <div dangerouslySetInnerHTML={{ __html: html ?? '' }} />;
}

/** components/import-example: a one-line code block. */
export function ImportExample({ item, pkg }: { item: string; pkg: string }) {
  const md = `\`\`\`js
import ${item} from '${pkg}';
\`\`\``;
  return <MarkdownToHtml markdown={md} />;
}
