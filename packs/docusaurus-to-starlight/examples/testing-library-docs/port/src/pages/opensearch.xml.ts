// search.02: the OpenSearch description of @docusaurus/theme-search-algolia 2.0.1 (lib/templates/opensearch.js, MIT, Copyright
// (c) Facebook, Inc. and its affiliates), filled with this site's title, favicon and search page (/search, search.03).
const SITE = 'https://testing-library.com/';
const title = 'Testing Library';
export function GET() {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/"
                       xmlns:moz="http://www.mozilla.org/2006/browser/search/">
  <ShortName>${title}</ShortName>
  <Description>Search ${title}</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <Image width="16" height="16" type="image/x-icon">${SITE}img/octopus-32x32.png</Image>
  <Url type="text/html" method="get" template="${SITE}search?q={searchTerms}"/>
  <Url type="application/opensearchdescription+xml" rel="self" template="${SITE}opensearch.xml" />
  <moz:SearchForm>${SITE}</moz:SearchForm>
</OpenSearchDescription>
`);
}
