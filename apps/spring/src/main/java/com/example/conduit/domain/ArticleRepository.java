package com.example.conduit.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.NativeQuery;
import org.springframework.data.jpa.repository.Query;

public interface ArticleRepository extends JpaRepository<Article, Long> {

	@Query("select a from Article a join fetch a.author order by a.createdAt desc, a.id desc limit :limit offset :offset")
	List<Article> findLatest(int limit, long offset);

	@Query("""
			select a from Article a join fetch a.author
			where exists (select 1 from Article x join x.tags t where x = a and t.name = :tag)
			order by a.createdAt desc, a.id desc limit :limit offset :offset""")
	List<Article> findLatestByTag(String tag, int limit, long offset);

	@Query("select count(a) from Article a join a.tags t where t.name = :tag")
	long countByTag(String tag);

	@Query("select a from Article a join fetch a.author where a.slug = :slug")
	Optional<Article> findBySlug(String slug);

	boolean existsBySlug(String slug);

	@NativeQuery("select article_id from favorites where user_id = :userId and article_id in (:articleIds)")
	Set<Long> findFavoritedIds(long userId, Collection<Long> articleIds);

	@Modifying(clearAutomatically = true)
	@NativeQuery("insert into favorites (user_id, article_id) values (:userId, :articleId) on conflict do nothing")
	void addFavorite(long userId, long articleId);

	@Modifying(clearAutomatically = true)
	@NativeQuery("delete from favorites where user_id = :userId and article_id = :articleId")
	void removeFavorite(long userId, long articleId);
}
