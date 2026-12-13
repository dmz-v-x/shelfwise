package com.shelfwise.order.order;

import com.shelfwise.order.catalog.CatalogClient.ReservedItem;
import com.shelfwise.order.order.OrderDtos.OrderDto;
import com.shelfwise.order.order.OrderDtos.OrderItemDto;
import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** All SQL for orders. `?` placeholders are parameters, so no SQL injection. */
@Repository
public class OrderRepository {

    private final JdbcTemplate jdbc;

    public OrderRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Saves the order and its lines together. @Transactional means: if any
     * INSERT fails, all of them are rolled back, so there's never an order
     * without its items.
     * @return the new order id
     */
    @Transactional
    public long save(long userId, String status, BigDecimal total, List<ReservedItem> items) {
        var keys = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO orders (user_id, status, total) VALUES (?, ?, ?)", Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, userId);
            ps.setString(2, status);
            ps.setBigDecimal(3, total);
            return ps;
        }, keys);
        long orderId = keys.getKey().longValue();

        jdbc.batchUpdate(
                "INSERT INTO order_items (order_id, book_id, title, unit_price, quantity) VALUES (?, ?, ?, ?, ?)",
                items, items.size(), (ps, item) -> {
                    ps.setLong(1, orderId);
                    ps.setLong(2, item.bookId());
                    ps.setString(3, item.title());
                    ps.setBigDecimal(4, item.price());
                    ps.setInt(5, item.quantity());
                });
        return orderId;
    }

    private static final String SELECT_ORDERS = """
            SELECT o.id, o.status, o.total, o.created_at,
                   i.book_id, i.title, i.unit_price, i.quantity
              FROM orders o JOIN order_items i ON i.order_id = o.id
            """;

    /** All of a user's orders, newest first. */
    public List<OrderDto> findByUser(long userId) {
        return query(SELECT_ORDERS + " WHERE o.user_id = ? ORDER BY o.id DESC, i.id", userId);
    }

    /** One order, but only if it belongs to this user. */
    public Optional<OrderDto> findByIdForUser(long orderId, long userId) {
        return query(SELECT_ORDERS + " WHERE o.id = ? AND o.user_id = ? ORDER BY i.id", orderId, userId)
                .stream().findFirst();
    }

    /** The JOIN returns one row per item; group the rows back into orders. */
    private List<OrderDto> query(String sql, Object... args) {
        Map<Long, OrderDto> orders = new LinkedHashMap<>();
        jdbc.query(sql, rs -> {
            long id = rs.getLong("id");
            OrderDto order = orders.computeIfAbsent(id, k -> {
                try {
                    return new OrderDto(k, rs.getString("status"), rs.getBigDecimal("total"),
                            rs.getTimestamp("created_at").toInstant(), new ArrayList<>());
                } catch (java.sql.SQLException e) {
                    throw new IllegalStateException(e);
                }
            });
            order.items().add(new OrderItemDto(rs.getLong("book_id"), rs.getString("title"),
                    rs.getBigDecimal("unit_price"), rs.getInt("quantity")));
        }, args);
        return new ArrayList<>(orders.values());
    }
}
