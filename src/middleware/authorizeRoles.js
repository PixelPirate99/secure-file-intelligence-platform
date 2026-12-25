const User = require('../models/user.models');

function authorizeRoles(...allowedTypes) {

    return async function(req, res, next){

        try {
            
            const user = await User.findById(
                req.user.userId
            ).select('role');

            if(!user){
                return res.status(401).json({
                    message:"User not found"
                });
            }

            if(!allowedRoles.includes(user.role)){
                return res.status(403).json({
                    message: "Access forbidden"
                })
            }

            req.user.role = user.role;

            next();

        } catch (error) {
            next(error)
        }

    }

}

module.exports = authorizeRoles;