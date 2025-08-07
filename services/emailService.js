const emailjs = require('@emailjs/browser');

// Initialize EmailJS with your public key
emailjs.init(process.env.EMAILJS_PUBLIC_KEY);

async function sendAppointmentEmail(patientEmail, patientName, date, time, doctor, type) {
    try {
        // This object matches the {{variables}} in your template
        const templateData = {
            to_email: patientEmail,
            patient_name: patientName,
            date: date,
            time: time,
            doctor: doctor,
            type: type
        };

        const result = await emailjs.send(
            process.env.EMAILJS_SERVICE_ID,    // Your service ID
            process.env.EMAILJS_TEMPLATE_ID,   // Your template ID  
            templateData                       // The data to fill template
        );

        console.log('✅ Email sent!', result.status);
        return { success: true };
        
    } catch (error) {
        console.error('❌ Email failed:', error);
        return { success: false, error: error.text };
    }
}

module.exports = { sendAppointmentEmail };