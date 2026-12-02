using System.Globalization;
using System.Text;

namespace Conduit.Services;

public static class Slug
{
    /// <summary>小文字化し、Unicodeの文字と数字以外の並びを "-" にする。空になったら "article"。</summary>
    public static string From(string title)
    {
        var builder = new StringBuilder();
        var separatorPending = false;
        foreach (var rune in title.ToLower(CultureInfo.InvariantCulture).EnumerateRunes())
        {
            if (Rune.IsLetter(rune) || Rune.IsNumber(rune))
            {
                if (separatorPending && builder.Length > 0)
                {
                    builder.Append('-');
                }
                builder.Append(rune.ToString());
                separatorPending = false;
            }
            else
            {
                separatorPending = true;
            }
        }
        return builder.Length > 0 ? builder.ToString() : "article";
    }
}
