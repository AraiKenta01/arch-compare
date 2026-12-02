package com.example.conduit.domain;

import java.time.Instant;
import java.util.List;

/** トランザクションの外(テンプレートと REST API)に渡す記事。 */
public record ArticleView(
		String slug,
		String title,
		String description,
		String body,
		List<String> tagList,
		Instant createdAt,
		Instant updatedAt,
		boolean favorited,
		long favoritesCount,
		Author author) {

	public record Author(long id, String username, String bio, String image) {
	}

	public boolean isWrittenBy(Long userId) {
		return userId != null && author.id() == userId;
	}
}
