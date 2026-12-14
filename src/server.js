require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Connect to MongoDB first
        await connectDB();

        // Connect to Redis next
        await connectRedis();

        // Start accepting HTTP requests only after both connections succeed
        app.listen(PORT, function () {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
}

startServer();