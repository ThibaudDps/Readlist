/** Ce qui a changé depuis une version donnée, du plus récent au plus ancien. */
export function since(log, version) {
  const i = log.findIndex((c) => c.v === version);
  return (i < 0 ? log.slice(0, 1) : log.slice(0, i)).flatMap((c) => c.items).slice(0, 8);
}
