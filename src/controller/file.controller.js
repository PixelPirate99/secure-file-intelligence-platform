const crypto = require('crypto')

const { detectFileType } = require('../utils/file-signature')
const { calculateSHA256 } = require('../utils/hash')
const { storeFile } = require('../utils/imagekit-storage')
const { inspectZip } = require('../utils/archive-security')

const File = require('../models/file.models')
const FileContent = require('../models/fileContent.models')
const Analysis = require('../models/analysis.models')
const analysisQueue = require('../queues/analysis.queue')

async function uploadFile(req, res) {
    // Check if a file was uploaded
    if (!req.file) {
        return res.status(400).json({
            message: "File is Required"
        })
    }

    // Detect the actual file type using magic bytes
    const detectedType = detectFileType(req.file.buffer)

    const allowedTypes = ['PDF', 'PNG', 'JPEG', 'ZIP']

    if (!allowedTypes.includes(detectedType)) {
        return res.status(400).json({
            message: "Unsupported or unknown file type"
        })
    }

    if (detectedType === 'ZIP') {
        try {
            await inspectZip(req.file.buffer);
        } catch (error) {
            return res.status(400).json({
                message: error.message
            });
        }
    }

    const sha256 = calculateSHA256(req.file.buffer)

    let contentRecord = await FileContent.findOne({
        sha256: sha256
    });

    let shouldQueueAnalysis = false;

    if (!contentRecord) {
        // Generate a server-controlled storage filename
        const storageFilename = crypto.randomUUID() + '.' + detectedType.toLowerCase();

        // Upload actual file bytes to ImageKit
        const storedFile = await storeFile(req.file.buffer, storageFilename);

        // Create shared content record
        contentRecord = await FileContent.create({
            sha256: sha256,
            size: req.file.size,
            detectedType: detectedType,
            storageFileId: storedFile.fileId,
            storageUrl: storedFile.url,
            status: 'QUEUED'
        })

        shouldQueueAnalysis = true;
    }

    if (contentRecord.status === 'FAILED') {
        contentRecord.status = 'QUEUED';
        await contentRecord.save();

        shouldQueueAnalysis = true
    }

    // Always create a user-specific File record
    const fileRecord = await File.create({
        owner: req.user.userId,
        originalName: req.file.originalname,
        claimedMimeType: req.file.mimetype,
        content: contentRecord._id
    });

    // Queue analysis when content is new or needs reprocessing
    if (shouldQueueAnalysis) {
        await analysisQueue.add('analyse-file', {
            contentId: contentRecord._id.toString()
        }, {
            attempts: 4,
            backoff: {
                type: 'exponential',
                delay: 1000
            }
        })
    }

    return res.status(202).json({
        message: shouldQueueAnalysis
            ? "File uploaded successfully, analysis queued"
            : "File uploaded successfully, existing content reused",
        file: {
            id: fileRecord._id,
            originalName: fileRecord.originalName,
            status: contentRecord.status
        },
    });
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getAllFiles(req, res) {

    const { search, type, status, page, limit, sortBy, order } = res.locals.validatedQuery;

    const filter = {
        owner: req.user.userId
    }

    if (search) {
        filter.originalName = {
            $regex: escapeRegex(search),
            $options: 'i'
        }
    }

    if (type) {
        filter.detectedType = type;
    }

    if (status) {
        filter.status = status;
    }

    const skip = (page - 1) * limit;

    const sortOrder = order === 'asc' ? 1 : -1;

    const sortOptions = {
        [sortBy]: sortOrder,
        _id: sortOrder
    }

    const [files, totalFiles] = await Promise.all([
        File.find(filter)
            .select(
                'originalName size claimedMimeType detectedType sha256 status createdAt updatedAt'
            )
            .sort(sortOptions)
            .skip(skip)
            .limit(limit),

        File.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(totalFiles / limit)

    return res.status(200).json({
        message: 'Files retrieved successfully',
        pagination: {
            totalFiles,
            currentPage: page,
            totalPages,
            limit,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1 && totalPages > 0
        },
        count: files.length,
        files: files

    })

}

async function getFileById(req, res) {

    const file = await File.findOne({
        _id: req.params.fileId,
        owner: req.user.userId
    }).select('originalName size claimedMimeType detectedType sha256 status createdAt updatedAt')

    if (!file) {
        return res.status(404).json({
            message: "File not found"
        })
    }

    return res.status(200).json({
        message: 'file retrieved successfully',
        file: file
    })

}


async function getFIleAnalysis(req, res) {
    const file = await File.findOne({
        _id: req.params.fileId,
        owner: req.user.userId
    }).populate('content');

    if (!file) {
        return res.status(404).json({
            message: 'File not found'
        });
    }

    if (!file.content) {
        return res.status(404).json({
            message: 'File content not found'
        });
    }

    if (file.content.status !== 'COMPLETED') {
        return res.status(409).json({
            message: 'File analysis is not complete yet',
            status: file.content.status
        });
    }

    const analysis = await Analysis.findOne({
        content: file.content._id
    });

    if (!analysis) {
        return res.status(404).json({
            message: 'Analysis not found'
        });
    }

    return res.status(200).json({
        message: 'File analysis retrieved successfully',
        analysis: analysis
    });
}

module.exports = { uploadFile, getAllFiles, getFileById, getFIleAnalysis };