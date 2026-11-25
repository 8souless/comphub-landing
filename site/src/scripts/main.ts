// CompHub landing: a self-opening hero, then the page sections.
// Entry point: wires links, language, live data, tournaments, the hero and the island, in start-up order.
import { isLang, type Lang } from '../i18n';
import { CONFIG, TWITCH, VIDEOS } from './config';
import { $, $$ } from './dom';
import { watchDock } from './dock';
import { startHero } from './hero-intro';
import { applyTexts, pickLang, rememberLang } from './i18n';
import { fetchLive, renderLive } from './live';
import { renderTournaments } from './tournaments';
import { renderUpdates } from './updates';

function applyLang(l: Lang): void {
  applyTexts(l);
  renderTournaments();
  renderUpdates();
  renderLive();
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
startHero();
watchDock();
initLinks();
fetchLive();
applyLang(pickLang());
$('#yr').textContent = String(new Date().getFullYear());
