using Conduit.Components;
using Conduit.Data;
using Conduit.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

// 対話型コンポーネントは回線(circuit)が長生きするので、DbContext は操作ごとにファクトリから作る
builder.Services.AddDbContextFactory<ConduitDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Conduit")));

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "conduit.blazor.auth";
        options.LoginPath = "/login";
    });
builder.Services.AddAuthorization();
builder.Services.AddCascadingAuthenticationState();

builder.Services.AddScoped<ArticleService>();
builder.Services.AddScoped<FavoriteNotifier>();
builder.Services.AddSingleton<MarkdownRenderer>();

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);

app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode();

// [FromForm] で受けることで、.NET 11 の自動CSRF保護(クロスサイトのフォーム送信は400)がかかる
app.MapPost("/logout", async (HttpContext context, [FromForm] string action) =>
{
    await context.SignOutAsync();
    return Results.LocalRedirect("/");
});

app.Run();
