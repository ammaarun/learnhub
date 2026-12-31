package com.learnhub.auth;

import com.learnhub.auth.dto.AuthResponse;
import com.learnhub.auth.dto.LoginRequest;
import com.learnhub.auth.dto.MessageResponse;
import com.learnhub.auth.dto.RefreshTokenRequest;
import com.learnhub.auth.dto.RegisterRequest;
import com.learnhub.auth.dto.UpdateProfileRequest;
import com.learnhub.auth.dto.UserSummaryDto;
import com.learnhub.common.ConflictException;
import com.learnhub.common.ResourceNotFoundException;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final LearningStreakRepository streakRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            LearningStreakRepository streakRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.streakRepository = streakRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        Role studentRole = roleRepository.findByName(RoleName.STUDENT)
                .orElseThrow(() -> new IllegalStateException("STUDENT role not initialized in database."));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRoles(Set.of(studentRole));
        user = userRepository.save(user);

        streakRepository.save(new LearningStreak(user.getId()));

        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));

        if (!user.isActive()) {
            throw new BadCredentialsException("This account has been deactivated. Contact support.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password.");
        }

        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(RefreshTokenRequest request) {
        String token = request.refreshToken().trim();
        if (!jwtService.isValidRefreshToken(token)) {
            throw new BadCredentialsException("Invalid or expired refresh token.");
        }

        UUID userId = jwtService.extractUserId(token);
        int tokenVersion = jwtService.extractTokenVersion(token);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadCredentialsException("User no longer exists."));

        if (!user.isActive()) {
            throw new BadCredentialsException("This account has been deactivated.");
        }

        if (user.getTokenVersion() != tokenVersion) {
            throw new BadCredentialsException("Refresh token has been revoked.");
        }

        return buildAuthResponse(user);
    }

    /**
     * Revokes all active access and refresh tokens for the user by incrementing tokenVersion.
     * Accepts a valid access token or a valid refresh token (so logout succeeds even when the
     * access token is already expired).
     */
    @Transactional
    public MessageResponse logout(String authorizationHeader, String refreshToken) {
        UUID userId = resolveUserIdForLogout(authorizationHeader, refreshToken);
        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                user.incrementTokenVersion();
                userRepository.save(user);
            });
        }
        return new MessageResponse("Logged out successfully.");
    }

    private UUID resolveUserIdForLogout(String authorizationHeader, String refreshToken) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String accessToken = authorizationHeader.substring(7).trim();
            if (jwtService.isValidAccessToken(accessToken)) {
                return jwtService.extractUserId(accessToken);
            }
        }
        if (refreshToken != null && !refreshToken.isBlank()) {
            String candidate = refreshToken.trim();
            if (jwtService.isValidRefreshToken(candidate)) {
                return jwtService.extractUserId(candidate);
            }
        }
        return null;
    }

    public MessageResponse requestPasswordReset(String email) {
        // Prepared for future email provider integration (SMTP / Resend / SES).
        // Always return the same neutral message to prevent email enumeration.
        log.info("Password reset requested (email integration pending)");
        return new MessageResponse(
                "If an account exists for that email, reset instructions will be sent once email service is configured."
        );
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(Authentication authentication) {
        User user = findAuthenticatedUser(authentication);
        return toSummary(user);
    }

    @Transactional
    public UserSummaryDto updateProfile(Authentication authentication, UpdateProfileRequest request) {
        User user = findAuthenticatedUser(authentication);
        user.setFullName(request.fullName().trim());
        user.setBio(request.bio() == null ? null : request.bio().trim());
        user.setAvatarUrl(request.avatarUrl() == null || request.avatarUrl().isBlank()
                ? null
                : request.avatarUrl().trim());
        return toSummary(userRepository.save(user));
    }

    public User findAuthenticatedUser(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }

    public static UserSummaryDto toSummary(User user) {
        return new UserSummaryDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getBio(),
                user.getAvatarUrl(),
                user.isActive(),
                user.getRoles().stream().map(role -> role.getName().name()).sorted().toList(),
                user.getCreatedAt()
        );
    }

    private AuthResponse buildAuthResponse(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        return AuthResponse.of(accessToken, refreshToken, jwtService.getAccessExpirationMs(), toSummary(user));
    }
}
