const STORAGE_KEY = 'odak-study-tasks-v1';
const THEME_KEY = 'odak-theme';

const priorityInfo = {
  low: { label: 'Düşük', color: 'var(--green)', rank: 1 },
  medium: { label: 'Orta', color: 'var(--yellow)', rank: 2 },
  high: { label: 'Yüksek', color: 'var(--red)', rank: 3 }
};

const elements = {
  form: document.getElementById('task-form'),
  taskId: document.getElementById('task-id'),
  title: document.getElementById('task-title'),
  subject: document.getElementById('task-subject'),
  date: document.getElementById('task-date'),
  notes: document.getElementById('task-notes'),
  formTitle: document.getElementById('form-title'),
  submitText: document.getElementById('submit-text'),
  cancelEdit: document.getElementById('cancel-edit'),
  list: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDescription: document.getElementById('empty-description'),
  search: document.getElementById('search-input'),
  statusFilter: document.getElementById('status-filter'),
  subjectFilter: document.getElementById('subject-filter'),
  sort: document.getElementById('sort-select'),
  resultCount: document.getElementById('result-count'),
  resetFilters: document.getElementById('reset-filters'),
  clearCompleted: document.getElementById('clear-completed'),
  totalCount: document.getElementById('total-count'),
  pendingCount: document.getElementById('pending-count'),
  completedCount: document.getElementById('completed-count'),
  progressRing: document.getElementById('progress-ring'),
  progressValue: document.getElementById('progress-value'),
  progressLabel: document.getElementById('progress-label'),
  plannerPanel: document.getElementById('planner-panel'),
  overlay: document.getElementById('panel-overlay'),
  closePanel: document.getElementById('close-panel'),
  mobileAdd: document.getElementById('mobile-add-button'),
  emptyAdd: document.getElementById('empty-add-button'),
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.getElementById('theme-icon'),
  todayText: document.getElementById('today-text'),
  toast: document.getElementById('toast')
};

let tasks = loadTasks();
let toastTimer;

function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sampleTasks() {
  return [
    {
      id: createId(),
      title: 'Fonksiyonlar konu tekrarı',
      subject: 'Matematik',
      date: localDate(1),
      priority: 'high',
      notes: 'Konu özeti çıkar ve ardından 20 soru çöz.',
      completed: false,
      createdAt: Date.now() - 3000
    },
    {
      id: createId(),
      title: 'Paragraf denemesi çöz',
      subject: 'Türkçe',
      date: localDate(0),
      priority: 'medium',
      notes: 'Yanlışların nedenlerini not al.',
      completed: false,
      createdAt: Date.now() - 2000
    },
    {
      id: createId(),
      title: 'JavaScript tekrar notları',
      subject: 'Yazılım',
      date: localDate(3),
      priority: 'low',
      notes: 'Dizi metotları için küçük örnekler hazırla.',
      completed: true,
      createdAt: Date.now() - 1000
    }
  ];
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (error) {
    console.warn('Kayıtlı görevler okunamadı:', error);
  }

  const initialTasks = sampleTasks();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTasks));
  return initialTasks;
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dateStatus(task) {
  const today = parseDate(localDate());
  const due = parseDate(task.date);
  const difference = Math.round((due - today) / 86400000);

  if (task.completed) return { type: 'completed', text: formatDate(task.date) };
  if (difference < 0) return { type: 'overdue', text: `${Math.abs(difference)} gün gecikti` };
  if (difference === 0) return { type: 'today', text: 'Bugün' };
  if (difference === 1) return { type: 'normal', text: 'Yarın' };
  return { type: 'normal', text: `${difference} gün kaldı` };
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(parseDate(dateString));
}

function normalizeText(value) {
  return value.toLocaleLowerCase('tr-TR').trim();
}

function filteredTasks() {
  const search = normalizeText(elements.search.value);
  const status = elements.statusFilter.value;
  const subject = elements.subjectFilter.value;
  const sort = elements.sort.value;

  const result = tasks.filter((task) => {
    const matchesSearch = !search || normalizeText(`${task.title} ${task.subject} ${task.notes}`).includes(search);
    const taskDateStatus = dateStatus(task).type;
    const matchesStatus = status === 'all'
      || (status === 'pending' && !task.completed)
      || (status === 'completed' && task.completed)
      || (status === 'overdue' && taskDateStatus === 'overdue');
    const matchesSubject = subject === 'all' || task.subject === subject;
    return matchesSearch && matchesStatus && matchesSubject;
  });

  result.sort((first, second) => {
    if (first.completed !== second.completed) return Number(first.completed) - Number(second.completed);
    if (sort === 'priority') return priorityInfo[second.priority].rank - priorityInfo[first.priority].rank;
    if (sort === 'newest') return second.createdAt - first.createdAt;
    return parseDate(first.date) - parseDate(second.date);
  });

  return result;
}

function createBadge(className, text) {
  const badge = document.createElement('span');
  badge.className = className;
  badge.textContent = text;
  return badge;
}

function createTaskElement(task) {
  const status = dateStatus(task);
  const article = document.createElement('article');
  article.className = `task-item${task.completed ? ' completed' : ''}${status.type === 'overdue' ? ' overdue' : ''}`;
  article.style.setProperty('--priority-color', priorityInfo[task.priority].color);
  article.dataset.id = task.id;

  const completeButton = document.createElement('button');
  completeButton.className = 'complete-button';
  completeButton.type = 'button';
  completeButton.textContent = '✓';
  completeButton.setAttribute('aria-label', task.completed ? 'Görevi bekleyene çevir' : 'Görevi tamamla');
  completeButton.addEventListener('click', () => toggleTask(task.id));

  const main = document.createElement('div');
  main.className = 'task-main';

  const topline = document.createElement('div');
  topline.className = 'task-topline';
  const title = document.createElement('h3');
  title.className = 'task-title';
  title.textContent = task.title;
  topline.append(title, createBadge('subject-badge', task.subject));

  if (task.notes) {
    const notes = document.createElement('p');
    notes.className = 'task-notes';
    notes.textContent = task.notes;
    main.append(topline, notes);
  } else {
    main.append(topline);
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';
  const dateBadge = createBadge(`date-badge ${status.type}`, status.text);
  dateBadge.setAttribute('title', formatDate(task.date));
  meta.append(dateBadge, createBadge(`priority-badge ${task.priority}`, `${priorityInfo[task.priority].label} öncelik`));
  main.append(meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editButton = document.createElement('button');
  editButton.className = 'task-action-button';
  editButton.type = 'button';
  editButton.textContent = '✎';
  editButton.setAttribute('aria-label', `${task.title} görevini düzenle`);
  editButton.addEventListener('click', () => editTask(task.id));

  const deleteButton = document.createElement('button');
  deleteButton.className = 'task-action-button delete-button';
  deleteButton.type = 'button';
  deleteButton.textContent = '×';
  deleteButton.setAttribute('aria-label', `${task.title} görevini sil`);
  deleteButton.addEventListener('click', () => deleteTask(task.id));

  actions.append(editButton, deleteButton);
  article.append(completeButton, main, actions);
  return article;
}

function render() {
  const visibleTasks = filteredTasks();
  elements.list.replaceChildren(...visibleTasks.map(createTaskElement));

  const hasFilters = elements.search.value
    || elements.statusFilter.value !== 'all'
    || elements.subjectFilter.value !== 'all'
    || elements.sort.value !== 'date-asc';

  elements.resultCount.textContent = `${visibleTasks.length} görev gösteriliyor`;
  elements.resetFilters.classList.toggle('hidden', !hasFilters);
  elements.list.classList.toggle('hidden', visibleTasks.length === 0);
  elements.emptyState.classList.toggle('hidden', visibleTasks.length !== 0);

  if (tasks.length === 0) {
    elements.emptyTitle.textContent = 'Henüz görev yok';
    elements.emptyDescription.textContent = 'İlk çalışma görevini ekleyerek planını oluşturmaya başla.';
    elements.emptyAdd.classList.remove('hidden');
  } else if (visibleTasks.length === 0) {
    elements.emptyTitle.textContent = 'Eşleşen görev bulunamadı';
    elements.emptyDescription.textContent = 'Arama kelimelerini veya seçtiğin filtreleri değiştirebilirsin.';
    elements.emptyAdd.classList.add('hidden');
  }

  renderStats();
  renderSubjectFilter();
}

function renderStats() {
  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const percentage = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  elements.totalCount.textContent = tasks.length;
  elements.pendingCount.textContent = pending;
  elements.completedCount.textContent = completed;
  elements.progressValue.textContent = `${percentage}%`;
  elements.progressRing.style.setProperty('--progress', `${percentage * 3.6}deg`);
  elements.progressLabel.textContent = percentage === 100 && tasks.length
    ? 'Harika iş!'
    : percentage >= 60
      ? 'İyi gidiyor!'
      : percentage > 0
        ? 'Devam et!'
        : 'Başlayalım!';
  elements.clearCompleted.disabled = completed === 0;
  elements.clearCompleted.style.opacity = completed === 0 ? '0.45' : '1';
}

function renderSubjectFilter() {
  const selected = elements.subjectFilter.value;
  const subjects = [...new Set(tasks.map((task) => task.subject))]
    .sort((a, b) => a.localeCompare(b, 'tr'));

  elements.subjectFilter.replaceChildren();
  const allOption = new Option('Tüm dersler', 'all');
  elements.subjectFilter.add(allOption);
  subjects.forEach((subject) => elements.subjectFilter.add(new Option(subject, subject)));
  elements.subjectFilter.value = subjects.includes(selected) ? selected : 'all';
}

function resetForm() {
  elements.form.reset();
  elements.taskId.value = '';
  elements.date.value = localDate();
  elements.formTitle.textContent = 'Yeni görev ekle';
  elements.submitText.textContent = 'Görevi ekle';
  elements.cancelEdit.classList.add('hidden');
  document.querySelector('input[name="priority"][value="medium"]').checked = true;
}

function handleSubmit(event) {
  event.preventDefault();
  const formData = new FormData(elements.form);
  const id = elements.taskId.value;
  const task = {
    id: id || createId(),
    title: formData.get('title').trim(),
    subject: formData.get('subject').trim(),
    date: formData.get('date'),
    priority: formData.get('priority'),
    notes: formData.get('notes').trim(),
    completed: false,
    createdAt: Date.now()
  };

  if (!task.title || !task.subject || !task.date) return;

  if (id) {
    const existing = tasks.find((item) => item.id === id);
    if (!existing) return;
    Object.assign(existing, task, { completed: existing.completed, createdAt: existing.createdAt });
    showToast('Görev güncellendi.');
  } else {
    tasks.unshift(task);
    showToast('Yeni görev eklendi.');
  }

  saveTasks();
  resetForm();
  closePanel();
  render();
}

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  render();
  showToast(task.completed ? 'Görev tamamlandı!' : 'Görev yeniden beklemeye alındı.');
}

function editTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  elements.taskId.value = task.id;
  elements.title.value = task.title;
  elements.subject.value = task.subject;
  elements.date.value = task.date;
  elements.notes.value = task.notes;
  document.querySelector(`input[name="priority"][value="${task.priority}"]`).checked = true;
  elements.formTitle.textContent = 'Görevi düzenle';
  elements.submitText.textContent = 'Değişiklikleri kaydet';
  elements.cancelEdit.classList.remove('hidden');
  openPanel();
  elements.title.focus();
}

function deleteTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task || !window.confirm(`“${task.title}” görevi silinsin mi?`)) return;
  tasks = tasks.filter((item) => item.id !== id);
  saveTasks();
  if (elements.taskId.value === id) resetForm();
  render();
  showToast('Görev silindi.');
}

function clearCompleted() {
  const count = tasks.filter((task) => task.completed).length;
  if (!count || !window.confirm(`${count} tamamlanmış görev silinsin mi?`)) return;
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  render();
  showToast('Tamamlanmış görevler temizlendi.');
}

function resetFilters() {
  elements.search.value = '';
  elements.statusFilter.value = 'all';
  elements.subjectFilter.value = 'all';
  elements.sort.value = 'date-asc';
  render();
}

function openPanel() {
  if (window.innerWidth <= 780) {
    elements.plannerPanel.classList.add('open');
    elements.overlay.classList.add('open');
    document.body.classList.add('panel-open');
  } else {
    elements.title.focus();
    elements.plannerPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function closePanel() {
  elements.plannerPanel.classList.remove('open');
  elements.overlay.classList.remove('open');
  document.body.classList.remove('panel-open');
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  toastTimer = window.setTimeout(() => elements.toast.classList.remove('show'), 2200);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  elements.themeIcon.textContent = dark ? '☀' : '☾';
  elements.themeToggle.setAttribute('aria-label', dark ? 'Açık temaya geç' : 'Koyu temaya geç');
  document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#0d1120' : '#f5f7fb');
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(savedTheme || preferredTheme);
}

function initializeDate() {
  elements.date.min = localDate();
  elements.date.value = localDate();
  elements.todayText.textContent = new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(new Date());
}

elements.form.addEventListener('submit', handleSubmit);
elements.cancelEdit.addEventListener('click', resetForm);
elements.clearCompleted.addEventListener('click', clearCompleted);
elements.resetFilters.addEventListener('click', resetFilters);
elements.search.addEventListener('input', render);
elements.statusFilter.addEventListener('change', render);
elements.subjectFilter.addEventListener('change', render);
elements.sort.addEventListener('change', render);
elements.mobileAdd.addEventListener('click', () => { resetForm(); openPanel(); });
elements.emptyAdd.addEventListener('click', () => { resetForm(); openPanel(); });
elements.closePanel.addEventListener('click', closePanel);
elements.overlay.addEventListener('click', closePanel);
elements.themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closePanel();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 780) closePanel();
});

initializeTheme();
initializeDate();
render();
