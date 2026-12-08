package com.smartlostfound.notification.security;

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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Validates HS256 JWT tokens issued by item-service (/api/auth/login or /register)
 * using pure JDK HMAC-SHA256 verification.
 */
@Component
public class JwtTokenVerifier {

    private static final String DEFAULT_SECRET = "smart-lost-found-secret-token-key-master-2026-secure";
    private static final Pattern ALG_PATTERN = Pattern.compile("\"alg\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern SUB_STR_PATTERN = Pattern.compile("\"sub\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern SUB_NUM_PATTERN = Pattern.compile("\"sub\"\\s*:\\s*(\\d+)");
    private static final Pattern EXP_PATTERN = Pattern.compile("\"exp\"\\s*:\\s*(\\d+)");

    private final String secretKey;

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

            String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            Matcher algMatcher = ALG_PATTERN.matcher(headerJson);
            if (!algMatcher.find() || !"HS256".equals(algMatcher.group(1))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Algorithme JWT non supporté.");
            }

            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            Matcher expMatcher = EXP_PATTERN.matcher(payloadJson);
            if (expMatcher.find()) {
                long exp = Long.parseLong(expMatcher.group(1));
                if (Instant.now().getEpochSecond() > exp) {
                    throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expirée.");
                }
            }

            Matcher subStrMatcher = SUB_STR_PATTERN.matcher(payloadJson);
            if (subStrMatcher.find()) {
                return Long.parseLong(subStrMatcher.group(1));
            }
            Matcher subNumMatcher = SUB_NUM_PATTERN.matcher(payloadJson);
            if (subNumMatcher.find()) {
                return Long.parseLong(subNumMatcher.group(1));
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiant utilisateur manquant dans le token.");
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token JWT invalide ou expiré.");
        }
    }

    public void assertSameUser(String authorizationHeader, Long targetUserId) {
        Long authUserId = requireAuthenticatedUserId(authorizationHeader);
        if (targetUserId == null || !authUserId.equals(targetUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé aux notifications d'un autre utilisateur.");
        }
    }
}
