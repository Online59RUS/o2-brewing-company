'use strict';

const { page, base } = document.body.dataset;
const [sensei, roman, ksenia, kirill, brewer] = window.editions;
const collection = [sensei, roman, ksenia, kirill];
const storageKey = 'o2-recipe-v2';
const byId = (id) => document.getElementById(id);

function theme(edition) {
  return `style="--accent:${edition.color};--ink:${edition.ink}"`;
}

function bottle(edition) {
  return `<div class="bottle" ${theme(edition)}>
    <div class="cap"></div><div class="neck"></div><div class="glass"></div>
    <img class="label" src="${base}assets/labels/${edition.id}.svg" alt="Этикетка ${edition.title} — ${edition.edition}">
  </div>`;
}

function list(items) {
  return `<ul class="traits">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
}

function dossier(edition) {
  return `<article ${theme(edition)}>
    <div class="edition-grid">
      <div class="display">
        ${bottle(edition)}
        ${edition.id === 'ksenia' ? `<span class="revision-flourish" aria-hidden="true">❦</span>
          <div class="revision-controls">
            <button type="button" class="tone" id="final-version">Финальная версия</button>
            <p id="revision-status" role="status"></p>
          </div>` : ''}
        <span class="plate">O₂ / ${edition.edition}</span>
      </div>
      <div class="edition-copy">
        <p class="eyebrow">${edition.number} / ${edition.name} / ${edition.edition}</p>
        <h1>${edition.title}</h1>
        <p class="lead">${edition.slogan}</p>
        ${edition.legend.map((paragraph) => `<p>${paragraph}</p>`).join('')}
        <div class="formula"><span>ФОРМУЛА</span> <strong>${edition.formula}</strong></div>
        ${edition.traits.length ? `<h2 class="passport-heading">Лабораторные характеристики</h2>${list(edition.traits)}` : ''}
        <details><summary>Состав партии</summary>${list(edition.composition)}</details>
        <details><summary>Расшифровать формулу</summary>${list(edition.formulaNotes)}</details>
        <p class="warning">${edition.warning}</p>
      </div>
    </div>
    ${edition.wish ? `<section class="letter"><h2>Пожелание</h2><p>${edition.wish}</p></section>` : ""}
  </article>`;
}

function renderHome() {
  byId('bottles').innerHTML = collection.map(bottle).join('');
  byId('cards').innerHTML = collection.map((edition) => `<a class="card" ${theme(edition)} href="${base}${edition.id}/">
    <span class="card-icon" aria-hidden="true">${edition.icon}</span>
    <span><strong>${edition.title}</strong><small>${edition.name} · ${edition.edition}</small></span></a>`).join('');
}

function renderEdition(edition) {
  document.title = `${edition.title} — O2 Brewing Company`;
  byId('edition').innerHTML = `<div class="identity"><span aria-hidden="true">✦</span> Экземпляр № ${edition.number} · ${edition.name} идентифицирован</div>
    ${dossier(edition)}
    <section class="letter secret"><p class="eyebrow">ФРАГМЕНТ КОМАНДНОЙ ФОРМУЛЫ</p><h2>${edition.ingredient}</h2>
    <details><summary>Открыть четырёхзначный код</summary><p class="lead">${edition.code}</p>
    <a class="button" href="${base}quest/?code=${encodeURIComponent(edition.code)}">Взять код в лабораторию</a></details></section>`;
}

function readCodes() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(saved) ? saved.filter((code) => collection.some((item) => item.code === code)) : []);
  } catch {
    return new Set();
  }
}

function renderQuest() {
  const codes = readCodes();
  let phase = 'collect';
  const input = byId('ingredient');
  const feedback = byId('feedback');
  const sharedCode = new URLSearchParams(location.search).get('code');
  if (collection.some((edition) => edition.code === sharedCode)) input.value = sharedCode;

  function update(focus = false) {
    byId('progress').value = codes.size;
    byId('count').textContent = `Собрано ${codes.size} из 4`;
    byId('current').innerHTML = collection.map((item) => {
      const confirmed = codes.has(item.code);
      return `<span class="token ${confirmed ? 'confirmed' : ''}"><span aria-hidden="true">${item.icon}</span>
        ${confirmed ? item.ingredient : '<span class="sr-only">Ингредиент закрыт</span>'}</span>`;
    }).join('');
    if (codes.size !== collection.length) return;
    byId('challenge').hidden = true;
    const finale = byId('finale');
    finale.hidden = false;
    if (phase === 'collect') phase = 'analysis';
    if (phase === 'analysis') {
      finale.innerHTML = `<section class="letter toast">
        <p class="eyebrow">ЭКЗЕМПЛЯР № 00/04 · CLASSIFIED</p>
        <h2 tabindex="-1" id="reveal">Обнаружен пятый ингредиент</h2>
        <p>Четыре ингредиента подтверждены. Анализ рецептуры показал, что в формуле есть ещё один компонент.</p>
        <button class="button" type="button" id="unseal">Вскрыть досье</button></section>`;
      byId('unseal').addEventListener('click', () => { phase = 'dossier'; update(true); });
    } else {
      finale.innerHTML = `<div class="identity" tabindex="-1" id="reveal">✦ Досье рассекречено · ${brewer.ingredient}</div>
        ${dossier(brewer)}
        <section class="letter toast">
          <button class="button" type="button" id="complete">Открыть полную формулу</button>
          <div id="team-toast" hidden>
            <p class="eyebrow">С НОВЫМ ГОДОМ, O₂!</p>
            <h2 tabindex="-1" id="toast-heading">Четыре бутылки. Пять характеров. Одна команда.</h2>
            <p class="lead">Лидерство + Мастерство + Вдохновение + Братство + Инициатива.</p>
            <p>Главный ингредиент нашей команды — люди.</p>
            <p>Спасибо вам за совместную работу, поддержку и юмор. Пусть в новом году будет больше времени на то, что любите, и больше поводов собраться вместе. За команду O₂!</p>
            <button class="tone" id="reset" type="button">Собрать формулу заново</button>
          </div>
        </section>`;
      byId('complete').addEventListener('click', () => {
        byId('team-toast').hidden = false;
        byId('complete').hidden = true;
        byId('toast-heading').focus();
      });
    }
    if (focus) byId('reveal').focus();
    byId('reset')?.addEventListener('click', () => {
      codes.clear();
      phase = 'collect';
      try { localStorage.removeItem(storageKey); } catch { /* Continue in this tab. */ }
      if (location.search && location.protocol !== 'file:') history.replaceState(null, '', location.pathname);
      finale.hidden = true;
      finale.replaceChildren();
      byId('challenge').hidden = false;
      input.value = '';
      feedback.textContent = '';
      update();
      input.focus();
    });
  }

  byId('quest-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const code = input.value.normalize('NFKC').trim().toLocaleUpperCase('ru');
    if (!/^\d{4}$/.test(code)) {
      feedback.textContent = 'Введите четыре цифры.';
      input.select();
      return;
    }
    if (!collection.some((edition) => edition.code === code)) {
      feedback.textContent = 'Такого кода нет в рецепте. Сверьте его с карточкой бутылки.';
      input.select();
      return;
    }
    if (codes.has(code)) {
      feedback.textContent = 'Этот фрагмент уже добавлен. Нужен код с другой бутылки.';
      input.select();
      return;
    }
    codes.add(code);
    let persisted = true;
    try { localStorage.setItem(storageKey, JSON.stringify([...codes])); } catch { persisted = false; }
    feedback.textContent = persisted ? 'Фрагмент принят.' : 'Фрагмент принят. Прогресс хранится только до закрытия страницы.';
    input.value = '';
    input.focus();
    update(true);
  });

  update();
}

if (page === 'home') renderHome();
if (page === 'quest') renderQuest();
const edition = collection.find((item) => item.id === page);
if (edition) renderEdition(edition);
if (page === 'ksenia') {
  const button = byId('final-version');
  const display = button.closest('.display');
  const variants = [
    { id: 'emerald', name: 'Изумруд и золото' },
    { id: 'burgundy', name: 'Бордо и медь' },
    { id: 'sapphire', name: 'Сапфир и серебро' }
  ];
  let revision = 1;
  display.dataset.bottleFinish = variants[0].id;
  button.addEventListener('click', () => {
    revision += 1;
    const variant = variants[(revision - 1) % variants.length];
    display.classList.add('is-revised');
    display.dataset.bottleFinish = variant.id;
    byId('revision-status').textContent = `Финальная версия, правка № ${revision}. ${variant.name}.`;
  });
}
