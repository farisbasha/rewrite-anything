// The original renders the article body with marked 0.3.19: marked(body, { sanitize: true }) (article.controller.js).
// marked removed `sanitize` in v8 and heading ids in v8 (headerIds); this instance of the newest marked is configured
// so that its HTML equals 0.3.19's for the same markdown (rule http.05, PORT-NOTES 6):
//   - raw HTML (block and inline) is escaped, not dropped; a block of HTML becomes a paragraph of escaped text, as 0.3.19's
//     lexer did with `sanitize` (lib/marked.js:356-365, inline tags :640-645);
//   - headings carry 0.3.19's id: raw text lower-cased, every run of non-word characters turned into '-' (:825-836);
//   - code blocks use 0.3.19's markup: 'lang-' prefix, '\n' before </code>, no newline after </pre> without a language (:794-815).
import { Marked } from 'marked';

// marked 0.3.19 escape() (lib/marked.js:1154)
function escape03(html, encode) {
  return html
    .replace(!encode ? /&(?!#?\w+;)/g : /&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// marked 0.3.19 unescape() (lib/marked.js:1163)
function unescape03(html) {
  return html.replace(/&(#(?:\d+)|(?:#x[0-9A-Fa-f]+)|(?:\w+));?/gi, function (_, n) {
    n = n.toLowerCase();
    if (n === 'colon') return ':';
    if (n.charAt(0) === '#') {
      return n.charAt(1) === 'x'
        ? String.fromCharCode(parseInt(n.substring(2), 16))
        : String.fromCharCode(+n.substring(1));
    }
    return '';
  });
}

const md = new Marked({ async: false, gfm: true, breaks: false, pedantic: false });

// 0.3.19 with sanitize: a block of raw HTML is lexed as a paragraph whose text (the blank lines after it included) goes
// through the inline lexer, which escapes every tag (lib/marked.js:356-365).
function htmlBlocksToParagraphs(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'html' && token.block) {
      let raw = token.raw;
      if (tokens[i + 1] && tokens[i + 1].type === 'space') {
        raw += tokens[i + 1].raw;
        tokens.splice(i + 1, 1);
      }
      tokens[i] = { type: 'paragraph', raw, text: raw, tokens: md.Lexer.lexInline(raw, md.defaults) };
    } else if (Array.isArray(token.tokens) && token.type !== 'paragraph' && token.type !== 'heading') {
      htmlBlocksToParagraphs(token.tokens);
    }
    if (Array.isArray(token.items)) for (const item of token.items) htmlBlocksToParagraphs(item.tokens);
  }
  return tokens;
}

md.use({
  hooks: {
    processAllTokens(tokens) {
      return htmlBlocksToParagraphs(tokens);
    },
  },
  tokenizer: {
    // 0.3.19's gfm strikethrough needs two tildes; a single one is text (lib/marked.js inline.gfm.del)
    del(src) {
      if (src.startsWith('~~')) return false;
      return undefined;
    },
  },
  renderer: {
    // 0.3.19 with sanitize drops a link whose protocol is javascript:, vbscript: or data: and keeps its text
    // (lib/marked.js:900-912); any other link is left to marked's own renderer.
    link({ href, tokens }) {
      let prot;
      try {
        prot = decodeURIComponent(unescape03(href))
          .replace(/[^\w:]/g, '')
          .toLowerCase();
      } catch (e) {
        return this.parser.parseInline(tokens);
      }
      if (prot.indexOf('javascript:') === 0 || prot.indexOf('vbscript:') === 0 || prot.indexOf('data:') === 0) {
        return this.parser.parseInline(tokens);
      }
      return false;
    },
    // 0.3.19 has no GFM task lists: `[ ]` and `[x]` stay text
    checkbox({ checked }) {
      return checked ? '[x] ' : '[ ] ';
    },
    table(token) {
      let header = '';
      for (const cell of token.header) header += this.tablecell(cell);
      let body = '';
      for (const row of token.rows) {
        let cells = '';
        for (const cell of row) cells += this.tablecell(cell);
        body += '<tr>\n' + cells + '</tr>\n';
      }
      return '<table>\n<thead>\n<tr>\n' + header + '</tr>\n</thead>\n<tbody>\n' + body + '</tbody>\n</table>\n';
    },
    tablecell(token) {
      const content = this.parser.parseInline(token.tokens);
      const type = token.header ? 'th' : 'td';
      const tag = token.align ? '<' + type + ' style="text-align:' + token.align + '">' : '<' + type + '>';
      return tag + content + '</' + type + '>\n';
    },
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const raw = unescape03(this.parser.parseInline(tokens, this.parser.textRenderer));
      return '<h' + depth + ' id="' + raw.toLowerCase().replace(/[^\w]+/g, '-') + '">' + text + '</h' + depth + '>\n';
    },
    html({ text }) {
      return escape03(text);
    },
    code({ text, lang, escaped }) {
      const code = escaped ? text : escape03(text, true);
      if (!lang) return '<pre><code>' + code + '\n</code></pre>';
      return '<pre><code class="lang-' + escape03(lang, true) + '">' + code + '\n</code></pre>\n';
    },
  },
});

// 0.3.19's Lexer.lex() normalises the source first (lib/marked.js:142-147): line endings, tabs to four spaces, U+00A0 to
// a space, U+2424 to a newline.
export function renderMarkdown(src) {
  return md.parse(
    String(src)
      .replace(/\r\n|\r/g, '\n')
      .replace(/\t/g, '    ')
      .replace(/\u00a0/g, ' ')
      .replace(/\u2424/g, '\n'),
  );
}
