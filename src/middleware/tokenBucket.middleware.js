const fs = require('fs')
const path = require('path')

const { redisClient } = require('../config/redis')

const luaScript = fs.readFileSync(path.join(__dirname, '../utils/tokenBucket.lua'), 'utf8')

function tokenBucketRateLimiter(options) {

    const {
        capacity,
        refillRate,
        cost = 1,
        keyPrefix,
        keyGenerator
    } = options;

    if (!Number.isFinite(capacity) ||
        !Number.isFinite(refillRate) ||
        !Number.isFinite(cost) ||
        capacity <= 0 ||
        refillRate <= 0 ||
        cost <= 0 ||
        cost > capacity ||
        !keyPrefix ||
        typeof keyGenerator !== 'function') {
            throw new Error('Invalid token configuration');
        }

    return async function(req,res,next){

        try {
            const identifier = keyGenerator(req)

            if(!identifier){
                return res.status(400).json({
                    message:'Unable to identify client request'
                });
            }

            const redisKey = `${keyPrefix}:${identifier}`;

            const result = await redisClient.eval(luaScript,{
                keys:[redisKey],
                arguments:[
                    String(capacity),
                    String(refillRate),
                    String(cost)
                ]
            });

            const[allowed,remaining,retryAfter] = result;

            res.set('RateLimit-Limit', String(capacity))
            res.set('RateLimit-Remaining', String(remaining));

            if(allowed === 0){
                res.set('Retry-After', String(retryAfter));

                return res.status(429).json({
                    message: 'Too many requests. Please try again later.', 
                    retryAfter
                })
            }

            next();
        } catch (error) {
            console.error('Rate limiter error:', error.message);

            return res.status(503).json({
                message: 'Rate-Limiting service unavailable'
            })
        }
    }
}

module.exports = tokenBucketRateLimiter;