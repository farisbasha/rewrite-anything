// HomeCinema.Entities (original: HomeCinema.Entities/*.cs). Navigation properties are lazy, as EF6 made them
// (virtual navigations + proxies): here through EF Core's ILazyLoader, which EF Core injects only into the entities it
// materialises. An entity the code creates with `new` gets no loader and never loads lazily, which is what an EF6
// entity created with `new` (not a proxy) does. The loader is kept in a field of type object: EF Core injects an
// ILazyLoader member it finds on the entity type into every entity it starts tracking (Add/Attach), so an added Movie
// loaded its Genre (seen in run 50688061715: "Genre":"Sci-fi" where EF6 answers null), which EF6's non-proxy entity never does.

using System;
using System.Collections.Generic;
using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace HomeCinema.Entities
{
    static class Lazy
    {
        /// <summary>Loads the navigation on first use when EF Core injected a loader (a materialised entity).</summary>
        public static T Load<T>(object loader, object entity, ref T navigationField, [CallerMemberName] string navigationName = null) where T : class
        {
            (loader as ILazyLoader)?.Load(entity, navigationName);
            return navigationField;
        }
    }

    public interface IEntityBase
    {
        int ID { get; set; }
    }

    public class Customer : IEntityBase
    {
        public int ID { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public string Email { get; set; }
        public string IdentityCard { get; set; }
        public Guid UniqueKey { get; set; }
        public DateTime DateOfBirth { get; set; }
        public string Mobile { get; set; }
        public DateTime RegistrationDate { get; set; }
    }

    public class Error : IEntityBase
    {
        public int ID { get; set; }
        public string Message { get; set; }
        public string StackTrace { get; set; }
        public DateTime DateCreated { get; set; }
    }

    public class Genre : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private ICollection<Movie> _movies;

        public Genre()
        {
            Movies = new List<Movie>();
        }

        private Genre(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public string Name { get; set; }
        public virtual ICollection<Movie> Movies
        {
            get => Lazy.Load(_loader, this, ref _movies);
            set => _movies = value;
        }
    }

    public class Movie : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private Genre _genre;
        private ICollection<Stock> _stocks;

        public Movie()
        {
            Stocks = new List<Stock>();
        }

        private Movie(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public string Title { get; set; }
        public string Description { get; set; }
        public string Image { get; set; }
        public int GenreId { get; set; }
        public virtual Genre Genre
        {
            get => Lazy.Load(_loader, this, ref _genre);
            set => _genre = value;
        }
        public string Director { get; set; }
        public string Writer { get; set; }
        public string Producer { get; set; }
        public DateTime ReleaseDate { get; set; }
        public byte Rating { get; set; }
        public string TrailerURI { get; set; }
        public virtual ICollection<Stock> Stocks
        {
            get => Lazy.Load(_loader, this, ref _stocks);
            set => _stocks = value;
        }
    }

    public class Rental : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private Stock _stock;

        public Rental() { }

        private Rental(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public int CustomerId { get; set; }
        public int StockId { get; set; }
        public virtual Stock Stock
        {
            get => Lazy.Load(_loader, this, ref _stock);
            set => _stock = value;
        }
        public DateTime RentalDate { get; set; }
        public Nullable<DateTime> ReturnedDate { get; set; }
        public string Status { get; set; }
    }

    public class Role : IEntityBase
    {
        public int ID { get; set; }
        public string Name { get; set; }
    }

    public class Stock : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private Movie _movie;
        private ICollection<Rental> _rentals;

        public Stock()
        {
            Rentals = new List<Rental>();
        }

        private Stock(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public int MovieId { get; set; }
        public virtual Movie Movie
        {
            get => Lazy.Load(_loader, this, ref _movie);
            set => _movie = value;
        }
        public Guid UniqueKey { get; set; }
        public bool IsAvailable { get; set; }
        public virtual ICollection<Rental> Rentals
        {
            get => Lazy.Load(_loader, this, ref _rentals);
            set => _rentals = value;
        }
    }

    public class User : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private ICollection<UserRole> _userRoles;

        public User()
        {
            UserRoles = new List<UserRole>();
        }

        private User(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public string Username { get; set; }
        public string Email { get; set; }
        public string HashedPassword { get; set; }
        public string Salt { get; set; }
        public bool IsLocked { get; set; }
        public DateTime DateCreated { get; set; }
        public virtual ICollection<UserRole> UserRoles
        {
            get => Lazy.Load(_loader, this, ref _userRoles);
            set => _userRoles = value;
        }
    }

    public class UserRole : IEntityBase
    {
        private readonly object _loader; // an ILazyLoader, set only by the constructor EF Core materialises with
        private Role _role;

        public UserRole() { }

        private UserRole(ILazyLoader lazyLoader) : this()
        {
            _loader = lazyLoader;
        }

        public int ID { get; set; }
        public int UserId { get; set; }
        public int RoleId { get; set; }
        public virtual Role Role
        {
            get => Lazy.Load(_loader, this, ref _role);
            set => _role = value;
        }
    }
}
