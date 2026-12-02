package com.example.conduit.web;

import com.example.conduit.domain.ArticleService;
import com.example.conduit.domain.ArticleView;
import com.example.conduit.security.LoginUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
@RequestMapping("/article/{slug}")
class ArticleController {

	private final ArticleService articles;
	private final Markdown markdown;

	ArticleController(ArticleService articles, Markdown markdown) {
		this.articles = articles;
		this.markdown = markdown;
	}

	@GetMapping
	String show(@PathVariable String slug, @AuthenticationPrincipal LoginUser user, Model model) {
		Long viewerId = user == null ? null : user.id();
		ArticleView article = articles.get(slug, viewerId);
		model.addAttribute("article", article);
		model.addAttribute("bodyHtml", markdown.toHtml(article.body()));
		model.addAttribute("own", article.isWrittenBy(viewerId));
		return "article";
	}

	/** htmx から呼ぶ。204 + HX-Redirect でブラウザを一覧へ移動させる。 */
	@DeleteMapping
	ResponseEntity<Void> delete(@PathVariable String slug, @AuthenticationPrincipal LoginUser user) {
		articles.delete(slug, user.id());
		return ResponseEntity.noContent().header("HX-Redirect", "/").build();
	}

	@PostMapping("/favorite")
	String favorite(@PathVariable String slug, @RequestParam String view,
			@AuthenticationPrincipal LoginUser user, Model model) {
		return favoriteButton(articles.setFavorite(slug, user.id(), true), view, model);
	}

	@DeleteMapping("/favorite")
	String unfavorite(@PathVariable String slug, @RequestParam String view,
			@AuthenticationPrincipal LoginUser user, Model model) {
		return favoriteButton(articles.setFavorite(slug, user.id(), false), view, model);
	}

	// ページではなく、押されたボタンの HTML だけを返す
	private static String favoriteButton(ArticleView article, String view, Model model) {
		model.addAttribute("article", article);
		return "detail".equals(view) ? "fragments/favorite :: detailUpdate" : "fragments/favorite :: listUpdate";
	}
}
