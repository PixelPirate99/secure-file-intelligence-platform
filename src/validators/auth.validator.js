const Joi = require('joi');

const registerSchema = Joi.object({
    username: Joi.string()
        .required()
        .min(3)
        .max(30),

    email: Joi.string()
        .required()
        .email(),

    password: Joi.string()
        .required()
        .min(12)
        .max(128)
        .pattern(/[a-z]/)
        .pattern(/[A-Z]/)
        .pattern(/[0-9]/)
        .pattern(/[^a-zA-Z0-9]/)
})
.unknown(false);

const loginSchema = Joi.object({
    email: Joi.string()
        .required()
        .email(),

    password: Joi.string()
        .required()
})
.unknown(false);


module.exports = { registerSchema, loginSchema };