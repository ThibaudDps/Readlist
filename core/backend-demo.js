// Groupe fictif en mémoire, à partir de SEED.
import { SEED } from '#demo';
const S = structuredClone(SEED);
const merge = (o, p) => {
  const r = { ...o };
  for (const [k, v] of Object.entries(p)) r[k] = v && typeof v === 'object' && !Array.isArray(v) && k !== 't' ? merge(o?.[k] ?? {}, v) : v;
  return r;
};
export function connect(_, on) {
  const send = (k) => on(k, S[k]);
  ['group', 'libs', 'recos'].forEach(send);
  return {
    stop() {},
    group(p) { S.group = merge(S.group, p); send('group'); },
    entry(m, k, v) { const lib = { ...S.libs[m] }; if (v) lib[k] = v; else delete lib[k]; S.libs = { ...S.libs, [m]: lib }; send('libs'); },
    reco(id, v) {
      const old = S.recos.find((x) => x.id === id);
      S.recos = old ? S.recos.map((x) => (x === old ? merge(x, v) : x)) : [{ ...v, id }, ...S.recos];
      send('recos');
    },
  };
}
export const createGroup = async () => {};
