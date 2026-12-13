package com.shelfwise.order.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** The JSON shapes this API receives and returns (records = small immutable data classes). */
public final class OrderDtos {

    private OrderDtos() {
    }

    /** POST /api/orders body: { "items": [ { "bookId": 3, "quantity": 2 } ] } */
    public record CreateOrderRequest(List<ItemRequest> items) {
    }

    public record ItemRequest(Long bookId, Integer quantity) {
    }

    public record OrderItemDto(long bookId, String title, BigDecimal unitPrice, int quantity) {
    }

    public record OrderDto(long id, String status, BigDecimal total, Instant createdAt, List<OrderItemDto> items) {
    }
}
