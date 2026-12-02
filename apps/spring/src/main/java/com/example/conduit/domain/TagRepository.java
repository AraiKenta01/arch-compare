package com.example.conduit.domain;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.NativeQuery;
import org.springframework.data.jpa.repository.Query;

public interface TagRepository extends JpaRepository<Tag, Long> {

	Tag findByName(String name);

	@Modifying
	@NativeQuery("insert into tags (name) values (:name) on conflict (name) do nothing")
	void insertIfAbsent(String name);

	@Query("select t.name from Article a join a.tags t group by t.name order by count(a) desc, t.name limit 10")
	List<String> findPopularNames();
}
