import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { nitro } from "nitro/vite";

const frontendSource = fileURLToPath(new URL("./frontend/src", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": frontendSource } },
  // Arquivos estáticos (imagens, favicon) ficam em frontend/public
  publicDir: "frontend/public",
  // Porta fixa para o site não disputar a 5173 com o painel HemoHelpSistema.
  server: { port: 5174 },
  plugins: [
    tailwindcss(),
    tanstackStart({
      srcDirectory: "frontend/src",
      router: {
        routesDirectory: "routes",
        generatedRouteTree: "routeTree.gen.ts",
      },
      server: { entry: "server" },
    }),
    nitro(),
    react(),
  ],
});
