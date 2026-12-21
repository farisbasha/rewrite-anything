// HomeCinema.Data: Infrastructure (DbFactory, UnitOfWork), Repositories (EntityBaseRepository) and Extensions.
// One context per request, shared by every repository and the unit of work (Autofac InstancePerRequest in the
// original's AutofacWebapiConfig; the auth handler resolves the membership service from the same request scope).

using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using HomeCinema.Entities;
using Microsoft.EntityFrameworkCore;

namespace HomeCinema.Data.Infrastructure
{
    public interface IDbFactory
    {
        HomeCinemaContext Init();
    }

    public class DbFactory : IDbFactory
    {
        private readonly HomeCinemaContext _dbContext;
        public DbFactory(HomeCinemaContext dbContext) { _dbContext = dbContext; }
        public HomeCinemaContext Init() => _dbContext;
    }

    public interface IUnitOfWork
    {
        void Commit();
    }

    public class UnitOfWork : IUnitOfWork
    {
        private readonly IDbFactory dbFactory;
        private HomeCinemaContext dbContext;

        public UnitOfWork(IDbFactory dbFactory) { this.dbFactory = dbFactory; }

        public HomeCinemaContext DbContext => dbContext ?? (dbContext = dbFactory.Init());

        public void Commit() => DbContext.Commit();
    }
}

namespace HomeCinema.Data.Repositories
{
    using HomeCinema.Data.Infrastructure;

    public interface IEntityBaseRepository<T> where T : class, IEntityBase, new()
    {
        IQueryable<T> AllIncluding(params Expression<Func<T, object>>[] includeProperties);
        IQueryable<T> All { get; }
        IQueryable<T> GetAll();
        T GetSingle(int id);
        IQueryable<T> FindBy(Expression<Func<T, bool>> predicate);
        void Add(T entity);
        void Delete(T entity);
        void Edit(T entity);
    }

    public class EntityBaseRepository<T> : IEntityBaseRepository<T> where T : class, IEntityBase, new()
    {
        private HomeCinemaContext dataContext;
        protected IDbFactory DbFactory { get; private set; }
        protected HomeCinemaContext DbContext => dataContext ?? (dataContext = DbFactory.Init());

        public EntityBaseRepository(IDbFactory dbFactory) { DbFactory = dbFactory; }

        public virtual IQueryable<T> GetAll() => DbContext.Set<T>();
        public virtual IQueryable<T> All => GetAll();

        public virtual IQueryable<T> AllIncluding(params Expression<Func<T, object>>[] includeProperties)
        {
            IQueryable<T> query = DbContext.Set<T>();
            foreach (var includeProperty in includeProperties)
                query = query.Include(includeProperty);
            return query;
        }

        public T GetSingle(int id) => GetAll().FirstOrDefault(x => x.ID == id);

        public virtual IQueryable<T> FindBy(Expression<Func<T, bool>> predicate) => DbContext.Set<T>().Where(predicate);

        public virtual void Add(T entity)
        {
            DbContext.Set<T>().Add(entity);
        }

        public virtual void Edit(T entity)
        {
            DbContext.Entry(entity).State = EntityState.Modified;
        }

        public virtual void Delete(T entity)
        {
            DbContext.Entry(entity).State = EntityState.Deleted;
        }
    }
}

namespace HomeCinema.Data.Extensions
{
    using HomeCinema.Data.Repositories;

    public static class CustomerExtensions
    {
        public static bool UserExists(this IEntityBaseRepository<Customer> customersRepository, string email, string identityCard)
        {
            bool _userExists = false;
            _userExists = customersRepository.GetAll()
                .Any(c => c.Email.ToLower() == email ||
                c.IdentityCard.ToLower() == identityCard);
            return _userExists;
        }

        public static string GetCustomerFullName(this IEntityBaseRepository<Customer> customersRepository, int customerId)
        {
            string _customerName = string.Empty;
            var _customer = customersRepository.GetSingle(customerId);
            _customerName = _customer.FirstName + " " + _customer.LastName;
            return _customerName;
        }
    }

    public static class StockExtensions
    {
        public static IEnumerable<Stock> GetAvailableItems(this IEntityBaseRepository<Stock> stocksRepository, int movieId)
        {
            IEnumerable<Stock> _availableItems;
            _availableItems = stocksRepository.GetAll().Where(s => s.MovieId == movieId && s.IsAvailable);
            return _availableItems;
        }
    }

    public static class UserExtensions
    {
        public static User GetSingleByUsername(this IEntityBaseRepository<User> userRepository, string username)
        {
            return userRepository.GetAll().FirstOrDefault(x => x.Username == username);
        }
    }
}
