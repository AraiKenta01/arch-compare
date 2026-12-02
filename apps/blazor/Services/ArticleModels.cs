namespace Conduit.Services;

public record ArticleView(
    long Id,
    string Slug,
    string Title,
    string Description,
    string Body,
    long AuthorId,
    string AuthorName,
    string? AuthorImage,
    DateTimeOffset CreatedAt,
    List<string> Tags,
    int FavoritesCount,
    bool Favorited);

public record ArticlePage(List<ArticleView> Articles, int TotalCount);

public record ArticleDraft(string Title, string Description, string Body, List<string> Tags);
