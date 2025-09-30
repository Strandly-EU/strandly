const express = require('express');
const serveStatic = require('serve-static');
const path = require('path');

const app = express();

// Serve static files from the 'dist' directory
app.use(serveStatic(path.join(__dirname, 'dist')));

// For any other requests, serve the index.html file
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const port = process.env.PORT || 8081;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
