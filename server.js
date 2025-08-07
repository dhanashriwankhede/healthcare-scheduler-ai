const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

// Import services
const db = require('./config/database');
//const OpenAIService = require('./services/openai-service');
const GeminiService = require('./services/gemini-service');
//const OpenAIService = require('./services/mock-ai-service');
const openaiService = new GeminiService();
const FreeNotificationService = require('./services/free-notification-service');
const FreeVoiceService = require('./services/free-voice-service');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize services
//const openaiService = new OpenAIService();
//const openaiService = new GeminiService();


const notificationService = new FreeNotificationService();
const voiceService = new FreeVoiceService();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        const dbHealth = await db.healthCheck();
        
        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            services: {
                database: dbHealth,
                openai: process.env.OPENAI_API_KEY ? 'configured' : 'not configured',
                notifications: 'mock mode enabled'
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// Get all doctors
app.get('/api/doctors', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, name, specialty, available_hours FROM doctors ORDER BY name'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching doctors:', error);
        res.status(500).json({ error: 'Failed to fetch doctors' });
    }
});

// Get appointments
app.get('/api/appointments', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                a.*,
                p.name as patient_name,
                p.phone,
                p.email,
                d.name as doctor_name,
                d.specialty
            FROM appointments a
            JOIN patients p ON a.patient_id = p.id
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.appointment_date >= NOW()
            ORDER BY a.appointment_date ASC
            LIMIT 20
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: 'Failed to fetch appointments' });
    }
});

// Book appointment
app.post('/api/appointments', async (req, res) => {
    const client = await db.getClient();
    
    try {
        await client.query('BEGIN');
        
        const { patient_name, phone, email, doctor_id, preferred_date, preferred_time, reason } = req.body;
        
        // Validate required fields
        if (!patient_name || !phone || !preferred_date || !preferred_time) {
            return res.status(400).json({
                success: false,
                reason: 'Missing required fields: patient_name, phone, preferred_date, preferred_time'
            });
        }
        
        // Create full appointment datetime
        const appointmentDateTime = new Date(`${preferred_date}T${preferred_time}`);
        
        // Check if appointment is in the future
        if (appointmentDateTime <= new Date()) {
            return res.status(400).json({
                success: false,
                reason: 'Appointment must be in the future'
            });
        }
        
        // Find or create patient
        let patientResult = await client.query(
            'SELECT id FROM patients WHERE phone = $1',
            [phone]
        );
        
        let patientId;
        if (patientResult.rows.length === 0) {
            const newPatient = await client.query(
                'INSERT INTO patients (name, phone, email) VALUES ($1, $2, $3) RETURNING id',
                [patient_name, phone, email || null]
            );
            patientId = newPatient.rows[0].id;
        } else {
            patientId = patientResult.rows[0].id;
        }
        
        // Find available doctor if not specified
        let finalDoctorId = doctor_id;
        if (!finalDoctorId) {
            const availableDoctor = await client.query(
                'SELECT id FROM doctors ORDER BY RANDOM() LIMIT 1'
            );
            if (availableDoctor.rows.length === 0) {
                throw new Error('No doctors available');
            }
            finalDoctorId = availableDoctor.rows[0].id;
        }
        
        // Check for conflicts
        const conflictCheck = await client.query(`
            SELECT id FROM appointments 
            WHERE doctor_id = $1 
            AND appointment_date = $2 
            AND status IN ('scheduled', 'confirmed')
        `, [finalDoctorId, appointmentDateTime]);
        
        if (conflictCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                reason: 'Time slot already booked. Please choose a different time.'
            });
        }
        
        // Create appointment
        const appointmentResult = await client.query(`
            INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason, status)
            VALUES ($1, $2, $3, $4, 'scheduled')
            RETURNING id
        `, [patientId, finalDoctorId, appointmentDateTime, reason || 'General consultation']);
        
        const appointmentId = appointmentResult.rows[0].id;
        
        // Get full appointment details
        const fullAppointment = await client.query(`
            SELECT 
                a.*,
                p.name as patient_name,
                p.phone,
                p.email,
                d.name as doctor_name,
                d.specialty
            FROM appointments a
            JOIN patients p ON a.patient_id = p.id
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.id = $1
        `, [appointmentId]);
        
        const appointment = fullAppointment.rows[0];
        
        await client.query('COMMIT');
        
        // Send notifications
        const notificationData = {
            phone: appointment.phone,
            email: appointment.email,
            patientName: appointment.patient_name,
            doctorName: appointment.doctor_name,
            appointmentDate: appointment.appointment_date,
            appointmentId: appointment.id
        };
        
        const notificationResults = await notificationService.sendAppointmentConfirmation(notificationData);
        
        res.json({
            success: true,
            appointmentId: appointment.id,
            doctorName: appointment.doctor_name,
            appointmentDate: appointment.appointment_date.toLocaleString(),
            notifications: notificationResults
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Appointment booking error:', error);
        res.status(500).json({
            success: false,
            reason: error.message
        });
    } finally {
        client.release();
    }
});

// Vapi webhook endpoint
app.post('/webhook/vapi', async (req, res) => {
    try {
        const { message, call } = req.body;
        
        console.log('📞 Vapi webhook received:', { message: message?.content, callId: call?.id });
        
        if (!message?.content) {
            return res.json({ message: "I didn't catch that. Could you please repeat?" });
        }
        
        // Extract appointment information using OpenAI
        const extractedInfo = await openaiService.analyzeIntent(message.content);
        console.log('🎯 Extracted info:', extractedInfo);
        
        let responseMessage = "I understand you want to " + extractedInfo.action + " an appointment.";
        
        // Handle different actions
        switch (extractedInfo.action) {
            case 'book':
                if (extractedInfo.patient_name && extractedInfo.preferred_date && extractedInfo.preferred_time) {
                    // Try to book the appointment
                    try {
                        const bookingData = {
                            patient_name: extractedInfo.patient_name,
                            phone: extractedInfo.phone || '+1234567890', // Placeholder
                            email: extractedInfo.email || null,
                            doctor_id: null, // Let system assign
                            preferred_date: extractedInfo.preferred_date,
                            preferred_time: extractedInfo.preferred_time,
                            reason: extractedInfo.reason || 'General consultation'
                        };
                        
                        // This would normally call the booking endpoint
                        responseMessage = `I've scheduled your appointment for ${extractedInfo.preferred_date} at ${extractedInfo.preferred_time}. You'll receive a confirmation shortly.`;
                        
                    } catch (error) {
                        responseMessage = "I'm sorry, there was an issue booking your appointment. Let me help you find an alternative time.";
                    }
                } else {
                    responseMessage = "I'd be happy to book an appointment for you. Can you please provide your name, preferred date, and time?";
                }
                break;
                
            case 'cancel':
                responseMessage = "I can help you cancel your appointment. Can you provide your appointment ID or phone number?";
                break;
                
            case 'reschedule':
                responseMessage = "I'll help you reschedule. What's your current appointment date and what new time would you prefer?";
                break;
                
            case 'check':
                responseMessage = "Let me check your appointments. Can you provide your phone number or appointment ID?";
                break;
                
            default:
                responseMessage = "I can help you book, cancel, reschedule, or check your appointments. What would you like to do?";
        }
        
        res.json({ message: responseMessage });
        
    } catch (error) {
        console.error('Webhook error:', error);
        res.json({ message: "I'm sorry, I'm having technical difficulties. Please try again." });
    }
});

// n8n webhook endpoint
app.post('/webhook/appointment', async (req, res) => {
    try {
        console.log('🔗 n8n webhook received:', req.body);
        
        // Process the webhook data
        const result = await processAppointmentWebhook(req.body);
        
        res.json({
            success: true,
            message: 'Webhook processed successfully',
            result: result
        });
        
    } catch (error) {
        console.error('n8n webhook error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Process appointment webhook (helper function)
async function processAppointmentWebhook(data) {
    // This would contain the logic for processing n8n webhook data
    // For now, just log and return success
    console.log('Processing webhook data:', data);
    return { processed: true, timestamp: new Date().toISOString() };
}

// Schedule reminder notifications (runs daily at 9 AM)
cron.schedule('0 9 * * *', async () => {
    console.log('🔔 Running daily appointment reminders...');
    
    try {
        // Get appointments for tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const dayAfter = new Date(tomorrow);
        dayAfter.setDate(dayAfter.getDate() + 1);
        
        const result = await db.query(`
            SELECT 
                a.*,
                p.name as patient_name,
                p.phone,
                p.email,
                d.name as doctor_name
            FROM appointments a
            JOIN patients p ON a.patient_id = p.id
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.appointment_date >= $1 
            AND a.appointment_date < $2
            AND a.status = 'scheduled'
            AND a.reminder_sent = false
        `, [tomorrow, dayAfter]);
        
        for (const appointment of result.rows) {
            const reminderData = {
                phone: appointment.phone,
                email: appointment.email,
                patientName: appointment.patient_name,
                doctorName: appointment.doctor_name,
                appointmentDate: appointment.appointment_date
            };
            
            await notificationService.sendAppointmentReminder(reminderData);
            
            // Mark reminder as sent
            await db.query(
                'UPDATE appointments SET reminder_sent = true WHERE id = $1',
                [appointment.id]
            );
        }
        
        console.log(`✅ Sent ${result.rows.length} appointment reminders`);
        
    } catch (error) {
        console.error('❌ Reminder job failed:', error);
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('❌ Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
    console.log('🏥 Healthcare AI Scheduler Started!');
    console.log('─'.repeat(50));
    console.log(`🌐 Server running on: http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`📱 Frontend: http://localhost:${PORT}`);
    console.log('─'.repeat(50));
    
    // Test database connection on startup
    db.healthCheck()
        .then(health => {
            if (health.healthy) {
                console.log('✅ Database connection successful');
            } else {
                console.error('❌ Database connection failed:', health.error);
            }
        })
        .catch(error => {
            console.error('❌ Database health check failed:', error.message);
        });
});

module.exports = app;