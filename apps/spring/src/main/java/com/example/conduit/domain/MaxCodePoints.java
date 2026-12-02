package com.example.conduit.domain;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** 文字数の上限。@Size は UTF-16 の長さで数えるため、DB の VARCHAR と同じコードポイントで数える。 */
@Documented
@Constraint(validatedBy = MaxCodePoints.Validator.class)
@Target({ ElementType.FIELD, ElementType.RECORD_COMPONENT, ElementType.PARAMETER, ElementType.TYPE_USE })
@Retention(RetentionPolicy.RUNTIME)
public @interface MaxCodePoints {

	int value();

	String message() default "is too long (maximum is {value} characters)";

	Class<?>[] groups() default {};

	Class<? extends Payload>[] payload() default {};

	class Validator implements ConstraintValidator<MaxCodePoints, String> {

		private int max;

		@Override
		public void initialize(MaxCodePoints constraint) {
			this.max = constraint.value();
		}

		@Override
		public boolean isValid(String value, ConstraintValidatorContext context) {
			return value == null || value.codePointCount(0, value.length()) <= max;
		}
	}
}
