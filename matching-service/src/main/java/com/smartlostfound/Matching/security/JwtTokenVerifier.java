package com.smartlostfound.Matching.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/**
 * Validates HS256 JWT tokens issued by item-service (/api/auth/login or /register).
 */
@Component
public class JwtTokenVerifier {

    private static final String DEFAULT_SECRET = "smart-lost-found-secret-token-key-master-2026-secure";
    private final String secretKey;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public JwtTokenVerifier(@Value("${jwt.secret:${JWT_SECRET_KEY:" + DEFAULT_SECRET + "}}") String secretKey) {
        this.secretKey = (secretKey != null && !secretKey.isBlank()) ? secretKey : DEFAULT_SECRET;
    }

    public Long requireAuthenticatedUserId(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification requise.");
        }
        String token = authorizationHeader.substring("Bearer ".length()).trim();
        if (token.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token JWT manquant.");
        }

        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token JWT invalide.");
        }

        try {
            String signingInput = parts[0] + "." + parts[1];
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expectedSig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
            byte[] providedSig = Base64.getUrlDecoder().decode(parts[2]);

            if (!MessageDigest.isEqual(expectedSig, providedSig)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Signature JWT invalide.");
            }

            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            Map<String, Object> header = objectMapper.readValue(headerBytes, new TypeReference<>() {});
            if (!"HS256".equals(header.get("alg"))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Algorithme JWT non supporté.");
            }

            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            Map<String, Object> payload = objectMapper.readValue(payloadBytes, new TypeReference<>() {});

            Object expObj = payload.get("exp");
            if (expObj instanceof Number expNum) {
                long exp = expNum.longValue();
                if (Instant.now().getEpochSecond() > exp) {
                    throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expirée.");
                }
            }

            Object subObj = payload.get("sub");
            if (subObj == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiant utilisateur manquant dans le token.");
            }
            return Long.parseLong(String.valueOf(subObj));
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token JWT invalide ou expiré.");
        }
    }

    public void assertSameUser(String authorizationHeader, Long targetUserId) {
        Long authUserId = requireAuthenticatedUserId(authorizationHeader);
        if (targetUserId == null || !authUserId.equals(targetUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé aux données d'un autre utilisateur.");
        }
    }
}
