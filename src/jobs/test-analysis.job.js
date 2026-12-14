require('dotenv').config();

const analysisQueue = require('../queues/analysis.queue');

async function addTestJob() {

    try {
        const job = await analysisQueue.add(
            'test-analysis',
            {
                message: "Hello from bullmq"
            },
            {
                attempts: 4,
                backoff: {
                    type: 'exponential',
                    delay: 1000
                }
            });

        console.log('test job added', job.id);
    } catch (error) {
        console.error('failed to add test job:', error.message);
        process.exitCode = 1; // Set exit code to indicate failure
    } finally {
        await analysisQueue.close(); // Close the queue connection after adding the job
    }
}

addTestJob();
