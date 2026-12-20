// HomeCinema.Web/Controllers/RentalsController.cs and RentalsExtendedController.cs.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using HomeCinema.Data.Extensions;
using HomeCinema.Data.Infrastructure;
using HomeCinema.Data.Repositories;
using HomeCinema.Entities;
using HomeCinema.Web.Infrastructure.Core;
using HomeCinema.Web.Mappings;
using HomeCinema.Web.Models;
using HomeCinema.WebApi;
using Microsoft.AspNetCore.Mvc;

namespace HomeCinema.Web.Controllers
{
    /// <summary>The private methods both rentals controllers carry (the same code in each original file).</summary>
    static class RentalHistory
    {
        public static List<RentalHistoryViewModel> GetMovieRentalHistory(IEntityBaseRepository<Movie> moviesRepository,
            IEntityBaseRepository<Customer> customersRepository, int movieId)
        {
            List<RentalHistoryViewModel> _rentalHistory = new List<RentalHistoryViewModel>();
            List<Rental> rentals = new List<Rental>();

            var movie = moviesRepository.GetSingle(movieId);

            foreach (var stock in movie.Stocks)
            {
                rentals.AddRange(stock.Rentals);
            }

            foreach (var rental in rentals)
            {
                RentalHistoryViewModel _historyItem = new RentalHistoryViewModel()
                {
                    ID = rental.ID,
                    StockId = rental.StockId,
                    RentalDate = rental.RentalDate,
                    ReturnedDate = rental.ReturnedDate.HasValue ? rental.ReturnedDate : null,
                    Status = rental.Status,
                    Customer = customersRepository.GetCustomerFullName(rental.CustomerId)
                };

                _rentalHistory.Add(_historyItem);
            }

            _rentalHistory.Sort((r1, r2) => r2.RentalDate.CompareTo(r1.RentalDate));

            return _rentalHistory;
        }

        public static List<RentalHistoryPerDate> GetMovieRentalHistoryPerDates(IEntityBaseRepository<Movie> moviesRepository,
            IEntityBaseRepository<Customer> customersRepository, int movieId)
        {
            List<RentalHistoryPerDate> listHistory = new List<RentalHistoryPerDate>();
            List<RentalHistoryViewModel> _rentalHistory = GetMovieRentalHistory(moviesRepository, customersRepository, movieId);
            if (_rentalHistory.Count > 0)
            {
                List<DateTime> _distinctDates = new List<DateTime>();
                _distinctDates = _rentalHistory.Select(h => h.RentalDate.Date).Distinct().ToList();

                foreach (var distinctDate in _distinctDates)
                {
                    var totalDateRentals = _rentalHistory.Count(r => r.RentalDate.Date == distinctDate);
                    RentalHistoryPerDate _movieRentalHistoryPerDate = new RentalHistoryPerDate()
                    {
                        Date = distinctDate,
                        TotalRentals = totalDateRentals
                    };

                    listHistory.Add(_movieRentalHistoryPerDate);
                }

                listHistory.Sort((r1, r2) => r1.Date.CompareTo(r2.Date));
            }

            return listHistory;
        }

        public static List<TotalRentalHistoryViewModel> TotalRentalHistory(IEntityBaseRepository<Movie> moviesRepository,
            IEntityBaseRepository<Customer> customersRepository)
        {
            List<TotalRentalHistoryViewModel> _totalMoviesRentalHistory = new List<TotalRentalHistoryViewModel>();

            // EF6 streamed this query while the loop ran more queries (MARS); EF Core reads it first, same rows, same order
            var movies = moviesRepository.GetAll().ToList();

            foreach (var movie in movies)
            {
                TotalRentalHistoryViewModel _totalRentalHistory = new TotalRentalHistoryViewModel()
                {
                    ID = movie.ID,
                    Title = movie.Title,
                    Image = movie.Image,
                    Rentals = GetMovieRentalHistoryPerDates(moviesRepository, customersRepository, movie.ID)
                };

                if (_totalRentalHistory.TotalRentals > 0)
                    _totalMoviesRentalHistory.Add(_totalRentalHistory);
            }

            return _totalMoviesRentalHistory;
        }
    }

    [Authorize(Roles = "Admin")]
    [RoutePrefix("api/rentals")]
    public class RentalsController : ApiControllerBase
    {
        private readonly IEntityBaseRepository<Rental> _rentalsRepository;
        private readonly IEntityBaseRepository<Customer> _customersRepository;
        private readonly IEntityBaseRepository<Stock> _stocksRepository;
        private readonly IEntityBaseRepository<Movie> _moviesRepository;

        public RentalsController(IEntityBaseRepository<Rental> rentalsRepository,
            IEntityBaseRepository<Customer> customersRepository, IEntityBaseRepository<Movie> moviesRepository,
            IEntityBaseRepository<Stock> stocksRepository,
            IEntityBaseRepository<Error> _errorsRepository, IUnitOfWork _unitOfWork)
            : base(_errorsRepository, _unitOfWork)
        {
            _rentalsRepository = rentalsRepository;
            _moviesRepository = moviesRepository;
            _customersRepository = customersRepository;
            _stocksRepository = stocksRepository;
        }

        [HttpPost]
        [Route("rent/{customerId:int}/{stockId:int}")]
        public ApiResponse Rent(ApiRequest request, int customerId, int stockId)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                var customer = _customersRepository.GetSingle(customerId);
                var stock = _stocksRepository.GetSingle(stockId);

                if (customer == null || stock == null)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid Customer or Stock");
                }
                else
                {
                    if (stock.IsAvailable)
                    {
                        Rental _rental = new Rental()
                        {
                            CustomerId = customerId,
                            StockId = stockId,
                            RentalDate = DateTime.Now,
                            Status = "Borrowed"
                        };

                        _rentalsRepository.Add(_rental);

                        stock.IsAvailable = false;

                        _unitOfWork.Commit();

                        RentalViewModel rentalVm = Mapper.Map(_rental);

                        response = request.CreateResponse<RentalViewModel>(HttpStatusCode.Created, rentalVm);
                    }
                    else
                        response = request.CreateErrorResponse(HttpStatusCode.BadRequest, "Selected stock is not available anymore");
                }

                return response;
            });
        }

        [HttpPost]
        [Route("return/{rentalId:int}")]
        public ApiResponse Return(ApiRequest request, int rentalId)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                var rental = _rentalsRepository.GetSingle(rentalId);

                if (rental == null)
                    response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid rental");
                else
                {
                    rental.Status = "Returned";
                    rental.Stock.IsAvailable = true;
                    rental.ReturnedDate = DateTime.Now;

                    _unitOfWork.Commit();

                    response = request.CreateResponse(HttpStatusCode.OK);
                }

                return response;
            });
        }

        [HttpGet]
        [Route("{id:int}/rentalhistory")]
        public ApiResponse RentalHistory(ApiRequest request, int id)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                List<RentalHistoryViewModel> _rentalHistory = Controllers.RentalHistory.GetMovieRentalHistory(_moviesRepository, _customersRepository, id);

                response = request.CreateResponse<List<RentalHistoryViewModel>>(HttpStatusCode.OK, _rentalHistory);

                return response;
            });
        }

        [HttpGet]
        [Route("rentalhistory")]
        public ApiResponse TotalRentalHistory(ApiRequest request)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                List<TotalRentalHistoryViewModel> _totalMoviesRentalHistory = Controllers.RentalHistory.TotalRentalHistory(_moviesRepository, _customersRepository);

                response = request.CreateResponse<List<TotalRentalHistoryViewModel>>(HttpStatusCode.OK, _totalMoviesRentalHistory);

                return response;
            });
        }
    }

    [Authorize(Roles = "Admin")]
    [RoutePrefix("api/rentalsextended")]
    public class RentalsExtendedController : ApiControllerBaseExtended
    {
        public RentalsExtendedController(IDataRepositoryFactory dataRepositoryFactory, IUnitOfWork unitOfWork)
            : base(dataRepositoryFactory, unitOfWork) { }

        [HttpPost]
        [Route("rent/{customerId:int}/{stockId:int}")]
        public ApiResponse Rent(ApiRequest request, int customerId, int stockId)
        {
            _requiredRepositories = new List<Type>() { typeof(Customer), typeof(Stock), typeof(Rental) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                var customer = _customersRepository.GetSingle(customerId);
                var stock = _stocksRepository.GetSingle(stockId);

                if (customer == null || stock == null)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid Customer or Stock");
                }
                else
                {
                    if (stock.IsAvailable)
                    {
                        Rental _rental = new Rental()
                        {
                            CustomerId = customerId,
                            StockId = stockId,
                            RentalDate = DateTime.Now,
                            Status = "Borrowed"
                        };

                        _rentalsRepository.Add(_rental);

                        stock.IsAvailable = false;

                        _unitOfWork.Commit();

                        RentalViewModel rentalVm = Mapper.Map(_rental);

                        response = request.CreateResponse<RentalViewModel>(HttpStatusCode.Created, rentalVm);
                    }
                    else
                        response = request.CreateErrorResponse(HttpStatusCode.BadRequest, "Selected stock is not available anymore");
                }

                return response;
            });
        }

        [HttpPost]
        [Route("return/{rentalId:int}")]
        public ApiResponse Return(ApiRequest request, int rentalId)
        {
            _requiredRepositories = new List<Type>() { typeof(Rental) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                var rental = _rentalsRepository.GetSingle(rentalId);

                if (rental == null)
                    response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid rental");
                else
                {
                    rental.Status = "Returned";
                    rental.Stock.IsAvailable = true;
                    rental.ReturnedDate = DateTime.Now;

                    _unitOfWork.Commit();

                    response = request.CreateResponse(HttpStatusCode.OK);
                }

                return response;
            });
        }

        [HttpGet]
        [Route("{id:int}/rentalhistory")]
        public ApiResponse RentalHistory(ApiRequest request, int id)
        {
            _requiredRepositories = new List<Type>() { typeof(Customer), typeof(Stock), typeof(Rental), typeof(Customer), typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                List<RentalHistoryViewModel> _rentalHistory = Controllers.RentalHistory.GetMovieRentalHistory(_moviesRepository, _customersRepository, id);

                response = request.CreateResponse<List<RentalHistoryViewModel>>(HttpStatusCode.OK, _rentalHistory);

                return response;
            });
        }

        [HttpGet]
        [Route("rentalhistory")]
        public ApiResponse TotalRentalHistory(ApiRequest request)
        {
            _requiredRepositories = new List<Type>() { typeof(Customer), typeof(Stock), typeof(Rental), typeof(Customer), typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                List<TotalRentalHistoryViewModel> _totalMoviesRentalHistory = Controllers.RentalHistory.TotalRentalHistory(_moviesRepository, _customersRepository);

                response = request.CreateResponse<List<TotalRentalHistoryViewModel>>(HttpStatusCode.OK, _totalMoviesRentalHistory);

                return response;
            });
        }
    }
}
