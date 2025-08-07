// test-email.js
require('dotenv').config();
const { sendAppointmentEmail } = require('./services/emailService');

async function testEmail() {
    console.log('🧪 Testing email...');
    
    const result = await sendAppointmentEmail(
        'your-email@gmail.com',  // Replace with your email to test
        'John Doe',              // Patient name
        '2024-12-15',           // Date
        '2:30 PM',              // Time
        'Smith',                // Doctor name
        'Checkup'               // Appointment type
    );
    
    if (result.success) {
        console.log('✅ Test email sent! Check your inbox.');
    } else {
        console.log('❌ Test failed:', result.error);
    }
}

testEmail();