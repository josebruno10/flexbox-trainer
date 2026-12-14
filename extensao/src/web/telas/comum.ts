// Quem fez a extensão, no pé da barra lateral e da tela de entrada.
export const CREDITOS = "Desenvolvido pelos alunos do 6º período do Técnico em Informática do IFMS Campus Três Lagoas (2026), José Bruno Neves Santos, Kevyn Willian Paulo Antunes de Souza e Vitor Costa da Maia";

export function escapeHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// O tempo do desafio: mm:ss, ou hh:mm:ss a partir de uma hora.
export function formatarTempo(tempoMs: number): string {
  const totalSegundos = Math.max(0, Math.floor(tempoMs / 1000));
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;
  const partes = [minutos, segundos].map((parte) =>
    parte.toString().padStart(2, "0"),
  );

  if (horas > 0) {
    partes.unshift(horas.toString().padStart(2, "0"));
  }
  return partes.join(":");
}
