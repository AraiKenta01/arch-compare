package com.example.conduit.api;

import java.util.List;
import java.util.Map;

import com.example.conduit.domain.User;
import com.example.conduit.domain.UserRepository;
import com.example.conduit.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class UserApiController {

	record LoginRequest(@NotNull(message = "can't be blank") @Valid Credentials user) {
	}

	// password は受け取るが検証しない(簡易ログイン)
	record Credentials(
			@NotBlank(message = "can't be blank") @Email(message = "is invalid") String email,
			String password) {
	}

	record UserResponse(UserBody user) {
	}

	record UserBody(String email, String token, String username, String bio, String image) {
	}

	private final UserRepository users;
	private final JwtService jwt;

	UserApiController(UserRepository users, JwtService jwt) {
		this.users = users;
		this.jwt = jwt;
	}

	@PostMapping("/users/login")
	UserResponse login(@Valid @RequestBody LoginRequest request) {
		User user = users.findByEmail(request.user().email())
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, Map.of("credentials", List.of("invalid"))));
		return response(user, jwt.issue(user.getId()));
	}

	@GetMapping("/user")
	UserResponse current(@AuthenticationPrincipal Jwt principal) {
		User user = users.findById(Long.parseLong(principal.getSubject()))
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, Map.of("token", List.of("is invalid"))));
		return response(user, principal.getTokenValue());
	}

	private static UserResponse response(User user, String token) {
		return new UserResponse(new UserBody(user.getEmail(), token, user.getUsername(), user.getBio(), user.getImage()));
	}
}
