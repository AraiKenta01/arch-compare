namespace Conduit.Data;

public class User
{
    public long Id { get; set; }
    public required string Username { get; set; }
    public required string Email { get; set; }
    public string? Bio { get; set; }
    public string? Image { get; set; }
}

public class Article
{
    public long Id { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public required string Description { get; set; }
    public required string Body { get; set; }
    public long AuthorId { get; set; }
    public User Author { get; set; } = null!;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public List<Tag> Tags { get; } = [];
    public List<Favorite> Favorites { get; } = [];
}

public class Tag
{
    public long Id { get; set; }
    public required string Name { get; set; }
    public List<Article> Articles { get; } = [];
}

public class Favorite
{
    public long UserId { get; set; }
    public long ArticleId { get; set; }
}
