package com.shelfwise.order.order;

import com.shelfwise.order.auth.JwtVerifier;
import com.shelfwise.order.order.OrderDtos.CreateOrderRequest;
import com.shelfwise.order.order.OrderDtos.OrderDto;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** HTTP layer only: read the request, check the user, call OrderService. */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final JwtVerifier jwt;
    private final OrderService service;

    public OrderController(JwtVerifier jwt, OrderService service) {
        this.jwt = jwt;
        this.service = service;
    }

    /** POST /api/orders  { "items": [ { "bookId": 3, "quantity": 2 } ] } */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    OrderDto create(@RequestHeader(value = "Authorization", required = false) String auth,
                    @RequestBody CreateOrderRequest request) {
        return service.placeOrder(jwt.requireUser(auth), request);
    }

    /** GET /api/orders  (the signed-in user's orders) */
    @GetMapping
    List<OrderDto> list(@RequestHeader(value = "Authorization", required = false) String auth) {
        return service.listOrders(jwt.requireUser(auth));
    }

    /** GET /api/orders/7 */
    @GetMapping("/{id}")
    OrderDto get(@RequestHeader(value = "Authorization", required = false) String auth, @PathVariable long id) {
        return service.getOrder(jwt.requireUser(auth), id);
    }
}
