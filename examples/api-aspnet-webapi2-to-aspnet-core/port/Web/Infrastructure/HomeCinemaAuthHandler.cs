// HomeCinema.Web/Infrastructure/MessageHandlers/HomeCinemaAuthHandler.cs: a Web API DelegatingHandler, so it runs for
// every request a Web API route took (attribute or conventional) before controller selection, and never for a URL that
// goes to MVC or to the host (WebApiDispatcher calls it at that point). The string handling is the original's.

using System;
using System.Linq;
using System.Net;
using System.Security.Claims;
using System.Text;
using HomeCinema.Services;
using HomeCinema.WebApi;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

namespace HomeCinema.Web.MessageHandlers
{
    public static class HomeCinemaAuthHandler
    {
        /// <summary>Returns the handler's own answer (401 / 403 without content), or null to pass the request on.</summary>
        public static ApiResponse SendAsync(HttpContext context)
        {
            try
            {
                // request.Headers.TryGetValues("Authorization", out authHeaderValues); null -> base.SendAsync
                if (!context.Request.Headers.TryGetValue("Authorization", out var authHeaderValues))
                    return null; // cross fingers

                var tokens = authHeaderValues.FirstOrDefault();
                tokens = tokens.Replace("Basic", "").Trim();
                if (!string.IsNullOrEmpty(tokens))
                {
                    byte[] data = Convert.FromBase64String(tokens);
                    string decodedString = Encoding.UTF8.GetString(data);
                    string[] tokensValues = decodedString.Split(':');
                    // request.GetMembershipService(): the request's dependency scope, shared with the controller
                    var membershipService = context.RequestServices.GetRequiredService<IMembershipService>();

                    var membershipCtx = membershipService.ValidateUser(tokensValues[0], tokensValues[1]);
                    if (membershipCtx.User != null)
                    {
                        // Thread.CurrentPrincipal / HttpContext.Current.User = principal; Web API's request context reads
                        // the principal from the HttpContext. GenericPrincipal is a ClaimsPrincipal on .NET.
                        context.User = (ClaimsPrincipal)membershipCtx.Principal;
                    }
                    else // Unauthorized access - wrong crededentials
                    {
                        return new ApiResponse { StatusCode = (int)HttpStatusCode.Unauthorized };
                    }
                }
                else
                {
                    return new ApiResponse { StatusCode = (int)HttpStatusCode.Forbidden };
                }
                return null;
            }
            catch
            {
                return new ApiResponse { StatusCode = (int)HttpStatusCode.Forbidden };
            }
        }
    }
}
