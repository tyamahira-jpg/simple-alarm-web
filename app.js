const timeEl = document.getElementById('current-time');
const alarmInput = document.getElementById('alarm-input');
const labelInput = document.getElementById('alarm-label');
const addBtn = document.getElementById('add-btn');
const alarmList = document.getElementById('alarm-list');
const ringOverlay = document.getElementById('ring-overlay');
const ringMessage = document.getElementById('ring-message');
const stopBtn = document.getElementById('stop-btn');
const alarmAudio = document.getElementById('alarm-audio');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringingId = null;
let beepInterval = null;

function pad(n) { return String(n).padStart(2, '0'); }

function tick() {
  const now = new Date();
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const ss = pad(now.getSeconds());
  timeEl.textContent = `${hh}:${mm}:${ss}`;

  if (ss === '00') checkAlarms(`${hh}:${mm}`);
}

function checkAlarms(hhmm) {
  alarms.forEach(a => {
    if (a.enabled && a.time === hhmm && ringingId !== a.id) {
      ring(a);
    }
  });
}

function ring(alarm) {
  ringingId = alarm.id;
  ringMessage.textContent = alarm.label || `${alarm.time} のアラーム`;
  ringOverlay.classList.remove('hidden');

  // ブラウザ音声が使えない場合のビープ代替
  try {
    alarmAudio.play().catch(() => startBeep());
  } catch {
    startBeep();
  }
}

function startBeep() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  function beep() {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  }
  beep();
  beepInterval = setInterval(beep, 700);
}

function stopAlarm() {
  ringingId = null;
  ringOverlay.classList.add('hidden');
  try { alarmAudio.pause(); alarmAudio.currentTime = 0; } catch {}
  clearInterval(beepInterval);
  beepInterval = null;
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  alarmList.innerHTML = '';
  alarms
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time))
    .forEach(alarm => {
      const li = document.createElement('li');
      li.className = `alarm-item${alarm.enabled ? '' : ' off'}`;
      li.dataset.id = alarm.id;
      li.innerHTML = `
        <div class="alarm-left">
          <span class="alarm-time">${alarm.time}</span>
          ${alarm.label ? `<span class="alarm-label">${alarm.label}</span>` : ''}
        </div>
        <div class="alarm-controls">
          <label class="toggle">
            <input type="checkbox" ${alarm.enabled ? 'checked' : ''} data-id="${alarm.id}" />
            <span class="toggle-track"></span>
          </label>
          <button class="delete-btn" data-id="${alarm.id}" title="削除">✕</button>
        </div>
      `;
      alarmList.appendChild(li);
    });
}

addBtn.addEventListener('click', () => {
  const time = alarmInput.value;
  if (!time) return;
  alarms.push({ id: Date.now(), time, label: labelInput.value.trim(), enabled: true });
  saveAlarms();
  renderAlarms();
  labelInput.value = '';
});

alarmList.addEventListener('change', e => {
  if (e.target.type !== 'checkbox') return;
  const id = Number(e.target.dataset.id);
  const alarm = alarms.find(a => a.id === id);
  if (alarm) { alarm.enabled = e.target.checked; saveAlarms(); renderAlarms(); }
});

alarmList.addEventListener('click', e => {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  alarms = alarms.filter(a => a.id !== id);
  saveAlarms();
  renderAlarms();
});

stopBtn.addEventListener('click', stopAlarm);

setInterval(tick, 1000);
tick();
renderAlarms();
