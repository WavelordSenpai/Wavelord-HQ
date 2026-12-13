const express = require('express');
const path = require('path');
const groqChat = require('./netlify/functions/groq-chat');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

async function handleGroqChat(req, res) {
  try {
    const rawBody = typeof req.body === 'string'
      ? req.body
      : (req.body ? JSON.stringify(req.body) : '');

    const result = await groqChat.handler({
      httpMethod: req.method,
      headers: req.headers,
      queryStringParameters: req.query,
      body: rawBody
    });

    if (result && result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }

    res.status((result && result.statusCode) || 200).send((result && result.body) || '');
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

app.all('/.netlify/functions/groq-chat', express.text({ type: '*/*' }), handleGroqChat);
app.all('/api/groq-chat', express.text({ type: '*/*' }), handleGroqChat);

app.use(express.static(path.join(__dirname), {
  extensions: ['html']
}));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Wavelord HQ listening on http://${HOST}:${PORT}`);
});
