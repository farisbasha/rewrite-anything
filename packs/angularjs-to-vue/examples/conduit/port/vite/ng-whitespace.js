// Keeps every whitespace-only text node of the templates as AngularJS 1.5 keeps it (rule check.01, PORT-NOTES 1).
//
// Vue's compiler, even with `whitespace: 'preserve'`, removes a whitespace-only text node that is the first or the last child
// of its parent and turns every other whitespace-only text node into a single space (@vue/compiler-core,
// condenseWhitespace: `if (!prev || !next || shouldCondense && ...) nodes[i] = null; else node.content = ' '`). AngularJS puts
// the template string into the DOM as it is (`$compileNode.html(content)`), so `<a>\n    <img>\n  </a>` keeps both newlines,
// and the trailing one is a space inside the `<a>` box. This pre-transform rewrites each run of whitespace that stands alone
// between two nodes (after `>` or `}}` or the start of the template, before `<` or `{{` or its end) into an interpolation of
// the same string, which the parser does not touch; Vue then merges it with its neighbours into one text node, as in the DOM
// of the original.
//
// Templates must therefore not contain `>` or `}}` followed by whitespace and `<` or `{{` inside an attribute value.
const WS_RUN = /(^|>|\}\})([ \t\r\n\f]+)(?=<|\{\{|$)/g;

export function preserveTemplateWhitespace(template) {
  return template.replace(WS_RUN, (_, before, ws) => `${before}{{ ${JSON.stringify(ws)} }}`);
}

export default function ngWhitespace() {
  return {
    name: 'ng-whitespace',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.vue')) return null;
      const open = code.indexOf('<template>');
      const close = code.lastIndexOf('</template>');
      if (open === -1 || close === -1) return null;
      const start = open + '<template>'.length;
      return {
        code: code.slice(0, start) + preserveTemplateWhitespace(code.slice(start, close)) + code.slice(close),
        map: null,
      };
    },
  };
}
