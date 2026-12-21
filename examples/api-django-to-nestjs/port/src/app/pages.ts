/**
 * HTML pages rendered by Django templates in the reference application,
 * reproduced byte for byte for the contexts this application can produce.
 */

/** django.utils.html.escape */
export function htmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/** ninja/templates/ninja/swagger.html with the default Swagger settings. */
export function swaggerPage(): string {
  const settings = '{\n "layout": "BaseLayout",\n "deepLinking": true,\n "url": "/openapi.json"\n}';
  return (
    '\n<!DOCTYPE html>\n<html>\n<head>\n' +
    '    <link type="text/css" rel="stylesheet" href="/static/ninja/swagger-ui.css">\n' +
    '    <link rel="shortcut icon" href="/static/ninja/favicon.png">\n' +
    '    <title>NinjaAPI</title>\n' +
    '</head>\n<body\n    data-csrf-token=""\n    data-api-csrf="">\n\n' +
    '    <script type="application/json" id="swagger-settings">\n' +
    `        ${settings}\n` +
    '    </script>\n    \n    <div id="swagger-ui"></div>\n\n' +
    '    <script src="/static/ninja/swagger-ui-bundle.js"></script>\n' +
    '    <script src="/static/ninja/swagger-ui-init.js"></script>\n\n' +
    '</body>\n</html>\n'
  );
}

/** django/views/templates/csrf_403.html with DEBUG = False. */
export function csrfFailurePage(noCookie: boolean): string {
  const cookieParas = noCookie
    ? '\n  <p>You are seeing this message because this site requires a CSRF cookie when submitting forms. This cookie is required for security reasons, to ensure that your browser is not being hijacked by third parties.</p>\n' +
      '  <p>If you have configured your browser to disable cookies, please re-enable them, at least for this site, or for “same-origin” requests.</p>\n'
    : '';
  return (
    '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '  <meta http-equiv="content-type" content="text/html; charset=utf-8">\n' +
    '  <meta name="robots" content="NONE,NOARCHIVE">\n' +
    '  <title>403 Forbidden</title>\n' +
    '  <style>\n' +
    '    html * { padding:0; margin:0; }\n' +
    '    body * { padding:10px 20px; }\n' +
    '    body * * { padding:0; }\n' +
    '    body { font-family: sans-serif; background:#eee; color:#000; }\n' +
    '    body>div { border-bottom:1px solid #ddd; }\n' +
    '    h1 { font-weight:normal; margin-bottom:.4em; }\n' +
    '    h1 span { font-size:60%; color:#666; font-weight:normal; }\n' +
    '    #info { background:#f6f6f6; }\n' +
    '    #info ul { margin: 0.5em 4em; }\n' +
    '    #info p, #summary p { padding-top:10px; }\n' +
    '    #summary { background: #ffc; }\n' +
    '    #explanation { background:#eee; border-bottom: 0px none; }\n' +
    '  </style>\n</head>\n<body>\n<div id="summary">\n' +
    '  <h1>Forbidden <span>(403)</span></h1>\n' +
    '  <p>CSRF verification failed. Request aborted.</p>\n' +
    '\n' +
    cookieParas +
    '\n</div>\n' +
    '\n<div id="explanation">\n' +
    '  <p><small>More information is available with DEBUG=True.</small></p>\n' +
    '</div>\n' +
    '\n</body>\n</html>\n'
  );
}

const THEME_TOGGLE =
  '\n<button class="theme-toggle">\n' +
  '  <span class="visually-hidden theme-label-when-auto">Toggle theme (current theme: auto)</span>\n' +
  '  <span class="visually-hidden theme-label-when-light">Toggle theme (current theme: light)</span>\n' +
  '  <span class="visually-hidden theme-label-when-dark">Toggle theme (current theme: dark)</span>\n' +
  '  <svg aria-hidden="true" class="theme-icon-when-auto">\n' +
  '    <use xlink:href="#icon-auto" />\n' +
  '  </svg>\n' +
  '  <svg aria-hidden="true" class="theme-icon-when-dark">\n' +
  '    <use xlink:href="#icon-moon" />\n' +
  '  </svg>\n' +
  '  <svg aria-hidden="true" class="theme-icon-when-light">\n' +
  '    <use xlink:href="#icon-sun" />\n' +
  '  </svg>\n' +
  '</button>\n';

const SVGS =
  '<svg xmlns="http://www.w3.org/2000/svg" class="base-svgs">\n' +
  '  <symbol viewBox="0 0 24 24" width="1.5rem" height="1.5rem" id="icon-auto"><path d="M0 0h24v24H0z" fill="currentColor"/><path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-2V4a8 8 0 1 0 0 16z"/></symbol>\n' +
  '  <symbol viewBox="0 0 24 24" width="1.5rem" height="1.5rem" id="icon-moon"><path d="M0 0h24v24H0z" fill="currentColor"/><path d="M10 7a7 7 0 0 0 12 4.9v.1c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2h.1A6.979 6.979 0 0 0 10 7zm-6 5a8 8 0 0 0 15.062 3.762A9 9 0 0 1 8.238 4.938 7.999 7.999 0 0 0 4 12z"/></symbol>\n' +
  '  <symbol viewBox="0 0 24 24" width="1.5rem" height="1.5rem" id="icon-sun"><path d="M0 0h24v24H0z" fill="currentColor"/><path d="M12 18a6 6 0 1 1 0-12 6 6 0 0 1 0 12zm0-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11 1h2v3h-2V1zm0 19h2v3h-2v-3zM3.515 4.929l1.414-1.414L7.05 5.636 5.636 7.05 3.515 4.93zM16.95 18.364l1.414-1.414 2.121 2.121-1.414 1.414-2.121-2.121zm2.121-14.85l1.414 1.415-2.121 2.121-1.414-1.414 2.121-2.121zM5.636 16.95l1.414 1.414-2.121 2.121-1.414-1.414 2.121-2.121zM23 11v2h-3v-2h3zM4 11v2H1v-2h3z"/></symbol>\n' +
  '</svg>\n';

/**
 * admin/login.html (extending admin/base_site.html and admin/base.html) for an
 * anonymous user with an unbound AdminAuthenticationForm.
 */
export function adminLoginPage(appPath: string, next: string, csrfToken: string): string {
  const s = (p: string) => `/static/${p}`;
  const head =
    '<!DOCTYPE html>\n' +
    '\n' +
    '<html lang="en-us" dir="ltr">\n' +
    '<head>\n' +
    '<title>Log in | Django site admin</title>\n' +
    `<link rel="stylesheet" href="${s('admin/css/base.css')}">\n` +
    `\n  <link rel="stylesheet" href="${s('admin/css/dark_mode.css')}">\n  <script src="${s('admin/js/theme.js')}"></script>\n` +
    '\n' +
    `\n  <link rel="stylesheet" href="${s('admin/css/nav_sidebar.css')}">\n  <script src="${s('admin/js/nav_sidebar.js')}" defer></script>\n` +
    '\n' +
    `<link rel="stylesheet" href="${s('admin/css/login.css')}">\n\n` +
    '\n' +
    '\n' +
    '\n' +
    `\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <link rel="stylesheet" href="${s('admin/css/responsive.css')}">\n    \n` +
    '\n' +
    '<meta name="robots" content="NONE,NOARCHIVE">\n' +
    '</head>\n' +
    '\n';

  const branding =
    '\n<div id="site-name"><a href="/admin/">Django administration</a></div>\n' + '\n  ' + THEME_TOGGLE + '\n' + '\n';

  const content =
    '\n' +
    '\n\n' +
    '\n\n<div id="content-main">\n\n' +
    '\n\n' +
    `<form action="${htmlEscape(appPath)}" method="post" id="login-form"><input type="hidden" name="csrfmiddlewaretoken" value="${csrfToken}">\n` +
    '  <div class="form-row">\n' +
    '    \n' +
    '    <label for="id_username">Email Address:</label> <input type="text" name="username" autofocus autocapitalize="none" autocomplete="username" maxlength="254" required id="id_username">\n' +
    '  </div>\n' +
    '  <div class="form-row">\n' +
    '    \n' +
    '    <label for="id_password">Password:</label> <input type="password" name="password" autocomplete="current-password" required id="id_password">\n' +
    `    <input type="hidden" name="next" value="${htmlEscape(next)}">\n` +
    '  </div>\n' +
    '  \n' +
    '  \n' +
    '  <div class="submit-row">\n' +
    '    <input type="submit" value="Log in">\n' +
    '  </div>\n' +
    '</form>\n' +
    '\n' +
    '</div>\n';

  const body =
    '<body class=" login"\n' +
    '  data-admin-utc-offset="0">\n' +
    '<a href="#content-start" class="skip-to-content-link">Skip to main content</a>\n' +
    '<!-- Container -->\n' +
    '<div id="container">\n' +
    '\n' +
    '    ' +
    '\n    <!-- Header -->\n    ' +
    '\n      <header id="header">\n        <div id="branding">\n        ' +
    branding +
    '\n        </div>\n        ' +
    '' +
    '\n        ' +
    '' +
    '\n      </header>\n    ' +
    '\n    <!-- END Header -->\n    ' +
    '' +
    '\n    ' +
    '\n\n    <div class="main" id="main">\n      ' +
    '\n        ' +
    '' +
    '\n      ' +
    '\n      <main id="content-start" class="content" tabindex="-1">\n        ' +
    '\n          ' +
    '' +
    '\n        ' +
    '\n        <!-- Content -->\n        <div id="content" class="colM">\n          ' +
    '' +
    '\n          ' +
    '' +
    '\n          ' +
    '' +
    '\n          ' +
    content +
    '\n          ' +
    '' +
    '\n          <br class="clear">\n        </div>\n        <!-- END Content -->\n      </main>\n    </div>\n    <footer id="footer"></footer>\n</div>\n<!-- END Container -->\n\n<!-- SVGs -->\n' +
    SVGS +
    '<!-- END SVGs -->\n' +
    '' +
    '\n</body>\n</html>\n';

  return head + body;
}
