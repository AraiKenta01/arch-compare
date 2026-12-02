package com.example.conduit.api;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;

class ApiException extends RuntimeException {

	final HttpStatus status;
	final Map<String, List<String>> errors;

	ApiException(HttpStatus status, Map<String, List<String>> errors) {
		this.status = status;
		this.errors = errors;
	}
}
