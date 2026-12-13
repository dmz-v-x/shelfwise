package com.shelfwise.order.web;

import org.springframework.http.HttpStatus;

/**
 * An error we expect and want to show the caller, with the HTTP status to use.
 * Example: throw new ApiException(HttpStatus.BAD_REQUEST, "Cart is empty");
 */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
