
const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    socket: {
        reconnectStrategy: function (retries) {
            if (retries > 10) {
                return new Error('Redis reconnect limit reached');
            }

            return Math.min(retries * 500, 5000);
        }
    }
});

redisClient.on('error', function (err) {
    console.error('Redis Client Error:', err.message);
});

redisClient.on('reconnecting', function () {
    console.log('Attempting to reconnect to Redis...');
});

redisClient.on('ready', function () {
    console.log('Redis connection ready');
});

async function connectRedis() {
    if (!redisClient.isOpen) {
        await redisClient.connect();
    }

    console.log('Redis connected successfully');
}

async function disconnectRedis() {
    if (redisClient.isOpen) {
        await redisClient.quit();
        console.log('Redis disconnected successfully');
    }
}

module.exports = {
    redisClient,
    connectRedis,
    disconnectRedis
};
