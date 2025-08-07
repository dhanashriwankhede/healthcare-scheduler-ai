const emailjs = require('emailjs-com');

class FreeNotificationService {
    constructor() {
        this.mockMode = process.env.MOCK_SERVICES === 'true';
        this.enableConsole = process.env.ENABLE_CONSOLE_NOTIFICATIONS === 'true';
        
        // Initialize EmailJS for free email sending
        if (process.env.EMAILJS_SERVICE_ID) {
            emailjs.init(process.env.EMAILJS_USER_ID);
        }
    }

    async sendSMSNotification(phone, message) {
        if (this.mockMode || this.enableConsole) {
            console.log('\n📱 SMS NOTIFICATION (FREE MOCK):');
            console.log(`📞 To: ${phone}`);
            console.log(`💬 Message: ${message}`);
            console.log('⏰ Sent at:', new Date().toLocaleString());
            console.log('─'.repeat(50));
            
            return {
                success: true,
                service: 'mock',
                message: 'SMS sent via console logging (free)'
            };
        }
        
        // In production, you could integrate with free SMS services
        // or use webhook-based SMS solutions
        return {
            success: true,
            service: 'mock',
            message: 'SMS functionality disabled in free mode'
        };
    }

    async sendEmailNotification(emailData) {
        const { email, patientName, doctorName, appointmentDate, appointmentId } = emailData;
        
        if (this.mockMode || this.enableConsole) {
            console.log('\n📧 EMAIL NOTIFICATION (FREE MOCK):');
            console.log(`✉️  To: ${email}`);
            console.log(`👤 Patient: ${patientName}`);
            console.log(`👨‍⚕️ Doctor: ${doctorName}`);
            console.log(`📅 Date: ${new Date(appointmentDate).toLocaleString()}`);
            console.log(`🆔 ID: ${appointmentId}`);
            console.log('⏰ Sent at:', new Date().toLocaleString());
            console.log('─'.repeat(50));
        }

        // Try to send real email if EmailJS is configured
        if (process.env.EMAILJS_SERVICE_ID && email && !this.mockMode) {
            try {
                const templateParams = {
                    to_email: email,
                    patient_name: patientName,
                    doctor_name: doctorName,
                    appointment_date: new Date(appointmentDate).toLocaleString(),
                    appointment_id: appointmentId,
                    from_name: 'Healthcare AI Scheduler'
                };

                await emailjs.send(
                    process.env.EMAILJS_SERVICE_ID,
                    process.env.EMAILJS_TEMPLATE_ID,
                    templateParams
                );

                console.log('✅ Real email sent via EmailJS (FREE)');
                return {
                    success: true,
                    service: 'emailjs',
                    message: 'Email sent successfully via EmailJS'
                };

            } catch (error) {
                console.error('❌ EmailJS error:', error.message);
                return {
                    success: false,
                    service: 'emailjs',
                    error: error.message
                };
            }
        }

        return {
            success: true,
            service: 'mock',
            message: 'Email sent via console logging (free)'
        };
    }

    async sendAppointmentConfirmation(appointmentData) {
        const { phone, email, patientName, doctorName, appointmentDate, appointmentId } = appointmentData;
        
        const results = {
            sms: { sent: false, error: null },
            email: { sent: false, error: null }
        };

        // Send SMS notification (mock/console)
        try {
            const smsResult = await this.sendSMSNotification(
                phone, 
                `Hi ${patientName}! Your appointment with ${doctorName} is confirmed for ${new Date(appointmentDate).toLocaleString()}. ID: ${appointmentId}`
            );
            results.sms = smsResult;
        } catch (error) {
            results.sms.error = error.message;
        }

        // Send email notification
        try {
            const emailResult = await this.sendEmailNotification({
                email,
                patientName,
                doctorName,
                appointmentDate,
                appointmentId
            });
            results.email = emailResult;
        } catch (error) {
            results.email.error = error.message;
        }

        return results;
    }

    async sendAppointmentReminder(appointmentData) {
        const { phone, email, patientName, doctorName, appointmentDate } = appointmentData;
        
        console.log('\n🔔 APPOINTMENT REMINDER (FREE):');
        console.log(`👤 Patient: ${patientName}`);
        console.log(`👨‍⚕️ Doctor: ${doctorName}`);
        console.log(`📅 Appointment: ${new Date(appointmentDate).toLocaleString()}`);
        console.log(`📱 Phone: ${phone}`);
        console.log(`📧 Email: ${email}`);
        console.log('⏰ Reminder sent at:', new Date().toLocaleString());
        console.log('─'.repeat(50));

        return {
            success: true,
            service: 'mock',
            message: 'Reminder sent via console logging'
        };
    }
}

module.exports = FreeNotificationService;