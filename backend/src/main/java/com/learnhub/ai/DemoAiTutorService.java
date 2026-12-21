package com.learnhub.ai;

import com.learnhub.ai.dto.AiTutorRequest;
import com.learnhub.ai.dto.AiTutorResponse;
import java.time.Instant;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Clearly labelled demo implementation used when no external AI provider or Python FastAPI
 * service is configured. Never presents demo output as a live LLM response.
 */
@Service
@ConditionalOnProperty(name = "learnhub.ai.mode", havingValue = "demo", matchIfMissing = true)
public class DemoAiTutorService implements AiTutorService {

    @Override
    public AiTutorResponse askTutor(AiTutorRequest request) {
        String reply = """
                [Demo Mode — Not a Live AI Response]
                You asked: "%s"

                LearnHub's AI Tutor interface is connected through the modular AiTutorService abstraction.
                Configure an external LLM provider or a Python FastAPI microservice via environment variables
                to enable live, personalized explanations.
                """.formatted(request.prompt().trim());

        return new AiTutorResponse(reply, true, getProviderName(), Instant.now());
    }

    @Override
    public String getProviderName() {
        return "demo";
    }

    @Override
    public boolean isDemoMode() {
        return true;
    }
}
