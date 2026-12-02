package com.example.conduit.domain;

import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;

final class Slugs {

	private static final Pattern SEPARATORS = Pattern.compile("[^\\p{L}\\p{M}\\p{N}]+");
	private static final Pattern EDGE_HYPHENS = Pattern.compile("^-|-$");

	private Slugs() {
	}

	static String unique(String title, Predicate<String> taken) {
		String hyphenated = SEPARATORS.matcher(title.toLowerCase(Locale.ROOT)).replaceAll("-");
		String trimmed = EDGE_HYPHENS.matcher(hyphenated).replaceAll("");
		String base = trimmed.isEmpty() ? "article" : trimmed;
		String slug = base;
		for (int n = 2; taken.test(slug); n++) {
			slug = base + "-" + n;
		}
		return slug;
	}
}
