package com.smartlostfound.Matching.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;

/**
 * HTTP client for the local CLIP image similarity service.
 * Never fabricates similarity scores: returns Optional.empty() when images are missing or CLIP is unavailable.
 */
@Component
public class ClipSimilarityClient {

    private static final Logger log = LoggerFactory.getLogger(ClipSimilarityClient.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String clipServiceUrl;
    private final boolean enabled;

    public ClipSimilarityClient(
            ObjectMapper objectMapper,
            @Value("${matching.clip.url:}") String clipServiceUrl,
            @Value("${matching.clip.enabled:true}") boolean enabled) {
        this.objectMapper = objectMapper;
        this.clipServiceUrl = clipServiceUrl != null ? clipServiceUrl.trim().replaceAll("/+$", "") : "";
        this.enabled = enabled;
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public Optional<Double> computeImageSimilarity(String image1Url, String image2Url) {
        if (!enabled || clipServiceUrl.isEmpty()) {
            return Optional.empty();
        }
        if (image1Url == null || image1Url.isBlank() || image2Url == null || image2Url.isBlank()) {
            return Optional.empty();
        }

        try {
            String requestBody = objectMapper.writeValueAsString(Map.of(
                    "image1Url", image1Url.trim(),
                    "image2Url", image2Url.trim()
            ));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(clipServiceUrl + "/similarity"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("CLIP service returned HTTP {} for ({}, {}): {}",
                        response.statusCode(), image1Url, image2Url, response.body());
                return Optional.empty();
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode simNode = root.get("similarity");
            if (simNode == null || !simNode.isNumber()) {
                log.warn("CLIP service response missing numeric 'similarity' field: {}", response.body());
                return Optional.empty();
            }

            double similarity = simNode.asDouble();
            if (Double.isNaN(similarity) || Double.isInfinite(similarity)) {
                return Optional.empty();
            }
            double clamped = Math.max(0.0, Math.min(1.0, similarity));
            log.info("CLIP image similarity for ({}, {}): {}", image1Url, image2Url, clamped);
            return Optional.of(clamped);
        } catch (Exception ex) {
            log.warn("Could not compute CLIP image similarity for ({}, {}): {}",
                    image1Url, image2Url, ex.getMessage());
            return Optional.empty();
        }
    }
}
