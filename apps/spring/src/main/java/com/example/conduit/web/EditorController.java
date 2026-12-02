package com.example.conduit.web;

import java.util.Comparator;
import java.util.List;

import com.example.conduit.domain.ArticleDraft;
import com.example.conduit.domain.ArticleService;
import com.example.conduit.domain.ArticleView;
import com.example.conduit.security.LoginUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/editor")
class EditorController {

	private static final List<String> FIELD_ORDER = List.of("title", "description", "body", "tagList");

	private final ArticleService articles;

	EditorController(ArticleService articles) {
		this.articles = articles;
	}

	@GetMapping
	String newArticle(Model model) {
		model.addAttribute("draft", ArticleDraft.empty());
		return "editor";
	}

	@PostMapping
	String create(@Valid @ModelAttribute("draft") ArticleDraft draft, BindingResult binding,
			@AuthenticationPrincipal LoginUser user, Model model, RedirectAttributes redirect) {
		if (binding.hasErrors()) {
			return showErrors(binding, model);
		}
		return toArticle(articles.create(draft, user.id()), redirect);
	}

	@GetMapping("/{slug}")
	String editArticle(@PathVariable String slug, @AuthenticationPrincipal LoginUser user, Model model) {
		model.addAttribute("draft", ArticleDraft.of(articles.getOwn(slug, user.id())));
		model.addAttribute("slug", slug);
		return "editor";
	}

	@PostMapping("/{slug}")
	String update(@PathVariable String slug, @Valid @ModelAttribute("draft") ArticleDraft draft, BindingResult binding,
			@AuthenticationPrincipal LoginUser user, Model model, RedirectAttributes redirect) {
		articles.getOwn(slug, user.id());
		if (binding.hasErrors()) {
			model.addAttribute("slug", slug);
			return showErrors(binding, model);
		}
		return toArticle(articles.update(slug, draft, user.id()), redirect);
	}

	private static String showErrors(BindingResult binding, Model model) {
		model.addAttribute("errors", binding.getFieldErrors().stream()
				.sorted(Comparator.comparingInt(e -> FIELD_ORDER.indexOf(fieldName(e))))
				.map(e -> (fieldName(e).equals("tagList") ? "tag" : fieldName(e)) + " " + e.getDefaultMessage())
				.distinct()
				.toList());
		return "editor";
	}

	private static String fieldName(FieldError error) {
		return error.getField().replaceAll("\\[.*", "");
	}

	private static String toArticle(ArticleView article, RedirectAttributes redirect) {
		redirect.addAttribute("slug", article.slug());
		return "redirect:/article/{slug}";
	}
}
