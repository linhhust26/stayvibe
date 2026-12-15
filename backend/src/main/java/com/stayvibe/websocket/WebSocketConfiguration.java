package com.stayvibe.websocket;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * STOMP over WebSocket tại {@code ws://host:8080/ws}. Simple broker trong bộ nhớ là đủ cho một instance;
 * khi scale nhiều instance backend, thay {@code enableSimpleBroker} bằng {@code enableStompBrokerRelay}
 * trỏ tới plugin rabbitmq_stomp để mọi instance cùng phát tới mọi client.
 */
@Configuration
@EnableWebSocketMessageBroker
@Order(Ordered.HIGHEST_PRECEDENCE + 99)
@RequiredArgsConstructor
public class WebSocketConfiguration implements WebSocketMessageBrokerConfigurer {

    private final StompAuthenticationInterceptor stompAuthenticationInterceptor;

    @Value("${application.cors.allowed-origins}")
    private String[] allowedOrigins;

    @Value("${application.stomp.relay-enabled}")
    private boolean relayEnabled;
    @Value("${application.stomp.host}")
    private String relayHost;
    @Value("${application.stomp.port}")
    private int relayPort;
    @Value("${application.stomp.username}")
    private String relayUsername;
    @Value("${application.stomp.password}")
    private String relayPassword;
    @Value("${application.stomp.virtual-host}")
    private String relayVirtualHost;

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").setAllowedOrigins(allowedOrigins);
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        if (relayEnabled) {
            registry.enableStompBrokerRelay("/topic")
                    .setRelayHost(relayHost)
                    .setRelayPort(relayPort)
                    .setVirtualHost(relayVirtualHost)
                    .setClientLogin(relayUsername)
                    .setClientPasscode(relayPassword)
                    .setSystemLogin(relayUsername)
                    .setSystemPasscode(relayPassword);
        } else {
            registry.enableSimpleBroker("/topic");
        }
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(stompAuthenticationInterceptor);
    }
}
