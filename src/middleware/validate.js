function validate(schema, source = 'body') {
    return function (req, res, next) {

        const { error, value } = schema.validate(req[source]);

        if (error) {
            return res.status(400).json({
                message: error.details[0].message
            });
        }

        if (source === 'body') {
            req.body = value;
        } else {
            res.locals.validatedQuery = value;
        }

        next();
    };
}

module.exports = validate;