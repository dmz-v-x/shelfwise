// Where each backend service lives. Right now each one has its own port
// on localhost. In Project 03, Nginx will put them all behind one address
// (/api/catalog, /api/orders, ...), and only this file will change.
export const API = {
  catalog: 'http://localhost:8081/api', // Node.js
  user: 'http://localhost:8082/api',    // .NET
  order: 'http://localhost:8083/api',   // Java
  review: 'http://localhost:8084/api',  // Python
};

// Where book cover images are served from. Today: this website's own
// images/covers/ folder. Later this becomes an S3 bucket behind a CDN
// (Projects 07 and 21) by changing only this line.
export const IMAGES_BASE = 'images/covers/';
