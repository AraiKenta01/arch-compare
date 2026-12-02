using System.Globalization;

namespace Conduit.Services;

public static class DisplayDate
{
    private static readonly TimeZoneInfo Tokyo = TimeZoneInfo.FindSystemTimeZoneById("Asia/Tokyo");

    /// <summary>"November 1, 2026" の形式(Asia/Tokyo)。</summary>
    public static string Format(DateTimeOffset value) =>
        TimeZoneInfo.ConvertTime(value, Tokyo).ToString("MMMM d, yyyy", CultureInfo.GetCultureInfo("en-US"));
}
