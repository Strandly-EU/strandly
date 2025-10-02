const fetch = require('node-fetch');

module.exports = async (req, res) => {
  const { path } = req.query;
  const directusUrl = 'https://strandly.onrender.com';
  const directusToken = process.env.VITE_DIRECTUS_TOKEN;

  const url = new URL(`${directusUrl}/${path}`);
  if (directusToken) {
    url.searchParams.set('access_token', directusToken);
  }

  try {
    const response = await fetch(url.toString(), {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Proxy error' });
  }
};