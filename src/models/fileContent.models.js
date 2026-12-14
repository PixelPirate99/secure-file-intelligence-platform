const mongoose = require('mongoose');

const fileContentSchema = new mongoose.Schema(
    {
        sha256:{
            type: String,
            required: true,
            unique: true,
            immutable: true
        },

        size:{
            type: Number,
            required: true
        },

        detectedType:{
            type: String,
            required: true
        },
        storageFileId: {
            type: String,
            required: true
        },

        storageUrl: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ['QUEUED', 'ANALYZING', 'COMPLETED', 'FAILED'],
            default: 'QUEUED'
        }
    },
    {
        timestamps: true
    }
)

module.exports = mongoose.model('FileContent', fileContentSchema)