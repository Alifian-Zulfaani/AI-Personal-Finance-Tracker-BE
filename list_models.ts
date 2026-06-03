import * as https from 'https';

const options = {
  hostname: 'generativelanguage.googleapis.com',
  path: '/v1beta/models?key=AIzaSyDFv8h1ag0NkC0c80k5OuJnwiE_NmPDxLY',
  method: 'GET',
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      if (parsed.models) {
        parsed.models.forEach((m: any) => {
          if (m.name.includes('flash')) {
            console.log(m.name, m.supportedGenerationMethods);
          }
        });
      } else {
        console.log("No models returned", data);
      }
    } catch (e) {
      console.log(data);
    }
  });
});

req.on('error', (e) => {
  console.error(e);
});

req.end();
