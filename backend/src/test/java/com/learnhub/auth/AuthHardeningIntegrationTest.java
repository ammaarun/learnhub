package com.learnhub.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Set;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthHardeningIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Value("${learnhub.jwt.secret}")
    private String jwtSecret;

    @BeforeEach
    void ensureRoles() {
        for (RoleName roleName : RoleName.values()) {
            roleRepository.findByName(roleName)
                    .orElseGet(() -> roleRepository.save(new Role(roleName, roleName.name() + " test role")));
        }
    }

    @Test
    void registerIgnoresRequestedPrivilegedRoles() throws Exception {
        String email = uniqueEmail("escalate");
        String body = """
                {"fullName":"Escalate Test","email":"%s","password":"Password123!","roles":["ADMIN","INSTRUCTOR"]}
                """.formatted(email);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.roles.length()").value(1))
                .andExpect(jsonPath("$.user.roles[0]").value("STUDENT"));
    }

    @Test
    void refreshWorksAndLogoutRevokesBothTokens() throws Exception {
        JsonNode auth = registerUser(uniqueEmail("logout"), "Password123!");
        String accessToken = auth.get("accessToken").asText();
        String refreshToken = auth.get("refreshToken").asText();

        // Refresh works before logout
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString());

        // Logout increments tokenVersion
        mockMvc.perform(post("/api/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk());

        // Old access token fails
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isUnauthorized());

        // Old refresh token fails
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutSucceedsWithExpiredAccessTokenAndValidRefreshToken() throws Exception {
        JsonNode auth = registerUser(uniqueEmail("expired-logout"), "Password123!");
        String userId = auth.get("user").get("id").asText();
        String refreshToken = auth.get("refreshToken").asText();

        // Mint an already-expired access token signed with the test secret
        SecretKey key = Keys.hmacShaKeyFor(Base64.getDecoder().decode(jwtSecret));
        Instant past = Instant.now().minusSeconds(600);
        String expiredAccessToken = Jwts.builder()
                .subject(userId)
                .claim("typ", "access")
                .claim("ver", 0)
                .issuedAt(Date.from(past.minusSeconds(60)))
                .expiration(Date.from(past))
                .signWith(key)
                .compact();

        mockMvc.perform(post("/api/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredAccessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk());

        // Valid refresh token is now revoked because logout fell back to refresh token
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void roleEndpointEnforcesAdminAndInvalidatesTargetTokens() throws Exception {
        JsonNode studentAuth = registerUser(uniqueEmail("role-stu"), "Password123!");
        String studentId = studentAuth.get("user").get("id").asText();
        String studentToken = studentAuth.get("accessToken").asText();

        // Student cannot update roles
        mockMvc.perform(patch("/api/admin/users/" + studentId + "/roles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roles\":[\"INSTRUCTOR\"]}"))
                .andExpect(status().isForbidden());

        // Promote a separate test admin user directly in H2 test DB
        JsonNode adminReg = registerUser(uniqueEmail("role-adm"), "Password123!");
        UUID adminId = UUID.fromString(adminReg.get("user").get("id").asText());
        User admin = userRepository.findById(adminId).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
        admin.setRoles(Set.of(adminRole));
        userRepository.save(admin);

        // Login as admin to get token
        String adminToken = adminReg.get("accessToken").asText();

        // Admin cannot remove own ADMIN role
        mockMvc.perform(patch("/api/admin/users/" + adminId + "/roles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roles\":[\"STUDENT\"]}"))
                .andExpect(status().isBadRequest());

        // Admin promotes student to INSTRUCTOR
        mockMvc.perform(patch("/api/admin/users/" + studentId + "/roles")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roles\":[\"INSTRUCTOR\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles[0]").value("INSTRUCTOR"));

        // Student's old token is invalidated immediately
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isUnauthorized());

        User updatedStudent = userRepository.findById(UUID.fromString(studentId)).orElseThrow();
        assertThat(updatedStudent.getTokenVersion()).isEqualTo(1);
    }

    private JsonNode registerUser(String email, String password) throws Exception {
        String payload = """
                {"fullName":"Test User","email":"%s","password":"%s"}
                """.formatted(email, password);
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@learnhub.test";
    }
}
