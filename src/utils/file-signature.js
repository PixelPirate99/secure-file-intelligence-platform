function detectFileType(buffer) {

    if (buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        return 'PDF';
    }

    if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47]))) {
        return 'PNG';
    }

    if (buffer.subarray(0, 3).equals(Buffer.from([0xFF, 0xD8, 0xFF]))) {
        return 'JPEG';
    }

    if (buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4B, 0x03, 0x04]))) {
        return 'ZIP';
    }

    if (buffer.subarray(0, 2).equals(Buffer.from([0x4D, 0x5A]))) {
        return 'EXE';
    }

    return 'UNKNOWN';

}

module.exports = { detectFileType }