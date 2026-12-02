// Autenticação do doador: cadastro, login, perfil e controle do token no localStorage.
const CHAVE_TOKEN = "hemohelp_doador_token";

const apiBaseUrl = (import.meta.env["VITE_API_URL"] ?? "http://localhost:3002/api").replace(
  /\/$/,
  "",
);

export type Doador = {
  id: string;
  nome: string;
  email: string;
  tipoSanguineo?: string;
  // O hemocentro confirma o tipo sanguíneo na primeira doação.
  tipoSanguineoVerificado?: boolean;
  cpf?: string;
  telefone?: string;
  status?: string;
  // Preferência de notificações de campanhas por e-mail (padrão: true).
  notificacoesEmail?: boolean;
  createdAt?: string;
  updatedAt?: string;
  carteira?: {
    url: string;
    publicId: string;
    resourceType?: string;
    format?: string;
    version?: number;
    fileName: string;
    uploadedAt: string;
  } | null;
};

export type DadosCadastro = {
  nome: string;
  email: string;
  tipoSanguineo: string;
  senha: string;
  telefone?: string;
};

export type DadosPerfil = {
  nome?: string;
  email?: string;
  telefone?: string;
  notificacoesEmail?: boolean;
};

export type DadosSenha = {
  senhaAtual: string;
  novaSenha: string;
};

export type DadosLogin = {
  email: string;
  senha: string;
};

export type RespostaLogin = {
  token: string;
  doador: Doador;
};

// Erro com o status HTTP, para o chamador tratar 401 (sessão expirada) e 409
// (e-mail já cadastrado) de forma específica.
export class ErroApi extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
  }
}

async function requisicao<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;

  try {
    resposta = await fetch(`${apiBaseUrl}${caminho}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ErroApi("Não foi possível conectar ao servidor. Tente novamente.", 0);
  }

  const corpo: unknown = await resposta.json().catch(() => null);
  const objetoValido = corpo !== null && typeof corpo === "object" && !Array.isArray(corpo);

  if (!resposta.ok) {
    throw new ErroApi(
      objetoValido && "erro" in corpo && typeof corpo.erro === "string"
        ? corpo.erro
        : `A API respondeu com status ${resposta.status}.`,
      resposta.status,
    );
  }

  if (!objetoValido)
    throw new ErroApi("O servidor retornou uma resposta inválida. Tente novamente.", 502);

  return corpo as T;
}

export function cadastrarDoador(dados: DadosCadastro) {
  return requisicao<Doador>("/doador/cadastro", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

export function loginDoador(dados: DadosLogin) {
  return requisicao<RespostaLogin>("/doador/login", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

export function buscarPerfilDoador() {
  const token = lerToken();
  if (!token) {
    return Promise.reject(new ErroApi("Sessão expirada. Entre novamente.", 401));
  }

  return requisicao<Doador>("/doador/perfil", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Monta o cabeçalho das rotas protegidas. Sem token, a sessão já expirou.
function comToken(init?: RequestInit): RequestInit {
  const token = lerToken();
  if (!token) {
    throw new ErroApi("Sessão expirada. Entre novamente.", 401);
  }

  return { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } };
}

export function atualizarPerfilDoador(dados: DadosPerfil) {
  return requisicao<Doador>(
    "/doador/perfil",
    comToken({ method: "PATCH", body: JSON.stringify(dados) }),
  );
}

export function alterarSenhaDoador(dados: DadosSenha) {
  return requisicao<{ mensagem: string }>(
    "/doador/senha",
    comToken({ method: "PATCH", body: JSON.stringify(dados) }),
  );
}

export async function enviarCarteiraDoador(arquivo: File) {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const resultado = String(reader.result ?? "");
      resolve(resultado.slice(resultado.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new ErroApi("Não foi possível ler o arquivo selecionado.", 0));
    reader.readAsDataURL(arquivo);
  });

  return requisicao<Doador>(
    "/doador/carteira",
    comToken({
      method: "POST",
      body: JSON.stringify({ fileName: arquivo.name, mimeType: arquivo.type, base64 }),
    }),
  );
}

export function excluirCarteiraDoador() {
  return requisicao<Doador>("/doador/carteira", comToken({ method: "DELETE" }));
}

export type GeneroDoacao = "homem" | "mulher";
export type RegistroDoacao = { ano: number; mes: number; createdAt: string };
export type HistoricoDoacoes = {
  genero: GeneroDoacao | null;
  totalDoacoes: number;
  doacoes: RegistroDoacao[];
};

export async function buscarDoacoes() {
  return requisicao<HistoricoDoacoes>("/doador/doacoes", comToken());
}

export function escolherGeneroDoacao(genero: GeneroDoacao) {
  return requisicao<HistoricoDoacoes>(
    "/doador/doacoes",
    comToken({ method: "PATCH", body: JSON.stringify({ genero }) }),
  );
}

export function registrarDoacao(ano: number, mes: number) {
  return requisicao<HistoricoDoacoes>(
    "/doador/doacoes",
    comToken({ method: "POST", body: JSON.stringify({ ano, mes }) }),
  );
}

export function removerDoacao(ano: number, mes: number) {
  return requisicao<HistoricoDoacoes>(
    "/doador/doacoes",
    comToken({ method: "DELETE", body: JSON.stringify({ ano, mes }) }),
  );
}

export function salvarToken(token: string) {
  window.localStorage.setItem(CHAVE_TOKEN, token);
}

export function lerToken(): string | null {
  // No servidor não existe localStorage.
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CHAVE_TOKEN);
}

export function removerToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CHAVE_TOKEN);
}
