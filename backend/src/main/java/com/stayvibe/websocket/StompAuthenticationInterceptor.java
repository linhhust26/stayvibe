package com.stayvibe.websocket;

import com.stayvibe.security.HotelAccessPolicy;
import com.stayvibe.security.KeycloakJwtAuthenticationConverter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.stereotype.Component;

/**
 * Bảo mật kênh WebSocket. Trình duyệt không gửi được header Authorization khi mở WebSocket, nên token
 * được gửi trong frame STOMP CONNECT ({@code Authorization: Bearer ...}) và kiểm tra bằng CHÍNH JwtDecoder
 * của Resource Server (chữ ký, exp, iss, aud).
 * <ul>
 *   <li>CONNECT: bắt buộc JWT hợp lệ.</li>
 *   <li>SUBSCRIBE: chỉ cho phép {@code /topic/hotels.{id}.bookings} khi người dùng vận hành được chi nhánh đó.</li>
 *   <li>SEND: không có destination ứng dụng nào – từ chối (kênh chỉ một chiều server → client).</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StompAuthenticationInterceptor implements ChannelInterceptor {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtDecoder jwtDecoder;
    private final KeycloakJwtAuthenticationConverter jwtAuthenticationConverter;
    private final HotelAccessPolicy hotelAccessPolicy;

    @Override
    public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        switch (accessor.getCommand()) {
            case CONNECT, STOMP -> accessor.setUser(authenticate(accessor));
            case SUBSCRIBE -> authorizeSubscription(accessor);
            case SEND -> throw new MessageDeliveryException("Kênh thông báo chỉ cho phép nhận");
            default -> {
                // DISCONNECT, UNSUBSCRIBE, ACK... không cần kiểm tra
            }
        }
        return message;
    }

    private Authentication authenticate(StompHeaderAccessor accessor) {
        String authorization = accessor.getFirstNativeHeader("Authorization");
        if (authorization == null || !authorization.startsWith(BEARER_PREFIX)) {
            throw new MessageDeliveryException("Thiếu access token trong frame CONNECT");
        }
        try {
            return jwtAuthenticationConverter.convert(jwtDecoder.decode(authorization.substring(BEARER_PREFIX.length())));
        } catch (JwtException | OAuth2AuthenticationException exception) {
            log.debug("Từ chối kết nối WebSocket: {}", exception.getMessage());
            throw new MessageDeliveryException("Access token không hợp lệ hoặc đã hết hạn");
        }
    }

    private void authorizeSubscription(StompHeaderAccessor accessor) {
        if (!(accessor.getUser() instanceof Authentication authentication)) {
            throw new MessageDeliveryException("Chưa xác thực");
        }
        Long hotelId = HotelNotificationDestinations.parseHotelId(accessor.getDestination())
                .orElseThrow(() -> new MessageDeliveryException("Kênh không tồn tại: " + accessor.getDestination()));
        for (String header : accessor.toNativeHeaderMap().keySet()) {
            if (!java.util.Set.of("id", "destination", "receipt", "ack").contains(header)) {
                throw new MessageDeliveryException("Header SUBSCRIBE không được phép");
            }
        }
        if (!hotelAccessPolicy.canOperate(authentication, hotelId)) {
            log.warn("{} bị từ chối subscribe kênh chi nhánh {}", authentication.getName(), hotelId);
            throw new MessageDeliveryException("Bạn không vận hành chi nhánh này");
        }
    }
}
