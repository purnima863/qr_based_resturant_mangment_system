/* Where the backend lives.
   - GitHub Pages (the live website): the backend runs on Render.
   - VS Code Live Server (port 5500) or a file opened directly: the backend is expected on your own laptop (http://localhost:3000).
   - Served by the backend itself (start-demo.bat / node server.js with SERVE_FRONTEND=true): same address as the page. */
const API_BASE = location.hostname.endsWith('github.io') ? 'https://qr-based-resturant-mangment-system.onrender.com/api'
  : (['5500', '5501'].includes(location.port) || location.protocol === 'file:') ? 'http://localhost:3000/api'
  : location.origin + '/api';
