// HomeCinema.Web/Controllers/MoviesController.cs and MoviesExtendedController.cs.

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Threading.Tasks;
using HomeCinema.Data;
using HomeCinema.Data.Infrastructure;
using HomeCinema.Data.Repositories;
using HomeCinema.Entities;
using HomeCinema.Web.Infrastructure.Core;
using HomeCinema.Web.Infrastructure.Extensions;
using HomeCinema.Web.Mappings;
using HomeCinema.Web.Models;
using HomeCinema.WebApi;
using Microsoft.AspNetCore.Mvc;

namespace HomeCinema.Web.Controllers
{
    [Authorize(Roles = "Admin")]
    [RoutePrefix("api/movies")]
    public class MoviesController : ApiControllerBase
    {
        private readonly IEntityBaseRepository<Movie> _moviesRepository;

        public MoviesController(IEntityBaseRepository<Movie> moviesRepository,
            IEntityBaseRepository<Error> _errorsRepository, IUnitOfWork _unitOfWork)
            : base(_errorsRepository, _unitOfWork)
        {
            _moviesRepository = moviesRepository;
        }

        [AllowAnonymous]
        [Route("latest")]
        public ApiResponse Get(ApiRequest request)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;
                var movies = _moviesRepository.GetAll().OrderByDescending(m => m.ReleaseDate).Take(Microsoft.EntityFrameworkCore.EF.Constant(6)).ToList(); // EF6 writes a constant Take as the literal TOP (6); EF Core would send TOP(@p), and SQL Server may order the tied ReleaseDates differently

                IEnumerable<MovieViewModel> moviesVM = Mapper.Map(movies);

                response = request.CreateResponse<IEnumerable<MovieViewModel>>(HttpStatusCode.OK, moviesVM);

                return response;
            });
        }

        [Route("details/{id:int}")]
        public ApiResponse Get(ApiRequest request, int id)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;
                var movie = _moviesRepository.GetSingle(id);

                MovieViewModel movieVM = Mapper.Map(movie);

                response = request.CreateResponse<MovieViewModel>(HttpStatusCode.OK, movieVM);

                return response;
            });
        }

        [AllowAnonymous]
        [Route("{page:int=0}/{pageSize=3}/{filter?}")]
        public ApiResponse Get(ApiRequest request, int? page, int? pageSize, string filter = null)
        {
            int currentPage = page.Value;
            int currentPageSize = pageSize.Value;

            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;
                List<Movie> movies = null;
                int totalMovies = new int();

                if (!string.IsNullOrEmpty(filter))
                {
                    movies = _moviesRepository
                        .FindBy(m => m.Title.ToLower()
                        .Contains(filter.ToLower().Trim()))
                        .OrderBy(m => m.ID)
                        .SkipTake(currentPage * currentPageSize, currentPageSize) // .Skip(..).Take(..) on EF6 (Ef6Compat)
                        .ToList();

                    totalMovies = _moviesRepository
                        .FindBy(m => m.Title.ToLower()
                        .Contains(filter.ToLower().Trim()))
                        .Count();
                }
                else
                {
                    movies = _moviesRepository
                        .GetAll()
                        .OrderBy(m => m.ID)
                        .SkipTake(currentPage * currentPageSize, currentPageSize)
                        .ToList();

                    totalMovies = _moviesRepository.GetAll().Count();
                }

                IEnumerable<MovieViewModel> moviesVM = Mapper.Map(movies);

                PaginationSet<MovieViewModel> pagedSet = new PaginationSet<MovieViewModel>()
                {
                    Page = currentPage,
                    TotalCount = totalMovies,
                    TotalPages = (int)Math.Ceiling((decimal)totalMovies / currentPageSize),
                    Items = moviesVM
                };

                response = request.CreateResponse<PaginationSet<MovieViewModel>>(HttpStatusCode.OK, pagedSet);

                return response;
            });
        }

        [HttpPost]
        [Route("add")]
        public ApiResponse Add(ApiRequest request, MovieViewModel movie)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                if (!ModelState.IsValid)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.BadRequest, ModelState);
                }
                else
                {
                    Movie newMovie = new Movie();
                    newMovie.UpdateMovie(movie);

                    for (int i = 0; i < movie.NumberOfStocks; i++)
                    {
                        Stock stock = new Stock()
                        {
                            IsAvailable = true,
                            Movie = newMovie,
                            UniqueKey = Guid.NewGuid()
                        };
                        newMovie.Stocks.Add(stock);
                    }

                    _moviesRepository.Add(newMovie);

                    _unitOfWork.Commit();

                    // Update view model
                    movie = Mapper.Map(newMovie);
                    response = request.CreateResponse<MovieViewModel>(HttpStatusCode.Created, movie);
                }

                return response;
            });
        }

        [HttpPost]
        [Route("update")]
        public ApiResponse Update(ApiRequest request, MovieViewModel movie)
        {
            return CreateHttpResponse(request, () =>
            {
                ApiResponse response = null;

                if (!ModelState.IsValid)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.BadRequest, ModelState);
                }
                else
                {
                    var movieDb = _moviesRepository.GetSingle(movie.ID);
                    if (movieDb == null)
                        response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid movie.");
                    else
                    {
                        movieDb.UpdateMovie(movie);
                        movie.Image = movieDb.Image;
                        _moviesRepository.Edit(movieDb);

                        _unitOfWork.Commit();
                        response = request.CreateResponse<MovieViewModel>(HttpStatusCode.OK, movie);
                    }
                }

                return response;
            });
        }

        [MimeMultipart]
        [Route("images/upload")]
        [RequiresQuery("movieId")]
        public async Task<ApiResponse> PostAsync(ApiRequest request, int movieId)
        {
            ApiResponse response = null;

            var movieOld = _moviesRepository.GetSingle(movieId);
            if (movieOld == null)
                response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid movie.");
            else
            {
                FileUploadResult fileUploadResult = await MovieImages.SaveAsync(request);

                // update database
                movieOld.Image = fileUploadResult.FileName;
                _moviesRepository.Edit(movieOld);
                _unitOfWork.Commit();

                response = request.CreateResponse(HttpStatusCode.OK, fileUploadResult);
            }

            return response;
        }
    }

    /// <summary>UploadMultipartFormProvider: each file part saved under ~/Content/images/movies with the client's file name.</summary>
    public static class MovieImages
    {
        public static async Task<FileUploadResult> SaveAsync(ApiRequest request)
        {
            var uploadPath = Path.Combine(AppContext.BaseDirectory, "Content", "images", "movies");
            Directory.CreateDirectory(uploadPath);
            var form = await request.HttpContext.Request.ReadFormAsync();
            string _localFileName = null;
            foreach (var file in form.Files)
            {
                var name = Path.Combine(uploadPath, Path.GetFileName(file.FileName.TrimEnd('"').TrimStart('"')));
                using (var fs = File.Create(name)) await file.CopyToAsync(fs);
                if (_localFileName == null) _localFileName = name;
            }
            return new FileUploadResult
            {
                LocalFilePath = _localFileName,
                FileName = Path.GetFileName(_localFileName),
                FileLength = new FileInfo(_localFileName).Length
            };
        }
    }

    [Authorize(Roles = "Admin")]
    [RoutePrefix("api/moviesextended")]
    public class MoviesExtendedController : ApiControllerBaseExtended
    {
        public MoviesExtendedController(IDataRepositoryFactory dataRepositoryFactory, IUnitOfWork unitOfWork)
            : base(dataRepositoryFactory, unitOfWork) { }

        [AllowAnonymous]
        [Route("latest")]
        public ApiResponse Get(ApiRequest request)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;
                var movies = _moviesRepository.GetAll().OrderByDescending(m => m.ReleaseDate).Take(Microsoft.EntityFrameworkCore.EF.Constant(6)).ToList(); // EF6 writes a constant Take as the literal TOP (6); EF Core would send TOP(@p), and SQL Server may order the tied ReleaseDates differently

                IEnumerable<MovieViewModel> moviesVM = Mapper.Map(movies);

                response = request.CreateResponse<IEnumerable<MovieViewModel>>(HttpStatusCode.OK, moviesVM);

                return response;
            });
        }

        [Route("details/{id:int}")]
        public ApiResponse Get(ApiRequest request, int id)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;
                var movie = _moviesRepository.GetSingle(id);

                MovieViewModel movieVM = Mapper.Map(movie);

                response = request.CreateResponse<MovieViewModel>(HttpStatusCode.OK, movieVM);

                return response;
            });
        }

        [AllowAnonymous]
        [Route("{page:int=0}/{pageSize=3}/{filter?}")]
        public ApiResponse Get(ApiRequest request, int? page, int? pageSize, string filter = null)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie) };
            int currentPage = page.Value;
            int currentPageSize = pageSize.Value;

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;
                List<Movie> movies = null;
                int totalMovies = new int();

                if (!string.IsNullOrEmpty(filter))
                {
                    movies = _moviesRepository.GetAll()
                        .OrderBy(m => m.ID)
                        .Where(m => m.Title.ToLower()
                        .Contains(filter.ToLower().Trim()))
                        .ToList();
                }
                else
                {
                    movies = _moviesRepository.GetAll().ToList();
                }

                totalMovies = movies.Count();
                movies = movies.Skip(currentPage * currentPageSize)
                        .Take(currentPageSize)
                        .ToList();

                IEnumerable<MovieViewModel> moviesVM = Mapper.Map(movies);

                PaginationSet<MovieViewModel> pagedSet = new PaginationSet<MovieViewModel>()
                {
                    Page = currentPage,
                    TotalCount = totalMovies,
                    TotalPages = (int)Math.Ceiling((decimal)totalMovies / currentPageSize),
                    Items = moviesVM
                };

                response = request.CreateResponse<PaginationSet<MovieViewModel>>(HttpStatusCode.OK, pagedSet);

                return response;
            });
        }

        [HttpPost]
        [Route("add")]
        public ApiResponse Add(ApiRequest request, MovieViewModel movie)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie), typeof(Stock) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                if (!ModelState.IsValid)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.BadRequest, ModelState);
                }
                else
                {
                    Movie newMovie = new Movie();
                    newMovie.UpdateMovie(movie);

                    for (int i = 0; i < movie.NumberOfStocks; i++)
                    {
                        Stock stock = new Stock()
                        {
                            IsAvailable = true,
                            Movie = newMovie,
                            UniqueKey = Guid.NewGuid()
                        };
                        newMovie.Stocks.Add(stock);
                    }

                    _moviesRepository.Add(newMovie);

                    _unitOfWork.Commit();

                    // Update view model
                    movie = Mapper.Map(newMovie);
                    response = request.CreateResponse<MovieViewModel>(HttpStatusCode.Created, movie);
                }

                return response;
            });
        }

        [HttpPost]
        [Route("update")]
        public ApiResponse Update(ApiRequest request, MovieViewModel movie)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                if (!ModelState.IsValid)
                {
                    response = request.CreateErrorResponse(HttpStatusCode.BadRequest, ModelState);
                }
                else
                {
                    var movieDb = _moviesRepository.GetSingle(movie.ID);
                    if (movieDb == null)
                        response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid movie.");
                    else
                    {
                        movieDb.UpdateMovie(movie);
                        movie.Image = movieDb.Image;
                        _moviesRepository.Edit(movieDb);

                        _unitOfWork.Commit();
                        response = request.CreateResponse<MovieViewModel>(HttpStatusCode.OK, movie);
                    }
                }

                return response;
            });
        }

        [MimeMultipart]
        [Route("images/upload")]
        [RequiresQuery("movieId")]
        public ApiResponse Post(ApiRequest request, int movieId)
        {
            _requiredRepositories = new List<Type>() { typeof(Movie) };

            return CreateHttpResponse(request, _requiredRepositories, () =>
            {
                ApiResponse response = null;

                var movieOld = _moviesRepository.GetSingle(movieId);
                if (movieOld == null)
                    response = request.CreateErrorResponse(HttpStatusCode.NotFound, "Invalid movie.");
                else
                {
                    FileUploadResult fileUploadResult = MovieImages.SaveAsync(request).GetAwaiter().GetResult();

                    movieOld.Image = fileUploadResult.FileName;
                    _moviesRepository.Edit(movieOld);
                    _unitOfWork.Commit();

                    response = request.CreateResponse(HttpStatusCode.OK, fileUploadResult);
                }

                return response;
            });
        }
    }
}
