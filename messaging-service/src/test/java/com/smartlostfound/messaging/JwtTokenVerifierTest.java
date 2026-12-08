package com.smartlostfound.messaging;

import com.smartlostfound.messaging.security.JwtTokenVerifier;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenVerifierTest {

    private static final String TEST_SECRET = "test-unit-only-jwt-hmac-secret-key-2026";

    @Test
    void rejectsBlankSecretConfiguration() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenVerifier(""));
        assertThrows(IllegalStateException.class, () -> new JwtTokenVerifier("   "));
    }

    @Test
    void verifiesValidTokenAndRejectsInvalidOrExpiredTokens() throws Exception {
        JwtTokenVerifier verifier = new JwtTokenVerifier(TEST_SECRET);

        String valid = signToken(TEST_SECRET, "42", Instant.now().getEpochSecond() + 3600);
        assertEquals(42L, verifier.requireAuthenticatedUserId("Bearer " + valid));
        assertEquals(42L, verifier.verifyRawToken(valid));

        String expired = signToken(TEST_SECRET, "42", Instant.now().getEpochSecond() - 60);
        ResponseStatusException expiredEx = assertThrows(ResponseStatusException.class,
                () -> verifier.verifyRawToken(expired));
        assertEquals(401, expiredEx.getStatusCode().value());

        String badSig = signToken("wrong-secret", "42", Instant.now().getEpochSecond() + 3600);
        ResponseStatusException badSigEx = assertThrows(ResponseStatusException.class,
                () -> verifier.verifyRawToken(badSig));
        assertEquals(401, badSigEx.getStatusCode().value());

        assertThrows(ResponseStatusException.class, () -> verifier.requireAuthenticatedUserId(null));
    }

    public static String signToken(String secret, String subject, long expEpochSec) throws Exception {
        String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payloadJson = "{\"sub\":\"" + subject + "\",\"exp\":" + expEpochSec + "}";
        Base64.Encoder urlEncoder = Base64.getUrlEncoder().withoutPadding();
        String encodedHeader = urlEncoder.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
        String encodedPayload = urlEncoder.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = encodedHeader + "." + encodedPayload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] sig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
        return signingInput + "." + urlEncoder.encodeToString(sig);
    }
}
