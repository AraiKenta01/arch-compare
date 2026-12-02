using Ganss.Xss;
using Markdig;
using Microsoft.AspNetCore.Components;

namespace Conduit.Services;

public class MarkdownRenderer
{
    private readonly MarkdownPipeline _pipeline = new MarkdownPipelineBuilder().DisableHtml().Build();
    private readonly HtmlSanitizer _sanitizer = new();

    // DisableHtml で本文中のHTMLタグはエスケープされる。サニタイザーは javascript: などの危険なURLを落とす
    public MarkupString Render(string markdown) =>
        new(_sanitizer.Sanitize(Markdown.ToHtml(markdown, _pipeline)));
}
