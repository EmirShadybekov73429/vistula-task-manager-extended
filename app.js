// Main page logic: categories + tasks (CRUD, filters)

const el = id => document.getElementById(id);
let categories = [];

function showMessage(text, isError = false) {
  const box = el('message');
  box.textContent = text;
  box.className = 'message' + (isError ? ' error' : '');
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => box.classList.add('hidden'), 4000);
}

// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
  categories = await api('/categories?select=*&order=name');
  renderCategories();
}

function renderCategories() {
  el('category-list').innerHTML = categories.length
    ? categories.map(c => `<li>${escapeHtml(c.name)} <small>#${c.id}</small></li>`).join('')
    : '<li class="muted">No categories yet</li>';

  const options = categories
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  const taskSelect = el('task-category');
  const keepTask = taskSelect.value;
  taskSelect.innerHTML = '<option value="">— No category —</option>' + options;
  taskSelect.value = keepTask;

  const filterSelect = el('filter-category');
  const keepFilter = filterSelect.value;
  filterSelect.innerHTML = '<option value="">All categories</option>' + options;
  filterSelect.value = keepFilter;
}

// POST /categories
async function createCategory(event) {
  event.preventDefault();
  const name = el('category-name').value.trim();
  if (!name) return;
  try {
    await api('/categories', { method: 'POST', body: { name } });
    el('category-name').value = '';
    await loadCategories();
    showMessage(`Category "${name}" created`);
  } catch (err) {
    showMessage(err.message.includes('23505') ? 'This category already exists' : err.message, true);
  }
}

// ---------- Tasks ----------

// GET /tasks?select=*,categories(name)  (+ optional filters)
//   category_id=eq.1     -> tasks from one category
//   completed=eq.false   -> incomplete tasks
function buildTasksQuery() {
  const params = ['select=*,categories(name)'];
  const category = el('filter-category').value;
  const status = el('filter-status').value;
  if (category) params.push(`category_id=eq.${category}`);
  if (status) params.push(`completed=eq.${status}`);
  params.push('order=id');
  return '/tasks?' + params.join('&');
}

async function loadTasks() {
  const query = buildTasksQuery();
  el('request-url').textContent = 'GET ' + query;
  const tasks = await api(query);
  renderTasks(tasks);
}

function renderTasks(tasks) {
  if (!tasks.length) {
    el('task-list').innerHTML = '<li class="muted">No tasks match the selected filters</li>';
    return;
  }
  el('task-list').innerHTML = tasks.map(t => `
    <li class="task ${t.completed ? 'done' : ''}">
      <input type="checkbox" ${t.completed ? 'checked' : ''} data-action="toggle" data-id="${t.id}" title="Completed">
      <div class="task-body">
        <strong>${escapeHtml(t.title)}</strong>
        <span class="badge">${t.categories ? escapeHtml(t.categories.name) : 'No category'}</span>
        ${t.description ? `<p>${escapeHtml(t.description)}</p>` : ''}
      </div>
      <button class="secondary" data-action="edit" data-id="${t.id}">Edit</button>
      <button class="danger" data-action="delete" data-id="${t.id}">Delete</button>
    </li>`).join('');
  renderTasks.cache = tasks;
}

// POST /tasks  or  PATCH /tasks?id=eq.X
async function saveTask(event) {
  event.preventDefault();
  const id = el('task-id').value;
  const task = {
    title: el('task-title').value.trim(),
    description: el('task-description').value.trim() || null,
    category_id: el('task-category').value ? Number(el('task-category').value) : null
  };
  if (!task.title) return showMessage('Title is required', true);

  try {
    if (id) {
      await api(`/tasks?id=eq.${id}`, { method: 'PATCH', body: task });
      showMessage('Task updated');
    } else {
      await api('/tasks', { method: 'POST', body: task });
      showMessage('Task created');
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    showMessage(err.message, true);
  }
}

function startEdit(id) {
  const t = (renderTasks.cache || []).find(x => String(x.id) === String(id));
  if (!t) return;
  el('task-id').value = t.id;
  el('task-title').value = t.title;
  el('task-description').value = t.description || '';
  el('task-category').value = t.category_id ?? '';
  el('form-title').textContent = `Edit task #${t.id}`;
  el('task-submit').textContent = 'Save changes';
  el('task-cancel').classList.remove('hidden');
  el('task-title').focus();
}

function resetForm() {
  el('task-form').reset();
  el('task-id').value = '';
  el('form-title').textContent = 'New task';
  el('task-submit').textContent = 'Add task';
  el('task-cancel').classList.add('hidden');
}

// PATCH /tasks?id=eq.X  { completed }
async function toggleTask(id, completed) {
  try {
    await api(`/tasks?id=eq.${id}`, { method: 'PATCH', body: { completed } });
    await loadTasks();
  } catch (err) {
    showMessage(err.message, true);
  }
}

// DELETE /tasks?id=eq.X
async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    await api(`/tasks?id=eq.${id}`, { method: 'DELETE' });
    if (el('task-id').value === String(id)) resetForm();
    await loadTasks();
    showMessage('Task deleted');
  } catch (err) {
    showMessage(err.message, true);
  }
}

// ---------- Events ----------

el('task-form').addEventListener('submit', saveTask);
el('task-cancel').addEventListener('click', resetForm);
el('category-form').addEventListener('submit', createCategory);
el('filter-category').addEventListener('change', () => loadTasks().catch(e => showMessage(e.message, true)));
el('filter-status').addEventListener('change', () => loadTasks().catch(e => showMessage(e.message, true)));

el('task-list').addEventListener('click', e => {
  const { action, id } = e.target.dataset;
  if (action === 'edit') startEdit(id);
  if (action === 'delete') deleteTask(id);
});
el('task-list').addEventListener('change', e => {
  if (e.target.dataset.action === 'toggle') toggleTask(e.target.dataset.id, e.target.checked);
});

(async function init() {
  try {
    await loadCategories();
    await loadTasks();
  } catch (err) {
    showMessage(err.message, true);
  }
})();
