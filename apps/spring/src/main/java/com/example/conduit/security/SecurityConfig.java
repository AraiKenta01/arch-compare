package com.example.conduit.security;

import java.io.IOException;
import java.util.List;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.access.AccessDeniedHandlerImpl;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.savedrequest.HttpSessionRequestCache;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.servlet.FlashMap;
import org.springframework.web.servlet.support.SessionFlashMapManager;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
class SecurityConfig {

	/** REST API: セッションを使わず、`Authorization: Token <jwt>` で認証する。 */
	@Bean
	@Order(1)
	SecurityFilterChain apiSecurity(HttpSecurity http) {
		AuthenticationEntryPoint unauthorized = (request, response, ex) -> {
			String reason = request.getHeader(HttpHeaders.AUTHORIZATION) == null ? "is missing" : "is invalid";
			response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
			response.setContentType(MediaType.APPLICATION_JSON_VALUE);
			response.getWriter().write("{\"errors\":{\"token\":[\"" + reason + "\"]}}");
		};
		return http
				.securityMatcher("/api/**")
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(HttpMethod.POST, "/api/users/login").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/articles", "/api/articles/*", "/api/tags").permitAll()
						.anyRequest().authenticated())
				.csrf(AbstractHttpConfigurer::disable)
				.cors(cors -> cors.configurationSource(corsForViteReact()))
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.oauth2ResourceServer(oauth2 -> oauth2
						.bearerTokenResolver(SecurityConfig::resolveToken)
						.authenticationEntryPoint(unauthorized)
						.jwt(jwt -> {
						}))
				.exceptionHandling(errors -> errors.authenticationEntryPoint(unauthorized))
				.build();
	}

	/** 画面: セッション Cookie と CSRF トークン。 */
	@Bean
	@Order(2)
	SecurityFilterChain webSecurity(HttpSecurity http) {
		AuthenticationEntryPoint toLogin = new LoginUrlAuthenticationEntryPoint("/login");
		AccessDeniedHandler denied = new AccessDeniedHandlerImpl();
		// htmx の部分リクエストはログイン画面の HTML を差し込めないので、HX-Redirect でページごと移動させる
		HttpSessionRequestCache requestCache = new HttpSessionRequestCache();
		requestCache.setRequestMatcher(request -> "GET".equals(request.getMethod()) && !isHtmx(request));
		return http
				.authorizeHttpRequests(auth -> auth
						.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
						.requestMatchers(HttpMethod.GET, "/", "/article/*", "/conduit.css", "/webjars/**").permitAll()
						.requestMatchers("/login").permitAll()
						.anyRequest().authenticated())
				.formLogin(form -> form
						.loginPage("/login")
						.usernameParameter("email")
						.failureHandler(SecurityConfig::redirectBackToLogin))
				.logout(logout -> logout.logoutSuccessHandler(redirectHome()))
				.requestCache(cache -> cache.requestCache(requestCache))
				.exceptionHandling(errors -> errors
						.authenticationEntryPoint((request, response, ex) -> {
							if (isHtmx(request)) {
								hxRedirect(response, request.getContextPath() + "/login");
							}
							else {
								toLogin.commence(request, response, ex);
							}
						})
						.accessDeniedHandler((request, response, ex) -> {
							// セッション切れのまま htmx で操作すると CSRF エラーになる
							if (isHtmx(request) && ex instanceof CsrfException) {
								hxRedirect(response, request.getContextPath() + "/login");
							}
							else {
								denied.handle(request, response, ex);
							}
						}))
				.build();
	}

	/** ログイン失敗: メールアドレスだけをフラッシュ属性で次の /login に渡す(パスワードは渡さない)。 */
	private static void redirectBackToLogin(HttpServletRequest request, HttpServletResponse response,
			AuthenticationException ex) throws IOException {
		FlashMap flash = new FlashMap();
		flash.put("email", request.getParameter("email"));
		new SessionFlashMapManager().saveOutputFlashMap(flash, request, response);
		response.sendRedirect(request.getContextPath() + "/login?error");
	}

	private static LogoutSuccessHandler redirectHome() {
		return (request, response, authentication) -> {
			if (isHtmx(request)) {
				hxRedirect(response, request.getContextPath() + "/");
			}
			else {
				response.sendRedirect(request.getContextPath() + "/");
			}
		};
	}

	private static boolean isHtmx(HttpServletRequest request) {
		return "true".equals(request.getHeader("HX-Request"));
	}

	private static void hxRedirect(HttpServletResponse response, String location) throws IOException {
		response.setHeader("HX-Redirect", location);
		response.setStatus(HttpServletResponse.SC_NO_CONTENT);
	}

	private static String resolveToken(HttpServletRequest request) {
		String header = request.getHeader(HttpHeaders.AUTHORIZATION);
		return header != null && header.startsWith("Token ") ? header.substring("Token ".length()).strip() : null;
	}

	/** ②vite-react の本番ビルド確認用(spec/ports.md)。 */
	private static CorsConfigurationSource corsForViteReact() {
		CorsConfiguration cors = new CorsConfiguration();
		cors.setAllowedOrigins(List.of("http://localhost:5173"));
		cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
		cors.setAllowedHeaders(List.of(HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE));
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/api/**", cors);
		return source;
	}
}
