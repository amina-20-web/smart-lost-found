package com.smartlostfound.messaging.client;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartlostfound.messaging.dto.ConversationParticipantDto;
import com.smartlostfound.messaging.dto.ItemSummaryDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

@Component
public class ItemInfoClient {

    private final String itemServiceBaseUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ItemInfoClient(@Value("${item.service.url:http://localhost:8000}") String itemServiceBaseUrl) {
        this.itemServiceBaseUrl = itemServiceBaseUrl != null
                ? itemServiceBaseUrl.replaceAll("/+$", "")
                : "http://localhost:8000";
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(4))
                .build();
    }

    public ConversationParticipantDto getPublicUserProfile(Long userId) {
        ConversationParticipantDto fallback = new ConversationParticipantDto(userId, "Utilisateur #" + userId, null);
        if (userId == null) {
            return fallback;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(itemServiceBaseUrl + "/api/auth/public/" + userId))
                    .timeout(Duration.ofSeconds(4))
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return fallback;
            }
            Map<String, Object> body = objectMapper.readValue(response.body(), new TypeReference<>() {});
            String fullName = body.get("full_name") != null ? String.valueOf(body.get("full_name")) : fallback.getFullName();
            String avatarUrl = body.get("avatar_url") != null ? String.valueOf(body.get("avatar_url")) : null;
            return new ConversationParticipantDto(userId, fullName, avatarUrl);
        } catch (Exception ex) {
            return fallback;
        }
    }

    public ItemSummaryDto getItemSummary(Long itemId) {
        if (itemId == null) {
            return null;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(itemServiceBaseUrl + "/api/items/" + itemId))
                    .timeout(Duration.ofSeconds(4))
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return null;
            }
            Map<String, Object> body = objectMapper.readValue(response.body(), new TypeReference<>() {});
            ItemSummaryDto dto = new ItemSummaryDto();
            dto.setId(itemId);
            if (body.get("user_id") instanceof Number num) {
                dto.setUserId(num.longValue());
            }
            dto.setTitle(asString(body.get("title")));
            dto.setType(asString(body.get("type")));
            dto.setCategory(asString(body.get("category")));
            dto.setLocation(asString(body.get("location")));
            dto.setImageUrl(asString(body.get("image_url")));
            return dto;
        } catch (Exception ex) {
            return null;
        }
    }

    private String asString(Object value) {
        return value != null ? String.valueOf(value) : null;
    }
}
