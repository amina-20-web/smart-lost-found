package com.smartlostfound.messaging.client;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartlostfound.messaging.dto.MatchVerificationResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

@Component
public class MatchVerificationClient {

    private final String matchingServiceBaseUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public MatchVerificationClient(@Value("${matching.service.url:http://localhost:8082}") String matchingServiceBaseUrl) {
        this.matchingServiceBaseUrl = matchingServiceBaseUrl != null
                ? matchingServiceBaseUrl.replaceAll("/+$", "")
                : "http://localhost:8082";
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    @SuppressWarnings("unchecked")
    public MatchVerificationResult verifyMatchForUser(Long matchId, Long authenticatedUserId, String authorizationHeader) {
        if (matchId == null || matchId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "matchId invalide.");
        }
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(matchingServiceBaseUrl + "/api/matching/matches/" + matchId + "/details"))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", authorizationHeader)
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();

            if (status == 401) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentification invalide pour vérifier la correspondance.");
            }
            if (status == 403) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous n'êtes pas autorisé à accéder à cette correspondance.");
            }
            if (status == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Correspondance introuvable.");
            }
            if (status < 200 || status >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Impossible de vérifier la correspondance.");
            }

            Map<String, Object> body = objectMapper.readValue(response.body(), new TypeReference<>() {});
            Map<String, Object> matchMap = (Map<String, Object>) body.get("match");
            Map<String, Object> lostMap = (Map<String, Object>) body.get("lostItem");
            Map<String, Object> foundMap = (Map<String, Object>) body.get("foundItem");

            if (matchMap == null || lostMap == null || foundMap == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Réponse incomplète du service de matching.");
            }

            String matchStatus = matchMap.get("status") != null ? String.valueOf(matchMap.get("status")) : "PROPOSED";
            if ("REJECTED".equalsIgnoreCase(matchStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La messagerie est indisponible pour une correspondance rejetée.");
            }

            Long lostItemId = toLong(matchMap.get("lostItemId"), toLong(lostMap.get("id"), null));
            Long foundItemId = toLong(matchMap.get("foundItemId"), toLong(foundMap.get("id"), null));
            Long lostUserId = toLong(lostMap.get("userId"), null);
            Long foundUserId = toLong(foundMap.get("userId"), null);

            if (lostItemId == null || foundItemId == null || lostUserId == null || foundUserId == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Participants de la correspondance incomplets.");
            }

            if (!authenticatedUserId.equals(lostUserId) && !authenticatedUserId.equals(foundUserId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne faites pas partie de cette correspondance.");
            }

            if (lostUserId.equals(foundUserId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les deux annonces appartiennent au même utilisateur.");
            }

            return new MatchVerificationResult(matchId, matchStatus, lostItemId, foundItemId, lostUserId, foundUserId);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Service de matching temporairement indisponible.");
        }
    }

    private Long toLong(Object value, Long fallback) {
        if (value == null) {
            return fallback;
        }
        if (value instanceof Number num) {
            return num.longValue();
        }
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}
