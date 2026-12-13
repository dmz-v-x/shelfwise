package com.shelfwise.order.catalog;

import com.shelfwise.order.AppProperties;
import com.shelfwise.order.order.OrderDtos.ItemRequest;
import com.shelfwise.order.web.ApiException;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * Talks to catalog-service over HTTP. This is how microservices share data:
 * through each other's APIs, never each other's databases.
 */
@Component
public class CatalogClient {

    private static final Logger log = LoggerFactory.getLogger(CatalogClient.class);

    private final RestClient http;

    public CatalogClient(AppProperties props) {
        // Always set timeouts on calls to other services. Without them, one
        // slow service can hang every thread in this one.
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(5));

        this.http = RestClient.builder()
                .baseUrl(props.catalogUrl())
                .defaultHeader("X-Internal-Token", props.internalToken())
                .requestFactory(factory)
                .build();
    }

    /** One reserved line, with the price and title according to the catalog. */
    public record ReservedItem(long bookId, String title, BigDecimal price, int quantity) {
    }

    private record ReserveResponse(List<ReservedItem> items) {
    }

    /**
     * Takes stock for every item (all or nothing).
     * @throws ApiException 409/404 with catalog's message (e.g. not enough stock), or 503 if catalog is down
     */
    public List<ReservedItem> reserve(List<ItemRequest> items) {
        try {
            ReserveResponse res = http.post()
                    .uri("/api/internal/stock/reserve")
                    .body(Map.of("items", items))
                    .retrieve()
                    .body(ReserveResponse.class);
            return res.items();
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            if (status == 409 || status == 404) {
                // Pass the catalog's friendly message on to the shopper.
                Map<?, ?> body = e.getResponseBodyAs(Map.class);
                String message = body != null && body.get("error") != null ? body.get("error").toString() : "Stock problem";
                throw new ApiException(HttpStatus.valueOf(status), message);
            }
            log.error("catalog-service returned {} on reserve", status);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Catalog service error");
        } catch (ResourceAccessException e) {
            log.error("catalog-service unreachable: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Catalog service is unavailable, please try again");
        }
    }

    /** Gives stock back. Used when saving the order fails after reserving. */
    public void release(List<ItemRequest> items) {
        try {
            http.post().uri("/api/internal/stock/release").body(Map.of("items", items)).retrieve().toBodilessEntity();
        } catch (Exception e) {
            // If this also fails, stock stays too low until someone fixes it.
            // Real systems retry from a queue; we log loudly so it's visible.
            log.error("FAILED to release stock for {}: {}", items, e.getMessage());
        }
    }
}
