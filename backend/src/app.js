import http from "node:http";
import { responder } from "./http/http.js";
import { rotearApi } from "./routes/api-router.js";

export function criarServidor() {
  return http.createServer((request, response) => {
    rotearApi(request, response).catch((error) => {
      console.error(error);
      const status =
        Number.isInteger(error.status) && error.status >= 400 && error.status < 500
          ? error.status
          : 500;
      responder(response, status, {
        erro:
          status === 500 ? "Não foi possível concluir a operação. Tente novamente." : error.message,
      });
    });
  });
}
