// MarkdownToHtml of ember-cli-showdown 9.0.1 (a showdown 2.1.0 Converter with its default options) plus the githubCodeBlocks
// sub-parser that ember-showdown-shiki 1.2.1 registers in its initializer (Shiki 1.10.1, theme github-dark, every bundled
// language and the Glimmer grammar, the two colour replacements). The original runs that initializer with deferReadiness, so
// nothing renders before Shiki is ready: main.tsx awaits initializeShiki() before the first render (tpl.10).
import { transformerNotationDiff } from '@shikijs/transformers';
import { bundledLanguages, createHighlighter, type Highlighter, type ShikiTransformer } from 'shiki';
import showdown from 'showdown';
import GlimmerHandlebarsGrammar from '../vendor/glimmer-handlebars-grammar.js';

const CODE_BLOCK_REGEX = /(?:^|\n)(?: {0,3})(```+|~~~+)(?: *)([^\n`~]*)\n([\s\S]*?)\n(?: {0,3})\1/g;
const EMPTY_LINE_DIFF_PLACEHOLDER = 'EMPTY_LINE_DIFF_PLACEHOLDER';

function colorReplacementOnStyle(colorReplacements: Record<string, string>): ShikiTransformer {
  return {
    pre(hast) {
      for (const [from, to] of Object.entries(colorReplacements)) {
        if (hast.properties.style) hast.properties.style = String(hast.properties.style).replace(from, to);
      }
    },
  };
}

function stripQuotes(value: string | undefined) {
  if (value?.startsWith('"') && value?.endsWith('"')) return value.substring(1, value.length - 1);
  return value;
}

function extractCodeBlockHeader(languageBlock: string) {
  const match = languageBlock.match(/(\w+) ?(\{([^}]*)\})?/);
  let language = '';
  let attributeString = '';
  if (match?.[1]) language = match[1];
  if (match?.[3]) attributeString = match[3];
  const attributes: Record<string, string | undefined> = {};
  for (const attribute of attributeString.split(' ')) {
    const [key, value] = attribute.split('=');
    if (key !== undefined && value !== undefined) attributes[key] = stripQuotes(value);
  }
  return { language, attributes };
}

function addDiffInfo(codeblock: string, diffInfoArgs: string[]) {
  const lines = codeblock.split('\n');
  for (const diffInfoArg of diffInfoArgs) {
    const operator = diffInfoArg[0];
    if (operator !== undefined) {
      const lineNo = +diffInfoArg.replace(operator, '');
      const text = lines[lineNo - 1] === '' ? EMPTY_LINE_DIFF_PLACEHOLDER : lines[lineNo - 1];
      lines[lineNo - 1] = operator === '+' ? `${text}// [!code ++]` : `${text}// [!code --]`;
    }
  }
  return lines.join('\n');
}

type Globals = { ghCodeBlocks: { text: string; codeblock: string }[]; converter: { _dispatch: (...a: unknown[]) => string } };

function transformCodeBlock(
  wholeMatch: string,
  languageBlock: string,
  inputCodeblock: string,
  highlighter: Highlighter,
  options: { omitExtraWLInCodeBlocks?: boolean },
  globals: Globals,
  colorReplacements: Record<string, string>,
) {
  const end = options.omitExtraWLInCodeBlocks ? '' : '\n';
  // biome-ignore lint/suspicious/noExplicitAny: showdown's sub-parsers are untyped
  const sub = (showdown as any).subParser;
  let codeblock: string = sub('detab')(inputCodeblock, options, globals);
  codeblock = codeblock.replace(/^\n+/g, '');
  codeblock = codeblock.replace(/\n+$/g, '');
  const { language, attributes } = extractCodeBlockHeader(languageBlock);
  const shikiLanguage = highlighter.getLoadedLanguages().includes(language) ? language : 'text';
  if (shikiLanguage !== 'text') {
    codeblock = codeblock.replace(/¨D/g, '$$');
    codeblock = codeblock.replace(/¨T/g, '¨');
  }
  const diffInfoArgs = attributes['data-diff']?.split(',');
  if (diffInfoArgs) codeblock = addDiffInfo(codeblock, diffInfoArgs);
  codeblock = highlighter.codeToHtml(codeblock, {
    lang: shikiLanguage,
    theme: highlighter.getLoadedThemes()[0],
    transformers: [transformerNotationDiff(), colorReplacementOnStyle(colorReplacements)],
    colorReplacements,
  });
  codeblock = codeblock.replace('<code>', `<code class="language-${shikiLanguage} line-numbers">`);
  codeblock = `${codeblock}${end}`;
  codeblock = codeblock.replaceAll(EMPTY_LINE_DIFF_PLACEHOLDER, '');
  if (attributes['data-filename']) {
    const fileName = attributes['data-filename'] ?? '';
    codeblock = `<div><div class="filename ${shikiLanguage}">${fileName}</div>${codeblock}</div>`;
  }
  const codeblockHashed = sub('hashBlock')(codeblock, options, globals);
  return `\n\n¨G${globals.ghCodeBlocks.push({ text: wholeMatch, codeblock: codeblockHashed }) - 1}G\n\n`;
}

export async function initializeShiki() {
  const colorReplacements = { '#24292e': '#1c1e24', '#6a737d': '#7e8791' };
  const highlighter = await createHighlighter({
    themes: ['github-dark'],
    langs: [GlimmerHandlebarsGrammar, ...Object.keys(bundledLanguages)],
  });
  // biome-ignore lint/suspicious/noExplicitAny: showdown's sub-parsers are untyped
  (showdown as any).subParser('githubCodeBlocks', (text: string, options: { ghCodeBlocks?: boolean; omitExtraWLInCodeBlocks?: boolean }, globals: Globals) => {
    if (!options.ghCodeBlocks) return text;
    let t = globals.converter._dispatch('githubCodeBlocks.before', text, options, globals);
    t = t.replace(CODE_BLOCK_REGEX, (wholeMatch: string, _delim: string, languageBlock: string, inputCodeblock: string) =>
      transformCodeBlock(wholeMatch, languageBlock, inputCodeblock, highlighter, options, globals, colorReplacements),
    );
    return globals.converter._dispatch('githubCodeBlocks.after', t, options, globals);
  });
}

/** ember-cli-showdown's `html` getter: a new Converter per render, no options set (the original configures none). */
export function markdownToHtml(markdown: string | undefined): string {
  const converter = new showdown.Converter({ extensions: [] });
  return converter.makeHtml(markdown as string);
}
