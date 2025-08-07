const twilio = require('twilio');
const sgMail = require('@sendgrid/mail');

class NotificationService {
    constructor() {
        // Initialize Twilio
        if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
            this.twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        }

        // Initialize SendGrid
        if (process.env.SENDGRID_API_KEY) {
            sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        }
    }

    async sendConfirmation(appointmentData) {
        const { phone, email, patientName, doctorName, appointmentDate, appointmentId } = appointmentData;
        
        const results = {
            sms: { sent: false, error: null },
            email: { sent: false, error: null }
        };

        // Send SMS
        if (phone && this.twilioClient && process.env.TWILIO_PHONE_NUMBER) {
            try {
                const smsBody = `Hi ${patientName}! Your appointment with ${doctorName} is confirmed for ${new Date(appointmentDate).toLocaleString()}. Appointment ID: ${appointmentId}. Reply CANCEL to cancel.`;
                
                await this.twilioClient.messages.create({
                    body: smsBody,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: phone
                });
                
                results.sms.sent = true;
                console.log('📱 SMS sent successfully to', phone);
                
            } catch (error) {
                results.sms.error = error.message;
                console.error('❌ SMS failed:', error.message);
            }
        }

        // Send Email
        if (email && process.env.SENDGRID_API_KEY && process.env.FROM_EMAIL) {
            try {
                const emailContent = {
                    to: email,
                    from: process.env.FROM_EMAIL,
                    subject: 'Appointment Confirmation - Healthcare AI Scheduler',
                    html: this.generateEmailTemplate(appointmentData)
                };
                
                await sgMail.send(emailContent);
                results.email.sent = true;
                console.log('📧 Email sent successfully to', email);
                
            } catch (error) {
                results.email.error = error.message;
                console.error('❌ Email failed:', error.message);
            }
        }

        return results;
    }

    generateEmailTemplate(appointmentData) {
        const { patientName, doctorName, appointmentDate, appointmentId } = appointmentData;
        
        return `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #4CAF50; color: white; padding: 20px; text-align: center;">
                <h1>Appointment Confirmed</h1>
            </div>
            
            <div style="padding: 20px; background-color: #f9f9f9;">
                <h2>Hello ${patientName},</h2>
                
                <p>Your appointment has been successfully scheduled!</p>
                
                <div style="background-color: white; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0;">
                    <h3>Appointment Details:</h3>
                    <p><strong>Doctor:</strong> ${doctorName}</p>
                    <p><strong>Date & Time:</strong> ${new Date(appointmentDate).toLocaleString()}</p>
                    <p><strong>Appointment ID:</strong> ${appointmentId}</p>
                </div>
                
                <h3>Important Notes:</h3>
                <ul>
                    <li>Please arrive 15 minutes before your appointment time</li>
                    <li>Bring a valid ID and insurance card</li>
                    <li>If you need to reschedule, please call at least 24 hours in advance</li>
                </ul>
                
                <div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <p><strong>Need to reschedule or cancel?</strong></p>
                    <p>Call our AI assistant or visit our website to make changes.</p>
                </div>
            </div>
            
            <div style="background-color: #333; color: white; padding: 15px; text-align: center;">
                <p>Healthcare AI Scheduler - Making appointments easier!</p>
            </div>
        </div>
        `;
    }

    async sendReminder(appointmentData) {
        const { phone, email, patientName, doctorName, appointmentDate } = appointmentData;
        
        // SMS Reminder
        if (phone && this.twilioClient) {
            try {
                const reminderText = `Reminder: You have an appointment with ${doctorName} tomorrow at ${new Date(appointmentDate).toLocaleTimeString()}. Please call if you need to reschedule.`;
                
                await this.twilioClient.messages.create({
                    body: reminderText,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: phone
                });
                
                console.log('🔔 Reminder sent to', phone);
                
            } catch (error) {
                console.error('❌ Reminder SMS failed:', error.message);
            }
        }
    }

    async sendCancellation(appointmentData) {
        const { phone, email, patientName, doctorName, appointmentDate, appointmentId } = appointmentData;
        
        // SMS Cancellation
        if (phone && this.twilioClient) {
            try {
                const cancelText = `Your appointment with ${doctorName} on ${new Date(appointmentDate).toLocaleDateString()} has been cancelled. Appointment ID: ${appointmentId}`;
                
                await this.twilioClient.messages.create({
                    body: cancelText,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: phone
                });
                
                console.log('❌ Cancellation sent to', phone);
                
            } catch (error) {
                console.error('❌ Cancellation SMS failed:', error.message);
            }
        }
    }
}

module.exports = NotificationService;