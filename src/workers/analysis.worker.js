
require('dotenv').config();

const { Worker } = require('bullmq');

const connectDB = require('../config/db');

const FileContent = require('../models/fileContent.models');
const Analysis = require('../models/analysis.models');

const { downloadFile } = require('../utils/imagekit-storage');
const { calculateSHA256 } = require('../utils/hash');
const { calculateEntropy } = require('../utils/entropy');
const { extractStrings } = require('../utils/strings');
const { extractMetadata } = require('../utils/metadata');

const redisUrl = new URL(
    process.env.REDIS_URL || 'redis://127.0.0.1:6379'
);

const redisConnection = {
    host: redisUrl.hostname,
    port: Number(redisUrl.port || 6379),
    username: redisUrl.username || undefined,
    password: redisUrl.password || undefined,
    maxRetriesPerRequest: null
};

// Process an individual analysis job
async function processAnalysisJob(job) {
    console.log('Processing job:', job.id);

    let contentRecord;

    try {
        // 1. Retrieve file ID from BullMQ job
        const contentId = job.data.contentId;

        // 2. Find the file in MongoDB
        contentRecord = await FileContent.findById(contentId);

        if (!contentRecord) {
            throw new Error('File content record not found');
        }

        // 3. Update file status
        contentRecord.status = 'ANALYZING';
        await contentRecord.save();

        // 4. Download content from ImageKit
        const buffer = await downloadFile(contentRecord.storageUrl);

        // 5. Verify content integrity
        const calculatedHash = calculateSHA256(buffer);

        if (calculatedHash !== contentRecord.sha256) {
            throw new Error(
                'File integrity check failed: SHA-256 mismatch'
            );
        }

        // 6. Perform content analysis
        const entropy = calculateEntropy(buffer);
        const strings = extractStrings(buffer);

        const metadata = extractMetadata({
            size: contentRecord.size,
            detectedType: contentRecord.detectedType
        });

        // 7. Save analysis results
        await Analysis.findOneAndUpdate(
            { content: contentRecord._id },
            {
                entropy: entropy,
                strings: strings,
                metadata: metadata
            },
            {
                upsert: true,
                runValidators: true
            }
        );

        // 8. Mark content as completed
        contentRecord.status = 'COMPLETED';
        await contentRecord.save();

        console.log('Analysis completed for file:', contentId);

        return {
            success: true,
            contentId: contentId,
            entropy: entropy,
            stringCount: strings.length
        };

    } catch (error) {

        // Update content status based on remaining attempts
        if (contentRecord) {
            const maxAttempts = job.opts.attempts || 1;

            const isFinalAttempt =
                job.attemptsMade + 1 >= maxAttempts;

            try {
                contentRecord.status = isFinalAttempt
                    ? 'FAILED'
                    : 'QUEUED';

                await contentRecord.save();

            } catch (statusError) {
                console.error(
                    'Could not update content status:',
                    statusError.message
                );
            }
        }

        console.error(
            'Analysis attempt failed:',
            error.message
        );

        // Notify BullMQ that the job failed
        throw error;
    }
}


// Worker instance
let analysisWorker;

// Prevent multiple shutdown executions
let isShuttingDown = false

// Start worker after MongoDB connection
async function startWorker() {

    await connectDB();

    console.log('Worker connected to MongoDB');

    analysisWorker = new Worker(
        'file-analysis',
        processAnalysisJob,
        {
            connection: redisConnection
        }
    );

    await analysisWorker.waitUntilReady();

    console.log('Analysis worker is running');

    // Job completed
    analysisWorker.on('completed', function (job, result) {
        console.log(
            `Job ${job.id} completed with result:`,
            result
        );
    });

    // Job failed
    analysisWorker.on('failed', function (job, error) {
        console.error(
            `Job ${job ? job.id : 'unknown'} failed:`,
            error.message
        );
    });

    // Worker error
    analysisWorker.on('error', function (error) {
        console.error('Worker error:', error.message);
    });
}


// Graceful shutdown
async function shutdown(signal) {

    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`${signal} received. Closing worker...`);

    try {

        if (analysisWorker) {
            await analysisWorker.close();
            console.log('Worker closed successfully');
        }

        const mongoose = require('mongoose');
        await mongoose.disconnect();

        console.log('MongoDB connection closed');

        process.exitCode = 0;

    } catch (error) {
        console.error(
            'Worker shutdown failed:',
            error.message
        );

        process.exitCode = 1;
    }
}


// Handle termination signals
process.on('SIGINT', function () {
    shutdown('SIGINT');
});

process.on('SIGTERM', function () {
    shutdown('SIGTERM');
});


// Start the worker
startWorker().catch(function (error) {
    console.error('Worker startup failed:', error.message);
    process.exitCode = 1;
});
