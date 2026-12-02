package com.example.conduit.domain;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Formula;

@Entity
@Table(name = "articles")
public class Article {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String slug;

	private String title;

	private String description;

	private String body;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "author_id")
	private User author;

	private Instant createdAt;

	private Instant updatedAt;

	@ManyToMany
	@JoinTable(name = "article_tags",
			joinColumns = @JoinColumn(name = "article_id"),
			inverseJoinColumns = @JoinColumn(name = "tag_id"))
	private Set<Tag> tags = new LinkedHashSet<>();

	@Formula("(select count(*) from favorites f where f.article_id = id)")
	private long favoritesCount;

	protected Article() {
	}

	Article(User author) {
		this.author = author;
		this.createdAt = now();
		this.updatedAt = this.createdAt;
	}

	void edit(String slug, String title, String description, String body, Collection<Tag> newTags) {
		this.slug = slug;
		this.title = title;
		this.description = description;
		this.body = body;
		this.tags.clear();
		this.tags.addAll(newTags);
		this.updatedAt = now();
	}

	// PostgreSQL の精度(マイクロ秒)に合わせる
	private static Instant now() {
		return Instant.now().truncatedTo(ChronoUnit.MICROS);
	}

	public Long getId() {
		return id;
	}

	public String getSlug() {
		return slug;
	}

	public String getTitle() {
		return title;
	}

	public String getDescription() {
		return description;
	}

	public String getBody() {
		return body;
	}

	public User getAuthor() {
		return author;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public Set<Tag> getTags() {
		return tags;
	}

	public long getFavoritesCount() {
		return favoritesCount;
	}
}
