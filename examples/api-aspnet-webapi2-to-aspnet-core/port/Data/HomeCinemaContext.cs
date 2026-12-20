// HomeCinema.Data/HomeCinemaContext.cs + Configurations/*.cs, on EF Core 10 over the schema EF6 code-first made
// (the rig restores the original's seeded database; the port never creates or migrates it).
// EF6 conventions that fixed that schema: no pluralised table names (PluralizingTableNameConvention removed),
// key "ID" with identity, DateTime -> datetime, string -> nvarchar(n) / nvarchar(max), byte -> tinyint, bool -> bit.

using System;
using System.Linq;
using HomeCinema.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HomeCinema.Data
{
    public class HomeCinemaContext : DbContext
    {
        public HomeCinemaContext(DbContextOptions<HomeCinemaContext> options) : base(options) { }

        public DbSet<User> UserSet { get; set; }
        public DbSet<Role> RoleSet { get; set; }
        public DbSet<UserRole> UserRoleSet { get; set; }
        public DbSet<Customer> CustomerSet { get; set; }
        public DbSet<Movie> MovieSet { get; set; }
        public DbSet<Genre> GenreSet { get; set; }
        public DbSet<Stock> StockSet { get; set; }
        public DbSet<Rental> RentalSet { get; set; }
        public DbSet<Error> ErrorSet { get; set; }

        /// <summary>HomeCinemaContext.Commit: base.SaveChanges(), with EF6's SaveChanges behaviour (Ef6Compat).</summary>
        public virtual void Commit()
        {
            Ef6Compat.SaveChanges(this);
        }

        static void Key<T>(EntityTypeBuilder<T> e, string table) where T : class, IEntityBase
        {
            // EntityBaseConfiguration: HasKey(e => e.ID); EF6 made it an identity column
            e.ToTable(table);
            e.HasKey(x => x.ID);
            e.Property(x => x.ID).HasColumnName("ID").ValueGeneratedOnAdd();
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>(e =>
            {
                Key(e, "User");
                e.Property(u => u.Username).IsRequired().HasMaxLength(100);
                e.Property(u => u.Email).IsRequired().HasMaxLength(200);
                e.Property(u => u.HashedPassword).IsRequired().HasMaxLength(200);
                e.Property(u => u.Salt).IsRequired().HasMaxLength(200);
                e.Property(u => u.IsLocked).IsRequired();
                e.Property(u => u.DateCreated).HasColumnType("datetime");
                e.HasMany(u => u.UserRoles).WithOne().HasForeignKey(ur => ur.UserId);
            });
            modelBuilder.Entity<UserRole>(e =>
            {
                Key(e, "UserRole");
                e.Property(ur => ur.UserId).IsRequired();
                e.Property(ur => ur.RoleId).IsRequired();
                e.HasOne(ur => ur.Role).WithMany().HasForeignKey(ur => ur.RoleId);
            });
            modelBuilder.Entity<Role>(e =>
            {
                Key(e, "Role");
                e.Property(r => r.Name).IsRequired().HasMaxLength(50);
            });
            modelBuilder.Entity<Customer>(e =>
            {
                Key(e, "Customer");
                e.Property(u => u.FirstName).IsRequired().HasMaxLength(100);
                e.Property(u => u.LastName).IsRequired().HasMaxLength(100);
                e.Property(u => u.IdentityCard).IsRequired().HasMaxLength(50);
                e.Property(u => u.UniqueKey).IsRequired();
                e.Property(c => c.Mobile).HasMaxLength(10);
                e.Property(c => c.Email).IsRequired().HasMaxLength(200);
                e.Property(c => c.DateOfBirth).IsRequired().HasColumnType("datetime");
                e.Property(c => c.RegistrationDate).HasColumnType("datetime");
            });
            modelBuilder.Entity<Movie>(e =>
            {
                Key(e, "Movie");
                e.Property(m => m.Title).IsRequired().HasMaxLength(100);
                e.Property(m => m.GenreId).IsRequired();
                e.Property(m => m.Director).IsRequired().HasMaxLength(100);
                e.Property(m => m.Writer).IsRequired().HasMaxLength(50);
                e.Property(m => m.Producer).IsRequired().HasMaxLength(50);
                e.Property(m => m.Rating).IsRequired();
                e.Property(m => m.Description).IsRequired().HasMaxLength(2000);
                e.Property(m => m.TrailerURI).HasMaxLength(200);
                e.Property(m => m.ReleaseDate).HasColumnType("datetime");
                e.HasOne(m => m.Genre).WithMany(g => g.Movies).HasForeignKey(m => m.GenreId);
                // HasMany(m => m.Stocks).WithRequired().HasForeignKey(s => s.MovieId)
                e.HasMany(m => m.Stocks).WithOne(s => s.Movie).HasForeignKey(s => s.MovieId).IsRequired();
            });
            modelBuilder.Entity<Genre>(e =>
            {
                Key(e, "Genre");
                e.Property(g => g.Name).IsRequired().HasMaxLength(50);
            });
            modelBuilder.Entity<Stock>(e =>
            {
                Key(e, "Stock");
                e.Property(s => s.MovieId).IsRequired();
                e.Property(s => s.UniqueKey).IsRequired();
                e.Property(s => s.IsAvailable).IsRequired();
                e.HasMany(s => s.Rentals).WithOne(r => r.Stock).HasForeignKey(r => r.StockId).IsRequired();
            });
            modelBuilder.Entity<Rental>(e =>
            {
                Key(e, "Rental");
                e.Property(r => r.CustomerId).IsRequired();
                e.Property(r => r.StockId).IsRequired();
                e.Property(r => r.Status).IsRequired().HasMaxLength(10);
                e.Property(r => r.RentalDate).HasColumnType("datetime");
                e.Property(r => r.ReturnedDate).IsRequired(false).HasColumnType("datetime");
            });
            modelBuilder.Entity<Error>(e =>
            {
                // no configuration in the original: nullable nvarchar(max) columns
                Key(e, "Error");
                e.Property(x => x.DateCreated).HasColumnType("datetime");
            });

            foreach (var fk in modelBuilder.Model.GetEntityTypes().SelectMany(t => t.GetForeignKeys()))
                fk.DeleteBehavior = DeleteBehavior.ClientNoAction;
        }
    }
}
