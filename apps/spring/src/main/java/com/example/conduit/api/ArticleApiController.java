package com.example.conduit.api;

import java.util.List;
import java.util.Map;
import java.util.Set;

import com.example.conduit.domain.ArticleDraft;
import com.example.conduit.domain.ArticleService;
import com.example.conduit.domain.ArticleView;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@RestController
@RequestMapping("/api")
class ArticleApiController {

	record CreateRequest(@NotNull(message = "can't be blank") NewArticle article) {
	}

	record NewArticle(String title, String description, String body, List<String> tagList) {
	}

	record UpdateRequest(@NotNull(message = "can't be blank") ArticleChanges article) {
	}

	// tagList は「省略(変更しない)」と「null(エラー)」を区別するため JsonNode で受ける
	record ArticleChanges(String title, String description, String body, JsonNode tagList) {
	}

	record TagsResponse(List<String> tags) {
	}

	private final ArticleService articles;
	private final Validator validator;
	private final JsonMapper json;

	ArticleApiController(ArticleService articles, Validator validator, JsonMapper json) {
		this.articles = articles;
		this.validator = validator;
		this.json = json;
	}

	@GetMapping("/articles")
	ArticleResponses.Multiple list(@RequestParam(required = false) String tag,
			@RequestParam(defaultValue = "20") int limit,
			@RequestParam(defaultValue = "0") long offset,
			@AuthenticationPrincipal Jwt jwt) {
		return ArticleResponses.multiple(articles.list(tag, Math.max(limit, 0), Math.max(offset, 0), viewerId(jwt)));
	}

	@GetMapping("/articles/{slug}")
	ArticleResponses.Single get(@PathVariable String slug, @AuthenticationPrincipal Jwt jwt) {
		return ArticleResponses.single(articles.get(slug, viewerId(jwt)));
	}

	@PostMapping("/articles")
	@ResponseStatus(HttpStatus.CREATED)
	ArticleResponses.Single create(@Valid @RequestBody CreateRequest request, @AuthenticationPrincipal Jwt jwt) {
		NewArticle input = request.article();
		ArticleDraft draft = validated(new ArticleDraft(input.title(), input.description(), input.body(), input.tagList()));
		return ArticleResponses.single(articles.create(draft, viewerId(jwt)));
	}

	@PutMapping("/articles/{slug}")
	ArticleResponses.Single update(@PathVariable String slug, @Valid @RequestBody UpdateRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		ArticleChanges changes = request.article();
		ArticleView current = articles.getOwn(slug, viewerId(jwt));
		ArticleDraft draft = validated(new ArticleDraft(
				changes.title() != null ? changes.title() : current.title(),
				changes.description() != null ? changes.description() : current.description(),
				changes.body() != null ? changes.body() : current.body(),
				changes.tagList() != null ? toTagList(changes.tagList()) : current.tagList()));
		return ArticleResponses.single(articles.update(slug, draft, viewerId(jwt)));
	}

	@DeleteMapping("/articles/{slug}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void delete(@PathVariable String slug, @AuthenticationPrincipal Jwt jwt) {
		articles.delete(slug, viewerId(jwt));
	}

	@PostMapping("/articles/{slug}/favorite")
	ArticleResponses.Single favorite(@PathVariable String slug, @AuthenticationPrincipal Jwt jwt) {
		return ArticleResponses.single(articles.setFavorite(slug, viewerId(jwt), true));
	}

	@DeleteMapping("/articles/{slug}/favorite")
	ArticleResponses.Single unfavorite(@PathVariable String slug, @AuthenticationPrincipal Jwt jwt) {
		return ArticleResponses.single(articles.setFavorite(slug, viewerId(jwt), false));
	}

	@GetMapping("/tags")
	TagsResponse tags() {
		return new TagsResponse(articles.popularTags());
	}

	private static Long viewerId(Jwt jwt) {
		return jwt == null ? null : Long.valueOf(jwt.getSubject());
	}

	private List<String> toTagList(JsonNode node) {
		if (!node.isArray()) {
			throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, Map.of("tagList", List.of("is invalid")));
		}
		return json.convertValue(node, new TypeReference<List<String>>() {
		});
	}

	private ArticleDraft validated(ArticleDraft draft) {
		Set<ConstraintViolation<ArticleDraft>> violations = validator.validate(draft);
		if (!violations.isEmpty()) {
			throw new ConstraintViolationException(violations);
		}
		return draft;
	}
}
