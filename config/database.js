const { Pool } = require('pg');
require('dotenv').config();

class DatabaseManager {
    constructor() {
        // Database configuration
        const config = {
            connectionString: process.env.DATABASE_URL,
            ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
            max: 20, // Maximum number of clients in the pool
            idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
            connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
        };

        this.pool = new Pool(config);
        
        // Event listeners
        this.pool.on('connect', (client) => {
            console.log('✅ New database client connected');
        });
        
        this.pool.on('error', (err, client) => {
            console.error('❌ Database client error:', err);
        });
        
        this.pool.on('acquire', (client) => {
            if (process.env.LOG_LEVEL === 'debug') {
                console.log('🔍 Database client acquired');
            }
        });
        
        this.pool.on('release', (client) => {
            if (process.env.LOG_LEVEL === 'debug') {
                console.log('🔄 Database client released');
            }
        });
    }

    /**
     * Execute a query with optional parameters
     * @param {string} text - SQL query string
     * @param {Array} params - Query parameters
     * @returns {Promise} Query result
     */
    async query(text, params = []) {
        const start = Date.now();
        
        try {
            const res = await this.pool.query(text, params);
            const duration = Date.now() - start;
            
            // Log query performance
            if (process.env.LOG_LEVEL === 'debug' || duration > 1000) {
                console.log('📊 Query executed:', {
                    text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
                    duration: `${duration}ms`,
                    rows: res.rowCount
                });
            }
            
            return res;
        } catch (error) {
            const duration = Date.now() - start;
            console.error('❌ Database query error:', {
                text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
                duration: `${duration}ms`,
                error: error.message,
                params: params
            });
            throw error;
        }
    }

    /**
     * Get a client from the pool for transactions
     * @returns {Promise} Database client
     */
    async getClient() {
        try {
            const client = await this.pool.connect();
            
            // Add query method to client for consistency
            const originalQuery = client.query;
            client.query = async (text, params) => {
                const start = Date.now();
                try {
                    const res = await originalQuery.call(client, text, params);
                    const duration = Date.now() - start;
                    
                    if (process.env.LOG_LEVEL === 'debug' || duration > 1000) {
                        console.log('📊 Transaction query:', {
                            text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
                            duration: `${duration}ms`,
                            rows: res.rowCount
                        });
                    }
                    
                    return res;
                } catch (error) {
                    const duration = Date.now() - start;
                    console.error('❌ Transaction query error:', {
                        text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
                        duration: `${duration}ms`,
                        error: error.message
                    });
                    throw error;
                }
            };
            
            return client;
        } catch (error) {
            console.error('❌ Failed to get database client:', error);
            throw error;
        }
    }

    /**
     * Execute multiple queries in a transaction
     * @param {Function} callback - Async function that receives client
     * @returns {Promise} Transaction result
     */
    async transaction(callback) {
        const client = await this.getClient();
        
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Close all database connections
     */
    async close() {
        try {
            await this.pool.end();
            console.log('🔌 Database connection pool closed');
        } catch (error) {
            console.error('❌ Error closing database pool:', error);
        }
    }

    /**
     * Health check for database connection
     * @returns {Promise} Health status
     */
    async healthCheck() {
        try {
            const start = Date.now();
            const result = await this.query('SELECT NOW() as current_time, version() as db_version');
            const duration = Date.now() - start;
            
            return {
                healthy: true,
                timestamp: result.rows[0].current_time,
                version: result.rows[0].db_version.split(',')[0], // Get just the PostgreSQL version
                responseTime: `${duration}ms`,
                service: 'postgresql',
                poolInfo: {
                    totalCount: this.pool.totalCount,
                    idleCount: this.pool.idleCount,
                    waitingCount: this.pool.waitingCount
                }
            };
        } catch (error) {
            return {
                healthy: false,
                error: error.message,
                service: 'postgresql'
            };
        }
    }

    /**
     * Get database statistics
     * @returns {Promise} Database stats
     */
    async getStats() {
        try {
            const tables = ['patients', 'doctors', 'appointments', 'appointment_history', 'voice_interactions'];
            const stats = {};
            
            for (const table of tables) {
                try {
                    const result = await this.query(`SELECT COUNT(*) FROM ${table}`);
                    stats[table] = parseInt(result.rows[0].count);
                } catch (error) {
                    stats[table] = 'error';
                }
            }
            
            // Get recent activity
            const recentAppointments = await this.query(`
                SELECT COUNT(*) as count 
                FROM appointments 
                WHERE created_at >= NOW() - INTERVAL '24 hours'
            `);
            
            stats.recent_appointments_24h = parseInt(recentAppointments.rows[0].count);
            
            return stats;
        } catch (error) {
            console.error('❌ Error getting database stats:', error);
            return { error: error.message };
        }
    }

    /**
     * Test database connection and basic operations
     * @returns {Promise} Test results
     */
    async runTests() {
        const tests = [];
        
        try {
            // Test 1: Basic connection
            const connectionTest = await this.healthCheck();
            tests.push({
                name: 'Database Connection',
                passed: connectionTest.healthy,
                details: connectionTest.healthy ? 'Connected successfully' : connectionTest.error
            });
            
            // Test 2: Create test table
            try {
                await this.query(`
                    CREATE TABLE IF NOT EXISTS test_table (
                        id SERIAL PRIMARY KEY,
                        test_data VARCHAR(50)
                    )
                `);
                tests.push({
                    name: 'Table Creation',
                    passed: true,
                    details: 'Test table created successfully'
                });
            } catch (error) {
                tests.push({
                    name: 'Table Creation',
                    passed: false,
                    details: error.message
                });
            }
            
            // Test 3: Insert and select data
            try {
                const testValue = `test_${Date.now()}`;
                await this.query('INSERT INTO test_table (test_data) VALUES ($1)', [testValue]);
                const result = await this.query('SELECT test_data FROM test_table WHERE test_data = $1', [testValue]);
                
                tests.push({
                    name: 'Data Operations',
                    passed: result.rows.length === 1 && result.rows[0].test_data === testValue,
                    details: 'Insert and select operations successful'
                });
                
                // Cleanup
                await this.query('DELETE FROM test_table WHERE test_data = $1', [testValue]);
            } catch (error) {
                tests.push({
                    name: 'Data Operations',
                    passed: false,
                    details: error.message
                });
            }
            
            // Test 4: Transaction test
            try {
                await this.transaction(async (client) => {
                    await client.query('INSERT INTO test_table (test_data) VALUES ($1)', ['transaction_test']);
                    const result = await client.query('SELECT COUNT(*) FROM test_table WHERE test_data = $1', ['transaction_test']);
                    if (parseInt(result.rows[0].count) !== 1) {
                        throw new Error('Transaction data not found');
                    }
                    // This will be rolled back since we throw an error
                    throw new Error('Intentional rollback test');
                });
            } catch (error) {
                // Check that rollback worked
                const result = await this.query('SELECT COUNT(*) FROM test_table WHERE test_data = $1', ['transaction_test']);
                tests.push({
                    name: 'Transaction Rollback',
                    passed: parseInt(result.rows[0].count) === 0,
                    details: 'Transaction rollback working correctly'
                });
            }
            
            // Cleanup test table
            await this.query('DROP TABLE IF EXISTS test_table');
            
        } catch (error) {
            tests.push({
                name: 'Database Tests',
                passed: false,
                details: `Test suite failed: ${error.message}`
            });
        }
        
        return {
            passed: tests.every(test => test.passed),
            tests: tests,
            timestamp: new Date().toISOString()
        };
    }
}

// Create and export singleton instance
const db = new DatabaseManager();

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('📤 Received SIGINT, closing database connections...');
    await db.close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('📤 Received SIGTERM, closing database connections...');
    await db.close();
    process.exit(0);
});

module.exports = db;