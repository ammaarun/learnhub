package com.learnhub.ai;

import com.learnhub.ai.dto.AiTutorRequest;
import com.learnhub.ai.dto.AiTutorResponse;

/**
 * Abstraction layer for AI tutoring operations.
 * Keeps business logic decoupled from external LLM APIs or a future Python FastAPI microservice.
 */
public interface AiTutorService {

    AiTutorResponse askTutor(AiTutorRequest request);

    String getProviderName();

    boolean isDemoMode();
}
