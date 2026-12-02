import test from "node:test";
import assert from "node:assert/strict";
import { assinarUrlCarteira } from "../src/services/cloudinary-url.js";
import { intervaloNotificacoes } from "../src/config/intervalo-notificacoes.js";
import { gerarHtmlEmail } from "../src/services/email-template.js";

test("assinatura da carteira ignora a versão e repara URLs antigas", () => {
  const base = "https://res.cloudinary.com/test/image/authenticated/";
  const primeira = assinarUrlCarteira(`${base}v100/carteiras/teste.png`, "image", "segredo-teste");
  const segunda = assinarUrlCarteira(`${base}v200/carteiras/teste.png`, "image", "segredo-teste");
  assert.equal(primeira.replace("v100/", "v200/"), segunda);
  assert.ok(primeira.endsWith("/v100/carteiras/teste.png"));
  assert.equal(assinarUrlCarteira(primeira, "image", "segredo-teste"), primeira);
  assert.equal(
    assinarUrlCarteira(`${base}s--incorreta--/v100/carteiras/teste.png`, "image", "segredo-teste"),
    primeira,
  );
  assert.throws(() => assinarUrlCarteira(`${base}v100/`, "image", "segredo-teste"));
});

test("configuração inválida não acelera o agendador", () => {
  for (const valor of [undefined, "", "texto", "0", "-1", "1", "Infinity", "2147483648"]) {
    assert.equal(intervaloNotificacoes(valor), 600000);
  }
  assert.equal(intervaloNotificacoes("600000"), 600000);
  assert.equal(intervaloNotificacoes("1200000"), 1200000);
});

test("conteúdo do e-mail não interpreta nome e campanha como HTML", () => {
  const html = gerarHtmlEmail(
    { nome: '<img src=x onerror="alert(1)">' },
    {
      titulo: '<a href="https://example.invalid">Teste</a>',
      descricao: "A & B",
      local: "<b>Local</b>",
    },
    "https://site.example/",
  );
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes('<a href="https://example.invalid">'));
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes("A &amp; B"));
  assert.ok(html.includes('href="https://site.example/doador/perfil"'));
});
