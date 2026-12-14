import { ProvedorAutenticacao } from "./apiTorneio";
import { PerfilServidor, extrairExpiracao } from "./respostasServidor";
import { SessaoAutenticacao } from "./tokenManager";

// A sessão do aluno no servidor do torneio, sem estado nem eventos: o
// authService guarda e publica o que sai daqui.

/** Uma sessão guardada só vale se tem o token do servidor e não expirou. */
export function sessaoEhValidaLocalmente(
  sessao: SessaoAutenticacao | undefined,
): sessao is SessaoAutenticacao {
  return Boolean(
    sessao?.serverToken &&
      sessao.accessToken === sessao.serverToken &&
      // Sessões do GitHub e da Microsoft, de versões antigas, não valem
      // mais: só o Google corrige a dinâmica.
      sessao.provedor !== "github" &&
      sessao.provedor !== "microsoft" &&
      sessao.expiresAt > Date.now(),
  );
}

/** A sessão nova, depois do login, ou um erro que diz o que o servidor omitiu. */
export function montarSessao(dados: {
  tokenServidor: string;
  perfil: PerfilServidor;
  provedor: ProvedorAutenticacao;
  remember: boolean;
  respostaLogin: unknown;
}): SessaoAutenticacao {
  const { tokenServidor, perfil, provedor, remember, respostaLogin } = dados;

  if (!tokenServidor.trim()) {
    throw new Error("O servidor não retornou um token de acesso.");
  }

  if (!perfil.email) {
    throw new Error("A API /auth/me não retornou o e-mail do usuário.");
  }

  if (!perfil.userId) {
    throw new Error("A API /auth/me não retornou o ID do usuário autenticado.");
  }

  return {
    // Os dois campos mantêm compatibilidade interna, mas contêm somente o
    // token emitido pelo servidor. A credencial OAuth nunca é persistida.
    accessToken: tokenServidor,
    serverToken: tokenServidor,
    email: perfil.email,
    displayName: perfil.displayName || perfil.email,
    avatarUrl: perfil.avatarUrl,
    provedor,
    userId: perfil.userId,
    teamId: perfil.teamId,
    remember,
    authenticatedAt: Date.now(),
    expiresAt: extrairExpiracao(respostaLogin, tokenServidor),
  };
}

/** A sessão com o que o servidor confirmou; o que ele não trouxe fica como estava. */
export function atualizarComPerfil(
  sessao: SessaoAutenticacao,
  perfil: PerfilServidor,
): SessaoAutenticacao {
  return {
    ...sessao,
    email: perfil.email || sessao.email,
    displayName: perfil.displayName || sessao.displayName,
    avatarUrl: perfil.avatarUrl || sessao.avatarUrl,
    userId: perfil.userId ?? sessao.userId,
    teamId: perfil.teamId ?? sessao.teamId,
  };
}
