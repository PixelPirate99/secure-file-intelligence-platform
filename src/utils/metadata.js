function extractMetadata(fileContent) {
    return {
        size: fileContent.size,
        detectedType: fileContent.detectedType
    };
}

module.exports = { extractMetadata };