/**
 * Normaliza a data de publicação extraída do atributo `datetime`
 * de um elemento <time> do Instagram para uma string ISO 8601.
 *
 * @param {string|null} isoString
 * @returns {string|null}
 */
function formatPublishedDate(isoString) {
  if (!isoString) return null;

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
}

module.exports = { formatPublishedDate };
