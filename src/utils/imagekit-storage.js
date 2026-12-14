const ImageKit = require('@imagekit/nodejs');

const imagekit = new ImageKit({
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY
});

async function storeFile(buffer, filename) {

    const result = await imagekit.files.upload({
        file: buffer.toString('base64'),
        fileName: filename,
    })

    return {
        fileId: result.fileId,
        url: result.url,
        name: result.name
    }
}


async function downloadFile(fileUrl) {
    const imageKitEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

    if (!imageKitEndpoint) {
        throw new Error('IMAGEKIT_URL_ENDPOINT is not configured');
    }

    const url = new URL(fileUrl);
    const trustedHost = new URL(imageKitEndpoint).host;

    if (url.protocol !== 'https:' || url.host !== trustedHost) {
        throw new Error('Untrusted file download URL');
    }

    const response = await fetch(url, {
        redirect: 'error'
    });

    if (!response.ok) {
        throw new Error(
            `File download failed with status ${response.status}`
        );
    }

    const maxFileSize = 10 * 1024 * 1024;
    const contentLengthHeader = response.headers.get('content-length');

    if (contentLengthHeader !== null) {
        const contentLength = Number(contentLengthHeader);

        if (
            !Number.isSafeInteger(contentLength) ||
            contentLength < 0 ||
            contentLength > maxFileSize
        ) {
            throw new Error('Invalid or excessive download size');
        }
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length > maxFileSize) {
        throw new Error('Downloaded file exceeds the 10 MB limit');
    }

    return buffer;
}


module.exports = { storeFile, downloadFile }