import '@fontsource-variable/noto-sans-kr';
import './styles.css';
import {
  ArrowDown, ArrowLeft, ArrowRight, BookOpen, Box, Camera, Check, ChevronRight, CircleAlert,
  CircleHelp, Crosshair, GraduationCap, Lightbulb, LockKeyhole, Mail, MousePointer2, Orbit,
  RotateCcw, ShieldCheck, SlidersHorizontal, Sparkles, Trophy, X,
} from 'lucide';
import { lessons, quiz } from './lessons.js';

const icons = {
  down: ArrowDown, left: ArrowLeft, arrow: ArrowRight, book: BookOpen, box: Box, camera: Camera,
  check: Check, chevron: ChevronRight, alert: CircleAlert, help: CircleHelp, target: Crosshair,
  cap: GraduationCap, bulb: Lightbulb, lock: LockKeyhole, mail: Mail, pointer: MousePointer2,
  orbit: Orbit, reset: RotateCcw, shield: ShieldCheck, sliders: SlidersHorizontal, sparkle: Sparkles,
  trophy: Trophy, close: X,
};

function icon(name, size = 20) {
  const paths = icons[name].map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([key, value]) => `${key}="${value}"`).join(' ')}></${tag}>`).join('');
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const storageKey = 'privacy-lab-progress-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey)) ?? {}; } catch { /* storage may be disabled */ }
const completed = new Set(lessons.filter((lesson) => Array.isArray(saved.completed) && saved.completed.includes(lesson.id)).map((lesson) => lesson.id));
let bestScore = Number.isInteger(saved.bestScore) && saved.bestScore >= 0 && saved.bestScore <= quiz.length ? saved.bestScore : null;

function saveProgress() {
  try { localStorage.setItem(storageKey, JSON.stringify({ completed: [...completed], bestScore })); } catch { /* progress remains available for this session */ }
}

const app = document.querySelector('#app');
app.innerHTML = `
  <a class="skip" href="#main">본문으로 건너뛰기</a>
  <header class="site-header">
    <div class="header-inner">
      <button type="button" class="brand" data-page="missions" aria-label="프라이버시 랩 3D 홈">
        <span class="brand-mark">${icon('shield', 23)}</span>
        <span>프라이버시 랩 <b>3D</b></span>
      </button>
      <nav aria-label="학습 메뉴">
        <button type="button" data-page="missions">${icon('box', 16)} 3D 미션</button>
        <button type="button" data-page="quiz">${icon('help', 16)} 확인 퀴즈</button>
        <button type="button" data-page="notes">${icon('book', 16)} 학습 노트</button>
      </nav>
      <div class="header-progress" id="header-progress"></div>
    </div>
  </header>
  <main class="layout" id="main" tabindex="-1"></main>
  <footer class="site-footer"><div class="layout footer-inner">
    <span>${icon('cap', 19)} 중학교 정보 · 5단원 디지털 윤리</span>
    <span>${icon('shield', 15)} 학습 기록은 이 브라우저에만 저장돼요.</span>
  </div></footer>
  <dialog id="mission-dialog" aria-labelledby="mission-title"></dialog>`;

const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
let page = 'missions';
let heroScene;
let missionScene;
let activeLesson;
let activeClue;
let solved;
let missionChoice;
let quizRun;

function artwork(id) { return `/scenes/${id}.webp`; }

function refreshProgress() {
  const count = completed.size;
  document.querySelector('#header-progress').innerHTML = `
    <span class="progress-title">${icon('target', 16)} 미션 진행률</span>
    <span class="progress-meter" aria-hidden="true"><span style="width:${count / lessons.length * 100}%"></span></span>
    <strong aria-label="${lessons.length}개 미션 중 ${count}개 완료">${count}<span> / ${lessons.length}</span></strong>`;
}

function missionCard(lesson, index) {
  const done = completed.has(lesson.id);
  return `<button type="button" class="mission-card tone-${lesson.tone}" data-mission="${lesson.id}" aria-label="미션 ${index + 1} ${lesson.title}${done ? ', 완료, 다시 열기' : ''}">
      <span class="card-art">
        <span class="mission-number">미션 ${String(index + 1).padStart(2, '0')}</span>
        ${done ? `<span class="card-done">${icon('check', 14)}</span>` : ''}
        <img src="${artwork(lesson.id)}" alt="" width="480" height="268" />
      </span>
      <span class="card-copy">
        <span class="card-title"><span class="topic-icon">${icon(lesson.icon, 18)}</span><strong>${lesson.title}</strong></span>
        <span class="card-summary">${lesson.summary}</span>
        <span class="card-link">${done ? '다시 탐험하기' : '탐험하기'} ${icon('arrow', 15)}</span>
      </span>
    </button>`;
}

function missionStartButton() {
  const next = lessons.find((lesson) => !completed.has(lesson.id));
  return next
    ? `<button type="button" class="button light" data-mission="${next.id}">${icon('box', 18)} ${completed.size ? '다음 미션 시작' : '미션 시작하기'} ${icon('arrow', 18)}</button>`
    : `<button type="button" class="button light" data-page="quiz">${icon('help', 18)} 확인 퀴즈 풀기 ${icon('arrow', 18)}</button>`;
}

function missionsPage() {
  main.innerHTML = `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <div class="unit-label">${icon('cap', 17)} 정보 5단원 <span></span> 디지털 윤리</div>
        <h1 id="hero-title" tabindex="-1">프라이버시 랩 <em>3D</em></h1>
        <p>3D 공간에서 단서를 찾아<br />내 개인정보를 지키는 방법을 배워요.</p>
        <div class="hero-actions">${missionStartButton()}</div>
      </div>
      <div class="hero-visual">
        <div class="orbit-decoration" aria-hidden="true"></div>
        <div class="scene-host hero-host" id="hero-scene"><img src="${artwork('hero')}" alt="" width="850" height="530" /></div>
        <button type="button" class="hero-hint" data-turn-hero hidden>${icon('orbit', 16)} 3D 회전하기</button>
      </div>
    </section>
    <section class="missions" id="missions" aria-labelledby="missions-title">
      <div class="section-head"><div><h2 id="missions-title">3D 탐험 미션</h2><p>일상 속 네 가지 상황을 살펴보고 안전한 행동을 골라 보세요.</p></div>
        <span class="count-label">${icon('check', 15)} <b>${completed.size}</b> / ${lessons.length} 완료</span>
      </div>
      <div class="mission-grid">${lessons.map(missionCard).join('')}</div>
    </section>
    <section class="quiz-callout" aria-label="확인 퀴즈로 이동">
      <span class="callout-icon">${icon('help', 23)}</span>
      <div><h2>배운 내용을 확인해 볼까요?</h2><p>새로운 상황에 배운 방법을 적용해 보세요.</p></div>
      <button type="button" class="button outline" data-page="quiz">확인 퀴즈 풀기 ${icon('arrow', 17)}</button>
    </section>`;
  const host = document.querySelector('#hero-scene');
  loadScene(host, 'hero', {}, (scene) => {
    heroScene = scene;
    document.querySelector('[data-turn-hero]').hidden = false;
  });
}

function loadScene(host, kind, options, assign, onError = () => {}) {
  import('./scene.js').then(({ mountScene }) => {
    if (host.isConnected) assign(mountScene(host, kind, options));
  }).catch(() => { if (host.isConnected) onError(); });
}

function changePage(next, moveFocus = true) {
  if (heroScene) {
    heroScene.dispose();
    heroScene = undefined;
  }
  page = next;
  document.querySelectorAll('nav button').forEach((button) => {
    if (button.dataset.page === next) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (next === 'missions') missionsPage();
  if (next === 'quiz') renderQuiz();
  if (next === 'notes') notesPage();
  if (moveFocus) {
    main.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function openMission(id) {
  const lesson = lessons.find((entry) => entry.id === id);
  if (!lesson) return;
  activeLesson = lesson;
  activeClue = null;
  solved = new Set();
  missionChoice = null;
  const number = lessons.indexOf(lesson) + 1;
  dialog.className = `mission-dialog tone-${lesson.tone}`;
  dialog.innerHTML = `<div class="dialog-shell">
    <header class="dialog-header"><span class="dialog-topic">${icon(lesson.icon, 22)}</span>
      <div><p>3D 미션 ${number} / ${lessons.length}</p><h2 id="mission-title">${lesson.title}</h2></div>
      <button type="button" class="icon-button close" aria-label="미션 닫기" data-close autofocus>${icon('close')}</button>
    </header>
    <div class="dialog-grid">
      <div class="dialog-visual">
        <div class="scene-area">
          <div class="scene-host" id="mission-scene"><img src="${artwork(id)}" alt="" width="480" height="268" /></div>
          ${lesson.clues.map((clue, index) => `<button type="button" class="hotspot" data-clue="${index}" aria-label="단서 ${index + 1}, ${clue.name}" title="${clue.name}" hidden>${index + 1}</button>`).join('')}
          <div class="scene-tools" hidden>
            <button type="button" class="icon-button" data-rotate="-1" aria-label="왼쪽으로 회전">${icon('left', 17)}</button>
            <button type="button" class="icon-button" data-reset-view aria-label="처음 시점으로 돌아가기">${icon('reset', 17)}</button>
            <button type="button" class="icon-button" data-rotate="1" aria-label="오른쪽으로 회전">${icon('arrow', 17)}</button>
          </div>
        </div>
        <p class="scene-instruction" id="scene-instruction">${icon('pointer', 16)} 번호 버튼이나 단서 목록을 골라 보세요.</p>
        <div class="clue-list" id="clue-list" aria-label="단서 목록"></div>
      </div>
      <div id="mission-task" class="task-panel"></div>
    </div>
  </div>`;
  dialog.showModal();
  renderMission();
  const host = dialog.querySelector('#mission-scene');
  const spots = [...dialog.querySelectorAll('.hotspot')];
  loadScene(host, id, {
    onFrame(project) {
      spots.forEach((spot, index) => {
        const { x, y } = project(lesson.clues[index].point);
        spot.style.left = `${Math.max(9, Math.min(91, x))}%`;
        spot.style.top = `${Math.max(11, Math.min(75, y))}%`;
      });
    },
  }, (scene) => {
    missionScene = scene;
    spots.forEach((spot) => { spot.hidden = false; });
    dialog.querySelector('.scene-tools').hidden = false;
    dialog.querySelector('#scene-instruction').innerHTML = `${icon('pointer', 16)} 드래그로 돌려 보고 번호를 눌러 단서를 찾으세요.`;
  }, () => {
    dialog.querySelector('#scene-instruction').textContent = '그림 아래 단서 목록을 골라 미션을 계속하세요.';
  });
}

function optionsMarkup(options, action, picked, correct, locked = false) {
  return `<div class="options" aria-label="선택지">${options.map((option, index) => {
    const selected = picked === index;
    const state = selected ? (index === correct ? ' right' : ' wrong') : '';
    return `<button type="button" data-${action}="${index}" class="option${state}" ${locked ? 'disabled' : ''}>
      <span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${option}</span>${selected ? icon(index === correct ? 'check' : 'alert', 19) : ''}
    </button>`;
  }).join('')}</div>`;
}

function renderMission(focus = false) {
  const lesson = activeLesson;
  const clue = activeClue === null ? null : lesson.clues[activeClue];
  dialog.querySelector('#clue-list').innerHTML = lesson.clues.map((item, index) => `
    <button type="button" class="clue-button${solved.has(index) ? ' solved' : ''}" data-clue="${index}" ${index === activeClue ? 'aria-current="true"' : ''}>
      <span>${solved.has(index) ? icon('check', 14) : index + 1}</span>${item.name}
    </button>`).join('');
  dialog.querySelectorAll('.hotspot').forEach((spot, index) => {
    spot.classList.toggle('active', index === activeClue);
    spot.classList.toggle('solved', solved.has(index));
    spot.innerHTML = solved.has(index) ? icon('check', 16) : index + 1;
    spot.setAttribute('aria-label', `단서 ${index + 1}, ${lesson.clues[index].name}${solved.has(index) ? ', 해결함' : ''}`);
  });
  const task = dialog.querySelector('#mission-task');
  const count = `<div class="task-status">단서 해결 <strong>${solved.size} / ${lesson.clues.length}</strong></div>`;
  if (!clue) {
    task.innerHTML = `${count}<div class="task-empty"><span class="task-emblem">${icon('pointer', 30)}</span>
      <h3 tabindex="-1">단서를 찾아 보세요</h3><p>${lesson.scene}</p><button type="button" class="button primary" data-clue="0">첫 번째 단서 보기 ${icon('arrow', 17)}</button></div>`;
  } else {
    const correct = solved.has(activeClue);
    const next = lesson.clues.findIndex((_, index) => !solved.has(index));
    const checked = correct || missionChoice !== null;
    task.innerHTML = `${count}<div class="scenario">${icon('bulb', 19)} <p>${clue.detail}</p></div>
      <h3 tabindex="-1">${clue.question}</h3>
      ${optionsMarkup(clue.options, 'mission-answer', correct ? clue.correct : missionChoice, clue.correct, correct)}
      ${checked ? `<div class="feedback ${correct ? 'good' : 'retry'}" role="status" tabindex="-1"><strong>${icon(correct ? 'check' : 'alert', 18)} ${correct ? '좋은 선택이에요!' : '한 번 더 생각해 볼까요?'}</strong><p>${correct ? clue.explanation : '개인정보를 드러내거나 요구하는 상황인지 보고 다른 선택지를 골라 보세요.'}</p></div>` : ''}
      ${correct ? next === -1
        ? `<button type="button" class="button primary task-next" data-complete>미션 완료 ${icon('check', 18)}</button>`
        : `<button type="button" class="button primary task-next" data-clue="${next}">남은 단서 보기 ${icon('arrow', 17)}</button>` : ''}`;
  }
  if (focus) task.querySelector(focus === 'feedback' ? '.feedback' : 'h3')?.focus();
}

function finishMission() {
  if (solved.size !== activeLesson.clues.length) return;
  completed.add(activeLesson.id);
  saveProgress();
  refreshProgress();
  const next = lessons.find((lesson) => !completed.has(lesson.id));
  missionScene?.dispose();
  missionScene = undefined;
  const title = dialog.querySelector('#mission-title');
  title.textContent = '미션 완료!';
  dialog.querySelector('.dialog-grid').outerHTML = `<div class="mission-result">
    <span class="result-icon">${icon('trophy', 38)}</span><h3 tabindex="-1">${activeLesson.title} 미션을 마쳤어요</h3>
    <p>${activeLesson.habit}</p><span class="count-label">${icon('check', 15)} ${completed.size} / ${lessons.length} 미션 완료</span>
    <div class="result-actions"><button type="button" class="button outline" data-close>미션 목록</button>
      ${next ? `<button type="button" class="button primary" data-next-mission="${next.id}">다음 미션 ${icon('arrow', 17)}</button>` : `<button type="button" class="button primary" data-go-quiz>확인 퀴즈 풀기 ${icon('arrow', 17)}</button>`}
    </div></div>`;
  dialog.querySelector('h3').focus();
}

function pageHeading(symbol, title, description) {
  return `<header class="inner-heading"><span class="inner-icon">${icon(symbol, 25)}</span><h1 tabindex="-1">${title}</h1><p>${description}</p></header>`;
}

function renderQuiz(focus = false) {
  main.innerHTML = pageHeading('help', '확인 퀴즈', '네 가지 상황에서 개인정보를 지키는 방법을 골라 보세요.');
  const section = document.createElement('section');
  section.className = 'inner-panel quiz-panel';
  main.append(section);
  if (!quizRun) {
    section.innerHTML = `<div class="quiz-intro"><span class="result-icon">${icon('target', 36)}</span><h2>개인정보 보호 실력 확인</h2>
      <p>4문제 · 선택 후 바로 해설을 볼 수 있어요.</p>${bestScore === null ? '' : `<p class="best">최고 기록 ${bestScore} / ${quiz.length}</p>`}
      <button type="button" class="button primary" data-start-quiz>퀴즈 시작하기 ${icon('arrow', 18)}</button></div>`;
  } else if (quizRun.index >= quiz.length) {
    section.innerHTML = `<div class="quiz-intro"><span class="result-icon">${icon('trophy', 36)}</span><h2 tabindex="-1">퀴즈를 마쳤어요!</h2>
      <div class="quiz-score" aria-label="${quiz.length}문제 중 ${quizRun.score}문제 정답">${quizRun.score}<span> / ${quiz.length}</span></div>
      <p>${quizRun.score === quiz.length ? '네 가지 상황 모두에서 안전한 선택을 했어요.' : '학습 노트에서 네 가지 보호 습관을 복습할 수 있어요.'}</p>
      <div class="result-actions"><button type="button" class="button outline" data-page="notes">학습 노트</button>
      <button type="button" class="button primary" data-start-quiz>다시 풀기 ${icon('reset', 17)}</button></div></div>`;
  } else {
    const entry = quiz[quizRun.index];
    const picked = quizRun.choice;
    const answered = picked !== null;
    const correct = picked === entry.correct;
    section.innerHTML = `<div class="quiz-steps" aria-label="${quiz.length}문제 중 ${quizRun.index + 1}번째 문제">${quiz.map((_, index) => `<span class="${index <= quizRun.index ? 'filled' : ''}"></span>`).join('')}</div>
      <div class="task-status">문제 <strong>${quizRun.index + 1} / ${quiz.length}</strong></div>
      <h2 tabindex="-1">${entry.question}</h2>${optionsMarkup(entry.options, 'quiz-answer', picked, entry.correct, answered)}
      ${answered ? `<div class="feedback ${correct ? 'good' : 'retry'}" role="status" tabindex="-1"><strong>${icon(correct ? 'check' : 'alert', 18)} ${correct ? '정답이에요!' : `정답은 ${String.fromCharCode(65 + entry.correct)}예요.`}</strong><p>${entry.explanation}</p></div>
      <button type="button" class="button primary task-next" data-advance-quiz>${quizRun.index + 1 === quiz.length ? '결과 보기' : '다음 문제'} ${icon('arrow', 17)}</button>` : ''}`;
  }
  if (focus) section.querySelector(focus === 'feedback' ? '.feedback' : 'h2')?.focus({ preventScroll: true });
}

function notesPage() {
  main.innerHTML = pageHeading('book', '학습 노트', '네 가지 미션에서 배운 내용을 생활 속에서 실천해 보세요.');
  main.innerHTML += `<section class="inner-panel definition"><span class="task-emblem">${icon('shield', 27)}</span><div><h2>개인정보란?</h2>
      <p>이름, 얼굴, 연락처처럼 어떤 사람인지 알아볼 수 있는 정보예요. 학교 이름이나 사진 속 위치처럼 다른 정보와 합쳐 사람을 알아볼 수 있는 단서도 살펴봐야 해요.</p></div></section>
    <section class="note-grid" aria-label="개인정보 보호 습관">${lessons.map((lesson, index) => `<article class="inner-panel note-card tone-${lesson.tone}">
      <span class="dialog-topic">${icon(lesson.icon, 22)}</span><h2>${lesson.title}</h2><p>${lesson.habit}</p>
      <button type="button" class="text-button" data-mission="${lesson.id}">미션 ${index + 1} 다시 보기 ${icon('arrow', 16)}</button></article>`).join('')}</section>
    <section class="inner-panel reflection"><span class="task-emblem">${icon('bulb', 25)}</span><div><h2>교실에서 이야기해 봐요</h2><p>친구가 내 사진을 동의 없이 올렸다면 어떻게 말하면 좋을까요? 사진을 올린 친구는 어떤 행동을 해야 할까요?</p></div></section>`;
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { dataset } = button;
  if (dataset.page) changePage(dataset.page);
  else if (dataset.mission) openMission(dataset.mission);
  else if ('turnHero' in dataset) heroScene?.rotate(-1);
  else if ('close' in dataset) dialog.close();
  else if ('clue' in dataset) {
    activeClue = Number(dataset.clue);
    missionChoice = null;
    renderMission(true);
  } else if ('missionAnswer' in dataset) {
    missionChoice = Number(dataset.missionAnswer);
    if (missionChoice === activeLesson.clues[activeClue].correct) solved.add(activeClue);
    renderMission('feedback');
  } else if ('rotate' in dataset) missionScene?.rotate(Number(dataset.rotate));
  else if ('resetView' in dataset) missionScene?.reset();
  else if ('complete' in dataset) finishMission();
  else if ('nextMission' in dataset) {
    dialog.close(dataset.nextMission);
  } else if ('goQuiz' in dataset) {
    dialog.close('quiz');
  } else if ('startQuiz' in dataset) {
    quizRun = { index: 0, choice: null, score: 0 };
    renderQuiz(true);
  } else if ('quizAnswer' in dataset && quizRun.choice === null) {
    quizRun.choice = Number(dataset.quizAnswer);
    if (quizRun.choice === quiz[quizRun.index].correct) quizRun.score += 1;
    renderQuiz('feedback');
  } else if ('advanceQuiz' in dataset) {
    quizRun.index += 1;
    quizRun.choice = null;
    if (quizRun.index === quiz.length) {
      bestScore = Math.max(bestScore ?? 0, quizRun.score);
      saveProgress();
    }
    renderQuiz(true);
  }
});

dialog.addEventListener('close', () => {
  missionScene?.dispose();
  missionScene = undefined;
  const previous = activeLesson.id;
  const destination = dialog.returnValue;
  dialog.returnValue = '';
  dialog.replaceChildren();
  if (destination === 'quiz') changePage('quiz');
  else {
    if (page === 'missions') {
      const grid = main.querySelector('.mission-grid');
      const number = lessons.findIndex((lesson) => lesson.id === previous);
      grid.querySelector(`[data-mission="${previous}"]`).outerHTML = missionCard(lessons[number], number);
      main.querySelector('.count-label').innerHTML = `${icon('check', 15)} <b>${completed.size}</b> / ${lessons.length} 완료`;
      main.querySelector('.hero-actions').innerHTML = missionStartButton();
    }
    if (destination) openMission(destination);
    else main.querySelector(`.mission-card[data-mission="${previous}"]`)?.focus({ preventScroll: true });
  }
});

refreshProgress();
changePage('missions', false);
