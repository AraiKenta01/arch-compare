namespace Conduit.Services;

/// <summary>
/// 同じ記事のお気に入りボタンが1画面に複数あるとき(記事詳細)に状態を揃える。
/// scoped なので、対話型では回線(ブラウザのタブ)ごとに1つになる。
/// </summary>
public class FavoriteNotifier
{
    public event Action<long, bool, int>? Changed;

    public void Notify(long articleId, bool favorited, int count) => Changed?.Invoke(articleId, favorited, count);
}
