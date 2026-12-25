
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');

const { fileListRateLimiter, analysisRateLimiter, fileDetailRateLimiter } = require('../middleware/rateLimiters');
const { getAllFilesForAnalyst, getFileByIdForAnalyst, getFileAnalysisForAnalyst } = require('../controller/analyst.controller');
const { getFileSchema } = require('../validators/file.validator');


router.get('/files',authenticateUser,fileListRateLimiter,validate(getFileSchema, 'query'),getAllFilesForAnalyst);
router.get('/files/:fileId/analysis',authenticateUser,analysisRateLimiter,getFileAnalysisForAnalyst);
router.get('/files/:fileId',authenticateUser,fileDetailRateLimiter,getFileByIdForAnalyst);

module.exports = router;
