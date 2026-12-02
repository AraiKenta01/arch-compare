package com.example.conduit.domain;

import java.util.List;

public record ArticlePage(List<ArticleView> articles, long total) {
}
