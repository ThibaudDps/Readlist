// Message bref en bas de l'écran, avec « Annuler » quand l'action peut l'être. Le même fichier dans les trois applis : reporter toute correction.
// Usage : faire l'action, puis say('Reco supprimée', () => remettre()). <Snack /> se pose une fois, à la racine.
import { signal } from '@preact/signals';
import './snack.css';

const WAIT = 2600, UNDO = 5000; // avec « Annuler », plus de temps pour le toucher
const now = signal(null);
let timer;
/** Efface le message. Ouvrir un écran le fait : il en cacherait les boutons. */
export const hush = () => { clearTimeout(timer); now.value = null; };
/** Un nouveau message remplace le précédent. undo : ce qui défait l'action. */
export function say(text, undo) { clearTimeout(timer); now.value = { text, undo }; timer = setTimeout(hush, undo ? UNDO : WAIT); }
export const Snack = () => {
  const m = now.value;
  return <div class="toast" role="status">{m && <span>{m.text}{m.undo && <button onClick={() => { hush(); m.undo(); }}>Annuler</button>}</span>}</div>;
};
