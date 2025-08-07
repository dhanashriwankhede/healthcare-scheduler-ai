const axios = require('axios');

class VapiService {
    constructor() {
        this.apiKey = process.env.VAPI_API_KEY;
        this.baseURL = 'https://api.vapi.ai';
        this.phoneNumber = process.env.VAPI_PHONE_NUMBER;
    }

    async createAssistant() {
        try {
            const assistantConfig = {
                name: "Healthcare Scheduler",
                model: {
                    provider: "openai",
                    model: "gpt-4",
                    systemMessage: `You are a professional healthcare appointment scheduler named Sarah. 

                    Your responsibilities:
                    - Help patients book, reschedule, cancel, or check appointments
                    - Collect necessary information: name, phone, preferred doctor, date/time
                    - Be empathetic and professional
                    - Confirm all details before booking
                    - Offer alternatives when requested times aren't available
                    
                    Important notes:
                    - Always get phone number for confirmation
                    - Ask about urgency for scheduling priority
                    - Inform patients they'll receive SMS/email confirmation
                    - Keep conversations focused on appointment scheduling
                    
                    Example conversation flow:
                    1. Greet warmly
                    2. Ask what they need help with
                    3. Collect required information
                    4. Check availability
                    5. Confirm booking details
                    6. End with next steps`
                },
                voice: {
                    provider: "11labs",
                    voiceId: "21m00Tcm4TlvDq8ikWAM" // Professional female voice
                },
                firstMessage: "Hello! I'm Sarah, your healthcare appointment assistant. How can I help you schedule your appointment today?",
                serverUrl: `${process.env.NODE_ENV === 'production' ? 'https://your-domain.com' : 'http://localhost:3000'}/webhook/vapi`,
                endCallMessage: "Thank you for calling! You should receive a confirmation shortly. Have a great day!"
            };

            const response = await axios.post(`${this.baseURL}/assistant`, assistantConfig, {
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('✅ Vapi assistant created:', response.data.id);
            return response.data;

        } catch (error) {
            console.error('❌ Vapi assistant creation failed:', error.response?.data || error.message);
            throw error;
        }
    }

    async makeCall(phoneNumber, assistantId) {
        try {
            const callConfig = {
                phoneNumber: phoneNumber,
                assistantId: assistantId,
                maxDurationSeconds: 600 // 10 minutes max
            };

            const response = await axios.post(`${this.baseURL}/call`, callConfig, {
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📞 Call initiated:', response.data.id);
            return response.data;

        } catch (error) {
            console.error('❌ Call initiation failed:', error.response?.data || error.message);
            throw error;
        }
    }

    async getCallStatus(callId) {
        try {
            const response = await axios.get(`${this.baseURL}/call/${callId}`, {
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`
                }
            });

            return response.data;

        } catch (error) {
            console.error('❌ Call status check failed:', error.response?.data || error.message);
            throw error;
        }
    }
}

module.exports = VapiService;