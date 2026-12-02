package com.example.conduit.web;

import com.example.conduit.domain.ArticlePage;
import com.example.conduit.domain.ArticleService;
import com.example.conduit.security.LoginUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
class HomeController {

	private static final int PAGE_SIZE = 10;

	private final ArticleService articles;

	HomeController(ArticleService articles) {
		this.articles = articles;
	}

	@GetMapping("/")
	String home(@RequestParam(required = false) String tag,
			@RequestParam(defaultValue = "1") int page,
			@AuthenticationPrincipal LoginUser user,
			Model model) {
		String selected = tag == null || tag.isEmpty() ? null : tag;
		int current = Math.max(page, 1);
		ArticlePage result = articles.list(selected, PAGE_SIZE, (long) (current - 1) * PAGE_SIZE,
				user == null ? null : user.id());
		model.addAttribute("articles", result.articles());
		model.addAttribute("pageCount", (int) Math.ceilDiv(result.total(), PAGE_SIZE));
		model.addAttribute("currentPage", current);
		model.addAttribute("tag", selected);
		model.addAttribute("popularTags", articles.popularTags());
		return "home";
	}
}
