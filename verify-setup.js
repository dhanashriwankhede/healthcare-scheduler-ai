// verify-setup.js
require('dotenv').config();

console.log('🔍 Verifying Healthcare AI Scheduler Setup...\n');

// Check required environment variables
const requiredVars = [
    'DATABASE_URL',
    'OPENAI_API_KEY', 
    'EMAILJS_SERVICE_ID',
    'EMAILJS_TEMPLATE_ID',
    'EMAILJS_PUBLIC_KEY',
    'JWT_SECRET',
    'ENCRYPTION_KEY'
];

let allGood = true;

requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (value) {
        console.log(`✅ ${varName}: ${'*'.repeat(Math.min(value.length, 20))}${value.length > 20 ? '...' : ''}`);
    } else {
        console.log(`❌ ${varName}: MISSING`);
        allGood = false;
    }
});

console.log('\n' + '='.repeat(50));

if (allGood) {
    console.log('🎉 All required environment variables are set!');
    console.log('📝 Next steps:');
    console.log('   1. Run: npm run setup');
    console.log('   2. Run: npm run dev');
} else {
    console.log('⚠️  Some environment variables are missing.');
    console.log('📝 Please add them to your .env file.');
}

// Test database connection
async function testDatabase() {
    try {
        const { Pool } = require('pg');
        const pool = new Pool({
            connectionString: process.env.DATABASE_URL
        });
        
        const result = await pool.query('SELECT NOW()');
        console.log('✅ Database connection successful!');
        console.log(`   Connected at: ${result.rows[0].now}`);
        await pool.end();
    } catch (error) {
        console.log('❌ Database connection failed:');
        console.log(`   Error: ${error.message}`);
        console.log('   💡 Make sure PostgreSQL is running and credentials are correct');
    }
}

if (process.env.DATABASE_URL) {
    testDatabase();
}