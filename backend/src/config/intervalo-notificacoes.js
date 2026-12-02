export function intervaloNotificacoes(valor) {
  const intervalo = Number(valor);
  return Number.isInteger(intervalo) && intervalo >= 1000 && intervalo <= 2147483647
    ? intervalo
    : 10 * 60 * 1000;
}
