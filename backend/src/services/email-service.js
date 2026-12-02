import { gerarHtmlEmail } from "./email-template.js";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter = null;

function obterTransporter() {
  if (transporter) return transporter;

  if (!env.gmailUser || !env.gmailAppPassword) {
    throw new Error("GMAIL_USER e GMAIL_APP_PASSWORD precisam estar definidos no arquivo .env");
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: env.gmailUser,
      pass: env.gmailAppPassword,
    },
  });

  return transporter;
}

export async function enviarEmailCampanha(doador, campanha) {
  const transport = obterTransporter();

  await transport.sendMail({
    from: `"HemoHelp" <${env.gmailUser}>`,
    to: doador.email,
    subject: `🩸 Nova campanha de doação: ${campanha.titulo}`,
    html: gerarHtmlEmail(doador, campanha, env.siteUrl),
  });
}

// Verifica a conexão com o Gmail (use durante startup para diagnóstico).
export async function verificarConexaoEmail() {
  try {
    const transport = obterTransporter();
    await transport.verify();
    console.log("Serviço de e-mail (Gmail) conectado com sucesso.");
    return true;
  } catch (erro) {
    console.error("Falha ao verificar conexão com Gmail:", erro.message);
    return false;
  }
}
