package com.learnhub.certificate;

import java.time.Instant;
import java.util.UUID;

public final class CertificateDtos {

    private CertificateDtos() {
    }

    public record CertificateDto(
            UUID id,
            UUID courseId,
            String verificationCode,
            String recipientName,
            String courseTitle,
            Instant issuedAt
    ) {
    }

    /**
     * Public verification response — intentionally exposes ONLY holder name, course title, and issue date.
     */
    public record PublicCertificateDto(
            String recipientName,
            String courseTitle,
            Instant issuedAt
    ) {
    }
}
