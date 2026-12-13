package com.shelfwise.order;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** The "app.*" settings from application.properties, as one typed object. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(String jwtSecret, String catalogUrl, String internalToken, String corsOrigin) {
}
