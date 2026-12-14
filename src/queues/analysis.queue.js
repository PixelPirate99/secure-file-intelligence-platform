//Defines the BullMQ queue used to schedule file-analysis jobs

const { Queue } = require('bullmq')

const redisUrl = new URL (
    process.env.REDIS_URL || 'redis://127.0.0.1:6379'
);

const redisConnection = {
    host: redisUrl.hostname,
    port: Number(redisUrl.port || 6379),
    username: redisUrl.username || undefined,
    password: redisUrl.password || undefined
};

const analysisQueue = new Queue('file-analysis',{
    connection: redisConnection
});

module.exports = analysisQueue;