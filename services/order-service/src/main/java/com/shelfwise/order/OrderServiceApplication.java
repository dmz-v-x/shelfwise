package com.shelfwise.order;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Entry point. Spring Boot scans this package and its sub-packages, creates
 * one instance of every @Component / @Service / @Repository / @RestController,
 * and passes them into each other's constructors ("dependency injection").
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class OrderServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }
}
