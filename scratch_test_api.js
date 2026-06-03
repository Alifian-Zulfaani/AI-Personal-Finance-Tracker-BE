import * as https from 'http';

const postData = JSON.stringify({
  message: 'Analisis pengeluaran saya bulan ini',
  sessionId: 'cmo8qgtql0007u99wh8fha9z5' // Make sure this session is valid or use new
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/ai/chat',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
    'Authorization': 'Bearer YOUR_TOKEN_HERE',
  }
};

const req = https.request(options, (res) => {
  let chunks = '';
  res.on('data', (d) => {
    chunks += d;
  });
  res.on('end', () => {
    console.log("Status:", res.statusCode);
    console.log("Response:", chunks);
  });
});

req.on('error', (e) => {
  console.error(e);
});

req.write(postData);
req.end();
