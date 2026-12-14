const yauzl = require('yauzl');

const MAX_ENTRIES = 1000;
const MAX_UNCOMPRESSED = 100 * 1024 * 1024;
const MAX_COMPRESSION_RATIO = 100;

function isUnsafePath(fileName) {

    if (fileName.startsWith('/') || fileName.startsWith('\\')) {
        return true;
    }

    const normalizedPath = fileName.replace(/\\/g, '/');

    if (normalizedPath.split('/').includes('..')) {
        return true;
    }

    return false;
}

function inspectZip(buffer) {

    return new Promise((resolve, reject) => {

        yauzl.fromBuffer(
            buffer,
            {
                lazyEntries: true
            },
            function (error, zipFile) {
                if (error) {
                    return reject(error)
                }

                let entryCount = 0;
                let totalUncompressedSize = 0;

                zipFile.readEntry();

                zipFile.on('entry', function (entry) {

                    entryCount++;

                    if (entryCount > MAX_ENTRIES) {
                        zipFile.close();

                        return reject(
                            new Error('Zip contains too many entries')
                        );
                    }

                    if (isUnsafePath(entry.fileName)) {
                        zipFile.close();

                        return reject(
                            new Error('ZIP contains an unsafe file path')
                        );
                    }

                    totalUncompressedSize += entry.uncompressedSize

                    if (totalUncompressedSize > MAX_UNCOMPRESSED) {
                        zipFile.close();

                        return reject(
                            new Error('Uncompressed zip size exceeds limit')
                        );
                    }

                    if (entry.compressedSize > 0 && entry.uncompressedSize / entry.compressedSize > MAX_COMPRESSION_RATIO) {
                        zipFile.close();

                        return reject(
                            new Error('ZIP compression ratio is too high')
                        );
                    }

                    zipFile.readEntry();
                }
                )
                zipFile.on('end', function () {

                    resolve({
                        entryCount,
                        totalUncompressedSize
                    })

                })

                zipFile.on('error', reject);

            }
        )
    })
}

module.exports = { inspectZip };