package com.example.conduit.security;

import java.util.List;

import com.example.conduit.domain.UserRepository;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** 簡易ログイン。仕様によりパスワードは検証せず、メールアドレスの存在だけを確認する。 */
@Component
class EmailAuthenticationProvider implements AuthenticationProvider {

	private final UserRepository users;

	EmailAuthenticationProvider(UserRepository users) {
		this.users = users;
	}

	@Override
	public Authentication authenticate(Authentication authentication) {
		return users.findByEmail(authentication.getName())
				.map(user -> UsernamePasswordAuthenticationToken.authenticated(
						new LoginUser(user.getId(), user.getUsername()), null, List.of()))
				.orElseThrow(() -> new BadCredentialsException("email or password is invalid"));
	}

	@Override
	public boolean supports(Class<?> authentication) {
		return UsernamePasswordAuthenticationToken.class.isAssignableFrom(authentication);
	}
}
