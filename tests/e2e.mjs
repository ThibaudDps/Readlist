// Deux téléphones, un vrai Firestore (émulateur + firestore.rules), réponses d'Open Library et de Google simulées.
// Lancer d'abord : java -jar cloud-firestore-emulator.jar --port 8085 --rules firestore.rules
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { launch, serve, phone, wait } from './lib.mjs';

const PORT = 4412, URL0 = `http://localhost:${PORT}/`, dir = { v: '/tmp/rl-1' };
const build = (out) => { execSync(`npx vite build --outDir ${out} --emptyOutDir`, { env: { ...process.env, VITE_EMULATOR: '8085' }, stdio: 'pipe' }); fs.writeFileSync(`${out}/depart.json`, '{}'); }; // sans les listes livrées : tout passe par les réponses simulées
build('/tmp/rl-1');
const cl = fs.readFileSync('src/changelog.js', 'utf8');
try { fs.writeFileSync('src/changelog.js', cl.replace('[\n', "[\n  { v: '9.9.9', items: ['Nouveauté de test.'] },\n")); build('/tmp/rl-2'); } finally { fs.writeFileSync('src/changelog.js', cl); }

const docs = Array.from({ length: 12 }, (_, i) => ({ key: `/works/OL${i}W`, title: `Livre ${i}`, author_name: [i % 2 ? 'Ana Impair' : 'Paul Pair'], author_key: [`OL${i % 2}A`], first_publish_year: 2000 + i, cover_i: -1, subject: ['Science fiction'], ratings_average: 4.26, ratings_count: 50 }));
const asked = [];
let down = false, slow = null, lag = null; // lag : retient Google
// slow : promesse qui retient Open Library
function mock(u) {
  asked.push(u);
  if (u.pathname === '/search.json') {
    const q = u.searchParams.get('q');
    if (q.startsWith('key:')) return { docs: docs.filter((d) => q.includes(d.key)) };
    if (q.startsWith('author_key:')) return { docs: docs.filter((d) => q.includes(d.author_key[0])) };
    return { docs: +(u.searchParams.get('page') ?? 1) > 1 ? [] : docs };
  }
  if (u.pathname.startsWith('/works/')) return { description: { value: 'The story of a man and his book in the city.' } };
  if (u.host === 'www.googleapis.com') return { items: [{ id: 'g0', volumeInfo: { title: 'Livre 0', authors: ['Paul Pair'], description: '<p>Le résumé est en français.</p>', pageCount: 321, publishedDate: '2011-05-04', industryIdentifiers: [{ type: 'ISBN_13', identifier: '9780000000000' }], previewLink: 'http://books.google.com/x', imageLinks: {} }, accessInfo: { viewability: 'PARTIAL' } }] };
  return {};
}
const prep = async (b) => {
  const p = await phone(await b.createBrowserContext());
  await p.setRequestInterception(true);
  p.on('request', async (r) => {
    const u = new URL(r.url());
    if (/localhost|127\.0\.0\.1/.test(u.host) || !u.protocol.startsWith('http')) return r.continue().catch(() => {});
    const bad = down || u.searchParams.get('key') === 'fausse';
    if (slow && u.host === 'openlibrary.org') await slow;
    if (lag && u.host === 'www.googleapis.com') await lag;
    return r.respond({ status: bad ? down ? 500 : 400 : 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(bad ? {} : mock(u)) });
  });
  return p;
};
const s = await serve(dir, PORT), b = await launch(), step = (m) => console.log('✓', m);
const A = await prep(b), B = await prep(b);
for (const p of [A, B]) p.setDefaultTimeout(10000);

await A.goto(URL0); await A.tapText('Créer le groupe'); await A.type('#name', 'Club'); await A.tapText('Créer');
await A.see('Qui es-tu'); await A.type('#prenom', 'Ana'); await A.tapText('Entrer'); await A.waitForSelector('#recherche');
const link = A.url(); assert.match(link, /#g=[A-Za-z0-9]{22}$/);
await B.goto(URL0); await B.tapText('invitation'); await B.type('#code', link); await B.tapText('Rejoindre'); await B.see('Ana'); await B.type('#prenom', 'Bea'); await B.tapText('Entrer'); await B.waitForSelector('#recherche'); step('groupe créé, rejoint avec le lien');

await A.tapText('Livre 0', '.grid .open'); await A.see('en anglais'); await A.see('The story'); await A.goBack(); await wait(200); step('sans clé Google : fiche avec résumé anglais signalé');
let free; slow = new Promise((ok) => { free = ok; }); const place = () => A.evaluate(() => ['.len', '.tags', '.acts', '.mine', '.rest h2'].map((q) => Math.round(document.querySelector(`.film ${q}`).getBoundingClientRect().top)));
await A.tapText('Livre 11', '.grid .open'); await A.waitForSelector('.film .lines'); await wait(700); const before = await place(); await A.see('2011'); await A.see('Science-fiction'); if (process.env.SHOT) await A.screenshot({ path: `${process.env.SHOT}-1.png` });
slow = null; free(); await A.see('The story'); await A.see('Place des Libraires'); await wait(300); assert.deepEqual(await place(), before, 'la fiche a bougé'); if (process.env.SHOT) await A.screenshot({ path: `${process.env.SHOT}-2.png` }); await A.goBack(); await wait(200); step('source lente : la fiche est utilisable tout de suite, rien ne bouge ensuite');
await A.tapText('Groupe et profil'); await A.tapText('Réglages'); await A.type('#cle', 'fausse'); await A.tapText('Enregistrer'); await A.see('Clé refusée');
await A.evaluate(() => document.querySelector('#cle').select()); await A.type('#cle', 'bonne'); await A.tapText('Enregistrer'); await A.see('Enregistré'); await A.goBack(); await wait(300);
await B.tapText('Livre 0', '.grid .open'); await B.see('Le résumé est en français'); await B.see('321 pages'); await B.see('Lire un extrait'); assert.ok(asked.some((u) => u.searchParams.get('key') === 'bonne')); step('clé vérifiée, puis partagée avec le groupe');
lag = new Promise((ok) => { free = ok; }); const under = () => A.evaluate(() => Math.round([...document.querySelectorAll('.film .rest h2')].find((h) => h.textContent === 'Où le trouver').getBoundingClientRect().top));
await A.goto(URL0); await A.tapText('Livre 0', '.grid .open'); await A.see('The story'); await A.see('recherche du français'); await wait(500); const spot = await under(); if (process.env.SHOT) await A.screenshot({ path: `${process.env.SHOT}-1.png` });
lag = null; free(); await A.see('Le résumé est en français'); await wait(300); assert.equal(await under(), spot, 'la suite a bougé'); assert.ok(!(await A.evaluate(() => document.body.innerText)).includes('en anglais')); if (process.env.SHOT) await A.screenshot({ path: `${process.env.SHOT}-2.png` }); await A.goBack(); await wait(200); step('résumé anglais d’abord, remplacé par le français sans rien déplacer');

await B.tapText('Recommander'); await B.tapText('Ana', '.pick button'); await B.type('#mot', 'Fonce'); await B.tapText('Envoyer'); await B.see('Reco envoyée'); await B.tapText('Annuler', '.toast button'); await B.waitForSelector('#mot'); await B.tapText('Envoyer'); await B.see('Envoyé à Ana'); await B.tapText('Terminé'); await wait(200); await B.goBack();
await A.waitForSelector('nav i'); await A.tapText('Recos', 'nav button'); await A.see('Fonce'); await A.tapText('Livre 0', '.reco h3 button'); await A.tapText('Lu', '.acts button'); await A.tapText("J'ai adoré", '.rate button'); await wait(200); await A.goBack();
await B.tapText('Recos', 'nav button'); await B.tapText('Envoyées', '.kinds button'); await B.see('a adoré'); step('reco envoyée, reçue, avis vu en retour');
await A.tapText('Pour toi', '.kinds button'); await A.see('Science-fiction'); await A.see('comme Livre 0'); await A.waitForSelector('.rail .open');
assert.ok(!(await A.$('.rail [aria-label^="Livre 0,"]')), 'livre lu recommandé'); await A.tapText('Par auteur', '.chip'); await A.see('Paul Pair'); await A.waitForSelector('.rail [aria-label^="Livre 2,"]'); assert.ok(!(await A.$('.rail [aria-label^="Livre 1,"]'))); step('recos par style et par auteur');

await B.tapText('Explorer', 'nav button'); for (const n of [3, 4, 5, 6, 7, 8, 9]) { await B.evaluate((t) => document.querySelector(`.grid [aria-label^="Lu : ${t}"]`).click(), `Livre ${n}`); await wait(80); }
await B.tapText('Recos', 'nav button'); await B.tapText('Pour toi', '.kinds button'); await B.waitForSelector('.views[open] .rate'); assert.ok(!(await B.$('.rail')));
const queue = () => B.$$eval('.queue li>div>b', (l) => l.map((e) => e.textContent)), rateAt = (i) => B.evaluate((n) => document.querySelectorAll('.queue .rate')[n].lastElementChild.click(), i), box = () => B.$eval('.queue', (e) => e.offsetHeight);
const were = await queue(), tall = await box(); assert.equal(were.length, 5); assert.ok(await B.$('.queue.more-below'));
const quick = await B.evaluate(() => new Promise((ok) => { const li = document.querySelector('.queue li'), t = performance.now(), f = () => (li.isConnected ? requestAnimationFrame(f) : ok(performance.now() - t)); li.querySelector('.rate').lastElementChild.click(); f(); })); assert.ok(quick < 600, `avis trop lent : ${quick} ms`); await B.tapText('Annuler', '.toast button'); await wait(300);
// Image par image : la carte suivante monte sans jamais revenir en arrière.
const path = B.evaluate(() => new Promise((ok) => { const li = document.querySelectorAll('.queue li')[1], l = [], t = performance.now(); const f = () => { l.push(li.getBoundingClientRect().y); performance.now() - t < 1500 ? requestAnimationFrame(f) : ok(l); }; f(); }));
await rateAt(0); const ys = await path; assert.ok(ys.every((y, i) => !i || y <= ys[i - 1] + 0.5), 'la liste a sauté'); assert.ok(ys.at(-1) < ys[0] - 50);
assert.deepEqual((await queue()).slice(0, 4), were.slice(1)); assert.equal((await queue()).length, 5);
await B.evaluate(() => { for (const i of [0, 1]) document.querySelectorAll('.queue .rate')[i].lastElementChild.click(); }); await wait(1400); assert.deepEqual((await queue()).slice(0, 2), were.slice(3)); await B.waitForSelector('.views[open] ~ section .rail .open');
await B.tapText('Annuler', '.toast button'); await wait(300); assert.equal((await queue()).length, 5); assert.equal(await box(), tall); step('avis à la chaîne : la suivante prend la place, annuler, les recos ne sautent pas'); await B.tapText('Explorer', 'nav button');

await B.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await B.reload(); await B.waitForSelector('#recherche'); await wait(500);
await B.setOfflineMode(true); down = true; s.close(); s.closeAllConnections();
await B.reload(); await B.see('Hors ligne'); await B.tapText('Livre 0', '.grid .open'); await B.see('Le résumé est en français'); await B.tapText('À lire', '.acts button'); await wait(300); step('hors ligne : ouverture, fiche déjà vue, modification');
down = false; const s2 = await serve(dir, PORT); await B.setOfflineMode(false);
await A.tapText('Biblio', 'nav button'); await A.tapText('De qui'); await A.tapText('Bea', '.panel button'); await A.waitForSelector('.grid [aria-label^="Livre 0,"]', { timeout: 20000 }); step('retour du réseau : la modification arrive chez l’autre');

dir.v = '/tmp/rl-2'; await B.evaluate(() => { localStorage.setItem('version', 'watchlist'); localStorage.setItem('watchlist', '{"g":"x"}'); document.dispatchEvent(new Event('visibilitychange')); });
await B.see('Nouvelle version', 15000); await B.see('Nouveauté de test'); await B.tapText('Mettre à jour'); await wait(2500); await B.waitForSelector('#recherche');
assert.deepEqual(await B.evaluate(() => [localStorage['readlist-version'], localStorage.version, localStorage.watchlist]), ['9.9.9', 'watchlist', '{"g":"x"}']); step('mise à jour dans l’appli, données de Watchlist sur la même adresse intactes');

const rename = async (p, t) => { await p.waitForSelector('#nom-groupe'); await p.evaluate(() => { const i = document.querySelector('#nom-groupe'); i.focus(); i.select(); }); await p.keyboard.type(t); };
const groupName = (p, t) => p.waitForFunction((x) => document.querySelector('#nom-groupe')?.value === x, {}, t);
await A.tapText('Groupe et profil'); await B.tapText('Groupe et profil'); await rename(B, 'Les lectrices'); await B.keyboard.press('Enter'); await B.see('Enregistré'); await groupName(A, 'Les lectrices');
await rename(A, '   '); await A.keyboard.press('Enter'); await groupName(A, 'Les lectrices');
await A.setOfflineMode(true); await rename(A, 'Le club'); await A.evaluate(() => history.back()); await wait(600); await A.setOfflineMode(false); await groupName(B, 'Le club'); await B.see('Ana'); step('groupe renommé chez tous, même hors ligne et sans valider');
const group = `http://127.0.0.1:8085/v1/projects/demo-app/databases/(default)/documents/groups/${link.slice(-22)}`, members = (await (await fetch(group)).json()).fields.members.mapValue.fields, ana = Object.keys(members).find((id) => members[id].mapValue.fields.name.stringValue === 'Ana');
assert.ok((await fetch(`${group}?updateMask.fieldPaths=${encodeURIComponent(`members.\`${ana}\`.av`)}`, { method: 'PATCH', body: JSON.stringify({ fields: { members: { mapValue: { fields: { [ana]: { mapValue: { fields: { av: { stringValue: 'chat' } } } } } } } } }) })).ok);
await A.waitForSelector('.top .avatar:not(.drawn) svg'); await A.tapText('Groupe et profil'); await A.tapText("Changer d'avatar"); assert.equal(await A.$$eval('.ava button', (l) => l.length), 8); assert.ok(await A.$('.backs.off'));
await A.tapText('Dragon', '.ava button'); await A.waitForSelector('.face .drawn'); assert.ok(await A.$('.ava [aria-label="Chat"]')); await A.tapText('Fond en couleur', '.backs button'); await B.waitForSelector('.people .drawn.full'); await A.goBack(); await wait(500); step('avatars : nouvelle série, l’ancien reste proposé à qui l’avait');
await A.tapText('Groupe et profil'); await A.tapText('Quitter le groupe'); await A.tapText('Quitter', '.leave button'); await A.tapText('invitation'); await A.type('#code', link); await A.tapText('Rejoindre'); await A.tapText('Ana', '.pick button'); await A.waitForSelector('#recherche'); step('quitter puis revenir');
const base = 'http://127.0.0.1:8085/v1/projects/demo-app/databases/(default)/documents', st = async (u, o) => (await fetch(base + u, o)).status;
assert.equal(await st('/groups'), 403); assert.equal(await st('/groups/abc'), 403); assert.equal(await st(`/groups/${'z'.repeat(22)}/recos?documentId=x`, { method: 'POST', body: '{"fields":{}}' }), 403);
assert.equal(await st(`/groups/${link.slice(-22)}/autre`), 403); step('règles : groupes non listables, code invalide refusé');
console.log('erreurs console', [A, B].map((p) => p.errors.filter((e) => !/Failed to load|ERR_|Could not reach/.test(e))));
await b.close(); s2.close(); process.exit(0);
