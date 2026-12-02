-- 架空のシードデータ。全実装で同じデータを使う。
-- ログインはメールアドレスのみ確認(パスワードは検証しない)。

INSERT INTO users (username, email, bio) VALUES
    ('alice', 'alice@example.com', 'フロントエンドが好き'),
    ('bob',   'bob@example.com',   'JVMとDBの人'),
    ('carol', 'carol@example.com', '.NETで何でも書く');

INSERT INTO tags (name) VALUES
    ('react'), ('java'), ('dotnet'), ('astro'), ('nextjs'), ('htmx'), ('architecture'), ('ai');

-- ページングを確認できるよう30件作る(1ページ10件で3ページ)
INSERT INTO articles (slug, title, description, body, author_id, created_at, updated_at)
SELECT
    'sample-article-' || n,
    'サンプル記事 ' || n,
    'サンプル記事 ' || n || ' の概要です',
    E'## 見出し\n\nこれは **サンプル記事 ' || n || E'** の本文です。\n\n- リスト1\n- リスト2\n\n```js\nconsole.log("hello");\n```\n',
    ((n - 1) % 3) + 1,
    TIMESTAMPTZ '2026-11-01 09:00:00+09' + (n || ' hours')::interval,
    TIMESTAMPTZ '2026-11-01 09:00:00+09' + (n || ' hours')::interval
FROM generate_series(1, 30) AS n;

-- 各記事にタグを1〜2個付ける
INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, ((a.id - 1) % 8) + 1 FROM articles a
UNION
SELECT a.id, ((a.id + 2) % 8) + 1 FROM articles a WHERE a.id % 2 = 0;

-- お気に入り(件数にばらつきを出す)
INSERT INTO favorites (user_id, article_id)
SELECT u.id, a.id
FROM users u CROSS JOIN articles a
WHERE (a.id + u.id) % 4 = 0;
