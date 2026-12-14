import * as vscode from "vscode";

export type SessaoAutenticacao = {
  accessToken: string;
  serverToken: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  // O provedor do login: hoje só "gmail".
  provedor: string;
  userId?: number;
  teamId?: number;
  remember: boolean;
  authenticatedAt: number;
  expiresAt: number;
};

const CHAVE_SESSAO = "flexboxTrainer.auth.session";

// As sessões guardadas por versões antigas chamavam o provedor de tokenGmail e
// tinham os e-mails da conta; a sessão continua valendo, só com o nome novo.
function sessaoGuardada(dados: unknown): SessaoAutenticacao {
  const { tokenGmail, emailsProvedor: _emails, ...sessao } = dados as Record<
    string,
    unknown
  >;
  return {
    ...sessao,
    provedor: sessao.provedor ?? tokenGmail,
  } as SessaoAutenticacao;
}

export class TokenManager {
  private sessaoTemporaria?: SessaoAutenticacao;

  public constructor(private readonly secrets: vscode.SecretStorage) {}

  public async carregarSessao(): Promise<SessaoAutenticacao | undefined> {
    if (this.sessaoTemporaria) {
      return { ...this.sessaoTemporaria };
    }

    const valor = await this.secrets.get(CHAVE_SESSAO);

    if (!valor) {
      return undefined;
    }

    try {
      return sessaoGuardada(JSON.parse(valor));
    } catch {
      await this.secrets.delete(CHAVE_SESSAO);
      return undefined;
    }
  }

  public async salvarSessao(sessao: SessaoAutenticacao): Promise<void> {
    if (sessao.remember) {
      this.sessaoTemporaria = undefined;
      await this.secrets.store(CHAVE_SESSAO, JSON.stringify(sessao));
      return;
    }

    this.sessaoTemporaria = { ...sessao };
    await this.secrets.delete(CHAVE_SESSAO);
  }

  public async limparSessao(): Promise<void> {
    this.sessaoTemporaria = undefined;
    await this.secrets.delete(CHAVE_SESSAO);
  }
}
