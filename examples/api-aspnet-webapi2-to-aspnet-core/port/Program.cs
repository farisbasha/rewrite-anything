// HomeCinema on ASP.NET Core 10: Global.asax.cs + App_Start (WebApiConfig, AutofacWebapiConfig, RouteConfig).

using System;
using System.Data.Common;
using HomeCinema;
using HomeCinema.Data;
using HomeCinema.Data.Infrastructure;
using HomeCinema.Data.Repositories;
using HomeCinema.Services;
using HomeCinema.Web.Infrastructure.Core;
using HomeCinema.Web.MessageHandlers;
using HomeCinema.WebApi;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);
builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole();
builder.Logging.SetMinimumLevel(LogLevel.Warning);

// The rig's connection string (env ConnectionStrings__HomeCinema), as the original's Web.config connection string
string connectionString = builder.Configuration.GetConnectionString("HomeCinema");

// AutofacWebapiConfig.RegisterServices: everything per request
builder.Services.AddDbContext<HomeCinemaContext>(o => o.UseSqlServer(connectionString, sql => sql.MaxBatchSize(1))
    // diagnostics: the SQL of ordered TOP queries, to side-new.log
    .LogTo(m => { if (m.Contains("TOP") || m.Contains("FROM [Genre]")) Console.WriteLine("sql: " + m.Replace("\n", " ")); }, new[] { Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.CommandExecuted }));
builder.Services.AddScoped<IDbFactory, DbFactory>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped(typeof(IEntityBaseRepository<>), typeof(EntityBaseRepository<>));
builder.Services.AddScoped<IEncryptionService, EncryptionService>();
builder.Services.AddScoped<IMembershipService, MembershipService>();
builder.Services.AddScoped<IDataRepositoryFactory, DataRepositoryFactory>();

builder.Services.AddControllers(o =>
{
    o.Conventions.Add(new WebApiConventions());
    o.ModelBinderProviders.Insert(0, new WebApiBinderProvider());
    // Web API's value providers: the query string first, then the route data (DefaultServices)
    o.ValueProviderFactories.Clear();
    o.ValueProviderFactories.Add(new QueryStringValueProviderFactory());
    o.ValueProviderFactories.Add(new RouteValueProviderFactory());
    // validation is Web API's (WebApiBody.Validate), not MVC's
    o.ModelValidatorProviders.Clear();
    o.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
    o.Filters.Add(new WebApiExceptionFilter());
    o.Filters.Add(new NonNullableParameterFilter());
});

WebApiDispatcher.MessageHandler = HomeCinemaAuthHandler.SendAsync;

var app = builder.Build();

LogSchema(app, connectionString);

// request diagnostics to side-new.log: the first requests and any exception the pipeline lets through
int seen = 0;
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (Exception e) { Console.Error.WriteLine("pipeline: " + e); throw; }
    finally { if (System.Threading.Interlocked.Increment(ref seen) <= 5) Console.WriteLine("req: " + ctx.Request.Method + " " + ctx.Request.Path + " -> " + ctx.Response.StatusCode); }
});

// MonoHost: the path routing sees is Mono's HttpRequest.FilePath (UrlUtils.Canonic)
app.Use((ctx, next) =>
{
    ctx.Request.Path = new PathString(MonoHost.Canonic(ctx.Request.Path.Value));
    return next();
});
app.UseRouting();
app.UseMiddleware<WebApiDispatcher>();
app.MapControllers();
// the conventional route "api/{controller}/{id}" (WebApiConfig): WebApiDispatcher selects its actions; routing never does
app.MapControllerRoute("DefaultApi", "api/{controller}/{action}/{id?}", defaults: null,
    constraints: new { controller = new NeverMatchConstraint() });

app.Run();

// Startup diagnostics: the columns of the restored schema, to side-new.log.
static void LogSchema(WebApplication app, string connectionString)
{
    try
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<HomeCinemaContext>();
        using DbConnection conn = db.Database.GetDbConnection();
        conn.Open();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "select TABLE_NAME + '.' + COLUMN_NAME + ' ' + DATA_TYPE + ' ' + IS_NULLABLE + ' ' + isnull(cast(CHARACTER_MAXIMUM_LENGTH as varchar(10)), '') from INFORMATION_SCHEMA.COLUMNS order by TABLE_NAME, ORDINAL_POSITION";
        using var r = cmd.ExecuteReader();
        int columns = 0;
        while (r.Read()) columns++;
        Console.WriteLine("schema: " + columns + " columns");
    }
    catch (Exception e)
    {
        Console.WriteLine("schema: " + e.ToString());
    }
    // clock diagnostics under libfaketime: a 200 ms timed wait, measured with the monotonic Stopwatch
    var sw = System.Diagnostics.Stopwatch.StartNew();
    new System.Threading.ManualResetEventSlim(false).Wait(200);
    Console.WriteLine("clock: timed wait 200 ms took " + sw.ElapsedMilliseconds + " ms; UtcNow " + DateTime.UtcNow.ToString("o"));
}
