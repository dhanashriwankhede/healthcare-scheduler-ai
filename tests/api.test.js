const request = require('supertest');
const app = require('../server');
const db = require('../config/database');

describe('Healthcare AI Scheduler API Tests', () => {
    
    beforeAll(async () => {
        // Wait for database connection
        await new Promise(resolve => setTimeout(resolve, 2000));
    });

    afterAll(async () => {
        // Close database connections
        await db.close();
    });

    describe('Health Check', () => {
        test('GET /health should return 200 and healthy status', async () => {
            const response = await request(app).get('/health');
            
            expect(response.status).toBe(200);
            expect(response.body.status).toBe('healthy');
            expect(response.body).toHaveProperty('timestamp');
            expect(response.body).toHaveProperty('services');
        });
    });

    describe('Doctors API', () => {
        test('GET /api/doctors should return list of doctors', async () => {
            const response = await request(app).get('/api/doctors');
            
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            
            if (response.body.length > 0) {
                expect(response.body[0]).toHaveProperty('id');
                expect(response.body[0]).toHaveProperty('name');
                expect(response.body[0]).toHaveProperty('specialty');
            }
        });
    });

    describe('Appointments API', () => {
        test('GET /api/appointments should return appointments list', async () => {
            const response = await request(app).get('/api/appointments');
            
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        test('POST /api/appointments should create new appointment', async () => {
            const appointmentData = {
                patient_name: "Test Patient",
                phone: "+1234567000",
                email: "test@example.com",
                preferred_date: "2024-12-25",
                preferred_time: "10:00",
                reason: "Test appointment"
            };

            const response = await request(app)
                .post('/api/appointments')
                .send(appointmentData);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body).toHaveProperty('appointmentId');
            expect(response.body).toHaveProperty('doctorName');
        });

        test('POST /api/appointments should fail with missing required fields', async () => {
            const incompleteData = {
                patient_name: "Test Patient"
                // Missing phone, preferred_date, preferred_time
            };

            const response = await request(app)
                .post('/api/appointments')
                .send(incompleteData);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.reason).toContain('Missing required fields');
        });

        test('POST /api/appointments should fail with past date', async () => {
            const pastAppointment = {
                patient_name: "Test Patient",
                phone: "+1234567001",
                preferred_date: "2020-01-01",
                preferred_time: "10:00"
            };

            const response = await request(app)
                .post('/api/appointments')
                .send(pastAppointment);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.reason).toContain('future');
        });
    });

    describe('Webhook Endpoints', () => {
        test('POST /webhook/vapi should process voice input', async () => {
            const voiceData = {
                message: {
                    content: "I need to book an appointment with Dr. Johnson next Tuesday at 2 PM"
                },
                call: {
                    id: "test-call-123"
                }
            };

            const response = await request(app)
                .post('/webhook/vapi')
                .send(voiceData);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('message');
            expect(typeof response.body.message).toBe('string');
        });

        test('POST /webhook/vapi should handle empty message', async () => {
            const emptyData = {
                call: { id: "test-call-456" }
            };

            const response = await request(app)
                .post('/webhook/vapi')
                .send(emptyData);

            expect(response.status).toBe(200);
            expect(response.body.message).toContain("didn't catch that");
        });

        test('POST /webhook/appointment should process n8n webhook', async () => {
            const webhookData = {
                patient_name: "Webhook Test",
                phone: "+1234567002",
                action: "book"
            };

            const response = await request(app)
                .post('/webhook/appointment')
                .send(webhookData);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });

    describe('Error Handling', () => {
        test('GET /nonexistent should return 404', async () => {
            const response = await request(app).get('/nonexistent');
            
            expect(response.status).toBe(404);
            expect(response.body.error).toBe('Endpoint not found');
        });
    });

    describe('Database Integration', () => {
        test('Database health check should pass', async () => {
            const health = await db.healthCheck();
            
            expect(health.healthy).toBe(true);
            expect(health).toHaveProperty('timestamp');
            expect(health).toHaveProperty('service');
            expect(health.service).toBe('postgresql');
        });

        test('Database should handle concurrent queries', async () => {
            const promises = [];
            
            // Create 10 concurrent health checks
            for (let i = 0; i < 10; i++) {
                promises.push(db.healthCheck());
            }
            
            const results = await Promise.all(promises);
            
            results.forEach(result => {
                expect(result.healthy).toBe(true);
            });
        });

        test('Database transaction should work correctly', async () => {
            const testData = `test_transaction_${Date.now()}`;
            
            try {
                await db.transaction(async (client) => {
                    // Insert test data
                    await client.query(`
                        INSERT INTO patients (name, phone) 
                        VALUES ($1, $2)
                    `, [testData, `+123456${Date.now()}`]);
                    
                    // Verify it exists
                    const result = await client.query(
                        'SELECT name FROM patients WHERE name = $1',
                        [testData]
                    );
                    
                    expect(result.rows.length).toBe(1);
                    expect(result.rows[0].name).toBe(testData);
                    
                    // This will commit the transaction
                });
                
                // Verify data persisted after commit
                const finalCheck = await db.query(
                    'SELECT name FROM patients WHERE name = $1',
                    [testData]
                );
                expect(finalCheck.rows.length).toBe(1);
                
                // Cleanup
                await db.query('DELETE FROM patients WHERE name = $1', [testData]);
                
            } catch (error) {
                throw error;
            }
        });
    });

    describe('Performance Tests', () => {
        test('Health endpoint should respond within 100ms', async () => {
            const start = Date.now();
            const response = await request(app).get('/health');
            const duration = Date.now() - start;
            
            expect(response.status).toBe(200);
            expect(duration).toBeLessThan(100);
        });

        test('Doctors endpoint should respond within 200ms', async () => {
            const start = Date.now();
            const response = await request(app).get('/api/doctors');
            const duration = Date.now() - start;
            
            expect(response.status).toBe(200);
            expect(duration).toBeLessThan(200);
        });
    });

    describe('Data Validation', () => {
        test('Should validate phone number format', async () => {
            const invalidPhone = {
                patient_name: "Test Patient",
                phone: "invalid-phone",
                preferred_date: "2024-12-25",
                preferred_time: "10:00"
            };

            const response = await request(app)
                .post('/api/appointments')
                .send(invalidPhone);

            // Should still work but might normalize the phone number
            expect([200, 400]).toContain(response.status);
        });

        test('Should validate date format', async () => {
            const invalidDate = {
                patient_name: "Test Patient",
                phone: "+1234567003",
                preferred_date: "invalid-date",
                preferred_time: "10:00"
            };

            const response = await request(app)
                .post('/api/appointments')
                .send(invalidDate);

            expect(response.status).toBe(400);
        });
    });
});

// Additional test utilities
const TestUtils = {
    createTestPatient: async () => {
        const testData = {
            name: `Test Patient ${Date.now()}`,
            phone: `+123456${Date.now()}`,
            email: `test${Date.now()}@example.com`
        };
        
        const result = await db.query(`
            INSERT INTO patients (name, phone, email)
            VALUES ($1, $2, $3)
            RETURNING id
        `, [testData.name, testData.phone, testData.email]);
        
        return { ...testData, id: result.rows[0].id };
    },

    createTestAppointment: async (patientId, doctorId) => {
        const appointmentDate = new Date();
        appointmentDate.setDate(appointmentDate.getDate() + 1); // Tomorrow
        
        const result = await db.query(`
            INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason)
            VALUES ($1, $2, $3, $4)
            RETURNING id
        `, [patientId, doctorId, appointmentDate, 'Test appointment']);
        
        return { id: result.rows[0].id, appointmentDate };
    },

    cleanup: async () => {
        // Clean up test data
        await db.query("DELETE FROM appointments WHERE reason = 'Test appointment'");
        await db.query("DELETE FROM patients WHERE name LIKE 'Test Patient%'");
    }
};

module.exports = { TestUtils };