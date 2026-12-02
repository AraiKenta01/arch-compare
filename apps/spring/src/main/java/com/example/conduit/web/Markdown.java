package com.example.conduit.web;

import org.commonmark.parser.Parser;
import org.commonmark.renderer.html.HtmlRenderer;
import org.springframework.stereotype.Component;

@Component
class Markdown {

	private final Parser parser = Parser.builder().build();

	// 本文中の HTML はエスケープし、javascript: などの URL は取り除く
	private final HtmlRenderer renderer = HtmlRenderer.builder()
			.escapeHtml(true)
			.sanitizeUrls(true)
			.build();

	String toHtml(String source) {
		return renderer.render(parser.parse(source));
	}
}
