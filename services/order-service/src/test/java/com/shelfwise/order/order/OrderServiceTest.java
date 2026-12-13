package com.shelfwise.order.order;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shelfwise.order.auth.JwtVerifier.AuthUser;
import com.shelfwise.order.catalog.CatalogClient;
import com.shelfwise.order.catalog.CatalogClient.ReservedItem;
import com.shelfwise.order.order.OrderDtos.CreateOrderRequest;
import com.shelfwise.order.order.OrderDtos.ItemRequest;
import com.shelfwise.order.order.OrderDtos.OrderDto;
import com.shelfwise.order.web.ApiException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

/**
 * Unit tests with fake ("mock") collaborators: no database, no catalog-service.
 */
class OrderServiceTest {

    private final CatalogClient catalog = mock(CatalogClient.class);
    private final OrderRepository repo = mock(OrderRepository.class);
    private final OrderService service = new OrderService(catalog, repo);
    private final AuthUser user = new AuthUser(7, "ada@example.com", "Ada", "customer");

    @Test
    void emptyCartIsRejectedBeforeCallingCatalog() {
        var e = assertThrows(ApiException.class, () -> service.placeOrder(user, new CreateOrderRequest(List.of())));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatus());
        verify(catalog, never()).reserve(any());
    }

    @Test
    void quantityOutOfRangeIsRejected() {
        for (int bad : new int[] {0, -1, OrderService.MAX_QUANTITY + 1}) {
            var req = new CreateOrderRequest(List.of(new ItemRequest(1L, bad)));
            assertThrows(ApiException.class, () -> service.placeOrder(user, req), "quantity " + bad);
        }
    }

    @Test
    void totalUsesCatalogPricesNotBrowserInput() {
        var items = List.of(new ItemRequest(1L, 2), new ItemRequest(2L, 1));
        when(catalog.reserve(items)).thenReturn(List.of(
                new ReservedItem(1, "Emma", new BigDecimal("8.49"), 2),
                new ReservedItem(2, "Dracula", new BigDecimal("8.99"), 1)));
        when(repo.save(eq(7L), eq("PAID"), any(), any())).thenReturn(100L);
        when(repo.findByIdForUser(100L, 7L)).thenReturn(Optional.of(
                new OrderDto(100, "PAID", new BigDecimal("25.97"), Instant.now(), List.of())));

        service.placeOrder(user, new CreateOrderRequest(items));

        // 2 x 8.49 + 1 x 8.99 = 25.97
        verify(repo).save(eq(7L), eq("PAID"), eq(new BigDecimal("25.97")), any());
    }

    @Test
    void stockIsReleasedWhenSavingTheOrderFails() {
        var items = List.of(new ItemRequest(1L, 1));
        when(catalog.reserve(items)).thenReturn(List.of(new ReservedItem(1, "Emma", new BigDecimal("8.49"), 1)));
        when(repo.save(anyLong(), any(), any(), any())).thenThrow(new RuntimeException("database down"));

        assertThrows(RuntimeException.class, () -> service.placeOrder(user, new CreateOrderRequest(items)));

        // The compensating action ran: stock was given back.
        verify(catalog).release(items);
    }
}
