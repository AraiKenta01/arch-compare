package com.example.conduit.api;

import java.time.Instant;
import java.util.List;

import com.example.conduit.domain.ArticlePage;
import com.example.conduit.domain.ArticleView;
import com.fasterxml.jackson.annotation.JsonInclude;

/** RealWorld の API レスポンス形式。 */
final class ArticleResponses {

	record Single(ArticleBody article) {
	}

	record Multiple(List<ArticleBody> articles, long articlesCount) {
	}

	record ArticleBody(
			String slug,
			String title,
			String description,
			@JsonInclude(JsonInclude.Include.NON_NULL) String body,
			List<String> tagList,
			Instant createdAt,
			Instant updatedAt,
			boolean favorited,
			long favoritesCount,
			Profile author) {
	}

	// フォロー機能は作らないので following は常に false
	record Profile(String username, String bio, String image, boolean following) {
	}

	private ArticleResponses() {
	}

	static Single single(ArticleView article) {
		return new Single(body(article, article.body()));
	}

	/** 一覧では本文を返さない。 */
	static Multiple multiple(ArticlePage page) {
		return new Multiple(page.articles().stream().map(a -> body(a, null)).toList(), page.total());
	}

	private static ArticleBody body(ArticleView a, String body) {
		return new ArticleBody(a.slug(), a.title(), a.description(), body, a.tagList(), a.createdAt(), a.updatedAt(),
				a.favorited(), a.favoritesCount(),
				new Profile(a.author().username(), a.author().bio(), a.author().image(), false));
	}
}
