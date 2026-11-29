import { Aleatorio } from "./sorteio";

// As 30 cores do gerador do Vitor (commit ec53af2), na ordem dele: cada
// componente guarda a posição da sua cor nesta lista.
export const PALETA = [
  "#0000ff",
  "#00ff00",
  "#ff0011",
  "#00ccff",
  "#330011",
  "#ffdd77",
  "#ff11bb",
  "#005511",
  "#0044aa",
  "#00ffbb",
  "#ee99aa",
  "#884400",
  "#ddff00",
  "#225566",
  "#eeffee",
  "#bb0044",
  "#dd99ff",
  "#44aa00",
  "#8800bb",
  "#ff8800",
  "#882277",
  "#88bb77",
  "#887755",
  "#ccccff",
  "#888800",
  "#0055ff",
  "#0099ff",
  "#001144",
  "#00ffff",
  "#222200",
] as const;

/** A posição da cor na PALETA. */
export type Cor = number;

export function corAleatoria(aleatorio: Aleatorio): Cor {
  return Math.floor(aleatorio() * PALETA.length);
}

// Cor do filho a partir da do pai: anda de 1 a 29 posições na paleta, e assim
// nunca repete a cor do pai.
export function corDerivada(aleatorio: Aleatorio, pai: Cor): Cor {
  return (
    (Math.floor(aleatorio() * (PALETA.length - 1)) + pai + 1) % PALETA.length
  );
}

export function corParaHex(cor: Cor): string {
  return PALETA[cor];
}
