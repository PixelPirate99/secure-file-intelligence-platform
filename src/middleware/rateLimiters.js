const crypto = require('crypto');
const tokenBucketRateLimiter = require('./tokenBucket.middleware');

const rateLimitSecret = process.env.RATE_LIMIT_SECRET || process.env.JWT_SECRET;

if (!rateLimitSecret){
    throw new Error('RATE_LIMIT_SECRET or JWT_SECRET must be configured')
}

const uploadRateLimiter = tokenBucketRateLimiter({
    capacity: 5,
    refillRate: 1/12,
    keyPrefix:'rate_limit:upload',
    keyGenerator: function (req){
        return String(req.user.userId);
    }
})

const fileListRateLimiter = tokenBucketRateLimiter({
    capacity: 10,
    refillRate: 1,
    keyPrefix:'rate_limit:file-list',
    keyGenerator: function (req){
        return String(req.user.userId);
    }
})

const fileDetailRateLimiter = tokenBucketRateLimiter({
    capacity: 10,
    refillRate: 1,
    keyPrefix:'rate_limit:file-detail',
    keyGenerator: function (req){
        return String(req.user.userId);
    }
})

const analysisRateLimiter = tokenBucketRateLimiter({
    capacity: 5,
    refillRate: 1/5,
    keyPrefix:'rate_limit:analysis',
    keyGenerator: function (req){
        return String(req.user.userId);
    }
})

const registerRateLimiter = tokenBucketRateLimiter({
    capacity: 5,
    refillRate: 1 / 60,
    keyPrefix: 'rate_limit:register',
    keyGenerator: function (req) {
        return req.ip;
    }
});

const loginIpRateLimiter = tokenBucketRateLimiter({
    capacity: 20,
    refillRate: 1 / 10,
    keyPrefix: 'rate_limit:login:ip',
    keyGenerator: function (req) {
        return req.ip;
    }
})

const loginAccountRateLimiter = tokenBucketRateLimiter({
    capacity: 5,
    refillRate: 1 / 60,
    keyPrefix: 'rate_limit:login:account',
    keyGenerator: function (req){
        const normalizedEmail = req.body.email.trim().toLowerCase();

        return crypto.createHmac('sha256', rateLimitSecret).update(normalizedEmail).digest('hex');
    }
})

module.exports = {
    uploadRateLimiter,
    fileListRateLimiter,
    fileDetailRateLimiter,
    analysisRateLimiter,
    registerRateLimiter,
    loginIpRateLimiter,
    loginAccountRateLimiter
}