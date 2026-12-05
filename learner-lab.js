(() => {
  'use strict';

  const root = document.getElementById('learningLabApp');
  if (!root) return;

  const activities = [
    { en:'I read a book.', ar:['أَنَا','أَقْرَأُ','كِتَابًا'], bank:['كِتَابًا','أَنَا','أَقْرَأُ'], latin:'anā aqraʾu kitāban', note:'أَنَا means “I”. أَقْرَأُ means “I read”. كِتَابًا means “a book” here. Arabic commonly places the verb before its object.' },
    { en:'The student writes the lesson.', ar:['الطَّالِبُ','يَكْتُبُ','الدَّرْسَ'], bank:['الدَّرْسَ','يَكْتُبُ','الطَّالِبُ'], latin:'aṭ-ṭālibu yaktubu ad-darsa', note:'الطَّالِبُ is “the student”. يَكْتُبُ is “writes”. Notice the definite article ال in الطَّالِبُ and الدَّرْسَ.' },
    { en:'This is a big house.', ar:['هَذَا','بَيْتٌ','كَبِيرٌ'], bank:['كَبِيرٌ','هَذَا','بَيْتٌ'], latin:'hādhā baytun kabīrun', note:'هَذَا means “this” and is used with a masculine singular noun. كَبِيرٌ (big) follows بَيْتٌ (house) and agrees with it.' },
    { en:'I go to school.', ar:['أَذْهَبُ','إِلَى','الْمَدْرَسَةِ'], bank:['الْمَدْرَسَةِ','أَذْهَبُ','إِلَى'], latin:'adhhabu ilā al-madrasati', note:'أَذْهَبُ means “I go”. إِلَى means “to”. The noun after إِلَى takes the genitive case, shown here by kasrah.' },
    { en:'We learn Arabic.', ar:['نَحْنُ','نَتَعَلَّمُ','الْعَرَبِيَّةَ'], bank:['الْعَرَبِيَّةَ','نَحْنُ','نَتَعَلَّمُ'], latin:'naḥnu nataʿallamu al-ʿarabiyyata', note:'نَحْنُ means “we”. نَتَعَلَّمُ means “we learn”. The verb form begins with نَـ for “we” in this present-tense pattern.' },
    { en:'The water is cold today.', ar:['الْمَاءُ','بَارِدٌ','الْيَوْمَ'], bank:['الْيَوْمَ','بَارِدٌ','الْمَاءُ'], latin:'al-māʾu bāridun al-yawma', note:'الْمَاءُ means “the water”. بَارِدٌ means “cold”. الْيَوْمَ means “today”. This is a simple nominal sentence.' },
    { en:'My mother cooks the food.', ar:['أُمِّي','تَطْبُخُ','الطَّعَامَ'], bank:['الطَّعَامَ','أُمِّي','تَطْبُخُ'], latin:'ummī taṭbukhu aṭ-ṭaʿāma', note:'أُمِّي means “my mother”. The ending ـي means “my”. تَطْبُخُ means “she cooks”.' },
    { en:'I want to learn Arabic.', ar:['أُرِيدُ','أَنْ','أَتَعَلَّمَ','الْعَرَبِيَّةَ'], bank:['الْعَرَبِيَّةَ','أَنْ','أُرِيدُ','أَتَعَلَّمَ'], latin:'urīdu an ataʿallama al-ʿarabiyyata', note:'أُرِيدُ means “I want”. أَنْ comes before a subjunctive imperfect verb. أَتَعَلَّمَ means “to learn” in this construction.' }
  ];

  const STORE = 'ald_sentence_studio_v1';
  let saved = { completed: [], attempts: 0 };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE) || '{}');
    saved.completed = Array.isArray(parsed.completed) ? parsed.completed : [];
    saved.attempts = Number(parsed.attempts) || 0;
  } catch {}

  let index = activities.findIndex((_, i) => !saved.completed.includes(i));
  if (index < 0) index = 0;
  let selected = [];
  let checked = false;
  let feedback = '';
  let feedbackType = '';

  const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));

  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {}
  }

  function speakArabic() {
    if (!('speechSynthesis' in window)) {
      feedback = 'Audio playback is not available in this browser.';
      feedbackType = 'try';
      render();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activities[index].ar.join(' '));
    utterance.lang = 'ar';
    utterance.rate = 0.78;
    window.speechSynthesis.speak(utterance);
  }

  function render() {
    const task = activities[index];
    const completeCount = saved.completed.length;
    const progress = Math.round((completeCount / activities.length) * 100);
    const used = new Set(selected);
    const answer = selected.map(i => task.bank[i]);
    const answerMarkup = answer.map((word, position) =>
      `<button class="lab-word selected" type="button" data-remove="${position}" aria-label="Remove ${escapeHTML(word)}">${escapeHTML(word)}</button>`
    ).join('');
    const bankMarkup = task.bank.map((word, i) =>
      `<button class="lab-word" type="button" data-pick="${i}" ${used.has(i) || checked ? 'disabled' : ''}>${escapeHTML(word)}</button>`
    ).join('');

    root.innerHTML = `
      <div class="lab-topline"><span>Mission ${index + 1} of ${activities.length}</span><span>${completeCount} completed · ${saved.attempts} attempts</span></div>
      <div class="lab-progress" role="progressbar" aria-label="Completed activities" aria-valuemin="0" aria-valuemax="${activities.length}" aria-valuenow="${completeCount}"><span style="width:${progress}%"></span></div>
      <article class="lab-task">
        <span class="lab-task-label">BUILD THE ARABIC SENTENCE</span>
        <h3>How would you say this in Arabic?</h3>
        <p class="lab-meaning">${escapeHTML(task.en)}</p>
        <div class="lab-answer" id="labAnswer" lang="ar" dir="rtl">${answerMarkup}</div>
        <div class="lab-bank" aria-label="Available Arabic words">${bankMarkup}</div>
        <div class="lab-controls">
          <button class="lab-btn" type="button" data-action="check" ${checked ? 'disabled' : ''}>Check my sentence</button>
          <button class="lab-btn secondary" type="button" data-action="hint" ${checked || selected.length >= task.ar.length ? 'disabled' : ''}>Give me a hint</button>
          <button class="lab-btn secondary" type="button" data-action="clear" ${!selected.length || checked ? 'disabled' : ''}>Clear</button>
          <button class="lab-btn secondary" type="button" data-action="audio">🔊 Listen</button>
        </div>
        <p class="lab-feedback ${feedbackType}" role="status" aria-live="polite">${escapeHTML(feedback)}</p>
        <div class="lab-reveal ${checked ? 'show' : ''}" ${checked ? '' : 'hidden'}>
          <div class="lab-reveal-ar" lang="ar">${escapeHTML(task.ar.join(' '))}</div>
          <p><strong>Pronunciation:</strong> ${escapeHTML(task.latin)}</p>
          <p><strong>Learning note:</strong> ${escapeHTML(task.note)}</p>
        </div>
        <div class="lab-controls">
          ${checked ? `<button class="lab-btn" type="button" data-action="next">${index === activities.length - 1 ? 'Review from the beginning' : 'Next sentence →'}</button>` : ''}
        </div>
      </article>`;
  }

  function checkAnswer() {
    const task = activities[index];
    saved.attempts += 1;
    persist();
    const answer = selected.map(i => task.bank[i]);
    if (answer.length === task.ar.length && answer.every((word, i) => word === task.ar[i])) {
      checked = true;
      if (!saved.completed.includes(index)) saved.completed.push(index);
      feedback = 'Excellent! Your sentence is correct. Review the note to understand how it works.';
      feedbackType = 'good';
    } else {
      feedback = 'Not quite yet. Compare the word order and try again. You can remove a word by tapping it.';
      feedbackType = 'try';
    }
    persist();
    render();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.pick !== undefined && !checked) {
      const picked = Number(button.dataset.pick);
      if (!selected.includes(picked)) selected.push(picked);
      feedback = '';
      feedbackType = '';
      render();
      return;
    }

    if (button.dataset.remove !== undefined && !checked) {
      selected.splice(Number(button.dataset.remove), 1);
      feedback = '';
      feedbackType = '';
      render();
      return;
    }

    const action = button.dataset.action;
    if (action === 'check') checkAnswer();
    if (action === 'clear') { selected = []; feedback = ''; feedbackType = ''; render(); }
    if (action === 'hint') {
      const task = activities[index];
      const nextWord = task.ar[selected.length];
      const nextIndex = task.bank.indexOf(nextWord);
      if (nextIndex >= 0 && !selected.includes(nextIndex)) selected.push(nextIndex);
      feedback = 'Hint added: the next word is now in your sentence. Continue building it.';
      feedbackType = '';
      render();
    }
    if (action === 'audio') speakArabic();
    if (action === 'next') {
      index = (index + 1) % activities.length;
      selected = [];
      checked = false;
      feedback = '';
      feedbackType = '';
      render();
    }
  });

  render();
})();
