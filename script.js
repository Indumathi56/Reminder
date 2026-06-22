// ── 1. DATA STORE ──────────────────────────────────────────
// Load saved reminders from browser storage, or start with examples
let reminders = JSON.parse(localStorage.getItem('my-reminders')) || [
  { id: 1, title: 'Team meeting', notes: 'Daily sync', datetime: '2026-06-07T09:30', category: 'work', priority: 'high', done: false },
  { id: 2, title: 'Dentist appointment', notes: '', datetime: '2026-06-10T14:00', category: 'health', priority: 'medium', done: false },
  { id: 3, title: 'Pay electricity bill', notes: 'Before end of month', datetime: '2026-06-07T18:00', category: 'finance', priority: 'high', done: false },
];

let nextId = reminders.length ? Math.max(...reminders.map(r => r.id)) + 1 : 1;
let currentTab = 'all';

// Save to browser storage so data survives page refresh
function save() {
  localStorage.setItem('my-reminders', JSON.stringify(reminders));
}


// ── 2. ADD A REMINDER ──────────────────────────────────────
function addReminder() {
  const title    = document.getElementById('f-title').value.trim();
  const datetime = document.getElementById('f-datetime').value;
  const notes    = document.getElementById('f-notes').value.trim();
  const category = document.getElementById('f-category').value;
  const priority = document.getElementById('f-priority').value;

  // Validation: title and date are required
  if (!title)    { alert('Please enter a title!'); return; }
  if (!datetime) { alert('Please pick a date and time!'); return; }

  // Create a new reminder object and add it to our list
  reminders.push({ id: nextId++, title, notes, datetime, category, priority, done: false });

  save();        // persist to browser storage
  clearForm();   // reset the form fields
  renderList();  // refresh the displayed list
  updateStats(); // update the counts at the top
}

function clearForm() {
  document.getElementById('f-title').value    = '';
  document.getElementById('f-notes').value    = '';
  document.getElementById('f-datetime').value = '';
}


// ── 3. COMPLETE / DELETE ───────────────────────────────────
function toggleDone(id) {
  const r = reminders.find(r => r.id === id);
  if (r) { r.done = !r.done; save(); renderList(); updateStats(); }
}

function deleteReminder(id) {
  if (!confirm('Delete this reminder?')) return;
  reminders = reminders.filter(r => r.id !== id);
  save(); renderList(); updateStats();
}


// ── 4. TAB SWITCHING ──────────────────────────────────────
function switchTab(tab, btn) {
  currentTab = tab;
  // Remove active class from all tabs, add to clicked one
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderList();
}


// ── 5. HELPER: get status of a reminder ───────────────────
function getStatus(r) {
  if (r.done) return 'done';
  if (new Date(r.datetime) < new Date()) return 'overdue';
  return 'upcoming';
}

// ── 6. HELPER: format date nicely ─────────────────────────
function formatDate(dt) {
  const d    = new Date(dt);
  const now  = new Date();
  const today    = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 86400000).toISOString().slice(0, 10);
  const day  = dt.slice(0, 10);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (day === today)    return 'Today ' + time;
  if (day === tomorrow) return 'Tomorrow ' + time;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + time;
}


// ── 7. RENDER THE LIST ────────────────────────────────────
function renderList() {
  const search    = document.getElementById('search').value.toLowerCase();
  const catFilter = document.getElementById('filter-cat').value;
  const now       = new Date();
  const today     = now.toISOString().slice(0, 10);

  // Filter based on active tab, search text, and category
  let list = reminders.filter(r => {
    const matchSearch = !search ||
      r.title.toLowerCase().includes(search) ||
      r.notes.toLowerCase().includes(search);
    const matchCat = !catFilter || r.category === catFilter;

    let matchTab = true;
    if (currentTab === 'today')    matchTab = !r.done && r.datetime.startsWith(today);
    if (currentTab === 'upcoming') matchTab = !r.done && new Date(r.datetime) >= now;
    if (currentTab === 'done')     matchTab = r.done;

    return matchSearch && matchCat && matchTab;
  });

  // Sort: pending first, then by priority, then by date
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (priorityOrder[a.priority] !== priorityOrder[b.priority])
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    return new Date(a.datetime) - new Date(b.datetime);
  });

  // Build the HTML for each reminder card
  const container = document.getElementById('reminder-list');
  if (list.length === 0) {
    container.innerHTML = '<div class="empty">No reminders here 🎉</div>';
    return;
  }

  container.innerHTML = list.map(r => {
    const status = getStatus(r);
    return `
      <div class="reminder-item ${r.done ? 'done' : ''} ${status === 'overdue' ? 'overdue' : ''}">
        <button class="check-btn ${r.done ? 'checked' : ''}" onclick="toggleDone(${r.id})"></button>
        <div class="reminder-body">
          <div class="reminder-title">${r.title}</div>
          ${r.notes ? `<div class="reminder-notes">${r.notes}</div>` : ''}
          <div class="reminder-meta">
            📅 ${formatDate(r.datetime)}
            <span class="badge ${r.category}">${r.category}</span>
            <span class="badge ${r.priority}">${r.priority}</span>
            <span class="badge ${status === 'overdue' ? 'overdue' : status === 'done' ? 'done-b' : 'upcoming'}">${status}</span>
          </div>
        </div>
        <button class="del-btn" onclick="deleteReminder(${r.id})">Delete</button>
      </div>
    `;
  }).join('');
}


// ── 8. UPDATE STATS ───────────────────────────────────────
function updateStats() {
  const now   = new Date();
  const today = now.toISOString().slice(0, 10);
  document.getElementById('count-total').textContent   = reminders.length;
  document.getElementById('count-today').textContent   = reminders.filter(r => !r.done && r.datetime.startsWith(today)).length;
  document.getElementById('count-overdue').textContent = reminders.filter(r => !r.done && new Date(r.datetime) < now).length;
  document.getElementById('count-done').textContent    = reminders.filter(r => r.done).length;
}


// ── 9. INITIAL LOAD ───────────────────────────────────────
renderList();
updateStats();