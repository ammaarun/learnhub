package com.learnhub.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Per-client-IP sliding-window rate limiter for sensitive public auth endpoints.
 * Uses {@link HttpServletRequest#getRemoteAddr()} only (does not trust forwarded headers).
 *
 * <p>Deployment note: behind a reverse proxy (e.g., Nginx/ALB), all clients may appear to share
 * one IP until Spring Boot's trusted proxy / ForwardedHeaderFilter configuration is enabled.
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> RATE_LIMITED_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/forgot-password"
    );

    private final boolean enabled;
    private final int maxRequests;
    private final long windowMs;
    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();
    private final AtomicInteger requestCounter = new AtomicInteger(0);

    public AuthRateLimitFilter(
            @Value("${learnhub.rate-limit.enabled:true}") boolean enabled,
            @Value("${learnhub.rate-limit.max-requests:30}") int maxRequests,
            @Value("${learnhub.rate-limit.window-seconds:60}") long windowSeconds
    ) {
        this.enabled = enabled;
        this.maxRequests = Math.max(1, maxRequests);
        this.windowMs = Math.max(1, windowSeconds) * 1000L;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        if (!enabled
                || HttpMethod.OPTIONS.matches(request.getMethod())
                || !HttpMethod.POST.matches(request.getMethod())
                || !RATE_LIMITED_PATHS.contains(request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        long cutoff = now - windowMs;
        String key = request.getRemoteAddr() + ":" + request.getRequestURI();

        Deque<Long> timestamps = buckets.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        boolean allowed;
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                allowed = false;
            } else {
                timestamps.addLast(now);
                allowed = true;
            }
        }

        // Periodically evict stale IP buckets so memory does not grow unboundedly.
        if (requestCounter.incrementAndGet() % 200 == 0) {
            evictExpiredBuckets(cutoff);
        }

        if (!allowed) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", String.valueOf(Math.max(1, windowMs / 1000L)));
            String json = """
                    {"status":429,"error":"Too Many Requests","message":"Too many authentication attempts. Please wait and try again.","fieldErrors":{},"timestamp":"%s"}
                    """.formatted(Instant.now());
            response.getWriter().write(json);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void evictExpiredBuckets(long cutoff) {
        buckets.entrySet().removeIf(entry -> {
            Deque<Long> q = entry.getValue();
            synchronized (q) {
                while (!q.isEmpty() && q.peekFirst() <= cutoff) {
                    q.pollFirst();
                }
                return q.isEmpty();
            }
        });
    }
}
