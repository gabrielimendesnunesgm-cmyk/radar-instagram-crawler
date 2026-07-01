/**
 * Logger simples com timestamp. Centraliza a formatação das mensagens
 * para facilitar troca por uma lib mais robusta (ex: pino/winston) no futuro.
 */

function timestamp() {
  return new Date().toISOString();
}

function info(message) {
  console.log(`[INFO  ${timestamp()}] ${message}`);
}

function warn(message) {
  console.warn(`[WARN  ${timestamp()}] ${message}`);
}

function error(message) {
  console.error(`[ERROR ${timestamp()}] ${message}`);
}

module.exports = { info, warn, error };
