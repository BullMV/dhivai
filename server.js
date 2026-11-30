// Minimal dependency-free HTTPS static server for local sideloading.
// Run `npm run certs` once to create trusted localhost certificates.
const https = require("https");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const CERT_DIR = path.join(os.homedir(), ".office-addin-dev-certs");
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".xml": "application/xml", ".png": "image/png", ".svg": "image/svg+xml",
  ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon",
};
const ALLOWED = ["src", "assets"];

// HTTP=1 serves plain http for quick browser previews (Word itself needs https).
const PLAIN = process.env.HTTP === "1";
let opts;
if (!PLAIN) try {
  opts = {
    key: fs.readFileSync(path.join(CERT_DIR, "localhost.key")),
    cert: fs.readFileSync(path.join(CERT_DIR, "localhost.crt")),
  };
} catch (e) {
  console.error("Dev certificates not found in " + CERT_DIR + ". Run: npm run certs");
  process.exit(1);
}

const handler = (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "https://localhost").pathname);
  const file = path.normalize(path.join(ROOT, urlPath));
  const rel = path.relative(ROOT, file);
  if (rel.startsWith("..") || !ALLOWED.includes(rel.split(path.sep)[0])) {
    res.writeHead(404); return res.end("Not found");
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  });
};
const server = PLAIN ? require("http").createServer(handler) : https.createServer(opts, handler);
server.listen(PORT, () => console.log("DhivAI dev server: " + (PLAIN ? "http" : "https") + "://localhost:" + PORT + "/src/taskpane.html"));
