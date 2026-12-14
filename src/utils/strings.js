function extractStrings(buffer) {

    const strings = [];
    let currentString = '';

    for (const byte of buffer) {

        if (byte >= 32 && byte <= 126) {
            currentString += String.fromCharCode(byte);
        }
        else {
            if (currentString.length >= 4) {
                strings.push(currentString);
            }

            currentString = '';
        }
    }

    if (currentString.length >= 4) {
        strings.push(currentString)
    }

    return strings;

}

module.exports = { extractStrings }