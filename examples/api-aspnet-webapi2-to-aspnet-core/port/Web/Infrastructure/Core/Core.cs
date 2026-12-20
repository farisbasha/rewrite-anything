// HomeCinema.Web/Infrastructure/Core: ApiControllerBase, ApiControllerBaseExtended, DataRepositoryFactory,
// PaginationSet, FileUploadResult. The namespace stays HomeCinema.Web.Infrastructure.Core: the XML formatter names
// PaginationSet<T> after it ("PaginationSetOf...").

using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using HomeCinema.Data;
using HomeCinema.Data.Infrastructure;
using HomeCinema.Data.Repositories;
using HomeCinema.Entities;
using HomeCinema.WebApi;
using Microsoft.Extensions.DependencyInjection;

namespace HomeCinema.Web.Infrastructure.Core
{
    public class ApiControllerBase : ApiController
    {
        protected readonly IEntityBaseRepository<Error> _errorsRepository;
        protected readonly IUnitOfWork _unitOfWork;

        public ApiControllerBase(IEntityBaseRepository<Error> errorsRepository, IUnitOfWork unitOfWork)
        {
            _errorsRepository = errorsRepository;
            _unitOfWork = unitOfWork;
        }

        protected ApiResponse CreateHttpResponse(ApiRequest request, Func<ApiResponse> function)
        {
            ApiResponse response = null;

            try
            {
                response = function.Invoke();
            }
            catch (DbUpdateException ex)
            {
                LogError(ex);
                response = request.CreateResponse(HttpStatusCode.BadRequest, ex.InnerException.Message);
            }
            catch (Exception ex)
            {
                LogError(ex);
                response = request.CreateResponse(HttpStatusCode.InternalServerError, MonoHost.ExceptionMessage(ex));
            }

            return response;
        }

        private void LogError(Exception ex)
        {
            try
            {
                Error _error = new Error()
                {
                    Message = MonoHost.ExceptionMessage(ex),
                    StackTrace = ex.StackTrace,
                    DateCreated = DateTime.Now
                };

                _errorsRepository.Add(_error);
                _unitOfWork.Commit();
            }
            catch { }
        }
    }

    public class ApiControllerBaseExtended : ApiController
    {
        protected List<Type> _requiredRepositories;

        protected readonly IDataRepositoryFactory _dataRepositoryFactory;
        protected IEntityBaseRepository<Error> _errorsRepository;
        protected IEntityBaseRepository<Movie> _moviesRepository;
        protected IEntityBaseRepository<Rental> _rentalsRepository;
        protected IEntityBaseRepository<Stock> _stocksRepository;
        protected IEntityBaseRepository<Customer> _customersRepository;
        protected IUnitOfWork _unitOfWork;

        private ApiRequest RequestMessage;

        public ApiControllerBaseExtended(IDataRepositoryFactory dataRepositoryFactory, IUnitOfWork unitOfWork)
        {
            _dataRepositoryFactory = dataRepositoryFactory;
            _unitOfWork = unitOfWork;
        }

        protected ApiResponse CreateHttpResponse(ApiRequest request, List<Type> repos, Func<ApiResponse> function)
        {
            ApiResponse response = null;

            try
            {
                RequestMessage = request;
                InitRepositories(repos);
                response = function.Invoke();
            }
            catch (DbUpdateException ex)
            {
                LogError(ex);
                response = request.CreateResponse(HttpStatusCode.BadRequest, ex.InnerException.Message);
            }
            catch (Exception ex)
            {
                LogError(ex);
                response = request.CreateResponse(HttpStatusCode.InternalServerError, MonoHost.ExceptionMessage(ex));
            }

            return response;
        }

        private void InitRepositories(List<Type> entities)
        {
            _errorsRepository = _dataRepositoryFactory.GetDataRepository<Error>(RequestMessage);

            if (entities.Any(e => e.FullName == typeof(Movie).FullName))
                _moviesRepository = _dataRepositoryFactory.GetDataRepository<Movie>(RequestMessage);

            if (entities.Any(e => e.FullName == typeof(Rental).FullName))
                _rentalsRepository = _dataRepositoryFactory.GetDataRepository<Rental>(RequestMessage);

            if (entities.Any(e => e.FullName == typeof(Customer).FullName))
                _customersRepository = _dataRepositoryFactory.GetDataRepository<Customer>(RequestMessage);

            if (entities.Any(e => e.FullName == typeof(Stock).FullName))
                _stocksRepository = _dataRepositoryFactory.GetDataRepository<Stock>(RequestMessage);

            if (entities.Any(e => e.FullName == typeof(User).FullName))
                _stocksRepository = _dataRepositoryFactory.GetDataRepository<Stock>(RequestMessage);
        }

        private void LogError(Exception ex)
        {
            try
            {
                Error _error = new Error()
                {
                    Message = MonoHost.ExceptionMessage(ex),
                    StackTrace = ex.StackTrace,
                    DateCreated = DateTime.Now
                };

                _errorsRepository.Add(_error);
                _unitOfWork.Commit();
            }
            catch { }
        }
    }

    public interface IDataRepositoryFactory
    {
        IEntityBaseRepository<T> GetDataRepository<T>(ApiRequest request) where T : class, IEntityBase, new();
    }

    /// <summary>request.GetDataRepository&lt;T&gt;(): the repository from the request's dependency scope.</summary>
    public class DataRepositoryFactory : IDataRepositoryFactory
    {
        public IEntityBaseRepository<T> GetDataRepository<T>(ApiRequest request) where T : class, IEntityBase, new()
        {
            return request.HttpContext.RequestServices.GetService<IEntityBaseRepository<T>>();
        }
    }

    public class PaginationSet<T>
    {
        public int Page { get; set; }

        public int Count
        {
            get { return (null != this.Items) ? this.Items.Count() : 0; }
        }

        public int TotalPages { get; set; }
        public int TotalCount { get; set; }

        public IEnumerable<T> Items { get; set; }
    }

    public class FileUploadResult
    {
        public string LocalFilePath { get; set; }
        public string FileName { get; set; }
        public long FileLength { get; set; }
    }
}
