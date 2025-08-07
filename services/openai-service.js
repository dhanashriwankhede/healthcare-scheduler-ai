const OpenAI = require('openai');

class OpenAIService {
    constructor() {
        this.client = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY,
        });
    }

    async analyzeIntent(message) {
        try {
            const response = await this.client.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    {
                        role: "system",
                        content: `You are a healthcare appointment scheduler assistant. Extract appointment information from patient requests.
                        
                        Rules:
                        - Always extract action: book, reschedule, cancel, or check
                        - Look for doctor names, specialties, dates, times
                        - Extract patient contact information
                        - Be flexible with date/time formats
                        - If information is missing, note it in the response
                        
                        Examples:
                        "I need to see Dr. Smith next Tuesday at 2 PM" -> book appointment
                        "Cancel my appointment tomorrow" -> cancel appointment
                        "What time is my appointment?" -> check appointment
                        "I want to reschedule for Friday" -> reschedule appointment`
                    },
                    {
                        role: "user",
                        content: message
                    }
                ],
                functions: [{
                    name: "extract_appointment_info",
                    description: "Extract appointment details from patient request",
                    parameters: {
                        type: "object",
                        properties: {
                            action: { 
                                type: "string", 
                                enum: ["book", "reschedule", "cancel", "check"],
                                description: "The primary action the patient wants to take"
                            },
                            doctor_name: { 
                                type: "string", 
                                description: "Specific doctor name mentioned" 
                            },
                            specialty: { 
                                type: "string", 
                                description: "Medical specialty if mentioned" 
                            },
                            preferred_date: { 
                                type: "string", 
                                description: "Preferred appointment date" 
                            },
                            preferred_time: { 
                                type: "string", 
                                description: "Preferred appointment time" 
                            },
                            patient_name: { 
                                type: "string", 
                                description: "Patient's name if mentioned" 
                            },
                            phone: { 
                                type: "string", 
                                description: "Patient's phone number" 
                            },
                            email: { 
                                type: "string", 
                                description: "Patient's email address" 
                            },
                            reason: { 
                                type: "string", 
                                description: "Reason for the appointment" 
                            },
                            urgency: {
                                type: "string",
                                enum: ["routine", "urgent", "emergency"],
                                description: "Urgency level of the appointment"
                            }
                        },
                        required: ["action"]
                    }
                }],
                function_call: { name: "extract_appointment_info" }
            });
            
            const result = JSON.parse(response.choices[0].message.function_call.arguments);
            console.log('🎯 OpenAI extracted:', result);
            return result;
            
        } catch (error) {
            console.error('❌ OpenAI API error:', error);
            // Fallback response
            return {
                action: "book",
                reason: "General consultation",
                urgency: "routine"
            };
        }
    }

    async generateResponse(context, userMessage) {
        try {
            const response = await this.client.chat.completions.create({
                model: "gpt-4",
                messages: [
                    {
                        role: "system",
                        content: `You are a friendly, professional healthcare appointment scheduler. 
                        
                        Guidelines:
                        - Be warm and empathetic
                        - Ask for missing information politely
                        - Confirm appointment details clearly
                        - Offer alternatives when slots aren't available
                        - Keep responses concise but complete
                        - Always prioritize patient needs`
                    },
                    {
                        role: "user",
                        content: `Context: ${JSON.stringify(context)}\nUser said: ${userMessage}\n\nGenerate an appropriate response.`
                    }
                ],
                max_tokens: 150,
                temperature: 0.7
            });
            
            return response.choices[0].message.content;
            
        } catch (error) {
            console.error('❌ Response generation error:', error);
            return "I understand you need help with your appointment. Let me assist you with that.";
        }
    }
}

module.exports = OpenAIService;