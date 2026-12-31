package com.learnhub.certificate;

import com.learnhub.auth.AuthService;
import com.learnhub.certificate.CertificateDtos.CertificateDto;
import com.learnhub.certificate.CertificateDtos.PublicCertificateDto;
import com.learnhub.user.User;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CertificateController {

    private final AuthService authService;
    private final CertificateService certificateService;

    public CertificateController(AuthService authService, CertificateService certificateService) {
        this.authService = authService;
        this.certificateService = certificateService;
    }

    @GetMapping("/api/student/certificates")
    public ResponseEntity<List<CertificateDto>> listMyCertificates(Authentication authentication) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(certificateService.listForStudent(student));
    }

    @GetMapping("/api/student/certificates/{certificateId}")
    public ResponseEntity<CertificateDto> getMyCertificate(
            Authentication authentication,
            @PathVariable UUID certificateId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(certificateService.getForStudent(student, certificateId));
    }

    @PostMapping("/api/student/courses/{courseId}/certificate")
    public ResponseEntity<CertificateDto> claimCertificate(
            Authentication authentication,
            @PathVariable UUID courseId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(certificateService.claimCertificate(student, courseId));
    }

    @GetMapping("/api/public/certificates/{code}")
    public ResponseEntity<PublicCertificateDto> verifyCertificate(@PathVariable String code) {
        return ResponseEntity.ok(certificateService.verifyPublic(code));
    }
}
