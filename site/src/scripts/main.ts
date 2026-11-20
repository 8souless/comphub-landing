// CompHub landing: one pre-rendered film scrubbed by scroll, with live layers on top, then normal page sections.
// Entry point: wires links, language, live data, tournaments and the film together, in the original start-up order.
import { isLang, type Lang } from '../i18n';
import { CONFIG, TWITCH, VIDEOS } from './config';
import { $, $$ } from './dom';
import { startFilm } from './film-scrub';
import { applyTexts, pickLang, rememberLang } from './i18n';
import { fetchLive, initSwitcher, renderLive } from './live';
import { mountPlayer, placeScreen, resetPosterKey } from './live-player';
import { renderMaps } from './maps';
import { renderTournaments } from './tournaments';

function applyLang(l: Lang): void {
  applyTexts(l);
  renderTournaments();
  renderMaps(l);
  renderLive();
  resetPosterKey(); // re-label the phone poster
}

function initLinks(): void {
  $$<HTMLAnchorElement>('[data-link="twitch"]').forEach((a) => (a.href = TWITCH));
  $$<HTMLAnchorElement>('[data-link="videos"]').forEach((a) => (a.href = VIDEOS));
  $$<HTMLAnchorElement>('[data-link="discord"]').forEach((a) => {
    if (CONFIG.discord) a.href = CONFIG.discord;
    else {
      a.removeAttribute('href');
      a.classList.add('disabled');
      a.setAttribute('aria-disabled', 'true');
      if (a.classList.contains('pill-link')) a.hidden = true;
    }
  });
}

$<HTMLSelectElement>('#langSel').addEventListener('change', (e) => {
  const v = (e.target as HTMLSelectElement).value;
  if (!isLang(v)) return;
  rememberLang(v);
  applyLang(v);
});
initLinks();
initSwitcher();
fetchLive();
startFilm({ onLiveRange: () => mountPlayer(placeScreen()) });
applyLang(pickLang());
$('#yr').textContent = String(new Date().getFullYear());
