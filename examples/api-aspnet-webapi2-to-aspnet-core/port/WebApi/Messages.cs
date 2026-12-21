// HttpRequestMessage / HttpResponseMessage as the original's controllers use them, on ASP.NET Core:
// request.CreateResponse / CreateErrorResponse (System.Net.Http.HttpRequestMessageExtensions in
// src/System.Web.Http/HttpRequestMessageExtensions.cs, v3.2.2) negotiate the content when the response is created, and
// System.Web.Http.WebHost's HttpControllerHandler writes the response to the host.

using System;
using System.Collections.Generic;
using System.Net;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HomeCinema.WebApi
{
    /// <summary>The request, as the controllers' HttpRequestMessage parameter.</summary>
    public sealed class ApiRequest
    {
        public ApiRequest(HttpContext httpContext) { HttpContext = httpContext; }
        public HttpContext HttpContext { get; }

        /// <summary>CreateResponse&lt;T&gt;(statusCode, value): ObjectContent&lt;T&gt; with the negotiated formatter.</summary>
        public ApiResponse CreateResponse<T>(HttpStatusCode statusCode, T value) => ApiResponse.WithContent(HttpContext.Request, (int)statusCode, typeof(T), value);

        /// <summary>CreateResponse(statusCode): a response without content.</summary>
        public ApiResponse CreateResponse(HttpStatusCode statusCode) => new ApiResponse { StatusCode = (int)statusCode };

        public ApiResponse CreateErrorResponse(HttpStatusCode statusCode, string message) => ApiResponse.Error(HttpContext.Request, (int)statusCode, new HttpError(message));

        public ApiResponse CreateErrorResponse(HttpStatusCode statusCode, ModelStateDictionary modelState) => ApiResponse.Error(HttpContext.Request, (int)statusCode, new HttpError(modelState));
    }

    /// <summary>An HttpResponseMessage: status, optional object content, content headers (Allow).</summary>
    public sealed class ApiResponse : IActionResult
    {
        public int StatusCode;
        public bool HasContent;
        public Type DeclaredType;
        public object Value;
        public NegotiationResult Negotiation;
        public List<string> Allow;

        public static ApiResponse WithContent(HttpRequest request, int status, Type declaredType, object value)
        {
            // DefaultContentNegotiator always finds the JSON formatter (it writes every type), so no 406 here
            return new ApiResponse { StatusCode = status, HasContent = true, DeclaredType = declaredType, Value = value, Negotiation = ContentNegotiator.Negotiate(declaredType, request) };
        }

        public static ApiResponse Error(HttpRequest request, int status, HttpError error) => WithContent(request, status, typeof(HttpError), error);

        public Task ExecuteResultAsync(ActionContext context) => WriteAsync(context.HttpContext);

        /// <summary>
        /// HttpControllerHandler.CopyResponseAsync (src/System.Web.Http.WebHost/HttpControllerHandler.cs:170-195):
        /// with no CacheControl on the response it calls Response.Cache.SetCacheability(HttpCacheability.NoCache),
        /// which emits "Cache-Control: no-cache", "Pragma: no-cache", "Expires: -1"; then status, headers and content.
        /// </summary>
        public async Task WriteAsync(HttpContext context)
        {
            var res = context.Response;
            res.StatusCode = StatusCode;
            res.Headers["Cache-Control"] = "no-cache";
            res.Headers["Pragma"] = "no-cache";
            res.Headers["Expires"] = "-1";
            if (!HasContent)
            {
                // no content: the host's default Content-Type (MonoHost.DefaultContentType)
                res.ContentType = MonoHost.DefaultContentType;
                res.ContentLength = 0;
                return;
            }
            byte[] bytes = Serialization.Write(Negotiation, DeclaredType, Value);
            res.ContentType = Negotiation.ContentType;
            if (Allow != null && Allow.Count > 0) res.Headers["Allow"] = string.Join(", ", Allow);
            res.ContentLength = bytes.Length;
            if (!HttpMethods.IsHead(context.Request.Method))
                await res.Body.WriteAsync(bytes, 0, bytes.Length);
        }
    }

    /// <summary>System.Web.Http.HttpResponseException: the response it carries is the answer.</summary>
    public sealed class HttpResponseException : Exception
    {
        public HttpResponseException(ApiResponse response) { Response = response; }
        public ApiResponse Response { get; }
    }
}
