const db = require('../config/database');
const fs = require('fs').promises;
const path = require('path');

async function seedDatabase() {
    console.log('🌱 Seeding Healthcare AI Scheduler Database...');
    console.log('─'.repeat(60));
    
    try {
        // Load dummy data
        const dummyPatients = await loadDummyData('dummy-patients.json');
        const dummyDoctors = await loadDummyData('dummy-doctors.json');
        
        console.log(`📄 Loaded ${dummyPatients.length} dummy patients`);
        console.log(`📄 Loaded ${dummyDoctors.length} dummy doctors`);
        
        // Clear existing data (optional - comment out if you want to keep existing data)
        await clearExistingData();
        
        // Insert dummy data
        await insertDoctors(dummyDoctors);
        await insertPatients(dummyPatients);
        await createSampleAppointments();
        
        // Show summary
        await showSeedingSummary();
        
        console.log('✅ Database seeding completed successfully!');
        console.log('─'.repeat(60));
        
    } catch (error) {
        console.error('❌ Database seeding failed:', error);
        process.exit(1);
    } finally {
        await db.close();
    }
}

async function loadDummyData(filename) {
    try {
        const filePath = path.join(__dirname, filename);
        const fileContent = await fs.readFile(filePath, 'utf8');
        
        // Handle both single JSON and JSON array files
        let data;
        if (filename.includes('patients')) {
            // Remove comments from JSON (our dummy files have comments)
            const cleanJson = fileContent.replace(/\/\/.*$/gm, '');
            data = JSON.parse(cleanJson);
        } else {
            const cleanJson = fileContent.replace(/\/\/.*$/gm, '');
            data = JSON.parse(cleanJson);
        }
        
        return Array.isArray(data) ? data : [data];
        
    } catch (error) {
        console.error(`❌ Failed to load ${filename}:`, error);
        
        // Return default data if files don't exist
        if (filename.includes('patients')) {
            return getDefaultPatients();
        } else if (filename.includes('doctors')) {
            return getDefaultDoctors();
        }
        return [];
    }
}

async function clearExistingData() {
    console.log('🗑️  Clearing existing dummy data...');
    
    try {
        // Clear in order due to foreign key constraints
        await db.query('TRUNCATE TABLE appointments RESTART IDENTITY CASCADE');
        await db.query('DELETE FROM patients WHERE name LIKE \'Test %\' OR phone LIKE \'+1234567%\'');
        await db.query('DELETE FROM doctors WHERE license_number LIKE \'GM%\' OR license_number LIKE \'CD%\' OR license_number LIKE \'DM%\' OR license_number LIKE \'OR%\' OR license_number LIKE \'PD%\'');
        
        console.log('  ✓ Existing dummy data cleared');
        
    } catch (error) {
        console.warn('⚠️  Warning: Could not clear existing data:', error.message);
        // Continue anyway
    }
}

async function insertDoctors(doctorsData) {
    console.log('👨‍⚕️ Inserting doctors...');
    
    let insertedCount = 0;
    
    for (const doctor of doctorsData) {
        try {
            await db.query(`
                INSERT INTO doctors (name, specialty, license_number, available_hours, break_times)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (license_number) DO UPDATE SET
                    name = EXCLUDED.name,
                    specialty = EXCLUDED.specialty,
                    available_hours = EXCLUDED.available_hours,
                    break_times = EXCLUDED.break_times
            `, [
                doctor.name,
                doctor.specialty,
                doctor.licenseNumber || `AUTO_${Date.now()}_${insertedCount}`,
                JSON.stringify(doctor.availableHours || {}),
                JSON.stringify(doctor.breakTimes || {})
            ]);
            
            insertedCount++;
            
        } catch (error) {
            console.error(`❌ Failed to insert doctor ${doctor.name}:`, error.message);
        }
    }
    
    console.log(`  ✓ Inserted ${insertedCount} doctors`);
    return insertedCount;
}

async function insertPatients(patientsData) {
    console.log('👤 Inserting patients...');
    
    let insertedCount = 0;
    
    for (const patient of patientsData) {
        try {
            await db.query(`
                INSERT INTO patients (name, phone, email, date_of_birth, emergency_contact, medical_notes)
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (phone) DO UPDATE SET
                    name = EXCLUDED.name,
                    email = EXCLUDED.email,
                    date_of_birth = EXCLUDED.date_of_birth,
                    emergency_contact = EXCLUDED.emergency_contact,
                    medical_notes = EXCLUDED.medical_notes
            `, [
                patient.name,
                patient.phone,
                patient.email || null,
                patient.dateOfBirth || null,
                patient.emergencyContact || null,
                patient.medicalNotes || null
            ]);
            
            insertedCount++;
            
        } catch (error) {
            console.error(`❌ Failed to insert patient ${patient.name}:`, error.message);
        }
    }
    
    console.log(`  ✓ Inserted ${insertedCount} patients`);
    return insertedCount;
}

async function createSampleAppointments() {
    console.log('📅 Creating sample appointments...');
    
    try {
        // Get some doctors and patients for appointments
        const doctorsResult = await db.query('SELECT id, name FROM doctors LIMIT 5');
        const patientsResult = await db.query('SELECT id, name, phone FROM patients LIMIT 10');
        
        if (doctorsResult.rows.length === 0 || patientsResult.rows.length === 0) {
            console.log('  ⚠️  No doctors or patients available for sample appointments');
            return 0;
        }
        
        const doctors = doctorsResult.rows;
        const patients = patientsResult.rows;
        
        const sampleAppointments = [
            {
                days_from_now: 1,
                hour: 10,
                minute: 0,
                reason: 'Annual physical examination',
                status: 'scheduled'
            },
            {
                days_from_now: 2,
                hour: 14,
                minute: 30,
                reason: 'Follow-up consultation',
                status: 'confirmed'
            },
            {
                days_from_now: 3,
                hour: 9,
                minute: 15,
                reason: 'Routine checkup',
                status: 'scheduled'
            },
            {
                days_from_now: 5,
                hour: 16,
                minute: 0,
                reason: 'Specialist consultation',
                status: 'scheduled'
            },
            {
                days_from_now: 7,
                hour: 11,
                minute: 30,
                reason: 'Lab results review',
                status: 'scheduled'
            }
        ];
        
        let appointmentCount = 0;
        
        for (let i = 0; i < sampleAppointments.length && i < patients.length; i++) {
            const appointment = sampleAppointments[i];
            const patient = patients[i];
            const doctor = doctors[i % doctors.length];
            
            // Create appointment date
            const appointmentDate = new Date();
            appointmentDate.setDate(appointmentDate.getDate() + appointment.days_from_now);
            appointmentDate.setHours(appointment.hour, appointment.minute, 0, 0);
            
            try {
                await db.query(`
                    INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason, status)
                    VALUES ($1, $2, $3, $4, $5)
                `, [
                    patient.id,
                    doctor.id,
                    appointmentDate,
                    appointment.reason,
                    appointment.status
                ]);
                
                appointmentCount++;
                
            } catch (error) {
                console.error(`❌ Failed to create appointment for ${patient.name}:`, error.message);
            }
        }
        
        console.log(`  ✓ Created ${appointmentCount} sample appointments`);
        return appointmentCount;
        
    } catch (error) {
        console.error('❌ Failed to create sample appointments:', error);
        return 0;
    }
}

async function showSeedingSummary() {
    console.log('\n📊 Seeding Summary:');
    
    try {
        const stats = await db.getStats();
        
        console.log(`  👨‍⚕️ Total Doctors: ${stats.doctors || 0}`);
        console.log(`  👤 Total Patients: ${stats.patients || 0}`);
        console.log(`  📅 Total Appointments: ${stats.appointments || 0}`);
        console.log(`  📋 Recent Appointments (24h): ${stats.recent_appointments_24h || 0}`);
        
        // Show upcoming appointments
        const upcomingResult = await db.query(`
            SELECT 
                a.appointment_date,
                p.name as patient_name,
                d.name as doctor_name,
                a.reason,
                a.status
            FROM appointments a
            JOIN patients p ON a.patient_id = p.id
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.appointment_date >= NOW()
            ORDER BY a.appointment_date
            LIMIT 5
        `);
        
        if (upcomingResult.rows.length > 0) {
            console.log('\n📅 Upcoming Sample Appointments:');
            upcomingResult.rows.forEach((apt, index) => {
                const date = new Date(apt.appointment_date);
                console.log(`  ${index + 1}. ${apt.patient_name} → ${apt.doctor_name}`);
                console.log(`     📅 ${date.toLocaleDateString()} at ${date.toLocaleTimeString()}`);
                console.log(`     📝 ${apt.reason} (${apt.status})`);
            });
        }
        
    } catch (error) {
        console.error('❌ Error generating summary:', error);
    }
}

// Default data if files don't exist
function getDefaultPatients() {
    return [
        {
            name: "John Doe",
            phone: "+1234567890",
            email: "john.doe@example.com",
            dateOfBirth: "1985-05-15"
        },
        {
            name: "Jane Smith",
            phone: "+1234567891",
            email: "jane.smith@example.com",
            dateOfBirth: "1990-08-22"
        },
        {
            name: "Mike Johnson",
            phone: "+1234567892",
            email: "mike.johnson@example.com",
            dateOfBirth: "1978-12-03"
        }
    ];
}

function getDefaultDoctors() {
    return [
        {
            name: "Dr. Sarah Johnson",
            specialty: "General Medicine",
            licenseNumber: "GM001",
            availableHours: {
                monday: ["09:00", "17:00"],
                tuesday: ["09:00", "17:00"],
                wednesday: ["09:00", "17:00"],
                thursday: ["09:00", "17:00"],
                friday: ["09:00", "17:00"]
            },
            breakTimes: {
                lunch: ["12:00", "13:00"]
            }
        },
        {
            name: "Dr. Michael Chen",
            specialty: "Cardiology",
            licenseNumber: "CD002",
            availableHours: {
                tuesday: ["10:00", "16:00"],
                wednesday: ["10:00", "16:00"],
                thursday: ["10:00", "16:00"],
                friday: ["10:00", "16:00"]
            },
            breakTimes: {
                lunch: ["12:30", "13:30"]
            }
        }
    ];
}

// Run seeding if called directly
if (require.main === module) {
    seedDatabase();
}

module.exports = seedDatabase;