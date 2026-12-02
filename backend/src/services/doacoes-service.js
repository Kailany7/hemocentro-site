import { ObjectId } from "mongodb";
import { obterColecao } from "../database/mongodb.js";

const GENEROS = new Set(["homem", "mulher"]);
const erro = (status, mensagem) => ({ status, body: { erro: mensagem } });
const periodo = ({ ano, mes }) => ano * 12 + mes - 1;
const distancia = (genero) => (genero === "homem" ? 3 : 4);

function ordenarMeses(meses) {
  const unicos = new Map();
  for (const item of meses) {
    if (
      Number.isInteger(item.ano) &&
      Number.isInteger(item.mes) &&
      item.mes >= 1 &&
      item.mes <= 12
    ) {
      const chave = periodo(item);
      if (!unicos.has(chave))
        unicos.set(chave, {
          ano: item.ano,
          mes: item.mes,
          createdAt: item.createdAt ?? new Date(),
        });
    }
  }
  return [...unicos.values()].sort((a, b) => periodo(a) - periodo(b));
}

async function consolidar(colecao, doadorId, doador) {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const documentos = await colecao.find({ doadorId }).toArray();
    const consolidado = documentos.find((item) => String(item._id) === String(doadorId));
    const antigos = documentos.filter((item) => String(item._id) !== String(doadorId));
    const meses = ordenarMeses([...(consolidado?.meses ?? []), ...antigos]);
    const agora = new Date();
    if (!consolidado) {
      try {
        await colecao.insertOne({
          _id: doadorId,
          doadorId,
          nome: doador.nome,
          email: doador.email,
          meses,
          totalDoacoes: meses.length,
          genero: doador.generoDoacao ?? null,
          revisao: 0,
          createdAt: agora,
          updatedAt: agora,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      continue;
    }
    if (antigos.length || consolidado.genero === undefined) {
      const resultado = await colecao.updateOne(
        { _id: doadorId, revisao: consolidado.revisao },
        {
          $set: {
            meses,
            totalDoacoes: meses.length,
            genero: consolidado.genero ?? doador.generoDoacao ?? null,
            updatedAt: agora,
          },
          $inc: { revisao: 1 },
        },
      );
      if (!resultado.matchedCount) continue;
      if (antigos.length)
        await colecao.deleteMany({ _id: { $in: antigos.map((item) => item._id) }, doadorId });
      continue;
    }
    // Atualizar os dados cadastrais nunca deve regravar uma cópia antiga dos meses.
    if (consolidado.nome !== doador.nome || consolidado.email !== doador.email) {
      await colecao.updateOne(
        { _id: doadorId },
        { $set: { nome: doador.nome, email: doador.email } },
      );
    }
    return consolidado;
  }
  throw Object.assign(new Error("O histórico foi alterado. Tente novamente."), { status: 409 });
}

async function contexto(id) {
  if (!ObjectId.isValid(id)) return null;
  const doadorId = new ObjectId(id);
  const doador = await (await obterColecao("DoadoresCCadastro")).findOne({ _id: doadorId });
  if (!doador) return null;
  const colecao = await obterColecao("Doacoes");
  const documento = await consolidar(colecao, doadorId, doador);
  return { doadorId, doador, colecao, documento, doacoes: documento.meses };
}

function resposta({ documento, doacoes }) {
  return {
    genero: GENEROS.has(documento.genero) ? documento.genero : null,
    totalDoacoes: doacoes.length,
    doacoes: doacoes.map(({ ano, mes, createdAt }) => ({ ano, mes, createdAt })),
  };
}

function conflitante(doacoes, novo, genero) {
  return doacoes.some((item) => Math.abs(periodo(item) - periodo(novo)) < distancia(genero));
}

export async function listarDoacoes(id) {
  const dados = await contexto(id);
  return dados ? { status: 200, body: resposta(dados) } : erro(404, "Doador não encontrado.");
}

export async function escolherGeneroDoacao(id, body) {
  if (!GENEROS.has(body?.genero)) return erro(400, "Selecione homem ou mulher.");
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const dados = await contexto(id);
    if (!dados) return erro(404, "Doador não encontrado.");
    for (let i = 1; i < dados.doacoes.length; i++) {
      if (conflitante(dados.doacoes.slice(0, i), dados.doacoes[i], body.genero)) {
        return erro(409, "Essa seleção entra em conflito com doações já registradas.");
      }
    }
    const resultado = await dados.colecao.updateOne(
      { _id: dados.doadorId, revisao: dados.documento.revisao },
      { $set: { genero: body.genero, updatedAt: new Date() }, $inc: { revisao: 1 } },
    );
    if (!resultado.matchedCount) continue;
    await (
      await obterColecao("DoadoresCCadastro")
    ).updateOne(
      { _id: dados.doadorId },
      { $set: { generoDoacao: body.genero, updatedAt: new Date() } },
    );
    dados.documento.genero = body.genero;
    return { status: 200, body: resposta(dados) };
  }
  return erro(409, "O histórico foi alterado. Tente novamente.");
}

async function alterarMeses(id, body, remover) {
  const ano = body?.ano;
  const mes = body?.mes;
  const agora = new Date();
  if (
    !Number.isInteger(ano) ||
    !Number.isInteger(mes) ||
    ano < 2000 ||
    mes < 1 ||
    mes > 12 ||
    (!remover &&
      (ano > agora.getFullYear() || (ano === agora.getFullYear() && mes > agora.getMonth() + 1)))
  ) {
    return erro(400, "Selecione um mês válido que já começou.");
  }

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const dados = await contexto(id);
    if (!dados) return erro(404, "Doador não encontrado.");
    const novo = { ano, mes };
    const existente = dados.doacoes.some((item) => periodo(item) === periodo(novo));
    if (remover && !existente) return erro(404, "Doação não encontrada.");
    if (!remover && existente) return erro(409, "Esta doação já foi registrada.");
    if (!remover && !GENEROS.has(dados.documento.genero)) {
      return erro(400, "Selecione homem ou mulher antes de registrar.");
    }
    if (!remover && conflitante(dados.doacoes, novo, dados.documento.genero)) {
      return erro(
        409,
        `Aguarde os ${dados.documento.genero === "homem" ? 2 : 3} meses posteriores à doação registrada.`,
      );
    }
    const meses = remover
      ? dados.doacoes.filter((item) => periodo(item) !== periodo(novo))
      : ordenarMeses([...dados.doacoes, { ...novo, createdAt: agora }]);
    const atualizado = await dados.colecao.updateOne(
      { _id: dados.doadorId, revisao: dados.documento.revisao },
      { $set: { meses, totalDoacoes: meses.length, updatedAt: agora }, $inc: { revisao: 1 } },
    );
    if (atualizado.matchedCount)
      return { status: remover ? 200 : 201, body: resposta({ ...dados, doacoes: meses }) };
  }
  return erro(409, "O histórico foi alterado. Tente novamente.");
}

export function registrarDoacao(id, body) {
  return alterarMeses(id, body, false);
}

export function removerDoacao(id, body) {
  return alterarMeses(id, body, true);
}

export async function migrarDoacoesExistentes() {
  const colecao = await obterColecao("Doacoes");
  const ids = await colecao.distinct("doadorId", { ano: { $exists: true } });
  let migrados = 0;
  for (const id of ids) {
    if (!ObjectId.isValid(id)) continue;
    if (await contexto(String(id))) migrados++;
  }
  return { migrados, pendentes: await colecao.countDocuments({ ano: { $exists: true } }) };
}
