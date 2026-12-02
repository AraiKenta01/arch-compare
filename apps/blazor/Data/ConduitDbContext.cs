using Microsoft.EntityFrameworkCore;

namespace Conduit.Data;

// スキーマは spec/schema.sql で固定。マイグレーションは使わず、既存のテーブルに合わせて対応づける
public class ConduitDbContext(DbContextOptions<ConduitDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Article> Articles => Set<Article>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<Favorite> Favorites => Set<Favorite>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.ToTable("users");
            user.Property(u => u.Id).HasColumnName("id");
            user.Property(u => u.Username).HasColumnName("username");
            user.Property(u => u.Email).HasColumnName("email");
            user.Property(u => u.Bio).HasColumnName("bio");
            user.Property(u => u.Image).HasColumnName("image");
        });

        modelBuilder.Entity<Article>(article =>
        {
            article.ToTable("articles");
            article.Property(a => a.Id).HasColumnName("id");
            article.Property(a => a.Slug).HasColumnName("slug");
            article.Property(a => a.Title).HasColumnName("title");
            article.Property(a => a.Description).HasColumnName("description");
            article.Property(a => a.Body).HasColumnName("body");
            article.Property(a => a.AuthorId).HasColumnName("author_id");
            article.Property(a => a.CreatedAt).HasColumnName("created_at");
            article.Property(a => a.UpdatedAt).HasColumnName("updated_at");
            article.HasOne(a => a.Author).WithMany().HasForeignKey(a => a.AuthorId);
            article.HasMany(a => a.Favorites).WithOne().HasForeignKey(f => f.ArticleId);
            article.HasMany(a => a.Tags).WithMany(t => t.Articles).UsingEntity<Dictionary<string, object>>(
                "article_tags",
                right => right.HasOne<Tag>().WithMany().HasForeignKey("tag_id"),
                left => left.HasOne<Article>().WithMany().HasForeignKey("article_id"),
                join =>
                {
                    join.ToTable("article_tags");
                    join.IndexerProperty<long>("article_id");
                    join.IndexerProperty<long>("tag_id");
                    join.HasKey("article_id", "tag_id");
                });
        });

        modelBuilder.Entity<Tag>(tag =>
        {
            tag.ToTable("tags");
            tag.Property(t => t.Id).HasColumnName("id");
            tag.Property(t => t.Name).HasColumnName("name");
        });

        modelBuilder.Entity<Favorite>(favorite =>
        {
            favorite.ToTable("favorites");
            favorite.HasKey(f => new { f.UserId, f.ArticleId });
            favorite.Property(f => f.UserId).HasColumnName("user_id");
            favorite.Property(f => f.ArticleId).HasColumnName("article_id");
            favorite.HasOne<User>().WithMany().HasForeignKey(f => f.UserId);
        });
    }
}
