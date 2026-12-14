const bcrypt = require('bcrypt')
const User = require('../models/user.models')
const jwt = require('jsonwebtoken')

async function registerUser(req, res) {

    try {
        const { username, email, password } = req.body

        const existingUser = await User.findOne({
            $or: [
                { username },
                { email }
            ]
        })

        if (existingUser) {
            return res.status(409).json({
                message: 'Username or email already exists'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await User.create({
            username,
            email,
            password: hashedPassword
        })

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        throw error
    }

}

async function loginUser(req, res) {

    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select('+password')

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            })
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password)

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            })
        }

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            }, process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1h'
            }
        )

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000
        })

        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {
        throw error;
    }

}

async function logoutUser(req, res) {

    res.clearCookie('token')

    return res.status(200).json({
        message: 'Logout successful'
    })

}

module.exports = { registerUser, loginUser, logoutUser }