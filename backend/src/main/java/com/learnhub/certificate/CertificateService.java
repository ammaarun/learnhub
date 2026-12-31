package com.learnhub.certificate;

import com.learnhub.certificate.CertificateDtos.CertificateDto;
import com.learnhub.certificate.CertificateDtos.PublicCertificateDto;
import com.learnhub.common.ResourceNotFoundException;
import com.learnhub.course.Course;
import com.learnhub.course.Enrollment;
import com.learnhub.course.EnrollmentRepository;
import com.learnhub.course.EnrollmentStatus;
import com.learnhub.gamification.GamificationService;
import com.learnhub.user.User;
import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CertificateService {

    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final CertificateRepository certificateRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final GamificationService gamificationService;

    public CertificateService(
            CertificateRepository certificateRepository,
            EnrollmentRepository enrollmentRepository,
            GamificationService gamificationService
    ) {
        this.certificateRepository = certificateRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.gamificationService = gamificationService;
    }

    /**
     * Issues a certificate idempotently inside the caller's locked transaction.
     * Caller should hold the per-user streak lock (or this method acquires it).
     */
    @Transactional
    public CertificateDto issueIfCompleted(User user, Course course) {
        gamificationService.lockOrCreateStreak(user.getId());
        Certificate cert = certificateRepository.findByUserIdAndCourseId(user.getId(), course.getId())
                .orElseGet(() -> {
                    Certificate created = new Certificate();
                    created.setUser(user);
                    created.setCourse(course);
                    created.setVerificationCode(generateUniqueCode());
                    created.setRecipientName(user.getFullName());
                    created.setCourseTitle(course.getTitle());
                    return certificateRepository.saveAndFlush(created);
                });
        return toDto(cert);
    }

    @Transactional
    public CertificateDto claimCertificate(User student, UUID courseId) {
        gamificationService.lockOrCreateStreak(student.getId());

        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(student.getId(), courseId)
                .orElseThrow(() -> new AccessDeniedException("You must enroll in and complete this course first."));

        if (enrollment.getStatus() != EnrollmentStatus.COMPLETED) {
            throw new IllegalArgumentException("Complete all lessons in this course before claiming a certificate.");
        }

        return issueIfCompleted(student, enrollment.getCourse());
    }

    @Transactional(readOnly = true)
    public List<CertificateDto> listForStudent(User student) {
        return certificateRepository.findByUserIdOrderByIssuedAtDesc(student.getId()).stream()
                .map(CertificateService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CertificateDto getForStudent(User student, UUID certificateId) {
        Certificate cert = certificateRepository.findById(certificateId)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found."));
        if (!cert.getUser().getId().equals(student.getId())) {
            throw new AccessDeniedException("You do not own this certificate.");
        }
        return toDto(cert);
    }

    @Transactional(readOnly = true)
    public PublicCertificateDto verifyPublic(String code) {
        if (code == null || code.isBlank()) {
            throw new ResourceNotFoundException("Certificate not found.");
        }
        Certificate cert = certificateRepository.findByVerificationCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found."));
        return new PublicCertificateDto(cert.getRecipientName(), cert.getCourseTitle(), cert.getIssuedAt());
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            String candidate = "LH-" + randomBlock(4) + "-" + randomBlock(4) + "-" + randomBlock(4);
            if (!certificateRepository.existsByVerificationCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Unable to generate a unique certificate verification code.");
    }

    private static String randomBlock(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    private static CertificateDto toDto(Certificate c) {
        return new CertificateDto(
                c.getId(),
                c.getCourse().getId(),
                c.getVerificationCode(),
                c.getRecipientName(),
                c.getCourseTitle(),
                c.getIssuedAt()
        );
    }
}
