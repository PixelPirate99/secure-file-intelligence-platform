const express = require('express')
const router = express.Router();

const authenticateUser = require('../middleware/auth.middleware')
const upload = require('../middleware/upload.middleware')
const validate = require('../middleware/validate')
const { uploadRateLimiter, fileListRateLimiter, fileDetailRateLimiter, analysisRateLimiter} = require('../middleware/rateLimiters');


const { uploadFile, getAllFiles, getFileById, getFIleAnalysis } = require('../controller/file.controller')
const {getFileSchema} = require('../validators/file.validator')

router.post('/upload', authenticateUser,uploadRateLimiter, upload.single('file'), uploadFile)
router.get('/', authenticateUser, fileListRateLimiter,validate(getFileSchema, 'query'), getAllFiles)
router.get('/:fileId', authenticateUser, fileDetailRateLimiter, getFileById)
router.get('/:fileId/analysis', authenticateUser, analysisRateLimiter, getFIleAnalysis)

module.exports = router;

