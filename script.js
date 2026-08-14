document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'todoApp.todos';

  const form = document.getElementById('todoForm');
  const input = document.getElementById('todoInput');
  const message = document.getElementById('formMessage');
  const list = document.getElementById('todoList');
  const resetBtn = document.getElementById('resetBtn');

  const prevDateBtn = document.getElementById('prevDateBtn');
  const currentDateBtn = document.getElementById('currentDateBtn');
  const nextDateBtn = document.getElementById('nextDateBtn');
  const dateInput = document.getElementById('dateInput');

  const progressPercent = document.getElementById('progressPercent');
  const progressFill = document.getElementById('progressFill');
  const progressTotal = document.getElementById('progressTotal');
  const progressDone = document.getElementById('progressDone');
  const progressRemaining = document.getElementById('progressRemaining');

  const navToday = document.getElementById('navToday');
  const navDaily = document.getElementById('navDaily');
  const navWeekly = document.getElementById('navWeekly');
  const todayView = document.getElementById('todayView');
  const dailyView = document.getElementById('dailyView');
  const weeklyView = document.getElementById('weeklyView');

  const dailyPrevBtn = document.getElementById('dailyPrevBtn');
  const dailyCurrentBtn = document.getElementById('dailyCurrentBtn');
  const dailyNextBtn = document.getElementById('dailyNextBtn');
  const dailyDateInput = document.getElementById('dailyDateInput');
  const dailyTodoList = document.getElementById('dailyTodoList');
  const dailyEmptyMessage = document.getElementById('dailyEmptyMessage');

  const weekPrevBtn = document.getElementById('weekPrevBtn');
  const weekNextBtn = document.getElementById('weekNextBtn');
  const weekRangeLabel = document.getElementById('weekRangeLabel');
  const weekGrid = document.getElementById('weekGrid');

  const memoModalOverlay = document.getElementById('memoModalOverlay');
  const memoModalTitle = document.getElementById('memoModalTitle');
  const memoTextarea = document.getElementById('memoTextarea');
  const memoSaveBtn = document.getElementById('memoSaveBtn');
  const memoCloseBtn = document.getElementById('memoCloseBtn');

  let selectedAddDate = new Date();
  let selectedDailyDate = new Date();
  let selectedWeekDate = new Date();
  let activeMemoTodoId = null;

  let todos = loadTodos();

  /* ---------- 날짜 유틸 ---------- */

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function fromISODate(iso) {
    return new Date(`${iso}T00:00:00`);
  }

  function toKoreanDate(iso) {
    const date = fromISODate(iso);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
  }

  function formatDateKorean(date) {
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
  }

  function addDays(date, n) {
    const result = new Date(date);
    result.setDate(result.getDate() + n);
    return result;
  }

  function startOfWeekMonday(date) {
    const day = date.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    return addDays(date, diff);
  }

  function normalizeDateToISO(raw) {
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return raw;
    }
    const match = /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일$/.exec(raw || '');
    if (match) {
      const [, y, m, d] = match;
      return `${y}-${pad(m)}-${pad(d)}`;
    }
    return toISODate(new Date());
  }

  /* ---------- localStorage ---------- */

  function loadTodos() {
    const raw = localStorage.getItem(STORAGE_KEY);
    let data;

    if (!raw) {
      const today = toISODate(new Date());
      data = [
        { id: crypto.randomUUID(), text: '숙제 제출하기', done: false, date: today, memo: '' },
        { id: crypto.randomUUID(), text: '장보기', done: true, date: today, memo: '' },
        { id: crypto.randomUUID(), text: '운동하기', done: false, date: today, memo: '' }
      ];
    } else {
      try {
        data = JSON.parse(raw);
      } catch {
        data = [];
      }
    }

    return data.map((todo) => ({
      id: todo.id || crypto.randomUUID(),
      text: todo.text || '',
      done: !!todo.done,
      date: normalizeDateToISO(todo.date),
      memo: typeof todo.memo === 'string' ? todo.memo : ''
    }));
  }

  function saveTodos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  /* ---------- 할 일 항목 DOM 생성 ---------- */

  function buildTodoItem(todo) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' todo-item--done' : '');
    li.dataset.id = todo.id;
    li.innerHTML = `
      <label class="todo-check">
        <input type="checkbox" ${todo.done ? 'checked' : ''} />
        <span class="checkmark"></span>
      </label>
      <span class="todo-text"></span>
      ${todo.memo ? '<span class="todo-memo-badge">📝 메모 있음</span>' : ''}
      <span class="todo-date"></span>
      <button class="btn btn--delete" type="button">삭제</button>
    `;
    li.querySelector('.todo-text').textContent = todo.text;
    li.querySelector('.todo-date').textContent = toKoreanDate(todo.date);
    return li;
  }

  /* ---------- 전체 화면 렌더링 ---------- */

  function renderAll() {
    renderTodayList();
    renderDailyList();
    renderWeeklyGrid();
    updateProgress();
  }

  function renderTodayList() {
    list.innerHTML = '';
    todos.forEach((todo) => list.appendChild(buildTodoItem(todo)));
  }

  function updateProgress() {
    const total = todos.length;
    const done = todos.filter((t) => t.done).length;
    const remaining = total - done;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    progressPercent.textContent = `${percent}%`;
    progressFill.style.width = `${percent}%`;
    progressTotal.textContent = total;
    progressDone.textContent = done;
    progressRemaining.textContent = remaining;
  }

  /* ---------- 오늘 화면: 날짜 선택(추가용) ---------- */

  function updateAddDateDisplay() {
    currentDateBtn.textContent = formatDateKorean(selectedAddDate);
  }

  prevDateBtn.addEventListener('click', () => {
    selectedAddDate = addDays(selectedAddDate, -1);
    updateAddDateDisplay();
  });

  nextDateBtn.addEventListener('click', () => {
    selectedAddDate = addDays(selectedAddDate, 1);
    updateAddDateDisplay();
  });

  currentDateBtn.addEventListener('click', () => {
    dateInput.value = toISODate(selectedAddDate);
    openNativeDatePicker(dateInput);
  });

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    selectedAddDate = fromISODate(dateInput.value);
    updateAddDateDisplay();
  });

  function openNativeDatePicker(el) {
    if (typeof el.showPicker === 'function') {
      el.showPicker();
    } else {
      el.focus();
      el.click();
    }
  }

  /* ---------- 할 일 추가 ---------- */

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const text = input.value.trim();

    if (!text) {
      message.textContent = '할 일을 입력해 주세요.';
      message.classList.add('form-message--show');
      return;
    }

    message.textContent = '';
    message.classList.remove('form-message--show');

    todos.push({
      id: crypto.randomUUID(),
      text,
      done: false,
      date: toISODate(selectedAddDate),
      memo: ''
    });
    saveTodos();
    renderAll();

    input.value = '';
    input.focus();
  });

  /* ---------- 완료 토글 / 삭제 / 메모 열기 (공통 위임) ---------- */

  function handleListChange(e) {
    if (!e.target.matches('input[type="checkbox"]')) return;

    const li = e.target.closest('.todo-item');
    const todo = todos.find((t) => t.id === li.dataset.id);
    if (!todo) return;

    todo.done = e.target.checked;
    saveTodos();
    renderAll();
  }

  function handleListClick(e) {
    const li = e.target.closest('.todo-item');
    if (!li) return;

    if (e.target.matches('.btn--delete')) {
      todos = todos.filter((t) => t.id !== li.dataset.id);
      saveTodos();
      renderAll();
      return;
    }

    if (e.target.closest('.todo-check')) return;

    openMemoModal(li.dataset.id);
  }

  list.addEventListener('change', handleListChange);
  list.addEventListener('click', handleListClick);
  dailyTodoList.addEventListener('change', handleListChange);
  dailyTodoList.addEventListener('click', handleListClick);

  /* ---------- 초기화 ---------- */

  resetBtn.addEventListener('click', () => {
    if (todos.length === 0) return;
    if (!confirm('모든 할 일과 메모를 삭제하시겠습니까?')) return;

    todos = [];
    saveTodos();
    renderAll();
  });

  /* ---------- 일간 보기 ---------- */

  function updateDailyDateDisplay() {
    dailyCurrentBtn.textContent = formatDateKorean(selectedDailyDate);
  }

  function renderDailyList() {
    updateDailyDateDisplay();

    const iso = toISODate(selectedDailyDate);
    const dayTodos = todos.filter((t) => t.date === iso);

    dailyTodoList.innerHTML = '';
    dayTodos.forEach((todo) => dailyTodoList.appendChild(buildTodoItem(todo)));

    dailyEmptyMessage.hidden = dayTodos.length > 0;
  }

  dailyPrevBtn.addEventListener('click', () => {
    selectedDailyDate = addDays(selectedDailyDate, -1);
    renderDailyList();
  });

  dailyNextBtn.addEventListener('click', () => {
    selectedDailyDate = addDays(selectedDailyDate, 1);
    renderDailyList();
  });

  dailyCurrentBtn.addEventListener('click', () => {
    dailyDateInput.value = toISODate(selectedDailyDate);
    openNativeDatePicker(dailyDateInput);
  });

  dailyDateInput.addEventListener('change', () => {
    if (!dailyDateInput.value) return;
    selectedDailyDate = fromISODate(dailyDateInput.value);
    renderDailyList();
  });

  /* ---------- 주간 보기 ---------- */

  const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];

  function renderWeeklyGrid() {
    const monday = startOfWeekMonday(selectedWeekDate);
    const sunday = addDays(monday, 6);
    const todayIso = toISODate(new Date());

    weekRangeLabel.textContent =
      `${monday.getMonth() + 1}월 ${monday.getDate()}일 ~ ${sunday.getMonth() + 1}월 ${sunday.getDate()}일`;

    weekGrid.innerHTML = '';

    for (let i = 0; i < 7; i += 1) {
      const dayDate = addDays(monday, i);
      const dayIso = toISODate(dayDate);
      const dayTodos = todos.filter((t) => t.date === dayIso);

      const col = document.createElement('div');
      col.className = 'week-day' + (dayIso === todayIso ? ' week-day--today' : '');

      const header = document.createElement('div');
      header.className = 'week-day-header';
      header.textContent = `${WEEKDAY_LABELS[i]} ${dayDate.getMonth() + 1}/${dayDate.getDate()}`;
      col.appendChild(header);

      const ul = document.createElement('ul');
      ul.className = 'week-day-list';

      if (dayTodos.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'week-day-empty';
        empty.textContent = '할 일 없음';
        ul.appendChild(empty);
      } else {
        dayTodos.forEach((todo) => {
          const li = document.createElement('li');
          li.className = 'week-todo-item' + (todo.done ? ' week-todo-item--done' : '');
          li.dataset.id = todo.id;
          li.textContent = (todo.memo ? '📝 ' : '') + todo.text;
          ul.appendChild(li);
        });
      }

      col.appendChild(ul);
      weekGrid.appendChild(col);
    }
  }

  weekPrevBtn.addEventListener('click', () => {
    selectedWeekDate = addDays(selectedWeekDate, -7);
    renderWeeklyGrid();
  });

  weekNextBtn.addEventListener('click', () => {
    selectedWeekDate = addDays(selectedWeekDate, 7);
    renderWeeklyGrid();
  });

  weekGrid.addEventListener('click', (e) => {
    const item = e.target.closest('.week-todo-item');
    if (!item) return;
    openMemoModal(item.dataset.id);
  });

  /* ---------- 메모 모달 ---------- */

  function openMemoModal(todoId) {
    const todo = todos.find((t) => t.id === todoId);
    if (!todo) return;

    activeMemoTodoId = todoId;
    memoModalTitle.textContent = `메모 - ${todo.text}`;
    memoTextarea.value = todo.memo || '';
    memoModalOverlay.hidden = false;
    memoTextarea.focus();
  }

  function closeMemoModal() {
    memoModalOverlay.hidden = true;
    activeMemoTodoId = null;
  }

  memoSaveBtn.addEventListener('click', () => {
    if (!activeMemoTodoId) return;
    const todo = todos.find((t) => t.id === activeMemoTodoId);
    if (todo) {
      todo.memo = memoTextarea.value.trim();
      saveTodos();
      renderAll();
    }
    closeMemoModal();
  });

  memoCloseBtn.addEventListener('click', closeMemoModal);

  memoModalOverlay.addEventListener('click', (e) => {
    if (e.target === memoModalOverlay) closeMemoModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !memoModalOverlay.hidden) closeMemoModal();
  });

  /* ---------- 뷰 전환 ---------- */

  function switchView(viewName) {
    const views = { today: todayView, daily: dailyView, weekly: weeklyView };
    const navButtons = { today: navToday, daily: navDaily, weekly: navWeekly };

    Object.keys(views).forEach((key) => {
      views[key].hidden = key !== viewName;
      navButtons[key].classList.toggle('view-nav-btn--active', key === viewName);
    });
  }

  navToday.addEventListener('click', () => switchView('today'));
  navDaily.addEventListener('click', () => switchView('daily'));
  navWeekly.addEventListener('click', () => switchView('weekly'));

  /* ---------- 초기화 실행 ---------- */

  updateAddDateDisplay();
  renderAll();
  switchView('today');
});
