class MockAIService {
    async analyzeIntent(message) {
        console.log("⚠️ Using SMART MOCK AI for analyzeIntent");

        const lower = message.toLowerCase();

        // Intent classification
        let action = "book";
        if (lower.includes("cancel")) action = "cancel";
        else if (lower.includes("reschedule") || lower.includes("change")) action = "reschedule";
        else if (lower.includes("check") || lower.includes("what time") || lower.includes("when is")) action = "check";

        // Mocked data, tweak if needed
        return {
            action,
            doctor_name: lower.includes("smith") ? "Dr. Smith" : "Dr. Mock",
            specialty: "General Medicine",
            preferred_date: "2025-08-05",
            preferred_time: "10:00",
            patient_name: "Alice Watson",
            phone: "+8446450413",
            email: "userabcexample@gmail.com",
            reason: "Mock checkup",
            urgency: "routine"
        };
    }

    async generateResponse(context, userMessage) {
        console.log("⚠️ Using MOCK AI for generateResponse");
        return `This is a mock response for context: ${JSON.stringify(context)} and message: ${userMessage}`;
    }
}

module.exports = MockAIService;
