import index from "./index.html";

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  // Single-page app: every route serves the shell, React Router resolves the screen.
  routes: { "/*": index },
  development: process.env.NODE_ENV !== "production" && { hmr: true, console: true },
});

console.log(`HardWire running at ${server.url}`);
