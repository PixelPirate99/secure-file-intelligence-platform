const express = require('express');
const { registerUser, loginUser, logoutUser } = require('../controller/auth.controller')
const { registerSchema, loginSchema } = require('../validators/auth.validator')
const validate = require('../middleware/validate')
const authenticateUser = require('../middleware/auth.middleware')
const { registerRateLimiter, loginIpRateLimiter, loginAccountRateLimiter } = require('../middleware/rateLimiters');
const router = express.Router();

router.post('/register', registerRateLimiter, validate(registerSchema), registerUser)
router.post('/login', loginIpRateLimiter, validate(loginSchema), loginAccountRateLimiter, loginUser)
router.post('/logout', logoutUser)

router.get('/me', authenticateUser, function (req, res) {
    return res.status(200).json({
        user: req.user
    })
})

module.exports = router;