// What Entity Framework 6.1.3 (the original's EF, Apache-2.0, github.com/dotnet/ef6 tag 6.1.3) does that EF Core does
// not, where the original's answers depend on it.

using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.EntityFrameworkCore;

namespace HomeCinema.Data
{
    /// <summary>
    /// EF6's System.Data.Entity.Infrastructure.DbUpdateException. Its InnerException is EF6's UpdateException, whose
    /// message is the resource Update_GeneralExecutionException (src/EntityFramework/Properties/Resources.resx:1481-1483);
    /// ApiControllerBase answers 400 with ex.InnerException.Message. EF Core's inner exception is the SqlException itself.
    /// </summary>
    public class DbUpdateException : Exception
    {
        const string UpdateGeneralExecution = "An error occurred while updating the entries. See the inner exception for details.";
        public DbUpdateException(Exception storeError)
            : base(UpdateGeneralExecution, new UpdateException(UpdateGeneralExecution, storeError)) { }
    }

    /// <summary>EF6's System.Data.Entity.Core.UpdateException.</summary>
    public class UpdateException : Exception
    {
        public UpdateException(string message, Exception inner) : base(message, inner) { }
    }

    /// <summary>
    /// EF6's DbEntityValidationException: message DbEntityValidationException_ValidationFailed (Resources.resx:786-788).
    /// Not a DbUpdateException, so the controllers' generic catch answers 500 with this text.
    /// </summary>
    public class DbEntityValidationException : Exception
    {
        public DbEntityValidationException()
            : base("Validation failed for one or more entities. See 'EntityValidationErrors' property for more details.") { }
    }

    public static class Ef6Compat
    {
        /// <summary>
        /// DbContext.SaveChanges as EF6 runs it: first the entity validation of every Added or Modified entity
        /// (ValidateOnSaveEnabled is on by default), whose facet validators EF6 builds from the model
        /// (src/EntityFramework/Internal/Validation/EntityValidatorBuilder.cs:259-318): a property whose Nullable facet is
        /// false gets RequiredAttribute { AllowEmptyStrings = true } (so only null fails), a MaxLength facet gets
        /// MaxLengthAttribute(n). Then the store update; a store error comes out as DbUpdateException.
        /// </summary>
        public static void SaveChanges(DbContext context)
        {
            context.ChangeTracker.DetectChanges();
            foreach (var entry in context.ChangeTracker.Entries().ToList())
            {
                if (entry.State != EntityState.Added && entry.State != EntityState.Modified) continue;
                foreach (var p in entry.Properties)
                {
                    if (p.Metadata.ClrType != typeof(string)) continue;
                    var value = (string)p.CurrentValue;
                    if (value == null && !p.Metadata.IsNullable) throw new DbEntityValidationException();
                    int? max = p.Metadata.GetMaxLength();
                    if (value != null && max.HasValue && value.Length > max.Value) throw new DbEntityValidationException();
                }
            }
            try
            {
                context.SaveChanges(acceptAllChangesOnSuccess: true);
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateException ex)
            {
                throw new DbUpdateException(ex.InnerException ?? ex);
            }
        }

        /// <summary>
        /// Queryable.Skip(n).Take(m) on an EF6 query. Queryable.Skip/Take put the count into the expression tree as a
        /// constant; EF6 checks it while it builds the command tree, Skip first:
        /// DbExpressionBuilder.Skip throws ArgumentException(Cqt_Skip_NonNegativeCountRequired "Count must have a
        /// non-negative value.", "count") and DbExpressionBuilder.Limit throws ArgumentException(Cqt_Limit_NonNegativeLimitRequired
        /// "Limit must have a non-negative value.", "count") for a negative constant
        /// (src/EntityFramework/Core/Common/CommandTrees/ExpressionBuilder/DbExpressionBuilder.cs:674-678, 1888-1892;
        /// Resources.resx:4278-4280, 4338-4340). EF Core takes negative values to SQL instead.
        /// </summary>
        public static IQueryable<T> SkipTake<T>(this IQueryable<T> source, int skip, int take)
        {
            if (skip < 0) throw new Ef6ArgumentException("Count must have a non-negative value.", "count");
            if (take < 0) throw new Ef6ArgumentException("Limit must have a non-negative value.", "count");
            return Queryable.Take(Queryable.Skip(source, skip), take);
        }

        /// <summary>
        /// Queryable.Take(n) with a constant n, as EF6 writes it: the literal "TOP (n)" (EF6 keeps a constant count a
        /// DbConstantExpression; SqlGenerator writes it into the TOP clause). EF Core sends a Take count as a parameter,
        /// "TOP(@p)", and SQL Server can then pick another sort, which orders rows with equal keys differently. The count
        /// is wrapped in EF.Constant inside the expression tree, EF Core's switch to inline a value as a constant.
        /// </summary>
        public static IQueryable<T> TakeConstant<T>(this IQueryable<T> source, int count)
        {
            var take = new Func<IQueryable<T>, int, IQueryable<T>>(Queryable.Take).Method;
            var constant = typeof(Microsoft.EntityFrameworkCore.EF).GetMethod(nameof(Microsoft.EntityFrameworkCore.EF.Constant)).MakeGenericMethod(typeof(int));
            var call = System.Linq.Expressions.Expression.Call(null, take, source.Expression,
                System.Linq.Expressions.Expression.Call(constant, System.Linq.Expressions.Expression.Constant(count)));
            return source.Provider.CreateQuery<T>(call);
        }
    }
}
