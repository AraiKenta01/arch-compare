using System.ComponentModel.DataAnnotations;
using Conduit.Services;

namespace Conduit.Components.Pages;

public sealed class EditorInput
{
    [Required(ErrorMessage = "title can't be blank")]
    [MaxCharacters(100, ErrorMessage = "title is too long (maximum is 100 characters)")]
    public string? Title { get; set; }

    [Required(ErrorMessage = "description can't be blank")]
    [MaxCharacters(255, ErrorMessage = "description is too long (maximum is 255 characters)")]
    public string? Description { get; set; }

    [Required(ErrorMessage = "body can't be blank")]
    public string? Body { get; set; }

    [MaxTagCharacters(50, ErrorMessage = "tag is too long (maximum is 50 characters)")]
    public string? Tags { get; set; }

    public ArticleDraft ToDraft() => new(Title!, Description!, Body!.ReplaceLineEndings("\n"), SplitTags(Tags));

    public static List<string> SplitTags(string? tags) =>
        [.. (tags ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Distinct()];
}

// PostgreSQL の VARCHAR(n) はコードポイント数で数えるので、それに合わせる(絵文字は string.Length だと2になる)
public sealed class MaxCharactersAttribute(int maximum) : ValidationAttribute
{
    public override bool IsValid(object? value) =>
        value is not string text || text.EnumerateRunes().Count() <= maximum;
}

public sealed class MaxTagCharactersAttribute(int maximum) : ValidationAttribute
{
    public override bool IsValid(object? value) =>
        EditorInput.SplitTags(value as string).All(tag => tag.EnumerateRunes().Count() <= maximum);
}
