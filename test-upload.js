
const fs = require('fs');

const filePath = './test-files/sample.pdf';
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFjMGQyYzkzMzYwNWU0OTRhMTAyNzEiLCJyb2xlIjoiVVNFUiIsImlhdCI6MTc5NzAwMDU1MCwiZXhwIjoxNzk3MDA0MTUwfQ.MRTnYpDcE0dk6ibqCJJHKatng_riaSigGwcQ471CmWE';

async function runTest() {
    for (let i = 1; i <= 6; i++) {
        const formData = new FormData();

        formData.append(
            'file',
            new Blob([fs.readFileSync(filePath)]),
            'sample.pdf'
        );

        const response = await fetch(
            'http://localhost:3000/api/files/upload',
            {
                method: 'POST',
                headers: {
                    Cookie: `token=${token}`
                },
                body: formData
            }
        );

        console.log(
            `Upload ${i}: HTTP ${response.status}`
        );

        console.log(await response.text());
    }
}

runTest();
