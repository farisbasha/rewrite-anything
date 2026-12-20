// HomeCinema.Web/Infrastructure/Extensions/EntitiesExtensions.cs and Infrastructure/Core/MimeMultipart.cs.

using System;
using System.Net;
using HomeCinema.Entities;
using HomeCinema.Web.Models;
using HomeCinema.WebApi;
using Microsoft.AspNetCore.Mvc.Filters;

namespace HomeCinema.Web.Infrastructure.Extensions
{
    public static class EntitiesExtensions
    {
        public static void UpdateMovie(this Movie movie, MovieViewModel movieVm)
        {
            movie.Title = movieVm.Title;
            movie.Description = movieVm.Description;
            movie.GenreId = movieVm.GenreId;
            movie.Director = movieVm.Director;
            movie.Writer = movieVm.Writer;
            movie.Producer = movieVm.Producer;
            movie.Rating = movieVm.Rating;
            movie.TrailerURI = movieVm.TrailerURI;
            movie.ReleaseDate = movieVm.ReleaseDate;
        }

        public static void UpdateCustomer(this Customer customer, CustomerViewModel customerVm)
        {
            customer.FirstName = customerVm.FirstName;
            customer.LastName = customerVm.LastName;
            customer.IdentityCard = customerVm.IdentityCard;
            customer.Mobile = customerVm.Mobile;
            customer.DateOfBirth = customerVm.DateOfBirth;
            customer.Email = customerVm.Email;
            customer.UniqueKey = (customerVm.UniqueKey == null || customerVm.UniqueKey == Guid.Empty)
                ? Guid.NewGuid() : customerVm.UniqueKey;
            customer.RegistrationDate = (customer.RegistrationDate == DateTime.MinValue ? DateTime.Now : customerVm.RegistrationDate);
        }
    }
}

namespace HomeCinema.Web.Infrastructure.Core
{
    /// <summary>MimeMultipart: an action filter; a body that is not multipart gets 415 without content.</summary>
    public class MimeMultipartAttribute : Attribute, IActionFilter
    {
        public void OnActionExecuting(ActionExecutingContext context)
        {
            var ct = context.HttpContext.Request.ContentType;
            if (ct == null || !ct.StartsWith("multipart/", StringComparison.OrdinalIgnoreCase))
                throw new HttpResponseException(new ApiResponse { StatusCode = (int)HttpStatusCode.UnsupportedMediaType });
        }

        public void OnActionExecuted(ActionExecutedContext context) { }
    }
}
