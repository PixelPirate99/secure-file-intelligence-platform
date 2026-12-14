
local capacity = tonumber(ARGV[1])
local refillRate = tonumber(ARGV[2])
local cost = tonumber(ARGV[3])

local redisTime = redis.call('TIME')

local currentTime = tonumber(redisTime[1]) + (tonumber(redisTime[2]) / 1000000)

local tokens = tonumber(redis.call('HGET', KEYS[1], 'tokens'))
local lastRefill = tonumber(redis.call('HGET', KEYS[1], 'last_refill'))

if tokens == nil or lastRefill == nil then
    tokens = capacity
    lastRefill = currentTime
end

local elapsedTime = math.max(0, currentTime - lastRefill)

tokens = math.min(
    capacity,
    tokens + (elapsedTime * refillRate)
)

local allowed = 0
local retryAfter = 0

if tokens >= cost then
    tokens = tokens - cost
    allowed = 1
else
    retryAfter = math.ceil((cost - tokens) / refillRate)
end

redis.call(
    'HSET',
    KEYS[1],
    'tokens', tostring(tokens),
    'last_refill', tostring(currentTime)
)

local ttl = math.ceil(capacity / refillRate) + 1
redis.call('EXPIRE', KEYS[1], ttl)

return {
    allowed,
    math.floor(tokens),
    retryAfter
}
