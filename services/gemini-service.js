const { GoogleGenerativeAI } = require("@google/generative-ai");

class GeminiService {
    constructor() {
        this.client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        this.model = this.client.getGenerativeModel({ model: "gemini-1.5-flash" });
    }

    async analyzeIntent(message) {
        try {
            const prompt = `
You are a healthcare appointment scheduler assistant. Extract the following structured info from patient messages:
- action: book, reschedule, cancel, check
- doctor_name
- specialty
- preferred_date
- preferred_time
- patient_name
- phone
- email
- reason
- urgency (routine, urgent, emergency)

Respond ONLY with a valid JSON object. No extra explanation or formatting.

Example input: "I need to see Dr. Smith next Tuesday at 2 PM"
Expected JSON:
{
  "action": "book",
  "doctor_name": "Dr. Smith",
  "specialty": "",
  "preferred_date": "next Tuesday",
  "preferred_time": "2 PM",
  "patient_name": "",
  "phone": "",
  "email": "",
  "reason": "",
  "urgency": "routine"
}

Now extract from: "${message}"
`;

            const result = await this.model.generateContent(prompt);
            const responseText = result.response.text();

            // 🔧 Extract JSON from code block or raw text
            const jsonBlock = responseText.match(/```json\s*([\s\S]*?)```/)?.[1] || responseText;

            const parsed = JSON.parse(jsonBlock.trim());
            console.log("🎯 Gemini extracted:", parsed);
            return parsed;

        } catch (error) {
            console.error("❌ Gemini API error:", error);
            return {
                action: "book",
                reason: "General consultation",
                urgency: "routine"
            };
        }
    }

    async generateResponse(context, userMessage) {
        try {
            const prompt = `
You are a friendly, professional healthcare appointment scheduler.

Given this context:
${JSON.stringify(context)}

And this message from the user:
"${userMessage}"

Respond in a warm, empathetic, and professional tone. Be clear and concise. Ask for missing info if needed.
`;

            const result = await this.model.generateContent(prompt);
            const response = result.response.text();
            return response;

        } catch (error) {
            console.error("❌ Gemini response error:", error);
            return "I understand you need help with your appointment. Let me assist you with that.";
        }
    }
}

module.exports = GeminiService;
