function calculateEntropy(buffer) {

    const frequency = new Array(256).fill(0)

    for (const byte of buffer) {
        frequency[byte]++;
    }

    let entropy = 0;

    for (const count of frequency) {

        if (count === 0) {
            continue;
        }

        const probability = count / buffer.length;

        entropy -= probability * Math.log2(probability);

    }

    return entropy;
}

module.exports = { calculateEntropy }