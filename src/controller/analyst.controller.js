const mongoose = require('mongoose');
const Analysis = require('../models/analysis.models');

const File = require('../models/file.models');
const FileContent = require('../models/fileContent.models');
const User = require('../models/user.models');

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getAllFilesForAnalyst(req, res) {
    const { search, owner, type, status, page, limit, sortBy, order } = res.locals.validatedQuery;

    const pipeline = [
        // Join FileContent
        {
            $lookup: {
                from: FileContent.collection.name,
                localField: 'content',
                foreignField: '_id',
                as: 'contentDetails'
            }
        },
        { $unwind: '$contentDetails' },

        // Join User
        {
            $lookup: {
                from: User.collection.name,
                localField: 'owner',
                foreignField: '_id',
                as: 'ownerDetails'
            }
        },
        { $unwind: '$ownerDetails' }
    ];

    // Build filters
    const filters = {};

    if (search) {
        filters.originalName = {
            $regex: escapeRegex(search),
            $options: 'i'
        };
    }

    if (type) {
        filters['contentDetails.detectedType'] = type;
    }

    if (status) {
        filters['contentDetails.status'] = status;
    }

    if (owner) {
        const ownerRegex = {
            $regex: escapeRegex(owner),
            $options: 'i'
        };

        filters.$or = [
            { 'ownerDetails.username': ownerRegex },
            { 'ownerDetails.email': ownerRegex }
        ];
    }

    if (Object.keys(filters).length > 0) {
        pipeline.push({ $match: filters });
    }

    // Sorting
    const sortFields = {
        createdAt: 'createdAt',
        originalName: 'originalName',
        size: 'contentDetails.size',
        status: 'contentDetails.status'
    };

    const sortField = sortFields[sortBy];
    const sortOrder = order === 'asc' ? 1 : -1;

    // Pagination and total count
    pipeline.push({
        $facet: {
            files: [
                {
                    $sort: {
                        [sortField]: sortOrder,
                        _id: sortOrder
                    }
                },
                { $skip: (page - 1) * limit },
                { $limit: limit },
                {
                    $project: {
                        originalName: 1,
                        claimedMimeType: 1,
                        createdAt: 1,
                        updatedAt: 1,

                        owner: {
                            _id: '$ownerDetails._id',
                            username: '$ownerDetails.username',
                            email: '$ownerDetails.email'
                        },

                        content: {
                            sha256: '$contentDetails.sha256',
                            size: '$contentDetails.size',
                            detectedType: '$contentDetails.detectedType',
                            status: '$contentDetails.status'
                        }
                    }
                }
            ],
            totalCount: [
                { $count: 'total' }
            ]
        }
    });

    const [result] = await File.aggregate(pipeline);

    const files = result.files;
    const totalFiles = result.totalCount[0]?.total || 0;
    const totalPages = Math.ceil(totalFiles / limit);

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
        files
    });
}


async function getFileByIdForAnalyst(req, res) {
    const { fileId } = req.params;

    if (!mongoose.isValidObjectId(fileId)) {
        return res.status(400).json({
            message: 'Invalid file ID'
        });
    }

    const [file] = await File.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(fileId)
            }
        },
        {
            $lookup: {
                from: FileContent.collection.name,
                localField: 'content',
                foreignField: '_id',
                as: 'contentDetails'
            }
        },
        { $unwind: '$contentDetails' },
        {
            $lookup: {
                from: User.collection.name,
                localField: 'owner',
                foreignField: '_id',
                as: 'ownerDetails'
            }
        },
        { $unwind: '$ownerDetails' },
        {
            $project: {
                originalName: 1,
                claimedMimeType: 1,
                createdAt: 1,
                updatedAt: 1,
                owner: {
                    _id: '$ownerDetails._id',
                    username: '$ownerDetails.username',
                    email: '$ownerDetails.email'
                },
                content: {
                    sha256: '$contentDetails.sha256',
                    size: '$contentDetails.size',
                    detectedType: '$contentDetails.detectedType',
                    status: '$contentDetails.status'
                }
            }
        }
    ]);

    if (!file) {
        return res.status(404).json({
            message: 'File not found'
        });
    }

    return res.status(200).json({
        message: 'File retrieved successfully',
        file
    });
}

async function getFileAnalysisForAnalyst(req, res) {
    const { fileId } = req.params;

    if (!mongoose.isValidObjectId(fileId)) {
        return res.status(400).json({
            message: 'Invalid file ID'
        });
    }

    const file = await File.findById(fileId).select('content');

    if (!file) {
        return res.status(404).json({
            message: 'File not found'
        });
    }

    const content = await FileContent.findById(file.content)
        .select('status');

    if (!content) {
        return res.status(404).json({
            message: 'File content not found'
        });
    }

    if (content.status !== 'COMPLETED') {
        return res.status(409).json({
            message: 'File analysis is not complete yet',
            status: content.status
        });
    }

    const analysis = await Analysis.findOne({
        content: content._id
    }).select('-__v');

    if (!analysis) {
        return res.status(404).json({
            message: 'Analysis not found'
        });
    }

    return res.status(200).json({
        message: 'File analysis retrieved successfully',
        analysis
    });
}



module.exports = {
    getAllFilesForAnalyst,
    getFileByIdForAnalyst,
    getFileAnalysisForAnalyst
};
