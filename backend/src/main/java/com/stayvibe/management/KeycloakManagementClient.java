package com.stayvibe.management;

import com.stayvibe.user.entity.UserRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class KeycloakManagementClient {
    private final RestClient client;
    private final String realm;
    private final String clientId;
    private final String clientSecret;
    private final boolean configured;

    public KeycloakManagementClient(
            @Value("${application.keycloak-management.base-uri:}") String baseUri,
            @Value("${application.keycloak-management.realm:stayvibe}") String realm,
            @Value("${application.keycloak-management.client-id:}") String clientId,
            @Value("${application.keycloak-management.client-secret:}") String clientSecret
    ) {
        this.realm = realm;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.configured = !baseUri.isBlank() && !clientId.isBlank() && !clientSecret.isBlank();
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build());
        factory.setReadTimeout(Duration.ofSeconds(6));
        this.client = RestClient.builder().baseUrl(baseUri).requestFactory(factory).build();
    }

    String token() {
        if (!configured) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa cấu hình dịch vụ quản trị Keycloak");
        }
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        Token response = call(() -> client.post().uri("/realms/{realm}/protocol/openid-connect/token", realm)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(Token.class));
        if (response == null || response.access_token() == null) throw upstreamError();
        return response.access_token();
    }

    List<RealmUser> listAdmins(String token, int offset) {
        return call(() -> client.get().uri(
                "/admin/realms/{realm}/roles/ADMIN/users?first={offset}&max=50&briefRepresentation=false", realm, offset)
                .headers(headers -> headers.setBearerAuth(token)).retrieve()
                .body(new ParameterizedTypeReference<List<RealmUser>>() {}));
    }

    List<RealmRole> roles(String token, String subject, boolean effective) {
        String endpoint = "/admin/realms/{realm}/users/{subject}/role-mappings/realm" + (effective ? "/composite" : "");
        return call(() -> client.get().uri(endpoint, realm, subject).headers(headers -> headers.setBearerAuth(token))
                .retrieve().body(new ParameterizedTypeReference<List<RealmRole>>() {}));
    }

    void setEnabled(String token, String subject, boolean enabled) {
        call(() -> client.put().uri("/admin/realms/{realm}/users/{subject}", realm, subject)
                .headers(headers -> headers.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("enabled", enabled)).retrieve().toBodilessEntity());
    }

    void setBusinessRole(String token, String subject, UserRole desired, List<RealmRole> existing) {
        List<RealmRole> removed = existing.stream()
                .filter(role -> isBusinessRole(role.name()) && !role.name().equals(desired.name())).toList();
        RealmRole added = existing.stream().anyMatch(role -> role.name().equals(desired.name())) ? null
                : call(() -> client.get().uri("/admin/realms/{realm}/roles/{role}", realm, desired.name())
                        .headers(headers -> headers.setBearerAuth(token)).retrieve().body(RealmRole.class));
        if (added != null) updateMappings(token, subject, List.of(added), HttpMethod.POST);
        try {
            if (!removed.isEmpty()) updateMappings(token, subject, removed, HttpMethod.DELETE);
        } catch (ResponseStatusException failure) {
            if (added != null) {
                try {
                    updateMappings(token, subject, List.of(added), HttpMethod.DELETE);
                } catch (ResponseStatusException reconciliationFailure) {
                    failure.addSuppressed(reconciliationFailure);
                }
            }
            throw failure;
        }
    }

    private void updateMappings(String token, String subject, List<RealmRole> roles, HttpMethod action) {
        call(() -> client.method(action).uri("/admin/realms/{realm}/users/{subject}/role-mappings/realm", realm, subject)
                .headers(headers -> headers.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                .body(roles).retrieve().toBodilessEntity());
    }

    private static boolean isBusinessRole(String role) {
        for (UserRole candidate : UserRole.values()) if (candidate.name().equals(role)) return true;
        return false;
    }

    private static <T> T call(java.util.function.Supplier<T> request) {
        try {
            return request.get();
        } catch (RestClientException failure) {
            // Upstream response bodies can contain identity metadata.
            throw upstreamError();
        }
    }

    private static ResponseStatusException upstreamError() {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Không thể đồng bộ với Keycloak, vui lòng kiểm tra cấu hình dịch vụ");
    }

    record Token(String access_token) {}
    record RealmUser(String id, Boolean enabled) {}
    record RealmRole(String id, String name) {}
}
