package com.shelfwise.order.web;

import com.shelfwise.order.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AppProperties props;

    public WebConfig(AppProperties props) {
        this.props = props;
    }

    /** Let the frontend (a different port = a different "origin") call this API. */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(props.corsOrigin())
                .allowedMethods("GET", "POST")
                .allowedHeaders("*");
    }

    /** Log one line per request: method, path, status, time taken. */
    @Bean
    OncePerRequestFilter requestLoggingFilter() {
        Logger log = LoggerFactory.getLogger("request");
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                    throws ServletException, IOException {
                long start = System.currentTimeMillis();
                try {
                    chain.doFilter(req, res);
                } finally {
                    log.info("{} {} {} {}ms", req.getMethod(), req.getRequestURI(), res.getStatus(),
                            System.currentTimeMillis() - start);
                }
            }
        };
    }
}
