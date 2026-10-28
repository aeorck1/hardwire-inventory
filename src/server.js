const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === "production";

let server;

if (production) {
  // Serve the prebuilt bundle from `bun run build`. Hashed assets are cached forever;
  // every other path falls back to index.html so React Router can resolve it.
  const dist = `${import.meta.dir}/../dist`;
  server = Bun.serve({
    port,
    hostname: "0.0.0.0",
    async fetch(req) {
      const { pathname } = new URL(req.url);
      if (pathname === "/healthz") return new Response("ok");
      if (pathname !== "/") {
        const file = Bun.file(dist + pathname);
        if (await file.exists()) return new Response(file, { headers: { "cache-control": "public, max-age=31536000, immutable" } });
      }
      return new Response(Bun.file(`${dist}/index.html`), {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
      });
    },
  });
} else {
  const { default: index } = await import("./index.html");
  server = Bun.serve({
    port,
    // Single-page app: every route serves the shell, React Router resolves the screen.
    routes: { "/*": index },
    development: { hmr: true, console: true },
  });
}

console.log(`Godwin Hardwire running at ${server.url}`);
