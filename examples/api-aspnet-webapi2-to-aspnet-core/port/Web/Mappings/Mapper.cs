// HomeCinema.Web/Mappings (AutoMapper 3 profile DomainToViewModelMappingProfile, the only profile
// AutoMapperConfiguration adds), written out by hand. AutoMapper semantics kept:
// - members with the same name are copied; a DateTime? source to a DateTime destination gives default(DateTime) for null;
// - a MapFrom expression that dereferences null (m.Genre.Name when Genre is null) yields the destination's default
//   (AutoMapper 3 catches the NullReferenceException of a MapFrom);
// - Map of a null source object gives null; a collection maps element by element.

using System.Collections.Generic;
using System.Linq;
using HomeCinema.Entities;
using HomeCinema.Web.Models;

namespace HomeCinema.Web.Mappings
{
    public static class Mapper
    {
        public static MovieViewModel Map(Movie m)
        {
            if (m == null) return null;
            var genre = m.Genre;
            return new MovieViewModel
            {
                ID = m.ID,
                Title = m.Title,
                Description = m.Description,
                Image = string.IsNullOrEmpty(m.Image) == true ? "unknown.jpg" : m.Image,
                Genre = genre != null ? genre.Name : null,
                GenreId = genre != null ? genre.ID : 0,
                Director = m.Director,
                Writer = m.Writer,
                Producer = m.Producer,
                ReleaseDate = m.ReleaseDate,
                Rating = m.Rating,
                TrailerURI = m.TrailerURI,
                IsAvailable = m.Stocks.Any(s => s.IsAvailable),
                NumberOfStocks = m.Stocks.Count,
            };
        }

        public static GenreViewModel Map(Genre g)
        {
            if (g == null) return null;
            return new GenreViewModel { ID = g.ID, Name = g.Name, NumberOfMovies = g.Movies.Count() };
        }

        public static CustomerViewModel Map(Customer c)
        {
            if (c == null) return null;
            return new CustomerViewModel
            {
                ID = c.ID,
                FirstName = c.FirstName,
                LastName = c.LastName,
                Email = c.Email,
                IdentityCard = c.IdentityCard,
                UniqueKey = c.UniqueKey,
                DateOfBirth = c.DateOfBirth,
                Mobile = c.Mobile,
                RegistrationDate = c.RegistrationDate,
            };
        }

        public static StockViewModel Map(Stock s)
        {
            if (s == null) return null;
            return new StockViewModel { ID = s.ID, UniqueKey = s.UniqueKey, IsAvailable = s.IsAvailable };
        }

        public static RentalViewModel Map(Rental r)
        {
            if (r == null) return null;
            return new RentalViewModel
            {
                ID = r.ID,
                CustomerId = r.CustomerId,
                StockId = r.StockId,
                RentalDate = r.RentalDate,
                ReturnedDate = r.ReturnedDate ?? default,
                Status = r.Status,
            };
        }

        public static List<MovieViewModel> Map(IEnumerable<Movie> source) => source == null ? new List<MovieViewModel>() : source.Select(x => Map(x)).ToList();
        public static List<GenreViewModel> Map(IEnumerable<Genre> source) => source == null ? new List<GenreViewModel>() : source.Select(x => Map(x)).ToList();
        public static List<CustomerViewModel> Map(IEnumerable<Customer> source) => source == null ? new List<CustomerViewModel>() : source.Select(x => Map(x)).ToList();
        public static List<StockViewModel> Map(IEnumerable<Stock> source) => source == null ? new List<StockViewModel>() : source.Select(x => Map(x)).ToList();
    }
}
