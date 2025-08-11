const frenchHistory = document.getElementById('frenchHistory');
const germanHistory = document.getElementById('germanHistory');
const indicator = document.getElementById('indicator');
const muteBtn = document.getElementById('mute');
const speedInput = document.getElementById('speed');
const newConvBtn = document.getElementById('newConversation');
const convSelect = document.getElementById('conversationSelect');

let conversations = JSON.parse(localStorage.getItem('conversations') || '[]');
if (conversations.length === 0) conversations.push({ entries: [] });
let currentIndex = conversations.length - 1;
let currentConversation = conversations[currentIndex];

function populateConversationSelect() {
  convSelect.innerHTML = conversations
    .map((c, i) => `<option value="${i}">Conversation ${i + 1}</option>`)
    .join('');
  convSelect.value = currentIndex;
}

populateConversationSelect();

convSelect.addEventListener('change', (e) => {
  saveCurrent();
  currentIndex = parseInt(e.target.value, 10);
  currentConversation = conversations[currentIndex];
  updateHistoryDisplays();
});

newConvBtn.addEventListener('click', () => {
  saveCurrent();
  conversations.push({ entries: [] });
  currentIndex = conversations.length - 1;
  currentConversation = conversations[currentIndex];
  populateConversationSelect();
  updateHistoryDisplays();
});

function saveCurrent() {
  conversations[currentIndex] = currentConversation;
  localStorage.setItem('conversations', JSON.stringify(conversations));
}

window.addEventListener('beforeunload', saveCurrent);

function updateHistoryDisplays() {
  germanHistory.innerHTML = '';
  frenchHistory.innerHTML = '';
  currentConversation.entries.forEach((e) => {
    germanHistory.innerHTML += `<div>${e.german}</div><div>${e.french}</div>`;
    frenchHistory.innerHTML += `<div>${e.french}</div><div>${e.german}</div>`;
  });
  germanHistory.scrollTop = germanHistory.scrollHeight;
  frenchHistory.scrollTop = frenchHistory.scrollHeight;
}

function syncScroll(src, dest) {
  const ratio =
    src.scrollTop / Math.max(1, src.scrollHeight - src.clientHeight);
  dest.scrollTop = (dest.scrollHeight - dest.clientHeight) * ratio;
}

germanHistory.addEventListener('scroll', () =>
  syncScroll(germanHistory, frenchHistory)
);
frenchHistory.addEventListener('scroll', () =>
  syncScroll(frenchHistory, germanHistory)
);

let muted = true;
let listening = false;
const recognition = new (window.SpeechRecognition ||
  window.webkitSpeechRecognition)();
recognition.continuous = false;
recognition.interimResults = false;
recognition.lang = 'de-DE';

function startListening() {
  if (muted) return;
  listening = true;
  indicator.classList.add('listening');
  recognition.start();
}

function stopListening() {
  listening = false;
  indicator.classList.remove('listening');
  recognition.stop();
}

recognition.onresult = async (event) => {
  const text = event.results[0][0].transcript;
  stopListening();
  indicator.classList.add('answering');
  const { language, translation } = await translate(text);
  if (language === 'fr') {
    addEntry({ german: text, french: translation });
    speak(translation, 'fr-FR');
    recognition.lang = 'fr-FR';
  } else {
    addEntry({ german: translation, french: text });
    speak(translation, 'de-DE');
    recognition.lang = 'de-DE';
  }
  indicator.classList.remove('answering');
  if (!muted) startListening();
};

recognition.onend = () => {
  if (listening) recognition.start();
};

function addEntry(entry) {
  currentConversation.entries.push(entry);
  updateHistoryDisplays();
  saveCurrent();
}

function translate(text) {
  const apiKey = localStorage.getItem('OPENAI_API_KEY');
  return fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'translation',
          schema: {
            type: 'object',
            properties: {
              language: { type: 'string', enum: ['de', 'fr'] },
              translation: { type: 'string' },
            },
            required: ['language', 'translation'],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: 'system',
          content:
            'Translate between German and French. Detect the input language. Return JSON with keys language (target language code, de or fr) and translation.',
        },
        { role: 'user', content: text },
      ],
    }),
  })
    .then((r) => r.json())
    .then((d) => {
      try {
        return JSON.parse(d.choices[0].message.content);
      } catch (e) {
        return { language: 'fr', translation: '' };
      }
    })
    .catch(() => ({ language: 'fr', translation: '' }));
}

function speak(text, lang) {
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = parseFloat(speedInput.value);
  speechSynthesis.speak(utter);
}

speedInput.addEventListener('change', () => {});

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.textContent = muted ? 'Unmute' : 'Mute';
  indicator.classList.toggle('muted', muted);
  if (!muted) startListening();
  else stopListening();
});

indicator.classList.add('muted');

// Start muted; user can unmute to begin
startListening();
