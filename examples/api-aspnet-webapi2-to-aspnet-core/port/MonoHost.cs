// HomeCinema port: what the ORIGINAL'S HOST does, kept in one place.
//
// The reference original runs in the proof rig on Linux under xsp4 4.7.1 on Mono 6.12.0.182 (Mono's own System.Web),
// see packs/aspnet-webapi2-to-aspnet-core/proof/PREREG.md, "Where the original runs". Everything in this file is a
// property of that host and of Mono's base class library, NOT a rule of ASP.NET Web API 2. On IIS / .NET Framework the
// same application answers these cases differently (IIS's own 404 page, no Content-Type on bodiless answers, other
// exception texts). Each piece cites the Mono source (MIT, tag mono-6.12.0.182) it follows.

using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace HomeCinema
{
    public static class MonoHost
    {
        // ---------------------------------------------------------------------------------------------------------
        // 1. Request path: Mono's HttpRequest.FilePath is UrlUtils.Canonic(path)
        //    (mcs/class/System.Web/System.Web/HttpRequest.cs:495, System.Web.Util/UrlUtils.cs:169-213): empty segments
        //    ("//") and "." are dropped, ".." pops a segment, a trailing slash is kept. Routing (Web API and MVC) and the
        //    static file handler all see this path.
        // ---------------------------------------------------------------------------------------------------------
        public static string Canonic(string path)
        {
            if (string.IsNullOrEmpty(path)) return "/";
            bool isRooted = path.StartsWith("/", StringComparison.Ordinal);
            bool endsWithSlash = path.EndsWith("/", StringComparison.Ordinal);
            string[] parts = path.Split('/');
            int dest = 0;
            for (int i = 0; i < parts.Length; i++)
            {
                string current = parts[i];
                if (current.Length == 0 || current == ".") continue;
                if (current == "..") { dest--; continue; }
                if (dest < 0) dest = 0;
                parts[dest++] = current;
            }
            if (dest <= 0) return "/";
            string str = string.Join("/", parts, 0, dest);
            if (isRooted) str = "/" + str;
            if (endsWithSlash) str += "/";
            return str;
        }

        // ---------------------------------------------------------------------------------------------------------
        // 2. Mono's HttpResponse starts with content_type = "text/html" (HttpResponse.cs:69) and always writes it
        //    (AddHeadersNoCache, HttpResponse.cs:713-724; no charset because the charset field is unset). Web API's
        //    HttpControllerHandler sets a Content-Type only when the HttpResponseMessage has content, so a bodiless
        //    answer (the auth handler's 401/403, CreateResponse(HttpStatusCode.OK)) goes out as "text/html".
        // ---------------------------------------------------------------------------------------------------------
        public const string DefaultContentType = "text/html";

        // ---------------------------------------------------------------------------------------------------------
        // 3. Mono base class library exception texts that reach answers and the Error table.
        // ---------------------------------------------------------------------------------------------------------

        /// <summary>The text ex.Message has on Mono for the exceptions the original lets escape into its catch blocks.</summary>
        public static string ExceptionMessage(Exception ex)
        {
            // A null dereference is turned into a NullReferenceException by the Mono runtime with this message, which
            // has no final full stop: mono/mini/mini-exceptions.c:2568-2572 (mono_handle_exception_internal, obj == NULL).
            if (ex is NullReferenceException) return "Object reference not set to an instance of an object";
            // ArgumentException.Message on Mono (referencesource mscorlib/system/argumentexception.cs:70-80):
            // message + Environment.NewLine + "Parameter name: {0}" (Arg_ParamName_Name, mscorlib.txt); NewLine is "\n" on
            // Linux. .NET 10 formats this as "message (Parameter 'name')", so the Mono text is built here.
            if (ex is Ef6ArgumentException aex)
                return string.IsNullOrEmpty(aex.ParamName) ? aex.BaseMessage : aex.BaseMessage + "\n" + "Parameter name: " + aex.ParamName;
            return ex.Message;
        }

        // ---------------------------------------------------------------------------------------------------------
        // 4. Error pages for URLs that no Web API route takes. Global.asax registers the Web API routes first
        //    (attribute routes, then "api/{controller}/{id}") and then the MVC route "{controller}/{action}/{id}" with
        //    every segment defaulted (App_Start/RouteConfig.cs). What neither takes goes to the handler Mono's
        //    machine-level web.config maps by verb (data/net_4_5/web.config:84-85):
        //      path="*" verb="GET,HEAD,POST" -> System.Web.DefaultHttpHandler
        //      path="*" verb="*"             -> System.Web.HttpMethodNotAllowedHandler
        //    DefaultHttpHandler (DefaultHttpHandler.cs:85-94) throws HttpException("Method 'POST' is not allowed ...")
        //    (http code 500) for POST and otherwise runs StaticFileHandler, which throws
        //    HttpException(404, "Path '...' was not found.", request.FilePath) for a missing file (StaticFileHandler.cs:73-74).
        //    HttpMethodNotAllowedHandler throws HttpException(405, "Method not allowed") (HttpMethodNotAllowedHandler.cs).
        //    The MVC route sends the URL to MvcHandler, whose controller factory answers an unknown controller (or an
        //    unknown action of HomeController) with HttpException(404, ...) without a resource name.
        //    HttpException.GetHtmlErrorMessage (HttpException.cs:148-199) renders the page: the original has no
        //    <customErrors> element, so the default mode RemoteOnly applies and the judge's requests (through the rig's
        //    proxy) are remote: 404 and 403 get the standard page (FillDefaultErrorValues(false, false, null)), every other
        //    code gets the "custom error default" page (FillDefaultCustomErrorValues, HttpException.cs:376-383).
        //    The answer keeps Mono's default "Cache-Control: private" (HttpResponse.cs:73, 1319) and "text/html".
        // ---------------------------------------------------------------------------------------------------------

        // The runtime line of the page footer is Mono's RuntimeHelpers.MonoVersion, i.e. the runtime's build information
        // "VERSION (FULL_VERSION BUILD_DATE)". It is in no source file: it is compiled into the runtime binary of the
        // pinned image (mono:6.12.0.182). Taken from that binary itself: usr/bin/mono-sgen in
        // https://download.mono-project.com/repo/debian/pool/main/m/mono/mono-runtime-sgen_6.12.0.182-0xamarin1+debian10b1_amd64.deb
        // holds the format "%s (%s %s)" with FULL_VERSION "tarball" and BUILD_DATE "Tue Jun 14 22:43:31 UTC 2022".
        const string MonoRuntimeVersion = "6.12.0.182 (tarball Tue Jun 14 22:43:31 UTC 2022)";
        // Environment.Version on Mono's 4.5 profile: Consts.EnvironmentVersion = "4.0.30319.42000"
        // (mcs/build/common/Consts.cs.in:60, corlib System/Environment.cs:371-374).
        const string AspNetVersion = "4.0.30319.42000";

        // HttpException.cs:51
        const string Error404Description = "The resource you are looking for (or one of its dependencies) could have been removed, had its name changed, or is temporarily unavailable.  Please review the following URL and make sure that it is spelled correctly.";

        static readonly Dictionary<string, string> Fragments = new Dictionary<string, string>();

        static string Fragment(string name)
        {
            lock (Fragments)
            {
                if (Fragments.TryGetValue(name, out var s)) return s;
                using (var st = typeof(MonoHost).Assembly.GetManifestResourceStream(name))
                using (var rd = new StreamReader(st, new UTF8Encoding(false)))
                    s = rd.ReadToEnd();
                Fragments[name] = s;
                return s;
            }
        }

        // ExceptionPageTemplateFragment.ReplaceMacros: only the fragment's own macro names are replaced, a missing value
        // becomes "" (ExceptionPageTemplateFragment.cs). Fragment order and macro lists: DefaultExceptionPageTemplate.cs.
        static string Replace(string text, IDictionary<string, string> values, params string[] macros)
        {
            var sb = new StringBuilder(text);
            foreach (var m in macros)
            {
                values.TryGetValue(m, out var v);
                sb.Replace("@" + m + "@", v ?? string.Empty);
            }
            return sb.ToString();
        }

        static string Render(IDictionary<string, string> values, bool customErrorDefault)
        {
            values["RuntimeVersionInformation"] = MonoRuntimeVersion;
            values["AspNetVersionInformation"] = AspNetVersion;
            var sb = new StringBuilder();
            sb.Append(Replace(Fragment("ErrorTemplateCommon_Top.html"), values, "Title", "ExceptionType", "ExceptionMessage", "Description", "Details"));
            if (customErrorDefault)
                sb.Append(Fragment("DefaultErrorTemplate_CustomErrorDefault.html"));
            else
                sb.Append(Replace(Fragment("DefaultErrorTemplate_StandardPage.html"), values, "StackTrace"));
            sb.Append(Replace(Fragment("ErrorTemplateCommon_Bottom.html"), values, "RuntimeVersionInformation", "AspNetVersionInformation", "FullStackTrace"));
            return sb.ToString();
        }

        /// <summary>HttpException.GetHtmlErrorMessage with custom errors on (remote request).</summary>
        static string ErrorPage(int httpCode, string message, string resourceName)
        {
            var values = new Dictionary<string, string>();
            if (httpCode != 404 && httpCode != 403)
            {
                // FillDefaultCustomErrorValues (HttpException.cs:376-383)
                values["Title"] = "Runtime Error";
                values["ExceptionType"] = "Runtime Error";
                values["ExceptionMessage"] = "A runtime error has occurred";
                values["Description"] = "An application error occurred on the server. The current custom error settings for this application prevent the details of the application error from being viewed (for security reasons).";
                values["Details"] = "To enable the details of this specific error message to be viewable, please create a &lt;customErrors&gt; tag within a &quot;web.config&quot; configuration file located in the root directory of the current web application. This &lt;customErrors&gt; tag should then have its &quot;mode&quot; attribute set to &quot;Off&quot;.";
                return Render(values, customErrorDefault: true);
            }
            // FillDefaultErrorValues(showTrace: false, showExceptionType: false, null) (HttpException.cs:386-421)
            values["Title"] = "Error " + httpCode;
            values["ExceptionType"] = "Runtime error";
            values["ExceptionMessage"] = httpCode == 404 ? "The resource cannot be found." : HtmlEncode(message);
            values["Description"] = "HTTP " + httpCode + "." + (httpCode == 404 ? Error404Description : HtmlEncode("Error processing request."));
            if (!string.IsNullOrEmpty(resourceName))
                values["Details"] = "Requested URL: " + HtmlEncode(resourceName);
            else if (httpCode == 404)
                values["Details"] = "No virtual path information available.";
            else
                values["Details"] = "Web exception occurred but no additional error description given.";
            return Render(values, customErrorDefault: false);
        }

        // HttpException.HtmlEncode (HttpException.cs:424-431): HttpUtility.HtmlEncode, then "\r\n" -> "<br />".
        // HttpUtility.HtmlEncode is System.Web.Util/HttpEncoder.cs:224-284.
        static string HtmlEncode(string s)
        {
            if (string.IsNullOrEmpty(s)) return s;
            var output = new StringBuilder();
            foreach (char ch in s)
            {
                switch (ch)
                {
                    case '&': output.Append("&amp;"); break;
                    case '>': output.Append("&gt;"); break;
                    case '<': output.Append("&lt;"); break;
                    case '"': output.Append("&quot;"); break;
                    case '\'': output.Append("&#39;"); break;
                    case '\uff1c': output.Append("&#65308;"); break;
                    case '\uff1e': output.Append("&#65310;"); break;
                    default:
                        if (ch > 159 && ch < 256) output.Append("&#").Append(((int)ch).ToString(System.Globalization.CultureInfo.InvariantCulture)).Append(';');
                        else output.Append(ch);
                        break;
                }
            }
            return output.ToString().Replace("\r\n", "<br />");
        }

        static async Task WritePage(HttpContext ctx, int status, string page, bool sessionCookie)
        {
            var res = ctx.Response;
            res.StatusCode = status;
            res.Headers["Cache-Control"] = "private";
            res.ContentType = DefaultContentType;
            if (sessionCookie) AddSessionCookie(ctx);
            byte[] bytes = new UTF8Encoding(false).GetBytes(page);
            res.ContentLength = bytes.Length;
            if (!HttpMethods.IsHead(ctx.Request.Method))
                await res.Body.WriteAsync(bytes, 0, bytes.Length);
        }

        // MvcHandler requires session state, so Mono's SessionStateModule gives a request without a session cookie a new
        // session id and SessionIDManager.SaveSessionID adds "ASP.NET_SessionId=<id>; path=<ApplicationPath>"
        // (System.Web.SessionState_2.0/SessionIDManager.cs:110-121; HttpCookie.GetCookieHeaderValue, HttpCookie.cs:90-120).
        static void AddSessionCookie(HttpContext ctx)
        {
            if (ctx.Request.Cookies.ContainsKey("ASP.NET_SessionId")) return;
            const string alphabet = "abcdefghijklmnopqrstuvwxyz012345";
            var bytes = RandomNumberGenerator.GetBytes(24);
            var sb = new StringBuilder(24);
            foreach (var b in bytes) sb.Append(alphabet[b % 32]);
            ctx.Response.Headers.Append("Set-Cookie", "ASP.NET_SessionId=" + sb + "; path=/");
        }

        /// <summary>A URL that no Web API route takes: the MVC route, or Mono's handler for the verb.</summary>
        public static Task HandleNonApiRequest(HttpContext ctx)
        {
            string path = ctx.Request.Path.HasValue ? ctx.Request.Path.Value : "/";
            string[] segs = path.Trim('/').Length == 0 ? new string[0] : path.Trim('/').Split('/');

            // routes.IgnoreRoute("{resource}.axd/{*pathInfo}") stops routing for *.axd; MVC "{controller}/{action}/{id}"
            // with all three defaulted takes up to three segments.
            bool axd = segs.Length > 0 && segs[0].EndsWith(".axd", StringComparison.OrdinalIgnoreCase);
            if (!axd && segs.Length <= 3)
            {
                string controller = segs.Length > 0 ? segs[0] : "Home";
                string action = segs.Length > 1 ? segs[1] : "Index";
                if (string.Equals(controller, "Home", StringComparison.OrdinalIgnoreCase)
                    && string.Equals(action, "Index", StringComparison.OrdinalIgnoreCase))
                    return HomePage(ctx);
                return WritePage(ctx, 404, ErrorPage(404, null, null), sessionCookie: true);
            }

            string method = ctx.Request.Method;
            if (HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsPost(method))
            {
                if (HttpMethods.IsPost(method))
                    return WritePage(ctx, 500, ErrorPage(500, null, null), sessionCookie: false);
                if (path.EndsWith(".asp", StringComparison.OrdinalIgnoreCase))
                    return WritePage(ctx, 500, ErrorPage(500, null, null), sessionCookie: false);
                // StaticFileHandler: the port serves no files of the original's site folder (not compared, PREREG)
                return WritePage(ctx, 404, ErrorPage(404, "Path '" + path + "' was not found.", path), sessionCookie: false);
            }
            return WritePage(ctx, 405, ErrorPage(405, "Method not allowed", null), sessionCookie: false);
        }

        // HomeController.Index renders the AngularJS single page application (Views/Home/Index.cshtml). The SPA, the MVC
        // page and its bundles are outside the proof (PREREG, "Not compared"); the port answers with a short page.
        static Task HomePage(HttpContext ctx)
        {
            var res = ctx.Response;
            res.StatusCode = 200;
            res.Headers["Cache-Control"] = "private";
            res.ContentType = "text/html; charset=utf-8";
            AddSessionCookie(ctx);
            return HttpMethods.IsHead(ctx.Request.Method) ? Task.CompletedTask
                : res.WriteAsync("<!DOCTYPE html><html><head><title>Home Cinema</title></head><body>Home Cinema</body></html>");
        }
    }

    /// <summary>
    /// An ArgumentException whose Message the port formats the Mono way (see MonoHost.ExceptionMessage). Thrown where
    /// EF6 throws ArgumentException (Data/Ef6Compat.cs).
    /// </summary>
    public sealed class Ef6ArgumentException : ArgumentException
    {
        public Ef6ArgumentException(string message, string paramName) : base(message, paramName) { BaseMessage = message; }
        public string BaseMessage { get; }
    }
}
