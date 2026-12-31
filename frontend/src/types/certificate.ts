export interface CertificateDto {
  id: string;
  courseId: string;
  verificationCode: string;
  recipientName: string;
  courseTitle: string;
  issuedAt: string;
}

export interface PublicCertificateDto {
  recipientName: string;
  courseTitle: string;
  issuedAt: string;
}
