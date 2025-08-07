class FreeVoiceService {
    constructor() {
        this.mockMode = process.env.MOCK_SERVICES === 'true';
        this.useBrowserSpeech = process.env.USE_BROWSER_SPEECH === 'true';
    }

    // This service provides configurations for browser-based speech recognition
    getBrowserSpeechConfig() {
        return {
            continuous: false,
            interimResults: false,
            lang: 'en-US',
            maxAlternatives: 1
        };
    }

    // Mock voice processing for testing
    async processVoiceInput(transcript) {
        console.log('\n🎤 VOICE INPUT PROCESSED (FREE):');
        console.log(`🗣️  Transcript: "${transcript}"`);
        console.log(`🧠 Processing with OpenAI...`);
        console.log('─'.repeat(50));

        // This would be handled by the OpenAI service
        return {
            success: true,
            transcript: transcript,
            service: 'browser-speech-api',
            timestamp: new Date().toISOString()
        };
    }

    // Generate speech synthesis (browser-based, free)
    generateSpeechConfig(text) {
        return {
            text: text,
            voice: 'en-US',
            rate: 1.0,
            pitch: 1.0,
            volume: 1.0
        };
    }
}

module.exports = FreeVoiceService;
