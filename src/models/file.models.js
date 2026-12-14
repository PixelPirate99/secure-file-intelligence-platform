const mongoose = require('mongoose')

const fileSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        
        originalName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255
        },

        claimedMimeType: {
            type: String,
            required: true
        },

        content: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'FileContent',
            required: true
        }

    },
    {
        timestamps: true
    }
)

fileSchema.index({
    owner: 1,
    createdAt: -1,
    _id: -1
    
})

module.exports = mongoose.model('file', fileSchema)