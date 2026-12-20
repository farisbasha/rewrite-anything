// The Web API 5.2.2 request pipeline the original runs in (WebHost), on ASP.NET Core 10 MVC:
//   route table (attribute routes first, then "api/{controller}/{id}") -> message handlers -> controller and action
//   selection (404 / 405) -> authorization filters -> parameter binding (bodies through the formatters, 415) ->
//   action -> exception handling.
// Sources: AspNetWebStack v3.2.2 (Apache-2.0): System.Web.Http/Controllers/ApiControllerActionSelector.cs,
// Dispatcher/DefaultHttpControllerSelector.cs, Controllers/ReflectedHttpActionDescriptor.cs, AuthorizeAttribute.cs,
// ModelBinding/FormatterParameterBinding.cs, System.Net.Http.Formatting/HttpContentExtensions.cs,
// Formatting/BaseJsonMediaTypeFormatter.cs, Formatting/XmlMediaTypeFormatter.cs, Validation/DefaultBodyModelValidator.cs.

using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http.Headers;
using System.Reflection;
using System.Runtime.Serialization;
using System.Security.Principal;
using System.Text;
using System.Threading.Tasks;
using System.Xml;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ActionConstraints;
using Microsoft.AspNetCore.Mvc.ApplicationModels;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Routing.Template;
using Microsoft.AspNetCore.WebUtilities;
using Newtonsoft.Json;

namespace HomeCinema.WebApi
{
    // ------------------------------------------------------------------------------------------------------------
    // Attributes with Web API's meaning
    // ------------------------------------------------------------------------------------------------------------

    /// <summary>System.Web.Http.RoutePrefixAttribute: prefixes the [Route] templates of the controller's actions only;
    /// an action without [Route] stays a conventional-route action.</summary>
    [AttributeUsage(AttributeTargets.Class)]
    public sealed class RoutePrefixAttribute : Attribute
    {
        public RoutePrefixAttribute(string prefix) { Prefix = prefix; }
        public string Prefix { get; }
    }

    /// <summary>System.Web.Http.AllowAnonymousAttribute.</summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
    public sealed class AllowAnonymousAttribute : Attribute { }

    /// <summary>
    /// System.Web.Http.AuthorizeAttribute (src/System.Web.Http/AuthorizeAttribute.cs): skipped when the action or the
    /// controller has [AllowAnonymous]; otherwise the request principal must be authenticated and in one of the roles
    /// (comma separated, trimmed); else HandleUnauthorizedRequest answers
    /// CreateErrorResponse(401, SRResources.RequestNotAuthorized).
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
    public sealed class AuthorizeAttribute : Attribute, IAuthorizationFilter
    {
        public string Roles { get; set; }

        public void OnAuthorization(AuthorizationFilterContext context)
        {
            var cad = context.ActionDescriptor as ControllerActionDescriptor;
            if (cad != null && (cad.MethodInfo.IsDefined(typeof(AllowAnonymousAttribute), true)
                                || cad.ControllerTypeInfo.IsDefined(typeof(AllowAnonymousAttribute), true)))
                return;
            IPrincipal user = context.HttpContext.User;
            bool ok = user != null && user.Identity != null && user.Identity.IsAuthenticated;
            if (ok)
            {
                var roles = (Roles ?? "").Split(',').Select(r => r.Trim()).Where(r => r.Length > 0).ToArray();
                if (roles.Length > 0 && !roles.Any(user.IsInRole)) ok = false;
            }
            if (!ok)
                context.Result = new ApiRequest(context.HttpContext).CreateErrorResponse(HttpStatusCode.Unauthorized, SR.RequestNotAuthorized);
        }
    }

    /// <summary>
    /// Marks a simple parameter that action selection requires in the route values or the query string
    /// (ApiControllerActionSelector.FindActionMatchRequiredRouteAndQueryParameters): a simple-type parameter that is not
    /// optional and not bound from the body. An action whose required name is absent is not a candidate, so the request
    /// gets 404 (or 405 from another candidate).
    /// </summary>
    [AttributeUsage(AttributeTargets.Method, AllowMultiple = true)]
    public sealed class RequiresQueryAttribute : Attribute
    {
        public RequiresQueryAttribute(string name) { Name = name; }
        public string Name { get; }
    }

    // ------------------------------------------------------------------------------------------------------------
    // Controllers
    // ------------------------------------------------------------------------------------------------------------

    /// <summary>System.Web.Http.ApiController as the original's controllers use it (ModelState).</summary>
    public abstract class ApiController : ControllerBase
    {
        /// <summary>Web API's ModelStateDictionary of this request (the body parameter's errors).</summary>
        public new ModelStateDictionary ModelState => WebApiModelState.For(HttpContext);
    }

    public static class WebApiModelState
    {
        const string Key = "webapi.modelstate";
        public static ModelStateDictionary For(HttpContext ctx)
        {
            if (!(ctx.Items[Key] is ModelStateDictionary ms)) { ms = new ModelStateDictionary(); ctx.Items[Key] = ms; }
            return ms;
        }
    }

    /// <summary>
    /// The routes and HTTP methods of the original's controllers, the Web API way:
    /// [RoutePrefix] + [Route] make the attribute route; the supported methods are the [HttpGet]/[HttpPost] attributes,
    /// else the method name's prefix (Get, Post, Put, Delete, Head, Options, Patch), else POST
    /// (ReflectedHttpActionDescriptor: _supportedHttpMethodsByConvention).
    /// </summary>
    public sealed class WebApiConventions : IApplicationModelConvention
    {
        static readonly string[] ByConvention = { "GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS", "PATCH" };

        public void Apply(ApplicationModel application)
        {
            foreach (var controller in application.Controllers)
            {
                var prefix = controller.Attributes.OfType<RoutePrefixAttribute>().FirstOrDefault()?.Prefix;
                foreach (var action in controller.Actions)
                {
                    string[] methods = null;
                    var name = action.ActionMethod.Name;
                    var conv = ByConvention.FirstOrDefault(m => name.StartsWith(m, StringComparison.OrdinalIgnoreCase));
                    methods = new[] { conv ?? "POST" };
                    foreach (var selector in action.Selectors)
                    {
                        if (selector.AttributeRouteModel != null && prefix != null)
                            selector.AttributeRouteModel = AttributeRouteModel.CombineAttributeRouteModel(
                                new AttributeRouteModel { Template = prefix }, selector.AttributeRouteModel);
                        if (!selector.ActionConstraints.OfType<HttpMethodActionConstraint>().Any())
                        {
                            selector.ActionConstraints.Add(new HttpMethodActionConstraint(methods));
                            selector.EndpointMetadata.Add(new HttpMethodMetadata(methods));
                        }
                    }
                }
            }
        }
    }

    /// <summary>
    /// Never matches an incoming URL: the conventional route's endpoints are chosen by WebApiDispatcher, not by routing.
    /// It passes when there is no request (httpContext null): DefaultRoutePatternTransformer.SubstituteRequiredValues
    /// checks the constraints that way when the conventional endpoints are built, and a false there leaves the route
    /// without endpoints. It also passes for UrlGeneration.
    /// </summary>
    public sealed class NeverMatchConstraint : IRouteConstraint
    {
        public bool Match(HttpContext httpContext, IRouter route, string routeKey, RouteValueDictionary values, RouteDirection routeDirection)
            => httpContext == null || routeDirection == RouteDirection.UrlGeneration;
    }

    // ------------------------------------------------------------------------------------------------------------
    // Route table, message handler, controller and action selection
    // ------------------------------------------------------------------------------------------------------------

    public sealed class WebApiDispatcher
    {
        readonly RequestDelegate _next;
        readonly EndpointDataSource _endpoints;
        List<(RouteEndpoint Endpoint, TemplateMatcher Matcher, RouteTemplate Template)> _attribute;
        List<RouteEndpoint> _conventional;

        public WebApiDispatcher(RequestDelegate next, EndpointDataSource endpoints)
        {
            _next = next;
            _endpoints = endpoints;
        }

        /// <summary>The message handler (HomeCinemaAuthHandler), set by Program.</summary>
        public static Func<HttpContext, ApiResponse> MessageHandler;
        static int _diag;

        // The Web API controllers by name (DefaultHttpControllerSelector: ApiController types, "Controller" suffix off,
        // names compared ignoring case). HomeController is an MVC controller, not one of them.
        static readonly string[] ControllerNames = { "Account", "Customers", "Genres", "Movies", "MoviesExtended", "Rentals", "RentalsExtended", "Stocks" };

        void Init()
        {
            if (_attribute != null) return;
            var attr = new List<(RouteEndpoint, TemplateMatcher, RouteTemplate)>();
            var conv = new List<RouteEndpoint>();
            foreach (var ep in _endpoints.Endpoints.OfType<RouteEndpoint>())
            {
                var cad = ep.Metadata.GetMetadata<ControllerActionDescriptor>();
                if (cad == null) continue;
                if (cad.AttributeRouteInfo == null) { conv.Add(ep); continue; }
                var template = TemplateParser.Parse(cad.AttributeRouteInfo.Template);
                var defaults = new RouteValueDictionary();
                foreach (var p in template.Parameters)
                    if (p.DefaultValue != null) defaults[p.Name] = p.DefaultValue;
                attr.Add((ep, new TemplateMatcher(template, defaults), template));
            }
            _conventional = conv;
            _attribute = attr;
            // startup diagnostics to side-new.log: the route table as the dispatcher sees it
            Console.WriteLine("routes: " + attr.Count + " attribute, " + conv.Count + " conventional, " + _endpoints.Endpoints.Count + " endpoints");
            foreach (var ep in _endpoints.Endpoints)
                Console.WriteLine("route: " + ep.DisplayName + " | " + (ep as RouteEndpoint)?.RoutePattern.RawText + " | " + string.Join(",", Methods(ep)));
        }

        static IReadOnlyList<string> Methods(Endpoint ep) => ep.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? Array.Empty<string>();

        static bool RequiredPresent(HttpContext ctx, Endpoint ep, RouteValueDictionary values)
        {
            foreach (var req in ep.Metadata.GetOrderedMetadata<RequiresQueryAttribute>())
            {
                bool inQuery = ctx.Request.Query.Keys.Any(k => string.Equals(k, req.Name, StringComparison.OrdinalIgnoreCase));
                bool inRoute = values != null && values.ContainsKey(req.Name);
                if (!inQuery && !inRoute) return false;
            }
            return true;
        }

        // Web API's IntRouteConstraint: Int32.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture)
        static bool ConstraintsMatch(RouteTemplate template, RouteValueDictionary values)
        {
            foreach (var p in template.Parameters)
            {
                foreach (var c in p.InlineConstraints)
                {
                    if (c.Constraint != "int") continue;
                    if (!values.TryGetValue(p.Name, out var v) || v == null) continue;
                    if (!int.TryParse(Convert.ToString(v, CultureInfo.InvariantCulture), NumberStyles.Integer, CultureInfo.InvariantCulture, out _)) return false;
                }
            }
            return true;
        }

        public async Task Invoke(HttpContext ctx)
        {
            Init();
            var path = ctx.Request.Path;

            // 1. attribute routes (MapHttpAttributeRoutes comes first in WebApiConfig): every template the URL matches,
            //    whatever the method
            var matched = new List<(RouteEndpoint Endpoint, RouteValueDictionary Values)>();
            foreach (var (ep, matcher, template) in _attribute)
            {
                var values = new RouteValueDictionary();
                if (matcher.TryMatch(path, values) && ConstraintsMatch(template, values))
                    matched.Add((ep, values));
            }
            if (matched.Count > 0)
            {
                if (RunMessageHandler(ctx, out var handlerResponse)) { await handlerResponse.WriteAsync(ctx); return; }
                var candidates = matched.Where(m => RequiredPresent(ctx, m.Endpoint, m.Values)).ToList();
                var byVerb = candidates.Where(m => Methods(m.Endpoint).Contains(ctx.Request.Method, StringComparer.OrdinalIgnoreCase)).ToList();
                if (byVerb.Count == 0)
                {
                    await SelectionError(ctx, candidates.Select(c => (Endpoint)c.Endpoint).ToList());
                    return;
                }
                var selected = ctx.GetEndpoint() as RouteEndpoint;
                if (selected == null || !byVerb.Any(b => b.Endpoint == selected))
                {
                    selected = byVerb[0].Endpoint;
                    ctx.SetEndpoint(selected);
                    ctx.Request.RouteValues = byVerb[0].Values;
                }
                await _next(ctx);
                return;
            }

            // 2. the conventional route "api/{controller}/{id}", id optional (WebApiConfig.Register)
            string p = path.HasValue ? path.Value : "/";
            var segs = p.Trim('/').Length == 0 ? new string[0] : p.Trim('/').Split('/');
            if ((segs.Length == 2 || segs.Length == 3) && string.Equals(segs[0], "api", StringComparison.OrdinalIgnoreCase) && segs[1].Length > 0)
            {
                if (RunMessageHandler(ctx, out var handlerResponse)) { await handlerResponse.WriteAsync(ctx); return; }
                string controller = ControllerNames.FirstOrDefault(n => string.Equals(n, segs[1], StringComparison.OrdinalIgnoreCase));
                var values = new RouteValueDictionary { ["controller"] = segs[1] };
                if (segs.Length == 3) values["id"] = segs[2];
                // actions with an attribute route are not reachable through a conventional route
                var actions = controller == null ? new List<RouteEndpoint>()
                    : _conventional.Where(e => string.Equals(e.Metadata.GetMetadata<ControllerActionDescriptor>().ControllerName, controller, StringComparison.OrdinalIgnoreCase)).ToList();
                var candidates = actions.Where(a => RequiredPresent(ctx, a, values)).ToList();
                var byVerb = candidates.Where(a => Methods(a).Contains(ctx.Request.Method, StringComparer.OrdinalIgnoreCase)).ToList();
                if (byVerb.Count == 0)
                {
                    if (System.Threading.Interlocked.Increment(ref _diag) <= 3) Console.WriteLine("dispatch: conventional " + controller + ": " + actions.Count + " actions, " + candidates.Count + " candidates");
                    await SelectionError(ctx, candidates.Cast<Endpoint>().ToList());
                    return;
                }
                var cad = byVerb[0].Metadata.GetMetadata<ControllerActionDescriptor>();
                values["action"] = cad.ActionName;
                ctx.SetEndpoint(byVerb[0]);
                ctx.Request.RouteValues = values;
                await _next(ctx);
                return;
            }

            // 3. no Web API route: the MVC route or the host's handler (MonoHost)
            if (System.Threading.Interlocked.Increment(ref _diag) <= 3) Console.WriteLine("dispatch: no Web API route for " + p + " (" + segs.Length + " segments)");
            await MonoHost.HandleNonApiRequest(ctx);
        }

        static bool RunMessageHandler(HttpContext ctx, out ApiResponse response)
        {
            response = MessageHandler?.Invoke(ctx);
            return response != null;
        }

        /// <summary>
        /// ApiControllerActionSelector.CreateSelectionError: candidates that match ignoring the method give 405 with
        /// their methods in Allow; none gives 404 "No HTTP resource was found that matches the request URI '{0}'."
        /// (the MessageDetail is only written for local requests).
        /// </summary>
        static Task SelectionError(HttpContext ctx, List<Endpoint> ignoringVerb)
        {
            var request = new ApiRequest(ctx);
            if (ignoringVerb.Count > 0)
            {
                var r = request.CreateErrorResponse(HttpStatusCode.MethodNotAllowed, string.Format(SR.HttpMethodNotSupported, ctx.Request.Method));
                r.Allow = ignoringVerb.SelectMany(e => Methods(e)).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                return r.WriteAsync(ctx);
            }
            return request.CreateErrorResponse(HttpStatusCode.NotFound, string.Format(SR.ResourceNotFound, RequestUri(ctx))).WriteAsync(ctx);
        }

        /// <summary>request.RequestUri as Web API formats it into its 404 text: Uri.ToString() of the request URL.</summary>
        public static string RequestUri(HttpContext ctx)
        {
            var feature = ctx.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpRequestFeature>();
            string target = feature?.RawTarget;
            if (string.IsNullOrEmpty(target)) target = ctx.Request.PathBase + ctx.Request.Path + ctx.Request.QueryString;
            var uri = new Uri(ctx.Request.Scheme + "://" + ctx.Request.Host.Value + target);
            return uri.ToString();
        }
    }

    // ------------------------------------------------------------------------------------------------------------
    // Parameter binding
    // ------------------------------------------------------------------------------------------------------------

    public sealed class WebApiBinderProvider : IModelBinderProvider
    {
        public IModelBinder GetBinder(ModelBinderProviderContext context)
        {
            var t = context.Metadata.ModelType;
            if (t == typeof(ApiRequest)) return new ApiRequestBinder();
            // Web API binds a complex-type parameter from the body by default (FormatterParameterBinding)
            if (t.IsClass && t != typeof(string) && t.Namespace == "HomeCinema.Web.Models") return new BodyBinder();
            return null;
        }
    }

    public sealed class ApiRequestBinder : IModelBinder
    {
        public Task BindModelAsync(ModelBindingContext bindingContext)
        {
            var request = new ApiRequest(bindingContext.HttpContext);
            // not a model: MVC's validation must not walk it (HttpContext, Request.Form, ...)
            bindingContext.ValidationState[request] = new Microsoft.AspNetCore.Mvc.ModelBinding.Validation.ValidationStateEntry { SuppressValidation = true };
            bindingContext.Result = ModelBindingResult.Success(request);
            return Task.CompletedTask;
        }
    }

    public sealed class BodyBinder : IModelBinder
    {
        public async Task BindModelAsync(ModelBindingContext bindingContext)
        {
            var http = bindingContext.HttpContext;
            string prefix = bindingContext.ModelMetadata.ParameterName ?? bindingContext.FieldName;
            var modelState = WebApiModelState.For(http);
            object model = await WebApiBody.ReadContentAsync(http, bindingContext.ModelType, prefix, modelState);
            WebApiBody.Validate(model, prefix, modelState);
            // validated the Web API way above; MVC's own validation stays out
            if (model != null)
                bindingContext.ValidationState[model] = new Microsoft.AspNetCore.Mvc.ModelBinding.Validation.ValidationStateEntry { SuppressValidation = true };
            bindingContext.Result = ModelBindingResult.Success(model);
        }
    }

    public static class WebApiBody
    {
        /// <summary>
        /// FormatterParameterBinding.ReadContentAsync + HttpContentExtensions.ReadAsAsync: the formatter is found by the
        /// Content-Type (absent: application/octet-stream); none found -> the default value when Content-Length is 0,
        /// else 415. A found formatter returns the default value for an empty body (Content-Length 0).
        /// </summary>
        public static async Task<object> ReadContentAsync(HttpContext http, Type type, string prefix, ModelStateDictionary modelState)
        {
            var req = http.Request;
            string ctHeader = req.ContentType;
            MediaTypeHeaderValue ct = null;
            if (ctHeader != null) MediaTypeHeaderValue.TryParse(ctHeader, out ct);
            string mediaType = ct?.MediaType ?? "application/octet-stream";

            Formatter reader = null;
            foreach (var f in Formatter.All)
            {
                if (!f.CanReadType(type)) continue;
                if (f.SupportedMediaTypes.Any(s => ContentNegotiator.IsSubsetOf(s, mediaType))) { reader = f; break; }
            }
            if (reader == null)
            {
                if (req.ContentLength == 0) return null;
                string format = ct == null ? SR.UnsupportedMediaTypeNoContentType : SR.UnsupportedMediaType;
                throw new HttpResponseException(new ApiRequest(http).CreateErrorResponse(HttpStatusCode.UnsupportedMediaType, string.Format(format, mediaType)));
            }
            if (req.ContentLength == 0) return null;

            byte[] body;
            using (var ms = new MemoryStream())
            {
                await req.Body.CopyToAsync(ms);
                body = ms.ToArray();
            }

            switch (reader.Kind)
            {
                case FormatterKind.Json: return ReadJson(type, body, reader.SelectCharacterEncoding(ctHeader), prefix, modelState);
                case FormatterKind.Xml: return ReadXml(type, body, reader.SelectCharacterEncoding(ctHeader), prefix, modelState);
                default: return ReadForm(type, body, prefix, modelState);
            }
        }

        // ModelBindingHelper.ConcatenateKeys
        static string ConcatenateKeys(string prefix, string suffix)
        {
            if (string.IsNullOrEmpty(prefix)) return suffix ?? string.Empty;
            if (string.IsNullOrEmpty(suffix)) return prefix;
            if (suffix.StartsWith("[", StringComparison.Ordinal)) return prefix + suffix;
            return prefix + "." + suffix;
        }

        // ModelBindingHelper.CreatePropertyModelName
        static string CreatePropertyModelName(string prefix, string propertyName)
        {
            if (string.IsNullOrEmpty(prefix)) return propertyName ?? string.Empty;
            if (string.IsNullOrEmpty(propertyName)) return prefix ?? string.Empty;
            return prefix + "." + propertyName;
        }

        /// <summary>BaseJsonMediaTypeFormatter.ReadFromStream: every Json.NET error goes to the formatter logger
        /// (ModelStateFormatterLogger: key = prefix + error path) and is marked handled; an error that escapes is logged
        /// under the prefix and the default value returned.</summary>
        static object ReadJson(Type type, byte[] body, Encoding encoding, string prefix, ModelStateDictionary modelState)
        {
            try
            {
                using (var sr = new StreamReader(new MemoryStream(body), encoding))
                using (var jr = new JsonTextReader(sr) { CloseInput = false, MaxDepth = 256 })
                {
                    var serializer = JsonSerializer.Create(Serialization.JsonSettings());
                    serializer.Error += (sender, e) =>
                    {
                        modelState.AddModelError(ConcatenateKeys(prefix, e.ErrorContext.Path), e.ErrorContext.Error);
                        e.ErrorContext.Handled = true;
                    };
                    return serializer.Deserialize(jr, type);
                }
            }
            catch (Exception e)
            {
                modelState.AddModelError(prefix, e);
                return null;
            }
        }

        /// <summary>XmlMediaTypeFormatter.ReadFromStream: DataContractSerializer; an error is logged under the prefix.</summary>
        static object ReadXml(Type type, byte[] body, Encoding encoding, string prefix, ModelStateDictionary modelState)
        {
            try
            {
                using (var reader = XmlDictionaryReader.CreateTextReader(new MemoryStream(body), encoding, new XmlDictionaryReaderQuotas { MaxDepth = 256 }, null))
                    return new DataContractSerializer(type).ReadObject(reader);
            }
            catch (Exception e)
            {
                modelState.AddModelError(prefix, e);
                return null;
            }
        }

        /// <summary>JQueryMvcFormUrlEncodedFormatter: the form data bound to a new model (FormDataCollection.ReadAs with
        /// an empty model name); a value that does not convert is a model error with its exception; an empty value of a
        /// string property becomes null (ModelMetadata.ConvertEmptyStringToNull).</summary>
        static object ReadForm(Type type, byte[] body, string prefix, ModelStateDictionary modelState)
        {
            var form = QueryHelpers.ParseQuery(Encoding.UTF8.GetString(body));
            object model;
            try { model = Activator.CreateInstance(type); }
            catch (Exception e) { modelState.AddModelError(prefix, e); return null; }
            foreach (var prop in type.GetProperties(BindingFlags.Public | BindingFlags.Instance).Where(p => p.CanWrite))
            {
                var key = form.Keys.FirstOrDefault(k => string.Equals(k, prop.Name, StringComparison.OrdinalIgnoreCase));
                if (key == null) continue;
                string raw = form[key].ToString();
                try
                {
                    if (prop.PropertyType == typeof(string)) prop.SetValue(model, string.IsNullOrEmpty(raw) ? null : raw);
                    else if (!string.IsNullOrEmpty(raw))
                        prop.SetValue(model, TypeDescriptor.GetConverter(prop.PropertyType).ConvertFromString(null, CultureInfo.InvariantCulture, raw));
                }
                catch (Exception e)
                {
                    modelState.AddModelError(ConcatenateKeys(prefix, prop.Name), e);
                }
            }
            return model;
        }

        /// <summary>
        /// DefaultBodyModelValidator for these models: their properties have no validators, so the object's own
        /// validator runs (ValidatableObjectAdapter over IValidatableObject.Validate); each result's member name becomes
        /// the key prefix + "." + member (no member: the prefix). A null model is not validated.
        /// </summary>
        public static void Validate(object model, string prefix, ModelStateDictionary modelState)
        {
            if (!(model is IValidatableObject validatable)) return;
            foreach (var result in validatable.Validate(new ValidationContext(model, null, null)))
            {
                if (result == ValidationResult.Success) continue;
                if (result.MemberNames == null || !result.MemberNames.Any())
                    modelState.AddModelError(prefix, result.ErrorMessage);
                else
                    foreach (var member in result.MemberNames)
                        modelState.AddModelError(CreatePropertyModelName(prefix, member), result.ErrorMessage);
            }
        }
    }

    // ------------------------------------------------------------------------------------------------------------
    // Action invocation and exceptions
    // ------------------------------------------------------------------------------------------------------------

    /// <summary>
    /// ReflectedHttpActionDescriptor.ExtractParameterFromDictionary: a non-nullable value-type parameter without a
    /// value (its binding failed) throws HttpResponseException(CreateErrorResponse(400, SRResources.BadRequest, ...)).
    /// </summary>
    public sealed class NonNullableParameterFilter : IActionFilter
    {
        public void OnActionExecuting(ActionExecutingContext context)
        {
            foreach (var p in context.ActionDescriptor.Parameters)
            {
                var t = p.ParameterType;
                if (!t.IsValueType || Nullable.GetUnderlyingType(t) != null) continue;
                if (context.ModelState.TryGetValue(p.Name, out var entry) && entry.Errors.Count > 0)
                {
                    context.Result = new ApiRequest(context.HttpContext).CreateErrorResponse(HttpStatusCode.BadRequest, SR.BadRequest);
                    return;
                }
            }
        }

        public void OnActionExecuted(ActionExecutedContext context) { }
    }

    /// <summary>
    /// What Web API does with an exception that leaves an action: an HttpResponseException's response is the answer;
    /// any other exception becomes CreateErrorResponse(500, exception), whose HttpError has only
    /// Message "An error has occurred." when error details are off (remote request, customErrors RemoteOnly).
    /// </summary>
    public sealed class WebApiExceptionFilter : IExceptionFilter
    {
        public void OnException(ExceptionContext context)
        {
            if (context.Exception is HttpResponseException hre)
                context.Result = hre.Response;
            else
            {
                // the trace Web API writes for an unhandled exception (ITraceWriter), to the host's log
                Console.Error.WriteLine("unhandled: " + context.Exception);
                context.Result = ApiResponse.Error(context.HttpContext.Request, 500, new HttpError(SR.ErrorOccurred));
            }
            context.ExceptionHandled = true;
        }
    }
}
