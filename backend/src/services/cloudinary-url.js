import { createHash } from "node:crypto";

// A versão permanece na URL, mas não participa da assinatura de entrega.
export function assinarUrlCarteira(endereco, tipoRecurso, segredo) {
  const url = new URL(endereco);
  const partes = url.pathname.split("/");
  const indice = partes.findIndex(
    (parte, i) => parte === tipoRecurso && ["upload", "authenticated"].includes(partes[i + 1]),
  );
  if (indice < 0 || !segredo) throw new Error("Não foi possível assinar a URL da carteira.");
  if (partes[indice + 2]?.startsWith("s--")) partes.splice(indice + 2, 1);
  const caminho = partes.slice(indice + 2);
  const origem = (/^v\d+$/.test(caminho[0] ?? "") ? caminho.slice(1) : caminho).join("/");
  if (!origem) throw new Error("A URL da carteira está incompleta.");
  const assinatura = createHash("sha1")
    .update(`${origem}${segredo}`)
    .digest("base64url")
    .slice(0, 8);
  partes[indice + 1] = "authenticated";
  partes.splice(indice + 2, 0, `s--${assinatura}--`);
  url.pathname = partes.join("/");
  return url.toString();
}
