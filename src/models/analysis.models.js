
const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema(
    {
        content: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'FileContent',
            required: true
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
);

analysisSchema.index(
    { content: 1 },
    { unique: true }
);

module.exports = mongoose.model('Analysis', analysisSchema);
