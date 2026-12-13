package com.shelfwise.order.order;

import com.shelfwise.order.auth.JwtVerifier.AuthUser;
import com.shelfwise.order.catalog.CatalogClient;
import com.shelfwise.order.catalog.CatalogClient.ReservedItem;
import com.shelfwise.order.order.OrderDtos.CreateOrderRequest;
import com.shelfwise.order.order.OrderDtos.ItemRequest;
import com.shelfwise.order.order.OrderDtos.OrderDto;
import com.shelfwise.order.web.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/**
 * The checkout logic. Placing an order touches TWO services' data (catalog
 * stock + our orders), and there's no single database transaction that can
 * cover both. So we use a simple "saga":
 *   1. reserve stock in catalog-service (all or nothing)
 *   2. save the order here
 *   3. if step 2 fails, undo step 1 (release the stock)
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    static final int MAX_LINES = 20;
    static final int MAX_QUANTITY = 10;

    private final CatalogClient catalog;
    private final OrderRepository orders;

    public OrderService(CatalogClient catalog, OrderRepository orders) {
        this.catalog = catalog;
        this.orders = orders;
    }

    public OrderDto placeOrder(AuthUser user, CreateOrderRequest request) {
        List<ItemRequest> items = validate(request);

        // 1. Reserve stock. Prices come from the catalog, never from the browser.
        List<ReservedItem> reserved = catalog.reserve(items);
        BigDecimal total = reserved.stream()
                .map(i -> i.price().multiply(BigDecimal.valueOf(i.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        // 2. Save. Payment is simulated, so the order is PAID straight away.
        long orderId;
        try {
            orderId = orders.save(user.id(), "PAID", total, reserved);
        } catch (RuntimeException e) {
            // 3. Compensate: give the stock back, then report the failure.
            log.error("Saving order failed for user {}, releasing stock", user.id(), e);
            catalog.release(items);
            throw e;
        }
        log.info("Order {} placed by user {}: {} line(s), total {}", orderId, user.id(), reserved.size(), total);
        return orders.findByIdForUser(orderId, user.id()).orElseThrow();
    }

    public List<OrderDto> listOrders(AuthUser user) {
        return orders.findByUser(user.id());
    }

    public OrderDto getOrder(AuthUser user, long orderId) {
        return orders.findByIdForUser(orderId, user.id())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    static List<ItemRequest> validate(CreateOrderRequest request) {
        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your cart is empty");
        }
        if (request.items().size() > MAX_LINES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Too many different books in one order (max " + MAX_LINES + ")");
        }
        for (ItemRequest item : request.items()) {
            if (item == null || item.bookId() == null || item.bookId() < 1) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Every item needs a valid bookId");
            }
            if (item.quantity() == null || item.quantity() < 1 || item.quantity() > MAX_QUANTITY) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Quantity must be between 1 and " + MAX_QUANTITY);
            }
        }
        return request.items();
    }
}
