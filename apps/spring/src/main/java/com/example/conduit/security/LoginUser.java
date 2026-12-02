package com.example.conduit.security;

import java.io.Serializable;

import org.springframework.security.core.AuthenticatedPrincipal;

/** 画面のログインでセッションに保持するユーザー。 */
public record LoginUser(long id, String username) implements AuthenticatedPrincipal, Serializable {

	@Override
	public String getName() {
		return username;
	}
}
