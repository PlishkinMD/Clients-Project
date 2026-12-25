import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const plants = JSON.parse(
  await readFile(new URL("./plants.json", import.meta.url)),
);
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
};

createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  );
  if (req.method !== "GET") {
    res.writeHead(405, { Allow: "GET" }).end();
    return;
  }
  try {
    const { pathname, searchParams } = new URL(req.url, "http://localhost");
    if (pathname === "/api/plants") {
      const term = (searchParams.get("q") || "").trim().toLowerCase();
      const result = plants.filter((p) =>
        [p.name, p.latin].some((s) => s.toLowerCase().includes(term)),
      );
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result));
      return;
    }

    const file = pathname === "/" ? "/index.html" : pathname;
    const type = types[extname(file)];
    if (!type || !/^\/(js\/)?[a-z]+\.[a-z]+$/.test(file)) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(new URL("./public" + file, import.meta.url));
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  } catch (error) {
    res.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
}).listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
