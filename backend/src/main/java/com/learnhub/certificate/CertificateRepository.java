package com.learnhub.certificate;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CertificateRepository extends JpaRepository<Certificate, UUID> {
    Optional<Certificate> findByUserIdAndCourseId(UUID userId, UUID courseId);
    Optional<Certificate> findByVerificationCodeIgnoreCase(String verificationCode);
    boolean existsByVerificationCodeIgnoreCase(String verificationCode);
    List<Certificate> findByUserIdOrderByIssuedAtDesc(UUID userId);
}
