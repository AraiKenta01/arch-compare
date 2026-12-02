package com.example.conduit.domain;

import java.util.List;
import java.util.Objects;

import jakarta.validation.constraints.NotBlank;

/** 投稿・編集の入力。画面のフォームと REST API で同じ検証を使う。 */
public record ArticleDraft(
		@NotBlank(message = "can't be blank") @MaxCodePoints(100) String title,
		@NotBlank(message = "can't be blank") @MaxCodePoints(255) String description,
		@NotBlank(message = "can't be blank") String body,
		List<@MaxCodePoints(50) String> tagList) {

	public ArticleDraft {
		tagList = tagList == null ? List.of() : tagList.stream()
				.filter(Objects::nonNull)
				.map(String::strip)
				.filter(tag -> !tag.isEmpty())
				.distinct()
				.toList();
	}

	public static ArticleDraft empty() {
		return new ArticleDraft("", "", "", List.of());
	}

	public static ArticleDraft of(ArticleView article) {
		return new ArticleDraft(article.title(), article.description(), article.body(), article.tagList());
	}
}
