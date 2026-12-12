/**
 * Locked Video Controller for History Roblox "In This Town" Player (30 Tickets, Fullscreen, Suspense Beats).
 */
(function () {
  const DATA = window.HISTORY_DATA || [];
  if (!DATA.length) {
    console.error('HISTORY_DATA is empty or missing.');
    return;
  }

  const STORAGE_KEY = 'history_roblox_done_v1';

  const els = {
    ticketList: document.getElementById('ticketList'),
    questionList: document.getElementById('questionList'),
    activeTicketLabel: document.getElementById('activeTicketLabel'),
    markDoneBtn: document.getElementById('markDoneBtn'),
    playTicketBtn: document.getElementById('playTicketBtn'),
    doneCounter: document.getElementById('doneCounter'),
    searchInput: document.getElementById('searchInput'),
    filterTabs: document.querySelectorAll('.filter-tab'),

    stageCard: document.getElementById('stageCard'),
    threeContainer: document.getElementById('threeContainer'),
    flashOverlay: document.getElementById('flashOverlay'),
    speechLayer: document.getElementById('speechLayer'),
    memoryBoard: document.getElementById('memoryBoard'),
    fsMemoryBoard: document.getElementById('fsMemoryBoard'),
    titleSlate: document.getElementById('titleSlate'),
    tsKicker: document.getElementById('tsKicker'),
    tsTitle: document.getElementById('tsTitle'),
    tsEssence: document.getElementById('tsEssence'),
    recallCountdown: document.getElementById('recallCountdown'),
    hudTicketPill: document.getElementById('hudTicketPill'),
    hudEraPill: document.getElementById('hudEraPill'),
    popBadge: document.getElementById('popBadge'),
    factBanner: document.getElementById('factBanner'),
    karaokeBox: document.getElementById('karaokeBox'),
    startOverlay: document.getElementById('startOverlay'),
    overlayQuestionTitle: document.getElementById('overlayQuestionTitle'),
    overlayDurationSub: document.getElementById('overlayDurationSub'),

    prevSceneBtn: document.getElementById('prevSceneBtn'),
    rewind5Btn: document.getElementById('rewind5Btn'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    nextSceneBtn: document.getElementById('nextSceneBtn'),
    jumpRecallBtn: document.getElementById('jumpRecallBtn'),
    scenePills: document.getElementById('scenePills'),
    progressWrap: document.getElementById('progressWrap'),
    progressFill: document.getElementById('progressFill'),
    timeReadout: document.getElementById('timeReadout'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    fsCornerBtn: document.getElementById('fsCornerBtn'),

    fsPrevBtn: document.getElementById('fsPrevBtn'),
    fsPlayBtn: document.getElementById('fsPlayBtn'),
    fsNextBtn: document.getElementById('fsNextBtn'),
    fsExitBtn: document.getElementById('fsExitBtn'),
    fsTimeReadout: document.getElementById('fsTimeReadout'),
    fsProgressWrap: document.querySelector('.fs-progress-wrap'),
    fsProgressFill: document.getElementById('fsProgressFill'),

    speedSelect: document.getElementById('speedSelect'),
    toggleMusicBtn: document.getElementById('toggleMusicBtn'),
    toggleSfxBtn: document.getElementById('toggleSfxBtn'),
    toggleAutoBtn: document.getElementById('toggleAutoBtn'),
    toggleQuizBtn: document.getElementById('toggleQuizBtn'),
    voiceTestBtn: document.getElementById('voiceTestBtn'),
    voicePanel: document.getElementById('voicePanel'),
    closeVoicePanel: document.getElementById('closeVoicePanel'),

    studyPanel: document.getElementById('studyPanel'),
    studyProgTag: document.getElementById('studyProgTag'),
    studyTitle: document.getElementById('studyTitle'),
    studyMnemonic: document.getElementById('studyMnemonic'),
    studyEssence: document.getElementById('studyEssence'),
    studyFacts: document.getElementById('studyFacts'),
    studyResult: document.getElementById('studyResult'),
    revealBtn: document.getElementById('revealBtn'),

    quizPrompt: document.getElementById('quizPrompt'),
    quizOptions: document.getElementById('quizOptions'),
    quizStreak: document.getElementById('quizStreak'),
    quizFeedback: document.getElementById('quizFeedback'),
    nextQuizBtn: document.getElementById('nextQuizBtn'),
  };

  let state = {
    ticketIdx: 0,
    questionIdx: 0,
    sceneIdx: 0,
    isPlaying: false,
    autoNext: true,
    sfxEnabled: true,
    musicEnabled: true,
    quizMode: false,
    speed: 1.0,
    filter: 'all',
    search: '',
    doneSet: loadDoneSet(),
    quizIdx: 0,
    quizStreak: 0,
  };

  let audio = new Audio();
  let sampleAudio = new Audio();
  let preloadAudio = new Audio();
  preloadAudio.preload = 'auto';

  let wordSpans = [];
  let lastWordIdx = -1;
  let activeCues = [];
  let transitioning = false;
  let inSuspensePause = false;
  let suspenseTimer = null;
  let countdownInterval = null;
  let fsHideTimer = null;
  let lastSpeechSig = '';

  function fmtTime(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  function loadDoneSet() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  function saveDoneSet() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.doneSet]));
    } catch {}
  }

  function currentTicket() {
    return DATA[state.ticketIdx];
  }

  function currentQuestion() {
    return currentTicket().questions[state.questionIdx];
  }

  function currentScene() {
    return currentQuestion().scenes[state.sceneIdx];
  }

  function sceneEffectiveDuration(sc) {
    let extra = 0;
    if (sc.cues) {
      sc.cues.forEach((c) => {
        if (c.kind === 'pause') extra += c.dur || 1.3;
      });
    }
    return (sc.cutAt || 10) + extra;
  }

  function questionElapsedBeforeScene(q, sIdx) {
    let acc = 0;
    for (let i = 0; i < sIdx; i++) {
      acc += sceneEffectiveDuration(q.scenes[i]);
    }
    return acc;
  }

  function questionTotalDuration(q) {
    return q.scenes.reduce((sum, s) => sum + sceneEffectiveDuration(s), 0);
  }

  function ticketMatchesFilter(t) {
    if (state.filter === 'priority' && t.id < 13) return false;
    if (state.filter === 'early' && t.id > 12) return false;
    if (state.search.trim()) {
      const needle = state.search.trim().toLowerCase();
      const hay = [
        t.title,
        t.subtitle,
        String(t.id),
        ...t.questions.map((q) => `${q.progNum} ${q.title}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  }

  function renderTickets() {
    els.doneCounter.textContent = `Выучено: ${state.doneSet.size} / ${DATA.length}`;
    els.ticketList.innerHTML = '';
    DATA.forEach((t, idx) => {
      if (!ticketMatchesFilter(t)) return;
      const btn = document.createElement('button');
      btn.className = 'ticket-item' + (idx === state.ticketIdx ? ' active' : '');
      const isDone = state.doneSet.has(t.id);
      const totalSec = t.questions.reduce((s, q) => s + questionTotalDuration(q), 0);
      const priorityBadge = t.id >= 13 ? '✅ ' : '';
      btn.innerHTML = `
        <div class="ticket-row">
          <span>${priorityBadge}${t.title}</span>
          <span class="ticket-done-dot">${isDone ? '🏆' : '⏱ ' + fmtTime(totalSec)}</span>
        </div>
        <div class="ticket-sub">${t.subtitle}</div>
      `;
      btn.addEventListener('click', () => {
        selectLocation(idx, 0, 0, true);
      });
      els.ticketList.appendChild(btn);
    });
  }

  function renderQuestions() {
    const t = currentTicket();
    els.activeTicketLabel.textContent = t.title;
    const isDone = state.doneSet.has(t.id);
    els.markDoneBtn.textContent = isDone ? '🏆 Выучен' : '☆ Отметить выученным';
    els.markDoneBtn.classList.toggle('done', isDone);

    els.questionList.innerHTML = '';
    t.questions.forEach((q, idx) => {
      const btn = document.createElement('button');
      btn.className = 'question-btn' + (idx === state.questionIdx ? ' active' : '');
      const dur = fmtTime(questionTotalDuration(q));
      btn.innerHTML = `
        <div class="q-meta">Вопрос ${q.num} • №${q.progNum} • ⏱ ${dur}</div>
        <div class="q-title">${q.title}</div>
      `;
      btn.addEventListener('click', () => {
        selectLocation(state.ticketIdx, idx, 0, true);
      });
      els.questionList.appendChild(btn);
    });
  }

  function renderStudyPanel() {
    const q = currentQuestion();
    els.studyProgTag.textContent = `Программа № ${q.progNum} • ${q.era}`;
    els.studyTitle.textContent = q.title;
    if (els.studyMnemonic) {
      els.studyMnemonic.textContent = q.study.mnemonic || q.study.essence;
    }
    els.studyEssence.textContent = q.study.essence;
    els.studyResult.textContent = q.study.result;

    els.studyFacts.innerHTML = '';
    q.study.facts.forEach((f) => {
      const li = document.createElement('li');
      li.textContent = f;
      els.studyFacts.appendChild(li);
    });

    els.studyPanel.classList.toggle('quiz-hidden', state.quizMode);
    state.quizIdx = 0;
    renderMiniQuiz();
  }

  function renderMiniQuiz() {
    if (!els.quizPrompt || !els.quizOptions) return;
    const q = currentQuestion();
    const list = q.quiz || [];
    if (!list.length) {
      els.quizPrompt.textContent = 'Мини-тест готовится...';
      els.quizOptions.innerHTML = '';
      return;
    }
    const item = list[state.quizIdx % list.length];
    els.quizStreak.textContent = `🔥 Серия: ${state.quizStreak}`;
    els.quizPrompt.textContent = `(${ (state.quizIdx % list.length) + 1 }/${list.length}) ${item.prompt}`;
    els.quizFeedback.textContent = '';
    els.quizOptions.innerHTML = '';

    item.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.textContent = optText;
      btn.addEventListener('click', () => {
        const allBtns = els.quizOptions.querySelectorAll('.quiz-opt');
        allBtns.forEach((b) => { b.disabled = true; });
        if (idx === item.correctIdx) {
          btn.classList.add('correct');
          state.quizStreak += 1;
          els.quizFeedback.textContent = '✅ Точно! +1 к серии';
          els.quizFeedback.style.color = '#4ade80';
          if (state.sfxEnabled) MemeSFX.play('fanfare');
        } else {
          btn.classList.add('wrong');
          if (allBtns[item.correctIdx]) allBtns[item.correctIdx].classList.add('correct');
          state.quizStreak = 0;
          els.quizFeedback.textContent = '❌ Запомни выделенный ответ!';
          els.quizFeedback.style.color = '#f87171';
          if (state.sfxEnabled) MemeSFX.play('oof');
        }
        els.quizStreak.textContent = `🔥 Серия: ${state.quizStreak}`;
      });
      els.quizOptions.appendChild(btn);
    });
  }

  function renderScenePills() {
    const q = currentQuestion();
    els.scenePills.innerHTML = '';
    q.scenes.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.className = 'scene-pill' + (idx === state.sceneIdx ? ' active' : '');
      if (sc.kind === 'intro') {
        btn.textContent = '🎯 Вопрос';
      } else if (sc.kind === 'recap') {
        btn.textContent = '⚡ Проверка';
      } else {
        btn.textContent = `${idx}. ${sc.badge}`;
      }
      btn.addEventListener('click', () => {
        selectLocation(state.ticketIdx, state.questionIdx, idx, true);
      });
      els.scenePills.appendChild(btn);
    });
  }

  function renderMemoryBoard(modeState = 'normal') {
    if (!els.memoryBoard) return;
    const q = currentQuestion();
    const sc = currentScene();
    if (!sc || sc.kind === 'intro') {
      els.memoryBoard.innerHTML = '';
      if (els.fsMemoryBoard) els.fsMemoryBoard.innerHTML = '';
      return;
    }

    let chips = [];
    if (sc.kind === 'recap') {
      chips = q.allMemoryChips && q.allMemoryChips.length ? q.allMemoryChips : (sc.memoryChips || []);
    } else {
      for (let i = 0; i <= state.sceneIdx; i++) {
        const s = q.scenes[i];
        if (s && s.memoryChips) {
          s.memoryChips.forEach((c) => {
            if (!chips.includes(c)) chips.push(c);
          });
        }
      }
    }

    els.memoryBoard.innerHTML = '';
    if (els.fsMemoryBoard) els.fsMemoryBoard.innerHTML = '';
    chips.slice(0, 4).forEach((chipText) => {
      const div = document.createElement('div');
      if (modeState === 'locked') {
        div.className = 'memory-chip locked';
        div.textContent = '🔒 [ Вспомни сам! ]';
      } else if (modeState === 'unlocked') {
        div.className = 'memory-chip unlocked';
        div.textContent = '✅ ' + chipText;
      } else {
        div.className = 'memory-chip';
        div.textContent = chipText;
      }
      els.memoryBoard.appendChild(div);
      if (els.fsMemoryBoard) els.fsMemoryBoard.appendChild(div.cloneNode(true));
    });
  }

  function renderTitleSlate(sc) {
    if (!els.titleSlate) return;
    if (sc && sc.kind === 'intro' && sc.titleCard) {
      els.tsKicker.textContent = `${sc.titleCard.ticket} • ВОПРОС №${sc.titleCard.progNum}`;
      els.tsTitle.textContent = sc.titleCard.title;
      els.tsEssence.textContent = `🎯 Суть: ${sc.titleCard.essence}`;
      els.titleSlate.classList.remove('hidden');
    } else {
      els.titleSlate.classList.add('hidden');
    }
  }

  function renderKaraokeWords(scene) {
    els.karaokeBox.innerHTML = '';
    wordSpans = [];
    lastWordIdx = -1;

    const words = scene.words || [];
    if (!words.length) {
      els.karaokeBox.textContent = scene.voice;
      return;
    }

    words.forEach((wObj, i) => {
      const span = document.createElement('span');
      span.className = 'karaoke-word';
      if (/\d{2,4}/.test(wObj.w)) {
        span.classList.add('num-highlight');
      }
      if (i >= 11) {
        span.style.display = 'none';
      }
      span.textContent = wObj.w + (i < words.length - 1 ? ' ' : '');
      els.karaokeBox.appendChild(span);
      wordSpans.push(span);
    });
  }

  function triggerBadgeSlam(text) {
    if (!text) return;
    els.popBadge.textContent = text;
    els.popBadge.classList.remove('slam');
    void els.popBadge.offsetWidth;
    els.popBadge.classList.add('slam');
  }

  function preloadNextScene() {
    const q = currentQuestion();
    let nextSrc = null;
    if (state.sceneIdx + 1 < q.scenes.length) {
      nextSrc = q.scenes[state.sceneIdx + 1].audio;
    } else if (state.questionIdx + 1 < currentTicket().questions.length) {
      nextSrc = currentTicket().questions[state.questionIdx + 1].scenes[0].audio;
    }
    if (nextSrc) {
      preloadAudio.src = nextSrc;
    }
  }

  function updateReadout(localSec) {
    const q = currentQuestion();
    const total = questionTotalDuration(q);
    const elapsed = questionElapsedBeforeScene(q, state.sceneIdx) + localSec;
    const label = `${fmtTime(elapsed)} / ${fmtTime(total)}`;
    const pct = total > 0 ? Math.min(100, (elapsed / total) * 100) : 0;

    els.timeReadout.textContent = label;
    els.fsTimeReadout.textContent = label;
    els.progressFill.style.width = `${pct.toFixed(1)}%`;
    els.fsProgressFill.style.width = `${pct.toFixed(1)}%`;
  }

  function clearSuspensePause() {
    inSuspensePause = false;
    if (suspenseTimer) {
      clearTimeout(suspenseTimer);
      suspenseTimer = null;
    }
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    if (els.stageCard) els.stageCard.classList.remove('cinema-pause');
    if (els.recallCountdown) els.recallCountdown.classList.add('hidden');
  }

  function loadCurrentScene(autoplay) {
    clearSuspensePause();
    transitioning = false;
    const t = currentTicket();
    const q = currentQuestion();
    const sc = currentScene();

    activeCues = (sc.cues || []).map((c) => Object.assign({}, c, { fired: false }));

    els.hudTicketPill.textContent = `${t.title} • Вопрос ${q.num} (№${q.progNum})`;
    els.hudEraPill.textContent = q.era;
    els.factBanner.textContent = sc.caption;
    els.overlayQuestionTitle.textContent = `${t.title} — ${q.title}`;
    els.overlayDurationSub.textContent = `Длительность ~${fmtTime(questionTotalDuration(q))} • Вопрос + История + Проверка памяти`;
    triggerBadgeSlam(sc.badge);
    renderTitleSlate(sc);
    renderMemoryBoard('normal');
    renderKaraokeWords(sc);
    renderScenePills();
    updateReadout(0);
    lastSpeechSig = '';
    if (els.speechLayer) els.speechLayer.innerHTML = '';

    RobloxStage.loadScene(sc);
    MemeSFX.setMood(sc.biome || 'steppe');
    MemeSFX.setTension(sc.kind === 'recap' ? 0.55 : sc.kind === 'intro' ? 0.25 : 0.18);
    if (els.threeContainer) {
      els.threeContainer.classList.add('cut-fade');
      setTimeout(() => els.threeContainer.classList.remove('cut-fade'), 220);
    }
    preloadNextScene();

    audio.pause();
    audio.src = sc.audio || '';
    audio.playbackRate = state.speed;
    audio.currentTime = 0;

    if (autoplay) {
      startPlayback();
    } else {
      updatePlayButtons(false);
      els.startOverlay.classList.remove('hidden');
    }
  }

  function playSceneImpact(sc) {
    if (state.sfxEnabled && sc.sfx) {
      MemeSFX.play(sc.sfx);
    }
    if (sc.sfx === 'boom' || sc.sfx === 'oof' || sc.action === 'boom') {
      RobloxStage.triggerShake(0.42);
      RobloxStage.triggerFlash(sc.sfx === 'oof' ? '#ef4444' : '#ffffff', 0.32);
    } else if (sc.sfx === 'bonk' || sc.sfx === 'clash') {
      RobloxStage.triggerShake(0.28);
    }
  }

  function startPlayback() {
    sampleAudio.pause();
    MemeSFX.unlock();
    const sc = currentScene();
    state.isPlaying = true;
    els.startOverlay.classList.add('hidden');
    updatePlayButtons(true);

    if (audio.currentTime < 0.08 && !inSuspensePause) {
      playSceneImpact(sc);
    }

    if (inSuspensePause) return;

    audio.playbackRate = state.speed;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        console.warn('Audio play interrupted:', err);
        state.isPlaying = false;
        updatePlayButtons(false);
        els.startOverlay.classList.remove('hidden');
      });
    }
  }

  function pausePlayback() {
    clearSuspensePause();
    state.isPlaying = false;
    audio.pause();
    updatePlayButtons(false);
  }

  function togglePlayPause() {
    if (state.isPlaying) {
      pausePlayback();
    } else {
      startPlayback();
    }
  }

  function updatePlayButtons(playing) {
    const label = playing ? '⏸ Пауза' : '▶ Играть';
    els.playPauseBtn.textContent = label;
    els.fsPlayBtn.textContent = label;
  }

  function selectLocation(tIdx, qIdx, sIdx, autoplay) {
    state.ticketIdx = tIdx;
    state.questionIdx = qIdx;
    state.sceneIdx = sIdx;
    renderTickets();
    renderQuestions();
    renderStudyPanel();
    loadCurrentScene(autoplay);
  }

  function advanceScene() {
    if (transitioning) return;
    clearSuspensePause();
    transitioning = true;

    const t = currentTicket();
    const q = currentQuestion();

    if (state.sceneIdx + 1 < q.scenes.length) {
      state.sceneIdx += 1;
      loadCurrentScene(true);
      return;
    }

    if (!state.autoNext) {
      state.sceneIdx = 0;
      loadCurrentScene(false);
      return;
    }

    if (state.questionIdx + 1 < t.questions.length) {
      selectLocation(state.ticketIdx, state.questionIdx + 1, 0, true);
    } else if (state.ticketIdx + 1 < DATA.length) {
      selectLocation(state.ticketIdx + 1, 0, 0, true);
    } else {
      selectLocation(0, 0, 0, false);
    }
  }

  function prevScene() {
    if (state.sceneIdx > 0) {
      state.sceneIdx -= 1;
      loadCurrentScene(state.isPlaying);
    } else if (state.questionIdx > 0) {
      const prevQ = currentTicket().questions[state.questionIdx - 1];
      selectLocation(state.ticketIdx, state.questionIdx - 1, prevQ.scenes.length - 1, state.isPlaying);
    }
  }

  function fireCue(cue) {
    if (cue.kind === 'pause') {
      inSuspensePause = true;
      audio.pause();
      const durMs = Math.round((cue.dur || 1.35) * 1000 / state.speed);
      MemeSFX.setTension(0.98);
      if (state.sfxEnabled) {
        MemeSFX.suspenseRiser((cue.dur || 1.35) / state.speed);
      }
      if (els.stageCard) els.stageCard.classList.add('cinema-pause');
      if (cue.beat) {
        RobloxStage.applyBeat(cue.beat);
        if (cue.beat.recallMask) {
          renderMemoryBoard('locked');
          let secLeft = Math.max(2, Math.round((cue.dur || 2.4) / state.speed));
          if (els.recallCountdown) {
            els.recallCountdown.textContent = `⚡ НАЗОВИ ВСЛУХ: ${secLeft}...`;
            els.recallCountdown.classList.remove('hidden');
          }
          if (state.sfxEnabled) MemeSFX.play('tick');
          countdownInterval = setInterval(() => {
            secLeft -= 1;
            if (secLeft >= 1) {
              if (els.recallCountdown) els.recallCountdown.textContent = `⚡ НАЗОВИ ВСЛУХ: ${secLeft}...`;
              if (state.sfxEnabled) MemeSFX.play('tick');
            }
          }, Math.round(durMs / Math.max(2, Math.round((cue.dur || 2.4) / state.speed))));
        }
      }
      if (cue.caption) {
        els.factBanner.textContent = cue.caption;
      }
      suspenseTimer = setTimeout(() => {
        clearSuspensePause();
        if (!state.isPlaying) return;
        if (cue.afterBeat) {
          RobloxStage.applyBeat(cue.afterBeat);
          if (cue.afterBeat.recallMask === false) {
            renderMemoryBoard('unlocked');
            RobloxStage.spawnParticles(28, 0x4ade80, { x: 0, y: 2.2, z: 0 }, 'confetti');
            if (state.sfxEnabled) MemeSFX.play('fanfare');
          }
        }
        if (cue.afterSfx && state.sfxEnabled) {
          MemeSFX.play(cue.afterSfx);
          if (cue.afterSfx === 'boom') {
            RobloxStage.triggerShake(0.45);
            RobloxStage.triggerFlash('#ffffff', 0.3);
          }
        }
        if (cue.afterBadge) {
          triggerBadgeSlam(cue.afterBadge);
        }
        audio.play().catch(() => {});
      }, durMs);
    } else {
      // Boom / map cut / expression shift without stopping audio
      if (state.sfxEnabled) {
        MemeSFX.play(cue.sfx || 'boom');
      }
      if ((cue.sfx || 'boom') === 'boom' || cue.sfx === 'oof') {
        RobloxStage.triggerShake(0.45);
        RobloxStage.triggerFlash(cue.sfx === 'oof' ? '#ef4444' : '#ffffff', 0.3);
      }
      if (cue.badge) triggerBadgeSlam(cue.badge);
      if (cue.caption) els.factBanner.textContent = cue.caption;
      if (cue.beat) RobloxStage.applyBeat(cue.beat);
    }
  }

  function updateSpeechBubbles() {
    if (!els.speechLayer) return;
    const sc = currentScene();
    if (!sc || sc.kind === 'intro') {
      if (lastSpeechSig !== '') {
        els.speechLayer.innerHTML = '';
        lastSpeechSig = '';
      }
      return;
    }
    const items = RobloxStage.getActorScreenCoords();
    const sig = items.map((i) => `${i.name}:${i.speech}`).join('|');
    if (sig !== lastSpeechSig) {
      els.speechLayer.innerHTML = '';
      items.forEach((it) => {
        const div = document.createElement('div');
        div.className = 'speech-bubble';
        div.textContent = it.speech;
        els.speechLayer.appendChild(div);
      });
      lastSpeechSig = sig;
    }
    const nodes = els.speechLayer.children;
    for (let i = 0; i < items.length && i < nodes.length; i++) {
      nodes[i].style.left = items[i].xPct.toFixed(1) + '%';
      nodes[i].style.top = items[i].yPct.toFixed(1) + '%';
    }
  }

  function syncLoop() {
    requestAnimationFrame(syncLoop);
    updateSpeechBubbles();
    if (!state.isPlaying || transitioning || inSuspensePause) return;

    const sc = currentScene();
    const now = audio.currentTime || 0;
    const words = sc.words || [];

    // Check mid-scene suspense/boom cues
    for (let i = 0; i < activeCues.length; i++) {
      const cue = activeCues[i];
      if (!cue.fired && now >= cue.atTime) {
        cue.fired = true;
        fireCue(cue);
        if (inSuspensePause) return;
      }
    }

    if (words.length && wordSpans.length === words.length) {
      let activeIdx = -1;
      for (let i = 0; i < words.length; i++) {
        if (now >= words[i].t) {
          activeIdx = i;
        } else {
          break;
        }
      }

      if (activeIdx !== lastWordIdx) {
        const chunkSize = 11;
        const pageStart = activeIdx >= 0 ? Math.floor(activeIdx / chunkSize) * chunkSize : 0;
        const pageEnd = pageStart + chunkSize;
        for (let i = 0; i < wordSpans.length; i++) {
          const inWindow = i >= pageStart && i < pageEnd;
          wordSpans[i].style.display = inWindow ? 'inline' : 'none';
          wordSpans[i].classList.toggle('spoken', i < activeIdx);
          wordSpans[i].classList.toggle('active', i === activeIdx);
        }
        if (activeIdx >= 0 && /\d{3,4}/.test(words[activeIdx].w)) {
          RobloxStage.triggerShake(0.16);
          const yr = words[activeIdx].w.replace(/[^\d]/g, '');
          if (yr) RobloxStage.spawnWorldPop(yr + ' г.', '#38bdf8');
          if (state.sfxEnabled) MemeSFX.play('pop');
        }
        lastWordIdx = activeIdx;
      }
    }

    updateReadout(now);

    // Progressive music tension ramp through the scene
    if (sc.cutAt) {
      const baseT = sc.kind === 'recap' ? 0.55 : sc.kind === 'intro' ? 0.22 : 0.18;
      const tension = Math.min(0.96, baseT + (now / Math.max(4, sc.cutAt)) * 0.72);
      MemeSFX.setTension(tension);
    }

    if (sc.cutAt && now >= sc.cutAt) {
      advanceScene();
    }
  }

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || els.stageCard.classList.contains('pseudo-fs'));
  }

  function enterPseudoFs() {
    els.stageCard.classList.add('pseudo-fs');
    document.body.classList.add('pseudo-fs-lock');
    showFsHudTemporarily();
    setTimeout(() => RobloxStage.resize(), 60);
  }

  function exitPseudoFs() {
    els.stageCard.classList.remove('pseudo-fs', 'fs-hud-visible');
    document.body.classList.remove('pseudo-fs-lock');
    setTimeout(() => RobloxStage.resize(), 60);
  }

  let fsFallbackTimer = null;

  function toggleFullscreen() {
    if (fsFallbackTimer) {
      clearTimeout(fsFallbackTimer);
      fsFallbackTimer = null;
    }
    if (!isFullscreenActive()) {
      if (document.fullscreenEnabled && els.stageCard.requestFullscreen) {
        try {
          const req = els.stageCard.requestFullscreen();
          fsFallbackTimer = setTimeout(() => {
            fsFallbackTimer = null;
            if (!document.fullscreenElement && !els.stageCard.classList.contains('pseudo-fs')) {
              enterPseudoFs();
            }
          }, 160);
          if (req && typeof req.then === 'function') {
            req.then(() => {
              if (document.fullscreenElement) {
                if (fsFallbackTimer) { clearTimeout(fsFallbackTimer); fsFallbackTimer = null; }
                showFsHudTemporarily();
              }
            }).catch(() => {
              if (fsFallbackTimer) { clearTimeout(fsFallbackTimer); fsFallbackTimer = null; }
              enterPseudoFs();
            });
          }
        } catch (_) {
          enterPseudoFs();
        }
      } else {
        enterPseudoFs();
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      exitPseudoFs();
    }
  }

  function showFsHudTemporarily() {
    if (!isFullscreenActive()) return;
    els.stageCard.classList.add('fs-hud-visible');
    if (fsHideTimer) clearTimeout(fsHideTimer);
    fsHideTimer = setTimeout(() => {
      els.stageCard.classList.remove('fs-hud-visible');
    }, 2400);
  }

  function bindEvents() {
    audio.addEventListener('ended', () => {
      if (state.isPlaying && !transitioning && !inSuspensePause) {
        advanceScene();
      }
    });

    els.startOverlay.addEventListener('click', () => startPlayback());
    els.playPauseBtn.addEventListener('click', togglePlayPause);
    els.fsPlayBtn.addEventListener('click', togglePlayPause);

    const onNext = () => {
      MemeSFX.unlock();
      if (state.sceneIdx + 1 < currentQuestion().scenes.length) {
        state.sceneIdx += 1;
        loadCurrentScene(true);
      } else {
        advanceScene();
      }
    };
    els.nextSceneBtn.addEventListener('click', onNext);
    els.fsNextBtn.addEventListener('click', onNext);
    els.prevSceneBtn.addEventListener('click', prevScene);
    els.fsPrevBtn.addEventListener('click', prevScene);

    const rewind5 = () => {
      clearSuspensePause();
      if (audio.duration) {
        const t = Math.max(0, (audio.currentTime || 0) - 5);
        audio.currentTime = t;
        activeCues.forEach((c) => {
          c.fired = c.atTime < t;
        });
        updateReadout(t);
        if (state.isPlaying) audio.play().catch(() => {});
      }
    };
    if (els.rewind5Btn) els.rewind5Btn.addEventListener('click', rewind5);

    const jumpRecall = () => {
      const q = currentQuestion();
      const idx = q.scenes.length - 1;
      selectLocation(state.ticketIdx, state.questionIdx, idx, true);
    };
    if (els.jumpRecallBtn) els.jumpRecallBtn.addEventListener('click', jumpRecall);

    const bindScrubber = (barEl) => {
      if (!barEl) return;
      barEl.addEventListener('click', (e) => {
        const rect = barEl.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const q = currentQuestion();
        const total = questionTotalDuration(q);
        const targetAbs = pct * total;
        let acc = 0;
        for (let i = 0; i < q.scenes.length; i++) {
          const dur = sceneEffectiveDuration(q.scenes[i]);
          if (targetAbs <= acc + dur || i === q.scenes.length - 1) {
            const localSec = Math.max(0, Math.min((q.scenes[i].cutAt || dur) - 0.3, targetAbs - acc));
            if (i === state.sceneIdx && audio.readyState >= 1) {
              clearSuspensePause();
              audio.currentTime = Math.min(audio.duration || localSec, localSec);
              activeCues.forEach((c) => { c.fired = c.atTime < localSec; });
              updateReadout(localSec);
            } else {
              const wasPlaying = state.isPlaying;
              selectLocation(state.ticketIdx, state.questionIdx, i, wasPlaying);
              audio.addEventListener('loadedmetadata', () => {
                audio.currentTime = Math.min(audio.duration || localSec, localSec);
                activeCues.forEach((c) => { c.fired = c.atTime < localSec; });
                updateReadout(localSec);
              }, { once: true });
            }
            break;
          }
          acc += dur;
        }
      });
    };
    bindScrubber(els.progressWrap);
    bindScrubber(els.fsProgressWrap);

    if (els.nextQuizBtn) {
      els.nextQuizBtn.addEventListener('click', () => {
        state.quizIdx += 1;
        renderMiniQuiz();
      });
    }

    els.fullscreenBtn.addEventListener('click', toggleFullscreen);
    els.fsCornerBtn.addEventListener('click', toggleFullscreen);
    els.fsExitBtn.addEventListener('click', toggleFullscreen);

    els.stageCard.addEventListener('mousemove', showFsHudTemporarily);
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) {
        showFsHudTemporarily();
      } else if (!els.stageCard.classList.contains('pseudo-fs')) {
        els.stageCard.classList.remove('fs-hud-visible');
      }
      setTimeout(() => RobloxStage.resize(), 60);
    });

    els.playTicketBtn.addEventListener('click', () => {
      selectLocation(state.ticketIdx, 0, 0, true);
    });

    els.markDoneBtn.addEventListener('click', () => {
      const id = currentTicket().id;
      if (state.doneSet.has(id)) state.doneSet.delete(id);
      else state.doneSet.add(id);
      saveDoneSet();
      renderTickets();
      renderQuestions();
    });

    els.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value || '';
      renderTickets();
    });

    els.filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        els.filterTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.filter = tab.getAttribute('data-filter') || 'all';
        renderTickets();
      });
    });

    els.speedSelect.addEventListener('change', (e) => {
      state.speed = parseFloat(e.target.value) || 1.0;
      audio.playbackRate = state.speed;
    });

    els.toggleMusicBtn.addEventListener('click', () => {
      state.musicEnabled = !state.musicEnabled;
      MemeSFX.setMusicEnabled(state.musicEnabled);
      els.toggleMusicBtn.textContent = state.musicEnabled ? '🎵 Фон: ВКЛ' : '🎵 Фон: ВЫКЛ';
      els.toggleMusicBtn.classList.toggle('active', state.musicEnabled);
    });

    els.toggleSfxBtn.addEventListener('click', () => {
      state.sfxEnabled = !state.sfxEnabled;
      MemeSFX.setMuted(!state.sfxEnabled);
      els.toggleSfxBtn.textContent = state.sfxEnabled ? '🔊 SFX: ВКЛ' : '🔇 SFX: ВЫКЛ';
      els.toggleSfxBtn.classList.toggle('active', state.sfxEnabled);
    });

    els.toggleAutoBtn.addEventListener('click', () => {
      state.autoNext = !state.autoNext;
      els.toggleAutoBtn.textContent = state.autoNext ? '🔁 Автоплей: ВКЛ' : '⏹ Автоплей: ВЫКЛ';
      els.toggleAutoBtn.classList.toggle('active', state.autoNext);
    });

    els.toggleQuizBtn.addEventListener('click', () => {
      state.quizMode = !state.quizMode;
      els.toggleQuizBtn.classList.toggle('active', state.quizMode);
      els.studyPanel.classList.toggle('quiz-hidden', state.quizMode);
    });

    els.revealBtn.addEventListener('click', () => {
      els.studyPanel.classList.remove('quiz-hidden');
    });

    els.voiceTestBtn.addEventListener('click', () => {
      els.voicePanel.classList.toggle('hidden');
    });

    els.closeVoicePanel.addEventListener('click', () => {
      sampleAudio.pause();
      els.voicePanel.classList.add('hidden');
    });

    document.querySelectorAll('.vp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        pausePlayback();
        sampleAudio.pause();
        sampleAudio.src = btn.getAttribute('data-sample');
        sampleAudio.currentTime = 0;
        sampleAudio.play().catch(() => {});
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'KeyJ') {
        e.preventDefault();
        rewind5();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        jumpRecall();
      } else if (e.code === 'Escape' && els.stageCard.classList.contains('pseudo-fs')) {
        exitPseudoFs();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        onNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prevScene();
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        const nextQ = (state.questionIdx + 1) % currentTicket().questions.length;
        selectLocation(state.ticketIdx, nextQ, 0, state.isPlaying);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        const len = currentTicket().questions.length;
        const prevQ = (state.questionIdx - 1 + len) % len;
        selectLocation(state.ticketIdx, prevQ, 0, state.isPlaying);
      }
    });
  }

  function init() {
    RobloxStage.init(els.threeContainer, els.flashOverlay);
    bindEvents();
    selectLocation(0, 0, 0, false);
    syncLoop();
  }

  init();
})();
