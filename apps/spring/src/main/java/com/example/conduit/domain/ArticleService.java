package com.example.conduit.domain;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** viewerId はログイン中のユーザー。未ログインは null。 */
@Service
@Transactional(readOnly = true)
public class ArticleService {

	private final ArticleRepository articles;
	private final TagRepository tags;
	private final UserRepository users;

	ArticleService(ArticleRepository articles, TagRepository tags, UserRepository users) {
		this.articles = articles;
		this.tags = tags;
		this.users = users;
	}

	public ArticlePage list(String tag, int limit, long offset, Long viewerId) {
		boolean all = tag == null || tag.isEmpty();
		List<Article> found = all ? articles.findLatest(limit, offset) : articles.findLatestByTag(tag, limit, offset);
		long total = all ? articles.count() : articles.countByTag(tag);
		return new ArticlePage(toViews(found, viewerId), total);
	}

	public ArticleView get(String slug, Long viewerId) {
		return toViews(List.of(find(slug)), viewerId).getFirst();
	}

	/** 編集画面用。著者本人でなければ例外。 */
	public ArticleView getOwn(String slug, long userId) {
		findOwn(slug, userId);
		return get(slug, userId);
	}

	public List<String> popularTags() {
		return tags.findPopularNames();
	}

	@Transactional
	public ArticleView create(ArticleDraft draft, long userId) {
		Article article = new Article(users.getReferenceById(userId));
		apply(article, draft, Slugs.unique(draft.title(), articles::existsBySlug));
		articles.save(article);
		return get(article.getSlug(), userId);
	}

	@Transactional
	public ArticleView update(String slug, ArticleDraft draft, long userId) {
		Article article = findOwn(slug, userId);
		// タイトルが変わったときだけ slug を作り直す
		String newSlug = article.getTitle().equals(draft.title())
				? article.getSlug()
				: Slugs.unique(draft.title(), s -> !s.equals(slug) && articles.existsBySlug(s));
		apply(article, draft, newSlug);
		return get(newSlug, userId);
	}

	@Transactional
	public void delete(String slug, long userId) {
		articles.delete(findOwn(slug, userId));
	}

	@Transactional
	public ArticleView setFavorite(String slug, long userId, boolean favorite) {
		long articleId = find(slug).getId();
		if (favorite) {
			articles.addFavorite(userId, articleId);
		}
		else {
			articles.removeFavorite(userId, articleId);
		}
		return get(slug, userId);
	}

	private void apply(Article article, ArticleDraft draft, String slug) {
		List<Tag> resolved = draft.tagList().stream().map(name -> {
			tags.insertIfAbsent(name);
			return tags.findByName(name);
		}).toList();
		article.edit(slug, draft.title(), draft.description(), draft.body(), resolved);
	}

	private Article find(String slug) {
		return articles.findBySlug(slug).orElseThrow(ArticleNotFoundException::new);
	}

	private Article findOwn(String slug, long userId) {
		Article article = find(slug);
		if (article.getAuthor().getId() != userId) {
			throw new NotArticleAuthorException();
		}
		return article;
	}

	private List<ArticleView> toViews(List<Article> found, Long viewerId) {
		Set<Long> favorited = viewerId == null || found.isEmpty()
				? Set.of()
				: articles.findFavoritedIds(viewerId, found.stream().map(Article::getId).toList());
		return found.stream().map(a -> new ArticleView(
				a.getSlug(), a.getTitle(), a.getDescription(), a.getBody(),
				a.getTags().stream().map(Tag::getName).sorted().toList(),
				a.getCreatedAt(), a.getUpdatedAt(),
				favorited.contains(a.getId()), a.getFavoritesCount(),
				new ArticleView.Author(a.getAuthor().getId(), a.getAuthor().getUsername(),
						a.getAuthor().getBio(), a.getAuthor().getImage())))
				.toList();
	}
}
