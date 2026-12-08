package com.smartlostfound.Matching;

import com.smartlostfound.Matching.controller.MatchingController;
import com.smartlostfound.Matching.entity.Item;
import com.smartlostfound.Matching.entity.ItemStatus;
import com.smartlostfound.Matching.entity.ItemType;
import com.smartlostfound.Matching.entity.Match;
import com.smartlostfound.Matching.entity.MatchStatus;
import com.smartlostfound.Matching.exception.GlobalExceptionHandler;
import com.smartlostfound.Matching.security.JwtTokenVerifier;
import com.smartlostfound.Matching.service.MatchingAlgorithm;
import com.smartlostfound.Matching.service.MatchingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class MatchingSecurityAndEnrichedTest {

    private static final String TEST_SECRET = "smart-lost-found-secret-token-key-master-2026-secure";

    private MockMvc mockMvc;
    private JwtTokenVerifier jwtVerifier;

    @Mock
    private MatchingService matchingService;

    @Mock
    private MatchingAlgorithm matchingAlgorithm;

    @BeforeEach
    void setUp() {
        jwtVerifier = new JwtTokenVerifier(TEST_SECRET);
        MatchingController controller = new MatchingController(matchingService, matchingAlgorithm, jwtVerifier);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private String signToken(long userId) throws Exception {
        String header = Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        long exp = Instant.now().getEpochSecond() + 3600;
        String payloadJson = "{\"sub\":\"" + userId + "\",\"exp\":" + exp + "}";
        String payload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String input = header + "." + payload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(TEST_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(input.getBytes(StandardCharsets.UTF_8)));
        return input + "." + sig;
    }

    @Test
    @DisplayName("GET /matches/user/{id} rejects unauthenticated callers with 401")
    void testUserMatchesRequiresAuth() throws Exception {
        mockMvc.perform(get("/api/matching/matches/user/10"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /matches/user/{id} blocks cross-user access with 403")
    void testUserMatchesForbidsOtherUser() throws Exception {
        String tokenUser99 = signToken(99L);
        mockMvc.perform(get("/api/matching/matches/user/10")
                        .header("Authorization", "Bearer " + tokenUser99))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("GET /matches/{id}/details allows owners and blocks unrelated users")
    void testMatchDetailsOwnership() throws Exception {
        Match match = new Match(12L, 34L, 91.0, MatchStatus.NOTIFIED);
        match.setId(7L);
        Item lost = new Item(12L, 10L, "Montre", ItemType.LOST, "JEWELRY", "NOIR", "Biblio", LocalDate.now(), "Desc", ItemStatus.PENDING);
        Item found = new Item(34L, 20L, "Montre trouvée", ItemType.FOUND, "JEWELRY", "NOIR", "Biblio", LocalDate.now(), "Desc", ItemStatus.PENDING);

        when(matchingService.getMatchById(7L)).thenReturn(match);
        when(matchingService.isUserInvolvedInMatch(match, 99L)).thenReturn(false);
        when(matchingService.isUserInvolvedInMatch(match, 10L)).thenReturn(true);
        when(matchingService.getItemById(12L)).thenReturn(lost);
        when(matchingService.getItemById(34L)).thenReturn(found);

        mockMvc.perform(get("/api/matching/matches/7/details")
                        .header("Authorization", "Bearer " + signToken(99L)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/matching/matches/7/details")
                        .header("Authorization", "Bearer " + signToken(10L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.match.id").value(7));
    }

    @Test
    @DisplayName("GET /matches/item/{id}/details returns enriched counterpart cards")
    void testEnrichedItemMatches() throws Exception {
        Map<String, Object> card = Map.of(
                "matchId", 5L,
                "lostItemId", 12L,
                "foundItemId", 34L,
                "score", 93.2,
                "status", "NOTIFIED",
                "matchedItem", Map.of("id", 34L, "title", "Montre trouvée", "type", "FOUND")
        );
        when(matchingService.getEnrichedMatchesByItemId(12L)).thenReturn(List.of(card));

        mockMvc.perform(get("/api/matching/matches/item/12/details"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].matchId").value(5))
                .andExpect(jsonPath("$[0].score").value(93.2))
                .andExpect(jsonPath("$[0].matchedItem.title").value("Montre trouvée"));
    }
}
