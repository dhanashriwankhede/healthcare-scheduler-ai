const db = require('./config/database');
require('dotenv').config();

async function setupDatabase() {
    console.log('🏗️  Setting up Healthcare AI Scheduler Database...');
    console.log('─'.repeat(50));
    
    try {
        // Create tables
        await createTables();
        
        // Create indexes
        await createIndexes();
        
        // Insert sample data
        await insertSampleData();
        
        console.log('✅ Database setup completed successfully!');
        console.log('─'.repeat(50));
        
        // Show summary
        await showDatabaseSummary();
        
    } catch (error) {
        console.error('❌ Database setup failed:', error);
        process.exit(1);
    } finally {
        await db.close();
    }
}

async function createTables() {
    console.log('📋 Creating tables...');
    
    // Patients table
    await db.query(`
        CREATE TABLE IF NOT EXISTS patients (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            phone VARCHAR(15) UNIQUE NOT NULL,
            email VARCHAR(100),
            date_of_birth DATE,
            emergency_contact VARCHAR(100),
            medical_notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('  ✓ Patients table created');
    
    // Doctors table
    await db.query(`
        CREATE TABLE IF NOT EXISTS doctors (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            specialty VARCHAR(50) NOT NULL,
            license_number VARCHAR(50),
            available_hours JSONB DEFAULT '{}',
            break_times JSONB DEFAULT '{}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('  ✓ Doctors table created');
    
    // Appointments table
    await db.query(`
        CREATE TABLE IF NOT EXISTS appointments (
            id SERIAL PRIMARY KEY,
            patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
            doctor_id INTEGER REFERENCES doctors(id) ON DELETE CASCADE,
            appointment_date TIMESTAMP NOT NULL,
            duration_minutes INTEGER DEFAULT 30,
            status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'cancelled', 'completed', 'no_show')),
            reason TEXT,
            notes TEXT,
            reminder_sent BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('  ✓ Appointments table created');
    
    // Appointment history table for audit trail
    await db.query(`
        CREATE TABLE IF NOT EXISTS appointment_history (
            id SERIAL PRIMARY KEY,
            appointment_id INTEGER REFERENCES appointments(id),
            action VARCHAR(50) NOT NULL,
            old_values JSONB,
            new_values JSONB,
            performed_by VARCHAR(100),
            performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('  ✓ Appointment history table created');
    
    // Voice interactions log
    await db.query(`
        CREATE TABLE IF NOT EXISTS voice_interactions (
            id SERIAL PRIMARY KEY,
            call_id VARCHAR(100),
            transcript TEXT,
            extracted_info JSONB,
            response TEXT,
            success BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log('  ✓ Voice interactions table created');
}

async function createIndexes() {
    console.log('🔍 Creating database indexes...');
    
    const indexes = [
        'CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date)',
        'CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id)',
        'CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id)',
        'CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status)',
        'CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone)',
        'CREATE INDEX IF NOT EXISTS idx_doctors_specialty ON doctors(specialty)',
        'CREATE INDEX IF NOT EXISTS idx_voice_interactions_call ON voice_interactions(call_id)'
    ];
    
    for (const indexQuery of indexes) {
        await db.query(indexQuery);
    }
    
    console.log('  ✓ All indexes created');
}

async function insertSampleData() {
    console.log('🌱 Inserting sample data...');
    
    // Sample doctors
    const doctors = [
        {
            name: 'Dr. Sarah Johnson',
            specialty: 'General Medicine',
            license_number: 'GM001',
            available_hours: {
                monday: ['09:00', '17:00'],
                tuesday: ['09:00', '17:00'],
                wednesday: ['09:00', '17:00'],
                thursday: ['09:00', '17:00'],
                friday: ['09:00', '17:00']
            },
            break_times: {
                lunch: ['12:00', '13:00']
            }
        },
        {
            name: 'Dr. Michael Chen',
            specialty: 'Cardiology',
            license_number: 'CD002',
            available_hours: {
                tuesday: ['10:00', '16:00'],
                wednesday: ['10:00', '16:00'],
                thursday: ['10:00', '16:00'],
                friday: ['10:00', '16:00']
            },
            break_times: {
                lunch: ['12:30', '13:30']
            }
        },
        {
            name: 'Dr. Emily Davis',
            specialty: 'Dermatology',
            license_number: 'DM003',
            available_hours: {
                monday: ['08:00', '16:00'],
                wednesday: ['08:00', '16:00'],
                friday: ['08:00', '16:00']
            },
            break_times: {
                lunch: ['12:00', '13:00']
            }
        },
        {
            name: 'Dr. Robert Wilson',
            specialty: 'Orthopedics',
            license_number: 'OR004',
            available_hours: {
                monday: ['07:00', '15:00'],
                tuesday: ['07:00', '15:00'],
                thursday: ['07:00', '15:00'],
                friday: ['07:00', '15:00']
            },
            break_times: {
                lunch: ['11:30', '12:30']
            }
        },
        {
            name: 'Dr. Lisa Martinez',
            specialty: 'Pediatrics',
            license_number: 'PD005',
            available_hours: {
                monday: ['09:00', '17:00'],
                tuesday: ['09:00', '17:00'],
                wednesday: ['09:00', '17:00'],
                thursday: ['09:00', '17:00'],
                friday: ['09:00', '17:00']
            },
            break_times: {
                lunch: ['12:00', '13:00']
            }
        }
    ];
    
    // Insert doctors
    for (const doctor of doctors) {
        await db.query(`
            INSERT INTO doctors (name, specialty, license_number, available_hours, break_times)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT DO NOTHING
        `, [
            doctor.name,
            doctor.specialty,
            doctor.license_number,
            JSON.stringify(doctor.available_hours),
            JSON.stringify(doctor.break_times)
        ]);
    }
    console.log(`  ✓ Inserted ${doctors.length} sample doctors`);
    
    // Sample patients
    const patients = [
        {
            name: 'John Doe',
            phone: '+1234567890',
            email: 'john.doe@example.com',
            date_of_birth: '1985-05-15'
        },
        {
            name: 'Jane Smith',
            phone: '+1234567891',
            email: 'jane.smith@example.com',
            date_of_birth: '1990-08-22'
        },
        {
            name: 'Mike Johnson',
            phone: '+1234567892',
            email: 'mike.johnson@example.com',
            date_of_birth: '1978-12-03'
        },
        {
            name: 'Alice Brown',
            phone: '+1234567893',
            email: 'alice.brown@example.com',
            date_of_birth: '1992-03-18'
        },
        {
            name: 'David Wilson',
            phone: '+1234567894',
            email: 'david.wilson@example.com',
            date_of_birth: '1987-11-09'
        }
    ];
    
    // Insert patients
    for (const patient of patients) {
        await db.query(`
            INSERT INTO patients (name, phone, email, date_of_birth)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (phone) DO NOTHING
        `, [
            patient.name,
            patient.phone,
            patient.email,
            patient.date_of_birth
        ]);
    }
    console.log(`  ✓ Inserted ${patients.length} sample patients`);
    
    // Create some sample appointments
    const sampleAppointments = [
        {
            patient_phone: '+1234567890',
            doctor_name: 'Dr. Sarah Johnson',
            appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
            reason: 'Annual checkup'
        },
        {
            patient_phone: '+1234567891',
            doctor_name: 'Dr. Michael Chen',
            appointment_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // Day after tomorrow
            reason: 'Heart consultation'
        },
        {
            patient_phone: '+1234567892',
            doctor_name: 'Dr. Emily Davis',
            appointment_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
            reason: 'Skin check'
        }
    ];
    
    for (const appointment of sampleAppointments) {
        // Get patient ID
        const patientResult = await db.query('SELECT id FROM patients WHERE phone = $1', [appointment.patient_phone]);
        if (patientResult.rows.length === 0) continue;
        
        // Get doctor ID
        const doctorResult = await db.query('SELECT id FROM doctors WHERE name = $1', [appointment.doctor_name]);
        if (doctorResult.rows.length === 0) continue;
        
        await db.query(`
            INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason, status)
            VALUES ($1, $2, $3, $4, 'scheduled')
            ON CONFLICT DO NOTHING
        `, [
            patientResult.rows[0].id,
            doctorResult.rows[0].id,
            appointment.appointment_date,
            appointment.reason
        ]);
    }
    console.log(`  ✓ Created ${sampleAppointments.length} sample appointments`);
}

async function showDatabaseSummary() {
    console.log('📊 Database Summary:');
    
    try {
        const doctorCount = await db.query('SELECT COUNT(*) FROM doctors');
        const patientCount = await db.query('SELECT COUNT(*) FROM patients');
        const appointmentCount = await db.query('SELECT COUNT(*) FROM appointments');
        
        console.log(`  👨‍⚕️ Doctors: ${doctorCount.rows[0].count}`);
        console.log(`  👤 Patients: ${patientCount.rows[0].count}`);
        console.log(`  📅 Appointments: ${appointmentCount.rows[0].count}`);
        
        // Show upcoming appointments
        const upcoming = await db.query(`
            SELECT 
                a.appointment_date,
                p.name as patient_name,
                d.name as doctor_name,
                a.reason
            FROM appointments a
            JOIN patients p ON a.patient_id = p.id
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.appointment_date >= NOW()
            ORDER BY a.appointment_date
            LIMIT 5
        `);
        
        if (upcoming.rows.length > 0) {
            console.log('\n📅 Upcoming Appointments:');
            upcoming.rows.forEach(apt => {
                console.log(`  • ${apt.patient_name} → ${apt.doctor_name} (${new Date(apt.appointment_date).toLocaleString()}) - ${apt.reason}`);
            });
        }
        
    } catch (error) {
        console.error('Error generating summary:', error);
    }
}

// Run setup if called directly
if (require.main === module) {
    setupDatabase();
}

module.exports = setupDatabase;