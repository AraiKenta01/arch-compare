package com.example.conduit.api;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

import com.example.conduit.domain.ArticleNotFoundException;
import com.example.conduit.domain.NotArticleAuthorException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** エラーは RealWorld の `{"errors": {"<field>": ["<message>"]}}` 形式で返す。 */
@RestControllerAdvice(basePackageClasses = ApiExceptionHandler.class)
class ApiExceptionHandler {

	record ErrorResponse(Map<String, List<String>> errors) {
	}

	@ExceptionHandler
	ResponseEntity<ErrorResponse> handle(ApiException ex) {
		return error(ex.status, ex.errors);
	}

	@ExceptionHandler
	ResponseEntity<ErrorResponse> handle(ArticleNotFoundException ex) {
		return error(HttpStatus.NOT_FOUND, Map.of("article", List.of("not found")));
	}

	@ExceptionHandler
	ResponseEntity<ErrorResponse> handle(NotArticleAuthorException ex) {
		return error(HttpStatus.FORBIDDEN, Map.of("article", List.of("forbidden")));
	}

	@ExceptionHandler
	ResponseEntity<ErrorResponse> handle(MethodArgumentNotValidException ex) {
		Map<String, TreeSet<String>> errors = new LinkedHashMap<>();
		ex.getBindingResult().getFieldErrors()
				.forEach(e -> add(errors, e.getField(), e.getDefaultMessage()));
		return unprocessable(errors);
	}

	@ExceptionHandler
	ResponseEntity<ErrorResponse> handle(ConstraintViolationException ex) {
		Map<String, TreeSet<String>> errors = new LinkedHashMap<>();
		ex.getConstraintViolations()
				.forEach(v -> add(errors, v.getPropertyPath().toString(), v.getMessage()));
		return unprocessable(errors);
	}

	// "user.email" や "tagList[0].<list element>" から末端のフィールド名を取り出す
	private static void add(Map<String, TreeSet<String>> errors, String path, String message) {
		String field = path.replaceAll("\\[.*", "");
		field = field.substring(field.lastIndexOf('.') + 1);
		errors.computeIfAbsent(field, key -> new TreeSet<>()).add(message);
	}

	private static ResponseEntity<ErrorResponse> unprocessable(Map<String, TreeSet<String>> errors) {
		Map<String, List<String>> body = new LinkedHashMap<>();
		errors.forEach((field, messages) -> body.put(field, List.copyOf(messages)));
		return error(HttpStatus.UNPROCESSABLE_CONTENT, body);
	}

	private static ResponseEntity<ErrorResponse> error(HttpStatus status, Map<String, List<String>> errors) {
		return ResponseEntity.status(status).body(new ErrorResponse(errors));
	}
}
