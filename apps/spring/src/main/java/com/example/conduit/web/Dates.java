package com.example.conduit.web;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.stereotype.Component;

/** テンプレートから `${@dates.format(...)}` で使う。 */
@Component("dates")
class Dates {

	private static final DateTimeFormatter FORMAT = DateTimeFormatter
			.ofPattern("MMMM d, yyyy", Locale.US)
			.withZone(ZoneId.of("Asia/Tokyo"));

	public String format(Instant instant) {
		return FORMAT.format(instant);
	}
}
