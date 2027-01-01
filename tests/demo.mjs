// Parcours complet de la démo. node tests/demo.mjs [dossier de captures]
import { launch, serve, phone, wait } from './lib.mjs';
const out = process.argv[2], s = await serve({ v: 'dist-demo' }, 4411), b = await launch(), p = await phone(b);
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.png` });
const must = (ok, m) => { if (!ok) throw new Error(m); };
const overflow = async (n) => must((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, `débordement ${n}`);
const titles = (sel) => p.$$eval(`${sel} .open`, (l) => l.map((e) => e.getAttribute('aria-label')));
p.setDefaultTimeout(8000); await p.goto('http://localhost:4411/'); await p.see('Nouveautés'); await p.waitForSelector('.grid .open'); await wait(300); await shot('1-explorer'); await overflow('explorer');
must((await p.$$('nav button')).length === 3, 'trois onglets attendus');
await p.tapText('Voir plus'); await wait(300); must((await p.$$('.grid .tile')).length === 18, 'voir plus');
await p.tapText('Style', '.chip'); await wait(200); await shot('2-styles'); await p.tapText('Policier', '.panel button'); await wait(400); must((await titles('.grid')).every((t) => /Eco|Christie|Vargas|Dicker/.test(t)), 'filtre style');
await p.type('#recherche', 'le guin'); await wait(900); await shot('3-recherche'); await p.tapText('Ursula K. Le Guin', '.chips button'); await p.waitForSelector('.layer .grid .open'); must((await titles('.layer .grid')).length === 2, 'livres de l’auteur'); await shot('4-auteur'); await p.goBack(); await wait(200);
await p.tapText('Dépossédés', 'main .open'); await p.see('Du même auteur'); await wait(300); await shot('5-fiche'); await overflow('fiche');
const at = () => p.$eval('.mine .head', (e) => Math.round(e.getBoundingClientRect().y)), y0 = await at();
await p.evaluate(() => document.querySelector('.acts button').click()); await p.waitForSelector('.mine .rate'); await p.evaluate(() => [...document.querySelectorAll('.rate button')][2].click()); await wait(200); must((await at()) === y0, "l'avis a bougé"); await shot('6-avis');
await p.evaluate(() => { document.querySelector('.title').scrollTop = 700; }); await wait(200); await shot('7-fiche-bas');
await p.tapText('Explorer : Science-fiction', '.tags button'); await p.waitForSelector('.layer:not([inert]) .grid .open'); must((await titles('.layer:not([inert]) .grid')).length > 3, 'page style'); await p.goBack(); await wait(200); must(await p.$('.film'), 'retour à la fiche');
await p.tapText('Recommander'); await p.tapText('Jade', '.pick button'); await p.tapText('Malik', '.pick button'); await wait(150); await shot('8-envoi'); await p.tapText('Envoyer'); await p.see('Envoyé à Jade et Malik'); await p.tapText('Terminé'); await p.goBack(); await wait(200);
await p.tapText('Recos', 'nav button'); await p.see('Accroche-toi'); await wait(200); await shot('9-recues');
await p.tapText('Envoyées', '.kinds button'); await p.see('Les Dépossédés'); await shot('10-envoyees');
await p.tapText('Pour toi', '.kinds button'); await p.see('Science-fiction'); await p.waitForSelector('.rail .open'); await wait(300); await shot('11-style'); await overflow('pour toi');
must(!(await titles('.rail')).some((t) => /^(Dune|Les Dépossédés|Pars vite)/.test(t)), 'livre déjà classé proposé');
await p.tapText('Par auteur', '.chip'); await p.see('Fred Vargas'); await p.waitForSelector('.rail .open'); await wait(300); await shot('12-auteur'); must((await titles('.rail')).some((t) => t.includes('cercles bleus')), 'autre livre de l’auteur absent');
await p.tapText('Biblio', 'nav button'); await wait(200); await shot('13-biblio'); await p.tapText('Lu', '.kinds button'); await wait(200); must((await titles('.grid')).some((t) => t.startsWith('Les Dépossédés')), 'lu non enregistré');
await p.tapText('Lu : Les Dépossédés', '.marks button'); await wait(150); await p.tapText('Annuler', '.toast button'); await wait(200); must((await titles('.grid')).some((t) => t.startsWith('Les Dépossédés')), 'annulation perdue');
await p.tapText('De qui'); await p.tapText('Inès', '.panel button'); await wait(300); must((await titles('.grid')).length === 2, 'biblio d’Inès'); await overflow('biblio');
await p.tapText('Groupe et profil'); await wait(300); await shot('14-profil'); await p.goBack();
const bad = p.errors.filter((e) => !e.includes('404')); // la démo n'a pas d'icône d'onglet
console.log('démo ok, erreurs :', bad); await b.close(); s.close(); if (bad.length) process.exit(1);
