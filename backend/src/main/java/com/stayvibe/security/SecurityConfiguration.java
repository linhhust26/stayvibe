package com.stayvibe.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

import static com.stayvibe.security.Roles.ADMIN;
import static com.stayvibe.security.Roles.CUSTOMER;
import static com.stayvibe.security.Roles.STAFF;
import static com.stayvibe.security.Roles.VENDOR;

/**
 * Spring Boot là <b>OAuth2 Resource Server</b>: không có trang đăng nhập, không lưu session, không giữ mật khẩu.
 * Mỗi request mang header {@code Authorization: Bearer <access_token>} do Keycloak cấp; Spring kiểm tra
 * chữ ký (JWKS), hạn dùng (exp), issuer (iss) và audience (aud = stayvibe-api) rồi map realm role thành authority.
 *
 * <p>Phân quyền 2 lớp:
 * <ol>
 *   <li>URL-based (bên dưới) – role thô: ai được gọi nhóm API nào.</li>
 *   <li>Method/data-based ({@code @PreAuthorize} + {@link HotelAccessPolicy}) – STAFF chỉ thao tác trên chi nhánh
 *       được phân công, VENDOR chỉ trên khách sạn mình sở hữu, CUSTOMER chỉ xem đơn của mình.</li>
 * </ol>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfiguration {

    private final KeycloakJwtAuthenticationConverter keycloakJwtAuthenticationConverter;
    private final SecurityErrorResponseWriter securityErrorResponseWriter;

    @Bean
    public SecurityFilterChain apiSecurityFilterChain(HttpSecurity http) throws Exception {
        http
                // API stateless dùng Bearer token (không dùng cookie) nên không bị CSRF.
                .csrf(AbstractHttpConfigurer::disable)
                // Dùng lại cấu hình CORS của Spring MVC (CorsConfiguration – application.cors.allowed-origins).
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error", "/actuator/health").permitAll()
                        // Handshake WebSocket mở; xác thực JWT diễn ra ở frame STOMP CONNECT (StompAuthenticationInterceptor).
                        .requestMatchers("/ws/**").permitAll()

                        // ---- Công khai: duyệt & tìm kiếm khách sạn, báo giá
                        .requestMatchers(HttpMethod.GET, "/api/v1/hotels/**", "/api/v1/catalog/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/bookings/quote").permitAll()

                        // ---- Đặt phòng: bắt buộc JWT hợp lệ với role CUSTOMER
                        .requestMatchers(HttpMethod.POST, "/api/v1/bookings").hasRole(CUSTOMER)
                        // Xem / hủy đơn: đăng nhập + kiểm tra quyền sở hữu ở tầng service (BookingAccessPolicy)
                        .requestMatchers("/api/v1/bookings/**").authenticated()

                        // ---- Back-office theo role
                        .requestMatchers("/api/v1/staff/**").hasAnyRole(STAFF, VENDOR, ADMIN)
                        .requestMatchers("/api/v1/vendor/**").hasAnyRole(VENDOR, ADMIN)
                        .requestMatchers("/api/v1/admin/**").hasRole(ADMIN)

                        .requestMatchers("/api/v1/me").authenticated()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(resourceServer -> resourceServer
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakJwtAuthenticationConverter))
                        .authenticationEntryPoint(securityErrorResponseWriter)
                        .accessDeniedHandler(securityErrorResponseWriter))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(securityErrorResponseWriter)
                        .accessDeniedHandler(securityErrorResponseWriter));
        return http.build();
    }
}
