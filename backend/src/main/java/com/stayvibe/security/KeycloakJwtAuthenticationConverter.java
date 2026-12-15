package com.stayvibe.security;

import com.stayvibe.user.entity.UserRole;
import com.stayvibe.user.entity.UserStatus;
import com.stayvibe.user.repository.UserRepository;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.convert.converter.Converter;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Chuyển JWT của Keycloak thành Authentication của Spring Security.
 *
 * <p>Keycloak đặt role ở hai nơi:
 * <pre>
 * "realm_access":    { "roles": ["CUSTOMER", "offline_access", ...] }
 * "resource_access": { "stayvibe-api": { "roles": [...] } }
 * </pre>
 * Converter mặc định của Spring chỉ đọc claim "scope" nên phải tự viết. Chỉ 4 role nghiệp vụ được giữ lại
 * (whitelist), các role kỹ thuật như offline_access/uma_authorization bị bỏ qua.
 */
@Component
public class KeycloakJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private static final Set<String> BUSINESS_ROLES = Arrays.stream(UserRole.values())
            .map(Enum::name)
            .collect(Collectors.toUnmodifiableSet());

    private final String apiClientId;
    private final UserRepository users;

    public KeycloakJwtAuthenticationConverter(@Value("${spring.security.oauth2.resourceserver.jwt.audiences}") String apiClientId,
                                               UserRepository users) {
        this.apiClientId = apiClientId;
        this.users = users;
    }

    @Override
    public AbstractAuthenticationToken convert(@NonNull Jwt jwt) {
        users.findByKeycloakId(jwt.getSubject()).ifPresent(account -> {
            boolean revoked = account.getAuthRevokedAt() != null &&
                    (jwt.getIssuedAt() == null || !jwt.getIssuedAt().isAfter(account.getAuthRevokedAt()));
            if (revoked || account.getStatus() == UserStatus.SUSPENDED || account.getStatus() == UserStatus.DELETED) {
                throw new OAuth2AuthenticationException(new OAuth2Error("invalid_token", "Phiên đăng nhập đã bị thu hồi", null));
            }
        });
        Collection<GrantedAuthority> authorities = Stream
                .concat(realmRoles(jwt).stream(), clientRoles(jwt).stream())
                .filter(BUSINESS_ROLES::contains)
                .map(role -> (GrantedAuthority) new SimpleGrantedAuthority(Roles.PREFIX + role))
                .collect(Collectors.toCollection(LinkedHashSet::new));

        String principalName = jwt.getClaimAsString("preferred_username");
        return new JwtAuthenticationToken(jwt, authorities, principalName != null ? principalName : jwt.getSubject());
    }

    private static Collection<String> realmRoles(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        return realmAccess == null ? Set.of() : toStringCollection(realmAccess.get("roles"));
    }

    private Collection<String> clientRoles(Jwt jwt) {
        Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
        if (resourceAccess == null || !(resourceAccess.get(apiClientId) instanceof Map<?, ?> clientAccess)) {
            return Set.of();
        }
        return toStringCollection(clientAccess.get("roles"));
    }

    private static Collection<String> toStringCollection(Object value) {
        if (!(value instanceof Collection<?> collection)) {
            return Set.of();
        }
        return collection.stream().map(String::valueOf).toList();
    }
}
