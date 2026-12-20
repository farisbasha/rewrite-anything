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

if (args.Length > 0 && args[0] == "--clock-probe") { ClockProbe(); return; }
var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);
builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole();
builder.Logging.SetMinimumLevel(LogLevel.Warning);

// The rig's connection string (env ConnectionStrings__HomeCinema), with MARS off: under the rig's frozen clock
// (libfaketime) Microsoft.Data.SqlClient's MARS reads time out at once ("Execution Timeout Expired"; timed waits in
// the managed SNI's MARS path), while plain socket reads use the kernel's timeout. EF6 needed MARS for queries the
// original streams while lazy loading; the port reads those queries to a list first, so it needs no MARS.
var csb = new Microsoft.Data.SqlClient.SqlConnectionStringBuilder(builder.Configuration.GetConnectionString("HomeCinema") ?? "");
csb.MultipleActiveResultSets = false;
string connectionString = csb.ConnectionString;

// AutofacWebapiConfig.RegisterServices: everything per request
builder.Services.AddDbContext<HomeCinemaContext>(o => o.UseSqlServer(connectionString, sql => sql.MaxBatchSize(1)));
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
        while (r.Read()) Console.WriteLine("schema: " + r.GetString(0));
    }
    catch (Exception e)
    {
        Console.WriteLine("schema: " + e.ToString());
    }
    // clock diagnostics under libfaketime: the same probe in child processes with libfaketime variants
    Console.WriteLine("clock: glibc " + GnuLibcVersion() + "; LD_PRELOAD " + Environment.GetEnvironmentVariable("LD_PRELOAD"));
    var variants = new (string Name, string Key, string Value)[]
    {
        ("as-is", null, null),
        ("force-fix-0", "FAKETIME_FORCE_MONOTONIC_FIX", "0"),
        ("force-fix-1", "FAKETIME_FORCE_MONOTONIC_FIX", "1"),
        ("debug", "FAKETIME_DEBUG", "1"),
        ("no-preload", "LD_PRELOAD", ""),
        ("running-clock", "FAKETIME", "@2026-06-01 12:00:00"),
    };
    foreach (var v in variants)
    {
        try
        {
            var psi = new System.Diagnostics.ProcessStartInfo("dotnet") { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false };
            psi.ArgumentList.Add(typeof(HomeCinemaContext).Assembly.Location);
            psi.ArgumentList.Add("--clock-probe");
            if (v.Key != null) psi.Environment[v.Key] = v.Value;
            using var p = System.Diagnostics.Process.Start(psi);
            string o = p.StandardOutput.ReadToEnd(), e = p.StandardError.ReadToEnd();
            p.WaitForExit(20000);
            Console.WriteLine("clock[" + v.Name + "]: " + o.Replace("\n", " | ") + " ERR " + e.Replace("\n", " | "));
        }
        catch (Exception e) { Console.WriteLine("clock[" + v.Name + "]: " + e.Message); }
    }
}

static void ClockProbe()
{
    var sw = System.Diagnostics.Stopwatch.StartNew();
    new System.Threading.ManualResetEventSlim(false).Wait(200);
    long a = sw.ElapsedMilliseconds; sw.Restart();
    System.Threading.Thread.Sleep(200);
    long b = sw.ElapsedMilliseconds; sw.Restart();
    System.Threading.Tasks.Task.Delay(200).Wait();
    long c = sw.ElapsedMilliseconds; sw.Restart();
    lock (typeof(Program)) System.Threading.Monitor.Wait(typeof(Program), 200);
    long d = sw.ElapsedMilliseconds;
    Console.WriteLine("mres " + a + " sleep " + b + " delay " + c + " monitor " + d + " utc " + DateTime.UtcNow.ToString("o"));
}

[System.Runtime.InteropServices.DllImport("libc", EntryPoint = "gnu_get_libc_version")]
static extern IntPtr gnu_get_libc_version();
static string GnuLibcVersion()
{
    try { return System.Runtime.InteropServices.Marshal.PtrToStringAnsi(gnu_get_libc_version()); } catch (Exception e) { return e.Message; }
}
