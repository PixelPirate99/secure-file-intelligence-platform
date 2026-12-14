const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        minlength: 3,
        maxlength: 30
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        unique: true,
        trim: true,
        maxlength: 100,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/    
    },
    password: {
        type: String,
        required: true,
        minlength: 12,
        select: false       //excludes field from query results by default
    },
    role: {
        type: String,
        enum: ['USER', 'ANALYST', 'ADMIN'],
        default: 'USER'
    }
},
    {
        timestamps: true
    }
)

const userModel = mongoose.model("user", userSchema)

module.exports =  userModel; 