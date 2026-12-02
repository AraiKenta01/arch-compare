using Conduit.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Conduit.Services;

public class ArticleService(IDbContextFactory<ConduitDbContext> dbFactory)
{
    public const int PageSize = 10;

    public async Task<ArticlePage> ListAsync(string? tag, int page, long? userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();

        IQueryable<Article> query = db.Articles;
        if (!string.IsNullOrEmpty(tag))
        {
            query = query.Where(a => a.Tags.Any(t => t.Name == tag));
        }

        var total = await query.CountAsync();
        var articles = await Project(
                query.OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id)
                    .Skip((page - 1) * PageSize)
                    .Take(PageSize),
                userId)
            .ToListAsync();

        return new ArticlePage(articles, total);
    }

    public async Task<ArticleView?> FindAsync(string slug, long? userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        return await Project(db.Articles.Where(a => a.Slug == slug), userId).SingleOrDefaultAsync();
    }

    public async Task<List<string>> PopularTagsAsync()
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        return await db.Tags
            .Where(t => t.Articles.Any())
            .OrderByDescending(t => t.Articles.Count)
            .ThenBy(t => t.Name)
            .Take(10)
            .Select(t => t.Name)
            .ToListAsync();
    }

    public async Task<string> CreateAsync(ArticleDraft draft, long authorId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var now = DateTimeOffset.UtcNow;
        var article = new Article
        {
            Slug = await UniqueSlugAsync(db, draft.Title, null),
            Title = draft.Title,
            Description = draft.Description,
            Body = draft.Body,
            AuthorId = authorId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        article.Tags.AddRange(await ResolveTagsAsync(db, draft.Tags));
        db.Articles.Add(article);
        await db.SaveChangesAsync();
        return article.Slug;
    }

    /// <summary>著者本人の記事だけを更新する。対象がなければ null。</summary>
    public async Task<string?> UpdateAsync(long articleId, ArticleDraft draft, long authorId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var article = await db.Articles.Include(a => a.Tags)
            .SingleOrDefaultAsync(a => a.Id == articleId && a.AuthorId == authorId);
        if (article is null)
        {
            return null;
        }

        if (article.Title != draft.Title)
        {
            article.Slug = await UniqueSlugAsync(db, draft.Title, article.Id);
        }
        article.Title = draft.Title;
        article.Description = draft.Description;
        article.Body = draft.Body;
        article.UpdatedAt = DateTimeOffset.UtcNow;

        var tags = await ResolveTagsAsync(db, draft.Tags);
        article.Tags.RemoveAll(t => !tags.Contains(t));
        article.Tags.AddRange(tags.Where(t => !article.Tags.Contains(t)).ToList());

        await db.SaveChangesAsync();
        return article.Slug;
    }

    public async Task DeleteAsync(long articleId, long authorId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        // article_tags と favorites はスキーマの ON DELETE CASCADE で消える
        await db.Articles.Where(a => a.Id == articleId && a.AuthorId == authorId).ExecuteDeleteAsync();
    }

    /// <summary>お気に入りを指定の状態にして、最新の件数を返す。記事がなければ null。</summary>
    public async Task<int?> SetFavoriteAsync(long articleId, long userId, bool favorited)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        if (!await db.Articles.AnyAsync(a => a.Id == articleId))
        {
            return null;
        }

        var existing = db.Favorites.Where(f => f.ArticleId == articleId && f.UserId == userId);
        if (!favorited)
        {
            await existing.ExecuteDeleteAsync();
        }
        else if (!await existing.AnyAsync())
        {
            db.Favorites.Add(new Favorite { ArticleId = articleId, UserId = userId });
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                // 別のタブから同時に登録された。結果は同じなので何もしない
            }
        }

        return await db.Favorites.CountAsync(f => f.ArticleId == articleId);
    }

    private static IQueryable<ArticleView> Project(IQueryable<Article> query, long? userId) =>
        query.Select(a => new ArticleView(
            a.Id,
            a.Slug,
            a.Title,
            a.Description,
            a.Body,
            a.AuthorId,
            a.Author.Username,
            a.Author.Image,
            a.CreatedAt,
            a.Tags.OrderBy(t => t.Name).Select(t => t.Name).ToList(),
            a.Favorites.Count,
            a.Favorites.Any(f => f.UserId == userId)));

    private static async Task<List<Tag>> ResolveTagsAsync(ConduitDbContext db, List<string> names)
    {
        var existing = await db.Tags.Where(t => names.Contains(t.Name)).ToListAsync();
        var added = names.Except(existing.Select(t => t.Name)).Select(name => new Tag { Name = name });
        return [.. existing, .. added];
    }

    private static async Task<string> UniqueSlugAsync(ConduitDbContext db, string title, long? ownId)
    {
        var baseSlug = Slug.From(title);
        var prefix = baseSlug + "-";
        var taken = (await db.Articles
                .Where(a => a.Id != ownId && (a.Slug == baseSlug || a.Slug.StartsWith(prefix)))
                .Select(a => a.Slug)
                .ToListAsync())
            .ToHashSet();

        var slug = baseSlug;
        for (var n = 2; taken.Contains(slug); n++)
        {
            slug = prefix + n;
        }
        return slug;
    }
}
