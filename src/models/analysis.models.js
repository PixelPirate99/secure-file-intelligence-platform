const mongoose = require('mongoose')

const analysisSchema = new mongoose.Schema(
    {
        content: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'FileContent',
            required: true,
            unique: true
        },
        entropy: {
            type: Number,
            required: true
        },
        strings: {
            type: [String],
            default: []
        },
        metadata: {
            type: Object,
            default: {}

        }
    },
    {
        timestamps: true
    }
)

module.exports = mongoose.model('Analysis', analysisSchema)