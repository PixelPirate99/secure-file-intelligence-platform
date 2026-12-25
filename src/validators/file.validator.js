const Joi = require('joi');

const getFileSchema = Joi.object({

    search: Joi.string()
        .trim()
        .min(1)
        .max(100),

    type: Joi.string()
        .uppercase()
        .valid('PDF', 'PNG', 'JPEG', 'ZIP'),

    status: Joi.string()
        .uppercase()
        .valid('QUEUED', 'ANALYZING', 'COMPLETED', 'FAILED'),

    owner: Joi.string()
        .trim()
        .max(100),

    page: Joi.number()
        .integer()
        .min(1)
        .default(1),

    limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(10),

    sortBy: Joi.string()
        .valid('createdAt', 'size', 'originalName', 'status')
        .default('createdAt'),

    order: Joi.string()
        .lowercase()
        .valid('asc', 'desc')
        .default('desc')

});

module.exports = { getFileSchema }