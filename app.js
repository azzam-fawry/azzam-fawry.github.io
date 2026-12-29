/* تحصيلات فوري — shared app. Vanilla JS, no build step. */
const SB_URL = 'https://htjdspmsujkajzivuctk.supabase.co';
const SB_KEY = 'sb_publishable_uzvfzxz2BMRgGQjjNbCUSA_eBzi0o9_';
const SESSION_KEY = 'dt.session.v1';
const POLL_MS = 5000;

const BUILD = (((document.querySelector('script[src*="app.js"]') || {}).src || '').match(/v=(\d+)/) || [0, '21'])[1];
const VAPID_PUBLIC = 'BABtKparfXLDkyxEZHodf-K0SA5Efj0LmJCzOMecDjg88Ym7L_qvXnqSfaxAN3XvRv2s9FH8tdgBRsSVDJNS178';
const BELL_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 3a5 5 0 0 0-5 5v3.2L5.4 15a1 1 0 0 0 .9 1.5h11.4a1 1 0 0 0 .9-1.5L17 11.2V8a5 5 0 0 0-5-5Zm0 17.5a2.2 2.2 0 0 0 2.1-1.6H9.9A2.2 2.2 0 0 0 12 20.5Z" fill="currentColor"/></svg>';
const STATUS_WORD = { pending: 'قيد الانتظار', accepted: 'مقبول', rejected: 'مرفوض' };
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const RAIL = [
  { key: 'pending', label: 'قيد الانتظار' },
  { key: 'accepted', label: 'مقبول' },
  { key: 'rejected', label: 'مرفوض' },
  { key: 'archive', label: 'الأرشيف' },
];

const state = {
  shahnBusy: false,
  autoRep: null,
  shahnMsg: null,
  session: null,
  member: null,
  workspace: null,
  tasks: [],
  messages: [],
  filter: 'pending',
  panel: null,
  drafts: new Map(),
  replyTo: {},
  error: '',
  busy: false,
  events: [],
  eventIds: new Set(),
  seenAt: null,
  toast: null,
  toastTimer: null,
  pushOn: false,
  theme: 'dark',
  drawer: false,
  drawerPage: 'settings',
  users: null,
  usersMsg: null,
  addUser: false,
  tempPw: null,
  recoverSent: false,
  bellMark: undefined,
  readIds: new Set(),
  focusEntry: null,
  recoveryMode: false,
  pendingMembers: [],
  accountMsg: '',
  hash: '',
  page: null,
  entries: null,
  doneList: null,
  roles: {},
  cSearch: '',
  cform: false,
  cFormType: 'fawry',
  cMsg: null,
  editEntry: null,
  syncBusy: false, syncReport: null, syncAt: null, syncPreview: null, syncTicked: {},
  editType: 'fawry',
  confirmDelE: null,
  confirmUndo: null,
  rowMsg: null,
  confirmCancel: false,
  pwMsg: null,
  waFiles: [],
  dayState: null,
  dayClosed: null, closeAsk: null, closeBusy: false, closeMsg: '',
  assigns: null, assignPick: null, assignTicks: {}, assignBusy: false, assignMsg: null,
  shahnAt: null,
  finishMsg: null,
  archiveDays: null,
  archiveAll: null,
  archiveDones: null,
  dayView: null,
  dayPick: null,
  dayEntries: null,
  dayDones: null,
  finishData: null,
  accMsg: null,
};

const ar = (v) => String(v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = (iso) => {
  const d = new Date(iso);
  const h = d.getHours();
  return `${ar(h % 12 === 0 ? 12 : h % 12)}:${ar(String(d.getMinutes()).padStart(2, '0'))} ${h < 12 ? 'ص' : 'م'}`;
};
const dayLabel = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const mid = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((mid(today) - mid(d)) / 86400000);
  if (diff === 0) return 'النهاردة';
  if (diff === 1) return 'امبارح';
  return `${ar(d.getDate())} ${MONTHS[d.getMonth()]}`;
};
const $ = (sel, root = document) => root.querySelector(sel);

async function auth(path, body) {
  const res = await fetch(`${SB_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.msg || data.error_description || data.error_description || data.error || 'حصلت مشكلة');
  return data;
}
async function authSession(email, pass) {
  try {
    return await auth('token?grant_type=password', { email, password: pass });
  } catch (first) {
    try {
      await auth('signup', { email, password: pass });
    } catch (e) {
      if (/already|registered|exists/i.test(e.message || '')) throw new Error('الإيميل ده معمول بيه حساب قبل كده — اكتب الباسورد الصح واضغط دخول');
      throw new Error(friendlyError(e.message));
    }
    return await auth('token?grant_type=password', { email, password: pass });
  }
}
function friendlyError(msg) {
  const m = String(msg || '');
  if (/Invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد غلط';
  if (/already|registered|exists/i.test(m)) return 'الإيميل ده معمول بيه حساب قبل كده';
  if (/Password should be at least/i.test(m)) return 'الباسورد قصير — ٦ حروف على الأقل';
  if (/valid email/i.test(m)) return 'اكتب إيميل صح';
  if (/should be different|different from the old/i.test(m)) return 'الباسورد الجديد لازم يختلف عن الباسورد القديم';
  if (/rate limit|too many|over_email_send_rate_limit/i.test(m)) return 'بعتنالك كتير دلوقتي — استنى شوية وجرّب تاني';
  if (/not authorized|Email address not authorized/i.test(m)) return 'الإيميل ده مش مسموح من السيرفر — كلّم إبراهيم';
  if (/الكود مش مظبوط/.test(m)) return 'الكود مش مظبوط';
  return m || 'حصلت مشكلة، جرّب تاني';
}
async function authUser(pass) {
  const res = await fetch(`${SB_URL}/auth/v1/user`, {
    method: 'PUT',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: `Bearer ${state.session.access_token}` },
    body: JSON.stringify({ password: pass }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.msg || data.error_description || data.message || 'حصلت مشكلة');
  return data;
}
async function fetchMe(token) {
  const res = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  const d = await res.json().catch(() => null);
  return d && d.id ? d : null;
}
async function api(path, { method = 'GET', body, prefer } = {}) {
  const headers = { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: `Bearer ${state.session.access_token}` };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401) {
    await refreshSession();
    return api(path, { method, body, prefer });
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && (data.message || data.hint)) || 'حصلت مشكلة في الاتصال');
  return data;
}
async function fn(name, body) {
  const res = await fetch(`${SB_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: `Bearer ${state.session.access_token}` },
    body: JSON.stringify(body || {}),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const msg = (data && data.error) || 'حصلت مشكلة';
    const map = { not_owner: 'الصلاحية دي لصاحب المساحة بس', unauthorized: 'لازم تسجل دخول', bad_input: 'الاسم والإيميل مطلوبين', not_member: 'المستخدم ده مش في المساحة', already_member: 'الإيميل ده في المساحة بالفعل', cannot_remove_self: 'مش تقدر تشيل حسابك انت' };
    throw new Error(map[msg] || msg);
  }
  return data;
}
function saveSession(s) {
  state.session = s;
  state.drawer = false;
  state.panel = null;
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
}
function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s.access_token || !s.expires_at) return null;
    return s;
  } catch { return null; }
}
async function refreshSession() {
  if (!state.session || !state.session.refresh_token) throw new Error('لازم تسجل دخول تاني');
  const data = await auth('token?grant_type=refresh_token', { refresh_token: state.session.refresh_token });
  saveSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000 - 60000,
    user_id: (data.user && data.user.id) || state.session.user_id,
    email: (data.user && data.user.email) || state.session.email,
  });
}
async function ensureSession() {
  if (!state.session) return false;
  if (state.session.expires_at < Date.now()) {
    try { await refreshSession(); } catch (e) { state.session = null; localStorage.removeItem(SESSION_KEY); return false; }
  }
  return true;
}

async function loadMember() {
  const rows = await api(`members?user_id=eq.${state.session.user_id}&select=user_id,workspace_id,name,status,role`);
  state.member = rows[0] || null;
  if (state.member) {
    const ws = await api(`workspaces?id=eq.${state.member.workspace_id}&select=id,name,join_code,created_by,fawry_account,fastpay_account,wa_group`);
    state.workspace = ws[0] || null;
    if (state.workspace && state.workspace.created_by === state.session.user_id) {
      try {
        state.pendingMembers = await api(`members?workspace_id=eq.${state.member.workspace_id}&status=eq.pending&select=user_id,name`);
      } catch { state.pendingMembers = []; }
    } else {
      state.pendingMembers = [];
    }
  }
}
async function loadData() {
  if (!state.member) return false;
  const ws = state.member.workspace_id;
  const results = await Promise.all([
    api(`tasks?workspace_id=eq.${ws}&select=id,title,note,status,done,done_at,created_at,created_by_name&order=created_at.desc`),
    api(`messages?workspace_id=eq.${ws}&select=id,task_id,author_name,body,reply_to,created_at&order=created_at.asc`),
    api(`events?workspace_id=eq.${ws}&select=id,actor_user,actor_name,kind,task_id,body,meta,created_at&order=created_at.desc&limit=40`),
    api(`members?user_id=eq.${state.session.user_id}&select=notifications_seen_at`),
  ]);
  const next = JSON.stringify(results);
  const changed = next !== state.hash;
  state.hash = next;
  state.tasks = results[0];
  state.messages = results[1];
  state.events = results[2] || [];
  state.seenAt = (results[3] && results[3][0] && results[3][0].notifications_seen_at) || null;
  const mine = state.session.user_id;
  const fresh = state.events.filter((e) => !state.eventIds.has(e.id));
  const fromOther = fresh.filter((e) => e.actor_user !== mine);
  state.events.forEach((e) => state.eventIds.add(e.id));
  if (fromOther.length && state.eventIds.size > fresh.length) showToast(toastText(fromOther[0]));
  return changed;
}

async function createTask(title, note) {
  await api('tasks', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      workspace_id: state.member.workspace_id,
      title,
      note: note || '',
      status: 'pending',
      done: false,
      created_by: state.session.user_id,
      created_by_name: state.member.name,
    },
  });
  await sync(true);
}
async function setStatus(id, status) {
  await api(`tasks?id=eq.${id}`, { method: 'PATCH', prefer: 'return=minimal', body: { status } });
  await sync(true);
}
async function markDone(id) {
  await api(`tasks?id=eq.${id}`, { method: 'PATCH', prefer: 'return=minimal', body: { done: true, done_at: new Date().toISOString() } });
  await sync(true);
}
async function restoreTask(id) {
  await api(`tasks?id=eq.${id}`, { method: 'PATCH', prefer: 'return=minimal', body: { done: false, done_at: null } });
  await sync(true);
}
async function deleteTask(id) {
  await api(`messages?task_id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
  await api(`tasks?id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
  await sync(true);
}
async function sendMessage(taskId, body, replyTo) {
  await api('messages', {
    method: 'POST',
    prefer: 'return=minimal',
    body: { workspace_id: state.member.workspace_id, task_id: taskId, author_name: state.member.name, body, reply_to: replyTo || null },
  });
  await sync(true);
}

let pollTimer = null;
async function sync(force) {
  try {
    const changed = await loadData();
    if (changed || force) { renderList(); updateBell(); }
  } catch (err) { console.warn(err.message); }
}
async function syncCollect() {
  if (!state.member || state.page !== 'collect') return;
  if (document.visibilityState !== 'visible') return;
  if (state.confirmUndo) return;
  const ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
  /* لو فيه مبلغ مكتوب ولسه ما اتحفظش، منسيبش التحديث يمسحه */
  const typed = Array.prototype.some.call(document.querySelectorAll('input[id^="cam-"]'), (el) => String(el.value || '').trim() !== '');
  if (typed) return;
  const sig = (list) => JSON.stringify((list || []).map((e) => [e.id, e.collected, e.target, e.carry_in, e.nothing_today, e.pay_vcash, e.pay_insta, e.pay_dep]));
  const before = sig(state.entries);
  try { await loadCollect(); } catch (err) { return; }
  const after = sig(state.entries);
  if (before !== after) renderPage();
}
function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') { sync(false); syncCollect(); }
  }, POLL_MS);
}

function visibleTasks() {
  const f = state.filter;
  return f === 'archive'
    ? state.tasks.filter((t) => t.done).sort((a, b) => new Date(b.done_at || b.created_at) - new Date(a.done_at || a.created_at))
    : state.tasks.filter((t) => !t.done && t.status === f).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}
function counts() {
  const c = { pending: 0, accepted: 0, rejected: 0, archive: 0 };
  state.tasks.forEach((t) => {
    if (t.done) c.archive += 1;
    else if (c[t.status] != null) c[t.status] += 1;
  });
  return c;
}
function msgsFor(taskId) {
  return state.messages.filter((m) => m.task_id === taskId);
}

function taskCard(task) {
  const msgs = msgsFor(task.id);
  const last = msgs[msgs.length - 1];
  const mine = (name) => name === (state.member && state.member.name);
  const draft = state.drafts.get(task.id) || '';
  const quoted = state.replyTo[task.id] ? msgs.find((m) => m.id === state.replyTo[task.id]) : null;
  const thread = msgs.length ? `<div class="dt-thread">${msgs.map((m) => {
    const q = m.reply_to ? msgs.find((x) => x.id === m.reply_to) : null;
    return `<div class="dt-msg${mine(m.author_name) ? ' mine' : ''}">
      <div class="dt-msgname">${esc(m.author_name)}</div>
      ${q ? `<p class="dt-msgquote">« ${esc(q.body)} »</p>` : ''}
      <p class="dt-msgtext">${esc(m.body)}</p>
      <p class="dt-msgtime">${clock(m.created_at)}</p>
      ${task.done ? '' : `<button type="button" class="dt-msgbtn" data-reply="${m.id}" data-task="${task.id}">رد</button>`}
    </div>`;
  }).join('')}</div>` : '';

  const head = `<div class="dt-ctop">
      <span class="dt-ctitle">المهمة اليومية</span>
      ${task.done ? '<span class="dt-chip done">اتنفذت</span>' : `<span class="dt-chip ${task.status}">${STATUS_WORD[task.status]}</span>`}
      <button type="button" class="dt-del" data-del="${task.id}" aria-label="مسح المهمة">✕</button>
    </div>`;

  const body = task.done
    ? `<p class="dt-hint">اتنفذت ${dayLabel(task.done_at || task.created_at)} · ${clock(task.done_at || task.created_at)}</p>
       ${thread}
       <button type="button" class="dt-restore" data-restore="${task.id}">رجّعها للشغل تاني</button>`
    : `<div class="dt-acts">
         <button type="button" class="dt-act ok" aria-pressed="${task.status === 'accepted'}" data-status="accepted" data-task="${task.id}"><i>✓</i> مقبول</button>
         <button type="button" class="dt-act no" aria-pressed="${task.status === 'rejected'}" data-status="rejected" data-task="${task.id}"><i>✕</i> مرفوض</button>
       </div>
       ${quoted ? `<div class="dt-quote"><span>رد على ${esc(quoted.author_name)}: ${esc(quoted.body)}</span><button type="button" data-unreply="${task.id}" aria-label="إلغاء الرد">✕</button></div>` : ''}
       <div class="dt-replywrap">
         <input class="dt-reply" data-input="${task.id}" value="${esc(draft)}" placeholder="${quoted ? 'ردك على ' + esc(quoted.author_name) : 'رد'}" aria-label="اكتب رد">
         <button type="button" class="dt-send" data-send="${task.id}" ${draft.trim() ? '' : 'disabled'}>إرسال</button>
       </div>
       ${thread}
       <button type="button" class="dt-done" data-done="${task.id}" ${task.status === 'accepted' ? '' : 'disabled'}>تم تنفيذ المهمة</button>
       ${task.status === 'accepted' ? '' : '<p class="dt-hint">لما تقبلها، تقدر تسجلها اتنفذت</p>'}
       <div class="dt-cfoot">
         <span class="dt-foot">${last ? `آخر رد ${clock(last.created_at)}` : 'مفيش ردود لسه'}</span>
         <button type="button" class="dt-rcircle" data-focus="${task.id}" aria-label="اكتب رد">رد ${msgs.length ? `<b>${ar(msgs.length)}</b>` : ''}</button>
       </div>`;

  return `<article class="dt-card">
    ${head}
    <h3 class="dt-name">${esc(task.title)}</h3>
    ${task.note ? `<p class="dt-ex">${esc(task.note)}</p>` : ''}
    <p class="dt-meta">أنشأها ${esc(task.created_by_name)} · ${clock(task.created_at)}</p>
    ${body}
  </article>`;
}

function renderList() {
  /* شاشة المهام القديمة اتشالت — الرئيسية بقت شاشة التحصيل */
  const list = $('#dt-list');
  if (list) list.innerHTML = '';
  const head = $('#dt-colhead');
  if (head) head.innerHTML = '';
}

function drawerSettingsHTML() {
  const owner = state.workspace && state.workspace.created_by === state.session.user_id;
  const pend = owner && state.pendingMembers.length
    ? `<div class="dt-pend"><p class="dt-label">طلبات انضمام (${ar(state.pendingMembers.length)})</p>${state.pendingMembers.map((m) => `<div class="dt-pendrow"><b>${esc(m.name)}</b><span class="dt-pendbtns"><button type="button" class="dt-mini ok" data-approve="${m.user_id}">قبول</button><button type="button" class="dt-mini no" data-reject="${m.user_id}">رفض</button></span></div>`).join('')}</div>`
    : '';
  return `<div class="dt-drawer-head"><b>القائمة</b><button type="button" class="dt-drawer-x" data-drawer-close aria-label="قفل">✕</button></div>
    <div class="dt-drawer-body">
      <button type="button" class="dt-row" data-push><span>الإشعارات</span><i class="${state.pushOn ? 'on' : ''}">${state.pushOn ? 'مفعّل' : 'شغّل الإشعارات'}</i></button>
      <p class="dt-note dt-pushnote">${state.pushOn ? 'الإشعارات مفعّلة على الجهاز ده' : 'الإشعارات مش مفعّلة على الجهاز ده — دوس «شغّل الإشعارات» فوق الأول'}</p>
      <button type="button" class="dt-row" data-testpush><span>جرّب إشعار</span><i class="${state.pushOn ? '' : 'off'}">${state.pushOn ? 'ابعت' : 'لازم تشغيل'}</i></button>
      <button type="button" class="dt-row" data-account><span>بيانات الحساب</span><i>‹</i></button>
      <button type="button" class="dt-row" data-theme-toggle><span>الوضع</span><i>${state.theme === 'light' ? 'نهاري' : 'ليلي'}</i></button>
      ${isOwner() ? '<button type="button" class="dt-row" data-users><span>المستخدمين</span><i>‹</i></button>' : ''}
      <button type="button" class="dt-row" data-setacc><span>الإعدادات</span><i>‹</i></button>
      ${myRole() === 'admin' ? `<div class="dt-row dt-rowcode"><span>كود الدعوة</span><b>${esc(state.workspace ? state.workspace.join_code : '')}</b><button type="button" class="dt-send" data-copy-code>انسخ</button></div>
      <p class="dt-note">الكود مش بيدخّل حد لوحده — أي حد بيدخله بيبعتلك طلب، وانت اللي تقبل أو ترفض.</p>` : ''}
      ${state.accountMsg ? `<p class="dt-error">${esc(state.accountMsg.text)}</p>` : ''}
      ${pend}
      <div class="dt-rowbtns" style="margin-top:14px"><button type="button" class="dt-ghost" data-signout>تسجيل خروج</button></div>
      <p class="dt-ver">نسخة ${esc(BUILD)}</p>
    </div>`;
}

/* كل حاجة تحت «المستخدمين» بقت جوه شاشة «الإعدادات» دي */
function drawerSetaccHTML() {
  return `<div class="dt-drawer-head"><b>الإعدادات</b><button type="button" class="dt-drawer-x" data-settings aria-label="رجوع">‹</button></div>
    <div class="dt-drawer-body">
      ${myRole() === 'admin' ? `<button type="button" class="dt-row" data-backup><span>نسخة احتياطية</span><i>${state.bkBusy ? '…' : 'نزّل'}</i></button>
      <button type="button" class="dt-row" data-restore><span>استعادة من نسخة</span><i>‹</i></button>
      ${state.bkMsg ? `<p class="${state.bkMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.bkMsg.text)}</p>` : ''}
      <p class="dt-note">النسخة ملف إكسل فيه التجار والتحصيلات والأرشيف — احتفظ بيه بره الموبايل.</p>` : ''}
      ${isOwnerOrAdmin() ? `<div class="dt-accs">
        <p class="dt-label">حساب تحصيل فوري</p>
        <input id="acc-fawry" class="dt-field" dir="ltr" inputmode="numeric" placeholder="اكتب رقم حساب فوري" value="${esc(state.workspace && state.workspace.fawry_account ? state.workspace.fawry_account : '')}">
        <div class="dt-gap"></div>
        <p class="dt-label">حساب تحصيل فاست باي</p>
        <input id="acc-fast" class="dt-field" dir="ltr" inputmode="numeric" placeholder="اكتب رقم حساب فاست باي" value="${esc(state.workspace && state.workspace.fastpay_account ? state.workspace.fastpay_account : '')}">
        ${state.accMsg ? `<p class="${state.accMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.accMsg.text)}</p>` : ''}
        <div class="dt-gap"></div>
        <p class="dt-label">رابط جروب واتساب (اختياري)</p>
        <input id="acc-wa" class="dt-field" dir="ltr" placeholder="https://chat.whatsapp.com/..." value="${esc(state.workspace && state.workspace.wa_group ? state.workspace.wa_group : '')}">
        <div class="dt-rowbtns" style="margin-top:8px"><button type="button" class="dt-primary" data-saveacc>حفظ أرقام الحسابات</button></div>
      </div>` : ''}
      <div class="dt-accs" style="margin-top:12px">
        <p class="dt-label">تغيير كلمة المرور</p>
        <input id="pw-cur" class="dt-field" type="password" dir="ltr" placeholder="الباسورد الحالي" autocomplete="current-password">
        <div class="dt-gap"></div>
        <input id="pw-new" class="dt-field" type="password" dir="ltr" placeholder="الباسورد الجديد" autocomplete="new-password">
        <div class="dt-gap"></div>
        <input id="pw-new2" class="dt-field" type="password" dir="ltr" placeholder="تأكيد الباسورد الجديد" autocomplete="new-password">
        <div class="dt-rowbtns" style="margin-top:8px"><button type="button" class="dt-primary" data-savepw>احفظ الباسورد</button></div>
      </div>
      ${state.pwMsg ? `<p class="${state.pwMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.pwMsg.text)}</p>` : ''}
    </div>`;
}
function drawerAccountHTML() {
  return `<div class="dt-drawer-head"><b>بيانات الحساب</b><button type="button" class="dt-drawer-x" data-settings aria-label="رجوع">‹</button></div>
    <div class="dt-drawer-body">
      <p class="dt-label">الاسم</p>
      <div class="dt-field">${esc(state.member ? state.member.name : '')}</div>
      <div class="dt-gap"></div>
      <p class="dt-label">الإيميل</p>
      <div class="dt-field" dir="ltr">${esc(state.session ? state.session.email : '')}</div>
      <div class="dt-gap"></div>
      <p class="dt-label">تغيير كلمة المرور</p>
      <input id="pw-new" class="dt-field" type="password" placeholder="كلمة المرور الجديدة" autocomplete="new-password">
      <div class="dt-gap"></div>
      <input id="pw-new2" class="dt-field" type="password" placeholder="تأكيد كلمة المرور" autocomplete="new-password">
      ${state.accountMsg ? `<p class="${state.accountMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.accountMsg.text)}</p>` : ''}
      <div class="dt-rowbtns" style="margin-top:12px"><button type="button" class="dt-primary" data-pw>حفظ كلمة المرور</button></div>
    </div>`;
}
function isOwner() {
  return !!(state.workspace && state.session && state.workspace.created_by === state.session.user_id);
}
function isOwnerOrAdmin() {
  try { return myRole() === 'admin'; } catch { return false; }
}
function myRole() {
  if (isOwner()) return 'admin';
  return (state.member && state.member.role) || 'member';
}
function canCollect() {
  const r = myRole();
  return r === 'admin' || r === 'collector';
}
async function saveAssign() {
  if (myRole() !== 'admin' || state.assignBusy || !state.assignPick || !state.member) return;
  state.assignBusy = true; state.assignMsg = null; renderDrawer();
  try {
    const ws = state.member.workspace_id, day = cairoToday(), rep = state.assignPick;
    const picked = Object.keys(state.assignTicks || {});
    await api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&user_id=eq.' + rep, { method: 'DELETE', prefer: 'return=minimal' });
    if (picked.length) {
      await api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&entry_id=in.(' + picked.join(',') + ')', { method: 'DELETE', prefer: 'return=minimal' });
      const body = picked.map((id) => ({ workspace_id: ws, day, entry_id: id, user_id: rep }));
      await api('day_assign', { method: 'POST', prefer: 'return=minimal', body });
    }
    state.assigns = await api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=entry_id,user_id');
    state.assignMsg = { ok: true, text: 'التوزيع اتحفظ — ' + ar(picked.length) + ' تاجر' };
    renderPage(true);
  } catch (e) {
    state.assignMsg = { ok: false, text: friendlyError(e.message) };
  }
  state.assignBusy = false;
  renderDrawer();
}
function assignSectionHTML() {
  const roles = state.roles || {};
  const reps = (state.users || []).filter((u) => u.status === 'active' && roles[u.user_id] === 'collector');
  const names = {};
  (state.users || []).forEach((u) => { names[u.user_id] = u.name || ''; });
  const assigned = myAssignMap();
  const entries = state.entries || [];
  const rowsHTML = entries.map((e) => {
    const who = assigned[e.id] ? (names[assigned[e.id]] || 'مندوب') : '';
    return `<label style="display:flex;align-items:center;gap:9px;padding:8px 4px;border-bottom:1px solid rgb(var(--ink) / .07);cursor:pointer">
      <input type="checkbox" data-assigntick="${e.id}" ${state.assignTicks[e.id] ? 'checked' : ''} style="width:19px;height:19px;flex:none;accent-color:#34d399">
      <span style="flex:1;min-width:0"><b style="font-size:13px">${esc(e.merchant_name)}</b> ${entryTypeTag(e.type)}</span>
      <span style="font-size:11px;opacity:.65">${esc(who)}</span>
    </label>`;
  }).join('');
  return `<section class="dt-sheet" style="margin-top:14px">
    <div class="dt-sheethead"><b>توزيع تجار النهاردة</b></div>
    <p class="dt-note">اختار المندوب، علّم على تجاره، واحفظ. التاجر الواحد لمندوب واحد بس، واللي مش متعلّم مش هيظهر لحد غيرك.</p>
    <div class="dt-rowbtns" style="flex-wrap:wrap;gap:6px;justify-content:flex-start">
      ${reps.length ? reps.map((u) => `<button type="button" class="dt-mini ${state.assignPick === u.user_id ? 'ok' : ''}" data-assignpick="${u.user_id}">${esc(u.name || 'مندوب')}</button>`).join('') : '<p class="dt-note">مفيش مندوبين متسجلين. حوّل حد لـ«مندوب» من فوق الأول.</p>'}
    </div>
    ${state.assignPick ? `
      <div style="max-height:44vh;overflow:auto;margin-top:10px">${rowsHTML || '<p class="dt-note">مفيش تجار النهاردة.</p>'}</div>
      <div class="dt-rowbtns"><button type="button" class="dt-primary" data-assignsave ${state.assignBusy ? 'disabled' : ''}>${state.assignBusy ? 'بيحفظ…' : 'احفظ التوزيع'}</button></div>
      ${state.assignMsg ? `<p class="${state.assignMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.assignMsg.text)}</p>` : ''}
    ` : '<p class="dt-note" style="margin-top:8px">اختار مندوب الأول.</p>'}
  </section>`;
}
function usersHTML() {
  const rows = (state.users || []).map((u) => `<div class="dt-user">
      <div class="dt-user-top"><b>${esc(u.name)}</b><span class="dt-pill ${u.status === 'active' ? 'ok' : ''}">${u.status === 'active' ? 'مقبول' : 'قيد الانتظار'}</span></div>
      <div class="dt-user-mail" dir="ltr">${esc(u.email)}</div>
      <div class="dt-user-meta">انضم ${dayLabel(u.joined)} · الإشعارات ${u.notifications ? 'مفعّلة' : 'مقفولة'}</div>
      ${u.self || !isOwner() ? `<div class="dt-user-meta">${(state.roles[u.user_id] === 'admin' || u.self) ? 'أدمن' : state.roles[u.user_id] === 'collector' ? 'مندوب' : 'عضو عادي'}</div>` : `<div class="dt-roles">${[['member', 'عضو'], ['collector', 'مندوب'], ['admin', 'أدمن']].map(([k, l]) => `<button type="button" class="dt-mini ${(state.roles[u.user_id] || 'member') === k ? 'ok' : ''}" data-setrole="${u.user_id}" data-role="${k}">${l}</button>`).join('')}</div>`}
      ${u.self ? '<div class="dt-user-meta">ده حسابك</div>' : `<div class="dt-user-btns"><button type="button" class="dt-mini" data-sendlink="${u.user_id}" data-email="${esc(u.email)}">ابعت لينك استرجاع</button><button type="button" class="dt-mini no" data-userremove="${u.user_id}">إزالة</button></div>`}
    </div>`).join('');
  return `<div class="dt-drawer-head"><b>المستخدمين</b><button type="button" class="dt-drawer-x" data-settings aria-label="رجوع">‹</button></div>
    <div class="dt-drawer-body">
      ${state.tempPw ? `<div class="dt-temp">
        <p class="dt-label">كود مؤقت ${state.tempPw.name ? 'لـ ' + esc(state.tempPw.name) : (state.tempPw.email ? 'لـ ' + esc(state.tempPw.email) : '')}</p>
        <div class="dt-temp-row"><b class="dt-code" dir="ltr">${esc(state.tempPw.code || state.tempPw.password || '')}</b><button type="button" class="dt-send" data-copytemp>انسخ</button></div>
        <a class="dt-wabtn" style="margin-top:8px" target="_blank" rel="noopener" href="${esc(waHref('كود الدخول المؤقت بتاعك على تحصيلات فوري: ' + (state.tempPw.code || state.tempPw.password || '') + '\nادخل بيه وبعدين التطبيق هيطلب منك باسورد جديد.'))}">ابعت على واتساب</a>
        <p class="dt-note">الكود بيظهر مرة واحدة. المندوب بيدخل بيه والتطبيق بيطلب منه باسورد جديد على طول.</p>
      </div>` : ''}
      ${state.addUser ? `<div class="dt-adduser">
        <p class="dt-label">إضافة مستخدم</p>
        <input id="nu-name" class="dt-field" placeholder="الاسم" autocomplete="off">
        <div class="dt-gap"></div>
        <input id="nu-email" class="dt-field" placeholder="الإيميل" dir="ltr" autocomplete="off" inputmode="email">
        <p class="dt-note">اكتب إيميل شغال بيفتحه صاحبه — عليه بيوصل لينك استرجاع الباسورد لو نسيها.</p>
        <div class="dt-rowbtns" style="margin-top:10px"><button type="button" class="dt-primary" data-usercreate>${state.usersBusy ? 'بيتعمل…' : 'اعمل الحساب'}</button><button type="button" class="dt-ghost" data-usercancel>إلغاء</button></div>
      </div>` : ''}
      ${state.usersMsg ? `<p class="${state.usersMsg.ok ? 'dt-note' : 'dt-error'}">${esc(state.usersMsg.text)}</p>` : ''}
      ${state.usersBusy && !state.users ? '<p class="dt-note">بيحمّل…</p>' : (rows || (state.users ? '<p class="dt-note">مفيش مستخدمين لسه.</p>' : ''))}
      ${state.addUser ? '' : '<div class="dt-rowbtns" style="margin-top:12px"><button type="button" class="dt-primary" data-useradd>إضافة مستخدم</button></div>'}
    </div>`;
}
function renderDrawer() {
  const bar = document.querySelector('.dt-bar');
  if (bar) document.documentElement.style.setProperty('--bar-h', Math.round(bar.getBoundingClientRect().bottom) + 'px');
  const d = $('#dt-drawer');
  if (!d) return;
  const panel = $('#dt-drawer-panel');
  if (panel) panel.innerHTML = state.drawerPage === 'account' ? drawerAccountHTML() : (state.drawerPage === 'users' ? usersHTML() : (state.drawerPage === 'restore' ? drawerRestoreHTML() : (state.drawerPage === 'setacc' ? drawerSetaccHTML() : (state.drawerPage === 'sync' ? drawerSyncHTML() : drawerSettingsHTML()))));
  d.classList.toggle('open', !!state.drawer);
  d.setAttribute('aria-hidden', state.drawer ? 'false' : 'true');
}
function renderPanel() {
  const box = $('#dt-panel');
  if (!box) return;
  if (state.panel === 'new') {
    box.innerHTML = `<section class="dt-sheet" aria-label="مهمة جديدة">
      <div class="dt-sheethead"><b>مهمة جديدة</b><button type="button" data-close-panel>إلغاء</button></div>
      <label class="dt-label" for="dt-title">المهمة اليومية</label>
      <input id="dt-title" class="dt-field" placeholder="مثال: توريد فلوس" autocomplete="off">
      <div class="dt-gap"></div>
      <label class="dt-label" for="dt-note">مثال أو تفاصيل (اختياري)</label>
      <input id="dt-note" class="dt-field" placeholder="مثال: من الفرع للخزنة قبل ١٢" autocomplete="off">
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns">
        <button type="button" class="dt-primary" data-create ${state.busy ? 'disabled' : ''}>إضافة المهمة</button>
        <button type="button" class="dt-ghost" data-close-panel>إلغاء</button>
      </div>
    </section>`;
    const t = $('#dt-title');
    if (t) t.focus();
  } else if (state.panel === 'done') {
    const mine = (state.doneList || []).find((x) => x.user_id === state.session.user_id) || {};
    const r = state.finishData || {
      total: mine.total || 0, count: mine.count_entries || 0,
      fawry: mine.fawry_total || 0, fastpay: mine.fastpay_total || 0,
    };
    const fw = state.workspace && state.workspace.fawry_account;
    const fp = state.workspace && state.workspace.fastpay_account;
    box.innerHTML = `<section class="dt-sheet" aria-label="خلصت تحصيل">
      <div class="dt-sheethead"><b>خلصت تحصيل ✓</b></div>
      <div class="dt-donepop">
        <p class="dt-dephead2">اعمل إيداع على الحساب</p>
        <div class="dt-doneblock">
          <span>تحصيلات فوري</span>
          <b>${money(r.fawry || 0)} <i>ج.م</i></b>
          <p>رقم الحساب <b dir="ltr">${fw ? esc(fw) : 'لسه متسجلش'}</b></p>
        </div>
        <div class="dt-doneblock fast">
          <span>تحصيلات فاست باي</span>
          <b>${money(r.fastpay || 0)} <i>ج.م</i></b>
          <p>رقم الحساب <b dir="ltr">${fp ? esc(fp) : 'لسه متسجلش'}</b></p>
        </div>
        <div class="dt-donetot">إجمالي النهاردة <b>${money(r.total || 0)} ج.م</b> · ${ar(r.count || 0)} تاجر</div>
        <div class="dt-doneacts">
          <button type="button" class="dt-wabtn" data-wa>صور الإيداع وابعتها على واتس</button>
          <button type="button" class="dt-ghost" data-close-panel>إغلاق</button>
        </div>
      </div>
    </section>`;
  } else if (state.panel === 'bell') {
    const admin = isOwnerOrAdmin();
    const me = state.session ? state.session.user_id : '';
    let evs = state.events || [];
    if (!admin) evs = evs.filter((e) => e.kind === 'collect_new' || e.actor_user === me);
    const rows = evs.slice(0, 40).map((e) => {
      const l = eventLine(e);
      const meta = e.meta || {};
      const waiting = e.kind === 'collect_done' && meta.needs_deposit;
      const fresh = e.actor_user !== me && !state.readIds.has(e.id);
      const chip = waiting ? '<span class="dt-notif-chip">مستني إيداع</span>'
        : e.kind === 'collect_deposited' ? '<span class="dt-notif-chip ok">اتأكد الإيداع</span>'
        : e.kind === 'collect_cancelled' ? '<span class="dt-notif-chip off">ملغي</span>'
        : e.kind === 'collect_nothing' ? '<span class="dt-notif-chip off">مفيش النهارده</span>' : '';
      const dot = fresh ? '<span class="dt-notif-new">جديد</span>' : '';
      const dep = (waiting && admin) ? `<button type="button" class="dt-mini ok dt-depok" data-depok="${e.id}">تم الإيداع</button>` : '';
      return `<div class="dt-notif${waiting ? ' waiting' : ''}${fresh ? ' fresh' : ''}">
        <button type="button" class="dt-notif-tap" data-ntap="${e.id}">
          <span class="dt-notif-t">${esc(l.t)}${dot}${chip}</span>
          ${l.b ? `<span class="dt-notif-b">${esc(l.b)}</span>` : ''}
          <span class="dt-notif-m">${clock(e.created_at)} · ${dayLabel(e.created_at)}</span>
        </button>${dep}
      </div>`;
    }).join('');
    box.innerHTML = `<section class="dt-sheet" aria-label="الإشعارات">
      <div class="dt-sheethead"><b>الإشعارات</b><button type="button" data-close-panel>قفل</button></div>
      ${rows || '<p class="dt-note">مفيش إشعارات لسه.</p>'}
    </section>`;

  } else if (state.panel === 'wa') {
    const mine = (state.doneList || []).find((x) => x.user_id === state.session.user_id) || {};
    const text = depositMessage(mine);
    box.innerHTML = `<section class="dt-sheet" aria-label="الرسالة">
      <div class="dt-sheethead"><b>الرسالة اللي هتتبعت</b><button type="button" data-close-panel>قفل</button></div>
      <pre class="dt-waprev">${esc(text)}</pre>
      <label class="dt-wapick">
        <input type="file" accept="image/*" multiple data-wafile>
        <span>اختار صورة إيداع</span>
      </label>
      <label class="dt-wapick">
        <input type="file" accept="image/*" capture="environment" data-wafile>
        <span>التقاط صورة</span>
      </label>
      ${(state.waFiles || []).length ? `<div class="dt-wathumbs">${state.waFiles.map((f, i) => `<a href="${f.url}" download="deposit-${i + 1}.jpg"><img src="${f.url}" alt=""></a>`).join('')}<span>${ar(state.waFiles.length)} صورة — دوس عليها تنزّلها</span></div>` : ''}
      <button type="button" class="dt-primary dt-wago" data-washare>ابعت على واتس</button>
      <a class="dt-wafallback" href="${esc(waHref(text))}" target="_blank" rel="noopener">أو افتح واتس بالرسالة لوحدها</a>
      <p class="dt-depnote">${(state.waFiles || []).length ? 'هيفتح شير الموبايل بالصورة — اختار واتساب وبعدها جروب «تحصيلات فوري».' : 'اختار جروب «تحصيلات فوري» وابعت.'}</p>
    </section>`;
  } else {
    box.innerHTML = '';
  }
}

function toastText(e) {
  const who = e.actor_name || 'الطرف التاني';
  if (e.kind === 'task') return `مهمة جديدة من ${who}`;
  if (e.kind === 'msg') return `رد جديد من ${who}`;
  if (e.kind === 'accepted') return 'المهمة اتقبلت';
  if (e.kind === 'rejected') return 'المهمة اترفضت';
  if (e.kind === 'done') return 'مهمة اتنفذت';
  if (e.kind === 'reminder') return 'تنبيه تحصيل';
  if (e.kind === 'collect_done') return 'المندوب خلّص تحصيل';
  if (e.kind === 'collect_cancelled') return 'المندوب لغى التحصيل';
  if (e.kind === 'collect_entry') return 'المندوب سجّل تحصيل جديد';
  if (e.kind === 'collect_deposited') return 'الإيداع اتأكد';
  if (e.kind === 'collect_nothing') return 'المندوب عدّى على تاجر ومحصّلش';
  return 'فيه تحديث جديد';
}
function eventLine(e) {
  const who = e.actor_name || 'الطرف التاني';
  if (e.kind === 'task') return { t: `مهمة جديدة من ${who}`, b: e.body };
  if (e.kind === 'msg') return { t: `رد من ${who}`, b: e.body };
  if (e.kind === 'accepted') return { t: 'المهمة اتقبلت', b: e.body };
  if (e.kind === 'rejected') return { t: 'المهمة اترفضت', b: e.body };
  if (e.kind === 'done') return { t: 'مهمة اتنفذت', b: e.body };
  if (e.kind === 'reminder') return { t: 'تنبيه تحصيل', b: e.body };
  if (e.kind === 'collect_new') return { t: 'تم إضافة تحصيل جديد', b: e.body };
  if (e.kind === 'collect_entry') return { t: 'تحصيل جديد', b: ar(e.body || '') };
  if (e.kind === 'collect_done') return { t: 'خلص تحصيل', b: ar(e.body || '') };
  if (e.kind === 'collect_cancelled') return { t: 'لغى التحصيل', b: ar(e.body || '') };
  if (e.kind === 'collect_deposited') return { t: 'اتأكد الإيداع', b: ar(e.body || '') };
  if (e.kind === 'collect_nothing') return { t: 'عدّى ومحصّلش', b: ar(e.body || '') };
  return { t: 'تحديث', b: e.body };
}
function unreadCount() {
  const me = state.session ? state.session.user_id : '';
  return (state.events || []).filter((e) => e.actor_user !== me && !state.readIds.has(e.id)).length;
}
function readKey() { return 'dt.read.' + (state.session ? state.session.user_id : 'anon'); }
function loadRead() {
  try { state.readIds = new Set(JSON.parse(localStorage.getItem(readKey()) || '[]')); }
  catch { state.readIds = new Set(); }
}
function markReadOne(id) {
  state.readIds.add(id);
  try { localStorage.setItem(readKey(), JSON.stringify([...state.readIds].slice(-500))); } catch (e) {}
  updateBell();
}
function urlB64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
async function pushReady() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return !!sub;
  } catch { return false; }
}
function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
function pushBlockReason() {
  if (!pushSupported()) {
    if (isIOS()) return 'على الآيفون: ضيف التطبيق للشاشة الرئيسية الأول، وبعدين افتحه من الأيقونة وشغّل الإشعارات من هنا';
    return 'المتصفح ده مش بيدعم الإشعارات';
  }
  if (isIOS() && !isStandalone()) return 'على الآيفون: ضيف التطبيق للشاشة الرئيسية الأول، وبعدين افتحه من الأيقونة وشغّل الإشعارات من هنا';
  if (Notification.permission === 'denied') return 'الإشعارات مقفولة من إعدادات المتصفح — افتحها وارجع';
  return '';
}
async function saveSub(sub) {
  const j = sub.toJSON();
  await api('push_subs?on_conflict=endpoint', {
    method: 'POST',
    body: {
      user_id: state.session.user_id,
      workspace_id: state.member.workspace_id,
      endpoint: j.endpoint,
      p256dh: j.keys.p256dh,
      auth: j.keys.auth,
      user_agent: navigator.userAgent.slice(0, 300),
    },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}
async function localSub() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch { return null; }
}
async function enablePush(opts) {
  const silent = !!(opts && opts.silent);
  state.error = '';
  try {
    const block = pushBlockReason();
    if (block) throw new Error(block);
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('لازم تسمح بالإشعارات');
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC) });
    }
    await saveSub(sub);
    state.pushOn = true;
    state.accountMsg = { ok: true, text: 'الإشعارات اتشغلت' };
    renderDrawer();
    if (!silent) showToast('الإشعارات اتشغلت');
  } catch (e) {
    state.pushOn = false;
    if (!silent) {
      state.accountMsg = { ok: false, text: e.message || 'حصلت مشكلة' };
      state.drawerPage = 'settings';
      renderDrawer();
    }
  }
}
async function testPush() {
  try {
    const sub = await localSub();
    if (!sub) throw new Error('مفيش اشتراك إشعارات على الجهاز ده — دوس «شغّل الإشعارات» الأول');
    await saveSub(sub);
    state.pushOn = true;
    await api('rpc/test_push', { method: 'POST', body: {}, prefer: 'return=minimal' });
    state.accountMsg = { ok: true, text: 'اتبعت إشعار تجريبي — استنى ثانية' };
    renderDrawer();
  } catch (e) {
    state.accountMsg = { ok: false, text: e.message || 'مش عارف أبعت' };
    renderDrawer();
  }
}
async function loadUsers(keepTemp) {
  state.usersBusy = true;
  renderDrawer();
  try {
    const r = await fn('admin', { action: 'list' });
    state.users = r.users || [];
    try {
      const mr = await api(`members?workspace_id=eq.${state.member.workspace_id}&select=user_id,role`);
      const map = {};
      (mr || []).forEach((x) => { map[x.user_id] = x.role; });
      state.roles = map;
    } catch { state.roles = {}; }
    if (!keepTemp) state.tempPw = null;
  } catch (e) {
    state.users = [];
    state.usersMsg = { ok: false, text: e.message };
  }
  state.usersBusy = false;
  renderDrawer();
}
function bellBtn() {
  const n = unreadCount();
  return `<button type="button" class="dt-bell" aria-label="الإشعارات" data-bell>${BELL_SVG}${n ? `<b>${ar(n)}</b>` : ''}</button>`;
}
function updateBell() {
  const n = unreadCount();
  document.querySelectorAll('[data-bell]').forEach((b) => { b.innerHTML = BELL_SVG + (n ? `<b>${ar(n)}</b>` : ''); });
}
function showToast(text) {
  state.toast = text;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { state.toast = null; renderApp(); }, 3000);
  renderApp();
}
async function markSeen() {
  const now = new Date().toISOString();
  state.seenAt = now;
  try {
    await api(`members?user_id=eq.${state.session.user_id}`, { method: 'PATCH', body: { notifications_seen_at: now }, prefer: 'return=minimal' });
  } catch (e) { console.warn(e.message); }
  renderApp();
}

function shell() {
  const c = counts();
  return `<div class="dt-app">
    ${state.toast ? `<div class="dt-toast" role="status">${esc(state.toast)}</div>` : ''}
    <header class="dt-bar">
      <div class="dt-barstart">
        <button type="button" class="dt-menubtn" aria-label="الإعدادات" data-menu><i></i><i></i><i></i></button>
        <div class="dt-titles">
          <h1 class="dt-t1">تحصيلات فوري</h1>
        </div>
      </div>
    </header>
    <div class="dt-panels" id="dt-panel"></div>
    <div class="dt-body">
      <main class="dt-col">
        <div class="dt-colhead" id="dt-colhead"></div>
        <div id="dt-list"></div>
      </main>
    </div>
    <p class="dt-saved">محفوظ على السيرفر · بتتكلم كـ ${esc(state.member ? state.member.name : '')}</p>
    <div class="dt-drawer" id="dt-drawer" aria-hidden="true">
      <div class="dt-drawer-scrim" data-drawer-close></div>
      <aside class="dt-drawer-panel" id="dt-drawer-panel"></aside>
    </div>
    <div id="dt-page"></div>
  </div>`;
}

function renderApp() {
  const root = $('#app');
  root.className = '';
  root.innerHTML = shell();
  renderPanel();
  renderList();
  renderDrawer();
  renderPage();
}

function renderAuth(mode) {
  const isJoin = mode === 'join';
  const isNew = mode === 'new';
  const root = $('#app');
  root.className = '';
  root.innerHTML = `<div class="dt-app"><div class="dt-auth">
    <div class="dt-titles" style="margin-bottom:18px">
      <h1 class="dt-t1">تحصيلات فوري</h1>
    </div>
    <section class="dt-sheet">
      <div class="dt-sheethead"><b>${isJoin ? 'دخول بكود دعوة' : isNew ? 'حساب جديد' : 'تسجيل دخول'}</b></div>
      <label class="dt-label" for="a-email">الإيميل</label>
      <input id="a-email" class="dt-field" type="email" inputmode="email" autocomplete="email" dir="ltr">
      <div class="dt-gap"></div>
      <label class="dt-label" for="a-pass">الباسورد</label>
      <input id="a-pass" class="dt-field" type="password" autocomplete="current-password" dir="ltr">
      <p class="dt-forgot"><button type="button" class="dt-link" data-forgot>نسيت كلمة المرور؟</button></p>
      ${isJoin ? `<div class="dt-gap"></div><label class="dt-label" for="a-name">اسمك</label><input id="a-name" class="dt-field" placeholder="مثال: محمد" autocomplete="off"><div class="dt-gap"></div><label class="dt-label" for="a-code">كود الدعوة</label><input id="a-code" class="dt-field" dir="ltr" autocomplete="off">` : ''}
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns">
        <button type="button" class="dt-primary" data-auth="${isJoin ? 'join' : isNew ? 'create' : 'signin'}" ${state.busy ? 'disabled' : ''}>${isJoin || !isNew ? 'دخول' : 'اعمل حساب'}</button>
      </div>
      <p class="dt-note">${isJoin ? 'الكود من هيما.' : isNew ? 'اكتب إيميلك وباسورد تفتكرها.' : 'أول مرة؟ اعمل حساب جديد من تحت.'}</p>
    </section>
    <div class="dt-rowbtns">
      <button type="button" class="dt-ghost" data-auth="signup">حساب جديد</button>
      <button type="button" class="dt-ghost" data-auth="joinform">عندي كود دعوة</button>
    </div>
    <p class="dt-saved">المهام بتتخزن على سيرفر، وبتظهر عند الطرف التاني أول ما تفتح.</p>
  </div></div>`;
}

async function anonRpc(name, body) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.hint || data.error || 'حصلت مشكلة');
  return data;
}
function pwError(msg) {
  const m = String(msg || '');
  if (/bad_code/.test(m)) return 'الكود غلط — اتأكد من الأرقام الستة';
  if (/locked/.test(m)) return 'جرّبت كتير — استنى ربع ساعة وجرّب تاني';
  if (/no_account/.test(m)) return 'مفيش حساب بالإيميل ده';
  if (/no_recovery/.test(m)) return 'مفيش كود استرجاع متسجل للحساب ده — سجّله من الإعدادات وانت داخل';
  if (/weak_password|at least/i.test(m)) return 'الباسورد الجديد ٦ حروف على الأقل';
  if (/wrong_password|Invalid login credentials/i.test(m)) return 'الباسورد غلط';
  if (/bad_confirm/.test(m)) return 'الباسورد الجديد مش زي التأكيد';
  return friendlyError(m);
}
async function sendResetEmail(email) {
  const url = `${SB_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + '/')}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.msg || d.error_description || d.error || ('http_' + res.status));
  }
  return true;
}
function takeRecoveryFromUrl() {
  const raw = (location.hash || '').replace(/^#/, '');
  if (!raw) return null;
  const q = new URLSearchParams(raw);
  const type = q.get('type') || '';
  const errDesc = q.get('error_description') || q.get('error');
  const at = q.get('access_token');
  if (!at && !errDesc) return null;
  if (type && type !== 'recovery') return null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (!at) return { error: 'اللينك ده مش صالح أو انتهت صلاحيته — اطلب لينك جديد' };
  const exp = Number(q.get('expires_in') || 3600);
  return {
    session: {
      access_token: at,
      refresh_token: q.get('refresh_token') || '',
      expires_at: Date.now() + exp * 1000 - 60000,
      user_id: '',
      email: '',
    },
  };
}
function renderRecover() {
  const root = $('#app');
  root.className = '';
  if (state.recoverSent) {
    root.innerHTML = `<div class="dt-app"><div class="dt-auth">
      <div class="dt-titles" style="margin-bottom:18px"><h1 class="dt-t1">استرجاع كلمة المرور</h1></div>
      <section class="dt-sheet">
        <div class="dt-sheethead"><b>اتبعتلك لينك على إيميلك</b></div>
        <p class="dt-note">افتح الإيميل واضغط على اللينك، وهترجع هنا على طول تحط باسورد جديد.</p>
        <p class="dt-note">مش لاقيه؟ بص في الـ Spam، أو استنى دقيقة وجرّب تاني.</p>
      </section>
      <div class="dt-rowbtns"><button type="button" class="dt-ghost" data-recover-back>رجوع لتسجيل الدخول</button></div>
    </div></div>`;
    return;
  }
  root.innerHTML = `<div class="dt-app"><div class="dt-auth">
    <div class="dt-titles" style="margin-bottom:18px"><h1 class="dt-t1">استرجاع كلمة المرور</h1></div>
    <section class="dt-sheet">
      <div class="dt-sheethead"><b>نسيت الباسورد؟</b></div>
      <p class="dt-note">اكتب إيميلك اللي بتدخل بيه، وهنبعتلك لينك تعمل بيه باسورد جديد.</p>
      <label class="dt-label" for="r-email">الإيميل</label>
      <input id="r-email" class="dt-field" dir="ltr" inputmode="email" autocomplete="email">
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns"><button type="button" class="dt-primary" data-recover-send ${state.busy ? 'disabled' : ''}>${state.busy ? 'بيبعت…' : 'ابعت لينك الاسترجاع'}</button></div>
    </section>
    <div class="dt-rowbtns"><button type="button" class="dt-ghost" data-recover-back>رجوع لتسجيل الدخول</button></div>
  </div></div>`;
}
function renderSetPass() {
  const root = $('#app');
  root.className = '';
  root.innerHTML = `<div class="dt-app"><div class="dt-auth">
    <div class="dt-titles" style="margin-bottom:18px"><h1 class="dt-t1">باسورد جديد</h1><p class="dt-t2">${esc(state.session ? state.session.email : '')}</p></div>
    <section class="dt-sheet">
      <div class="dt-sheethead"><b>اختار باسوردك</b></div>
      <p class="dt-note">${state.recoveryMode ? 'اكتب باسوردك الجديد، وبعد ما تحفظ هتدخل على طول.' : 'انت داخل بكود مؤقت — لازم تحط باسورد خاص بيك قبل ما تكمل.'}</p>
      <label class="dt-label" for="sp-new">الباسورد الجديد</label>
      <input id="sp-new" class="dt-field" type="password" dir="ltr" autocomplete="new-password">
      <div class="dt-gap"></div>
      <label class="dt-label" for="sp-new2">تأكيد الباسورد</label>
      <input id="sp-new2" class="dt-field" type="password" dir="ltr" autocomplete="new-password">
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns"><button type="button" class="dt-primary" data-setpass ${state.busy ? 'disabled' : ''}>${state.busy ? '…' : 'احفظ وكمّل'}</button></div>
    </section>
    <div class="dt-rowbtns"><button type="button" class="dt-ghost" data-signout>تسجيل خروج</button></div>
  </div></div>`;
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', state.theme === 'light' ? '#f4f6fb' : '#070c16');
}
function renderPending() {
  const root = $('#app');
  root.className = '';
  root.innerHTML = `<div class="dt-app"><div class="dt-auth">
    <div class="dt-titles" style="margin-bottom:18px"><h1 class="dt-t1">تحصيلات فوري</h1></div>
    <section class="dt-sheet">
      <div class="dt-sheethead"><b>طلبك في انتظار الموافقة</b></div>
      <p class="dt-note">بعتّ طلب انضمام لمساحة ${esc(state.workspace ? state.workspace.name : '')}. مش هتشوف أي مهام غير لما صاحب المساحة يوافق.</p>
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns"><button type="button" class="dt-primary" data-recheck>حدّث الحالة</button></div>
      <div class="dt-rowbtns"><button type="button" class="dt-ghost" data-signout>تسجيل خروج</button></div>
    </section>
  </div></div>`;
}
function renderSetup() {
  const root = $('#app');
  root.className = '';
  root.innerHTML = `<div class="dt-app"><div class="dt-auth">
    <div class="dt-titles" style="margin-bottom:18px"><h1 class="dt-t1">خطوة أخيرة</h1><p class="dt-t2">${esc(state.session ? state.session.email : '')}</p></div>
    <section class="dt-sheet">
      <div class="dt-sheethead"><b>ابدأ الشغل</b></div>
      <label class="dt-label" for="s-name">اسمك اللي هيظهر لمحمد</label>
      <input id="s-name" class="dt-field" placeholder="مثال: هيما" autocomplete="off">
      <div class="dt-gap"></div>
      <label class="dt-label" for="s-code">لو محمد بعتلك كود دعوة، اكتبه هنا</label>
      <input id="s-code" class="dt-field" dir="ltr" autocomplete="off">
      ${state.error ? `<p class="dt-error">${esc(state.error)}</p>` : ''}
      <div class="dt-rowbtns">
        <button type="button" class="dt-primary" data-setup="create" ${state.busy ? 'disabled' : ''}>اعمل مساحة جديدة</button>
        <button type="button" class="dt-ghost" data-setup="join">دخول بكود</button>
      </div>
    </section>
  </div></div>`;
}

document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button');
  if (!t) {
    if (ev.target.closest('[data-drawer-close]') && state.drawer) { state.drawer = false; renderDrawer(); }
    return;
  }
  const d = t.dataset;

  if (d.filter) { state.filter = d.filter; state.panel = null; renderApp(); return; }
  if (d.new !== undefined) {
    state.panel = state.panel === 'new' ? null : 'new';
    state.error = '';
    if (state.panel === 'new') renderPanel(); else renderPanel();
    return;
  }
  if (d.push !== undefined) { await enablePush(); return; }
  if (d.testpush !== undefined) { await testPush(); return; }
  if (d.users !== undefined) {
    state.drawerPage = 'users'; state.users = null; state.usersMsg = null; state.tempPw = null; state.addUser = false;
    renderDrawer();
    await loadUsers();
    return;
  }
  if (d.useradd !== undefined) { state.addUser = true; state.usersMsg = null; state.tempPw = null; renderDrawer(); return; }
  if (d.usercancel !== undefined) { state.addUser = false; renderDrawer(); return; }
  if (d.usercreate !== undefined) {
    const nameEl = $('#nu-name'), mailEl = $('#nu-email');
    const name = nameEl ? nameEl.value.trim() : '';
    const email = mailEl ? mailEl.value.trim() : '';
    if (!name || !email) { state.usersMsg = { ok: false, text: 'اكتب الاسم والإيميل' }; renderDrawer(); return; }
    state.usersBusy = true; state.usersMsg = null; renderDrawer();
    try {
      const r = await fn('admin', { action: 'create', name, email });
      state.tempPw = { email: r.email, password: r.password };
      state.usersMsg = { ok: true, text: r.reattached ? 'الإيميل ده كان ليه حساب — رجّعناه للمساحة بكلمة مرور مؤقتة' : 'الحساب اتعمل وضيفه المساحة' };
      state.addUser = false;
      await loadUsers(true);
    } catch (e) {
      state.usersMsg = { ok: false, text: e.message };
    }
    state.usersBusy = false;
    renderDrawer();
    return;
  }
  if (d.userreset !== undefined) {
    state.usersBusy = true; state.usersMsg = null; renderDrawer();
    try {
      const r = await fn('admin', { action: 'reset', user_id: d.userreset });
      const u = (state.users || []).find((x) => x.user_id === d.userreset);
      state.tempPw = { email: u ? u.email : '', password: r.password };
      state.usersMsg = { ok: true, text: 'كلمة مرور مؤقتة جديدة' };
    } catch (e) {
      state.usersMsg = { ok: false, text: e.message };
    }
    state.usersBusy = false;
    renderDrawer();
    return;
  }
  if (d.sendlink !== undefined) {
    const mail = d.email || '';
    state.usersBusy = true; state.usersMsg = null; renderDrawer();
    try {
      await sendResetEmail(mail);
      state.usersMsg = { ok: true, text: `اتبعت لينك استرجاع على ${mail}` };
    } catch (e) {
      state.usersMsg = { ok: false, text: pwError(e.message) };
    }
    state.usersBusy = false;
    renderDrawer();
    return;
  }
  if (d.userremove !== undefined) {
    if (!confirm('تشيل المستخدم ده من المساحة؟')) return;
    state.usersBusy = true; renderDrawer();
    try {
      await fn('admin', { action: 'remove', user_id: d.userremove });
      state.usersMsg = { ok: true, text: 'اتشال من المساحة' };
      state.tempPw = null;
      await loadUsers(true);
    } catch (e) {
      state.usersMsg = { ok: false, text: e.message };
    }
    state.usersBusy = false;
    renderDrawer();
    return;
  }
  if (d.copytemp !== undefined) {
    const txt = state.tempPw ? state.tempPw.password : '';
    try {
      await navigator.clipboard.writeText(txt);
      state.usersMsg = { ok: true, text: 'كلمة المرور اتنسخت' };
    } catch {
      state.usersMsg = { ok: false, text: 'مش عارف أنسخ — اكتبها بإيدك' };
    }
    renderDrawer();
    return;
  }
  if (d.wa !== undefined) { state.panel = 'wa'; renderPanel(); return; }
  if (d.washare !== undefined) {
    const mine = (state.doneList || []).find((x) => x.user_id === state.session.user_id) || {};
    const text = depositMessage(mine);
    const files = (state.waFiles || []).map((f) => f.file);
    const group = ((state.workspace && state.workspace.wa_group) || '').trim();
    let canFiles = false;
    if (files.length && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      try { canFiles = !!navigator.canShare({ files }); } catch (e) { canFiles = false; }
    }
    if (canFiles) {
      try {
        await navigator.share({ files, text });
        try { await navigator.clipboard.writeText(text); } catch (e) {}
        state.cMsg = { ok: true, text: 'اتفتح شير الموبايل بالصورة — اختار واتساب وبعدها الجروب. لو النص مش معاها، هو متنسخ، الصقه في الرسالة' };
        state.panel = null;
      } catch (err) {
        const aborted = !!(err && err.name === 'AbortError');
        if (aborted) {
          state.cMsg = { ok: false, text: 'اتلغت المشاركة — الصورة لسه معاك، دوس تاني' };
        } else {
          let copied = false;
          try { await navigator.clipboard.writeText(text); copied = true; } catch (e) { copied = false; }
          if (group) window.open(group, '_blank');
          state.cMsg = { ok: false, text: copied
            ? 'المشاركة مشت — فتحت الجروب والنص متنسخ، ارفق الصورة بنفسك من الجاليري'
            : 'المشاركة مشت — افتح الجروب وارفق الصورة بنفسك' };
        }
      }
      renderPanel(); renderPage(true);
      return;
    }
    try {
      if (group) {
        let copied = false;
        try { await navigator.clipboard.writeText(text); copied = true; } catch (e) { copied = false; }
        window.open(group, '_blank');
        state.cMsg = { ok: true, text: files.length
          ? (copied
            ? 'الموبايل ده مش بيشارك الصورة من التطبيق — فتحت الجروب والنص متنسخ، ارفق الصورة بنفسك'
            : 'الموبايل ده مش بيشارك الصورة من التطبيق — فتحت الجروب، ارفق الصورة وابعت النص')
          : (copied
            ? 'الرسالة اتنسخت — افتح الجروب والصقها'
            : 'فتحت الجروب — انسخ الرسالة من الشيت وابعتها') };
        state.panel = null;
      } else if (files.length) {
        window.open(waHref(text), '_blank');
        state.cMsg = { ok: false, text: 'المتصفح ده مش بيبعت الصور مع الرسالة — ارفق الصور في واتس بعد ما تفتح' };
      } else {
        window.open(waHref(text), '_blank');
        state.cMsg = { ok: true, text: 'واتس فتح بالرسالة — اختار الجروب' };
      }
    } catch (e) { state.cMsg = { ok: false, text: e.message || 'مش عارف أبعت' }; }
    renderPanel(); renderPage(true);
    return;
  }
  if (d.donepop !== undefined) { state.panel = 'done'; renderPanel(); return; }
  if (d.undopop !== undefined) { state.panel = null; renderPanel(); state.confirmCancel = true; state.cMsg = null; renderPage(true); return; }
  if (d.ntap !== undefined) {
    const ev = (state.events || []).find((x) => x.id === d.ntap);
    markReadOne(d.ntap);
    state.panel = null;
    renderPanel();
    const meta = (ev && ev.meta) || {};
    if (meta.entry_id) {
      state.focusEntry = meta.entry_id;
      await openPage('collect');
      setTimeout(() => {
        const el = document.getElementById('ent-' + meta.entry_id);
        if (!el) return;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('dt-trow-focus');
        const inp = el.querySelector('input');
        if (inp) inp.focus();
      }, 320);
      return;
    }
    if (meta.day) { state.dayPick = meta.day; await openPage('day'); return; }
    renderApp();
    return;
  }
  if (d.depok !== undefined) {
    try {
      await api('rpc/confirm_deposit', { method: 'POST', body: { p_event: d.depok } });
      await loadData();
      state.cMsg = { ok: true, text: 'اتأكد استلام الإيداع' };
    } catch (e) { state.cMsg = { ok: false, text: e.message }; }
    renderPanel(); renderPage(true);
    return;
  }
  if (d.bell !== undefined) {
    state.panel = state.panel === 'bell' ? null : 'bell';
    renderPanel();
    return;
  }
  if (d.menu !== undefined) {
    const live = document.querySelector('#dt-drawer');
    state.drawer = live ? !live.classList.contains('open') : !state.drawer;
    if (state.drawer) { state.drawerPage = 'settings'; state.accountMsg = ''; }
    renderDrawer();
    return;
  }
  if (d.drawerClose !== undefined) { state.drawer = false; renderDrawer(); return; }
  if (d.settings !== undefined) { state.drawerPage = 'settings'; state.accountMsg = ''; renderDrawer(); return; }
  if (d.account !== undefined) { state.drawerPage = 'account'; state.accountMsg = ''; renderDrawer(); return; }
  if (d.setacc !== undefined) { state.drawerPage = 'setacc'; state.accountMsg = ''; renderDrawer(); return; }
  if (d.sync !== undefined) { state.drawerPage = 'sync'; renderDrawer(); sheetSyncPreview(); return; }
  if (d.syncback !== undefined) { state.drawerPage = 'setacc'; renderDrawer(); return; }
  if (d.syncrun !== undefined) { await sheetSyncPull(); return; }
  if (d.syncreread !== undefined) { await sheetSyncPreview(); return; }
  if (d.themeToggle !== undefined) {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('dt.theme', state.theme); } catch {}
    applyTheme();
    renderDrawer();
    return;
  }
  if (d.pw !== undefined) {
    const a = $('#pw-new'), b = $('#pw-new2');
    const p1 = a ? a.value : '', p2 = b ? b.value : '';
    if (p1.length < 6) { state.accountMsg = { ok: false, text: 'كلمة المرور ٦ حروف على الأقل' }; renderDrawer(); return; }
    if (p1 !== p2) { state.accountMsg = { ok: false, text: 'الكلمتين مش زي بعض' }; renderDrawer(); return; }
    try { await authUser(p1); state.accountMsg = { ok: true, text: 'كلمة المرور اتغيرت' }; }
    catch (e) { state.accountMsg = { ok: false, text: friendlyError(e.message) }; }
    renderDrawer();
    return;
  }
  if (d.approve !== undefined) {
    await api(`members?user_id=eq.${d.approve}`, { method: 'PATCH', body: { status: 'active' }, prefer: 'return=minimal' });
    await loadMember();
    renderDrawer();
    return;
  }
  if (d.reject !== undefined) {
    await api(`members?user_id=eq.${d.reject}`, { method: 'DELETE', prefer: 'return=minimal' });
    await loadMember();
    renderDrawer();
    return;
  }
  if (d.recheck !== undefined) { state.error = ''; await boot(); return; }
  if (d.closePanel !== undefined) { state.panel = null; state.error = ''; renderPanel(); return; }
  if (d.unreply) { delete state.replyTo[d.unreply]; renderList(); return; }

  if (d.forgot !== undefined) { state.error = ''; state.busy = false; state.recoverSent = false; renderRecover(); return; }
  if (d.recoverBack !== undefined) { state.error = ''; state.busy = false; state.recoverSent = false; renderAuth('signin'); return; }
  if (d.recoverSend !== undefined) {
    const email = (($('#r-email') || {}).value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { state.error = 'اكتب إيميل صح'; renderRecover(); return; }
    state.busy = true; state.error = '';
    try {
      await sendResetEmail(email);
      state.busy = false; state.recoverSent = true;
      renderRecover();
    } catch (err) {
      state.busy = false;
      state.error = pwError(err.message);
      renderRecover();
    }
    return;
  }
  if (d.setpass !== undefined) {
    const n1 = (($('#sp-new') || {}).value || '');
    const n2 = (($('#sp-new2') || {}).value || '');
    if (n1.length < 6) { state.error = 'الباسورد ٦ حروف على الأقل'; renderSetPass(); return; }
    if (n1 !== n2) { state.error = 'الباسورد مش زي التأكيد'; renderSetPass(); return; }
    state.busy = true;
    try {
      await authUser(n1);
      try { await api('rpc/mark_password_changed', { method: 'POST', body: {} }); } catch (e) {}
      state.busy = false; state.error = ''; state.recoveryMode = false;
      await boot();
    } catch (err) { state.busy = false; state.error = pwError(err.message); renderSetPass(); }
    return;
  }
  if (d.savepw !== undefined) {
    const cur = (($('#pw-cur') || {}).value || '');
    const n1 = (($('#pw-new') || {}).value || '');
    const n2 = (($('#pw-new2') || {}).value || '');
    if (!cur) { state.pwMsg = { ok: false, text: 'اكتب الباسورد الحالي' }; renderDrawer(); return; }
    if (n1.length < 6) { state.pwMsg = { ok: false, text: 'الباسورد الجديد ٦ حروف على الأقل' }; renderDrawer(); return; }
    if (n1 !== n2) { state.pwMsg = { ok: false, text: 'الباسورد الجديد مش زي التأكيد' }; renderDrawer(); return; }
    try {
      await api('rpc/verify_current_password', { method: 'POST', body: { p_password: cur } });
      await authUser(n1);
      state.pwMsg = { ok: true, text: 'الباسورد اتغير' };
    } catch (e) { state.pwMsg = { ok: false, text: pwError(e.message) }; }
    renderDrawer();
    return;
  }
  if (d.auth) {
    const mode = d.auth;
    if (mode === 'signup' || mode === 'joinform') { state.error = ''; renderAuth(mode === 'joinform' ? 'join' : 'new'); return; }
    const email = ($('#a-email') || {}).value ? $('#a-email').value.trim() : '';
    const pass = ($('#a-pass') || {}).value || '';
    const name = $('#a-name') ? $('#a-name').value.trim() : '';
    const code = $('#a-code') ? $('#a-code').value.trim() : '';
    const back = mode === 'join' ? 'join' : mode === 'create' ? 'new' : 'signin';
    if (!email || !pass) { state.error = 'اكتب الإيميل والباسورد'; renderAuth(back); return; }
    if (mode === 'join' && (!name || !code)) { state.error = 'اكتب اسمك والكود'; renderAuth('join'); return; }
    state.busy = true;
    try {
      const data = mode === 'signin'
        ? await auth('token?grant_type=password', { email, password: pass })
        : await authSession(email, pass);
      saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + (data.expires_in || 3600) * 1000 - 60000, user_id: data.user.id, email: data.user.email });
      if (mode === 'join') {
        await api('rpc/join_workspace', { method: 'POST', body: { p_code: code.toUpperCase(), p_name: name } });
      }
      state.busy = false;
      state.error = '';
      await boot();
    } catch (err) {
      state.busy = false;
      state.error = friendlyError(err.message);
      renderAuth(back);
    }
    return;
  }

  if (d.setup) {
    const name = ($('#s-name') || {}).value ? $('#s-name').value.trim() : '';
    const code = $('#s-code') ? $('#s-code').value.trim() : '';
    if (!name) { state.error = 'اكتب اسمك'; renderSetup(); return; }
    if (d.setup === 'join' && !code) { state.error = 'اكتب كود الدعوة'; renderSetup(); return; }
    state.busy = true;
    try {
      if (d.setup === 'create') {
        const joinCode = Math.random().toString(36).slice(2, 8).toUpperCase();
        await api('rpc/create_workspace', { method: 'POST', body: { p_name: name, p_code: joinCode } });
      } else {
        await api('rpc/join_workspace', { method: 'POST', body: { p_code: code.toUpperCase(), p_name: name } });
      }
      state.busy = false;
      state.error = '';
      await boot();
    } catch (err) {
      state.busy = false;
      state.error = err.message;
      renderSetup();
    }
    return;
  }

  if (d.create !== undefined) {
    const title = ($('#dt-title') || {}).value ? $('#dt-title').value.trim() : '';
    const note = ($('#dt-note') || {}).value ? $('#dt-note').value.trim() : '';
    if (!title) { state.error = 'اكتب اسم المهمة الأول'; renderPanel(); return; }
    state.busy = true;
    try {
      await createTask(title, note);
      state.busy = false; state.panel = null; state.error = '';
      renderApp();
    } catch (err) { state.busy = false; state.error = err.message; renderPanel(); }
    return;
  }

  if (d.status) { await setStatus(d.task, d.status); renderList(); return; }
  if (d.done) { await markDone(d.done); renderList(); return; }
  if (d.restore) { await restoreTask(d.restore); renderList(); return; }
  if (d.del) {
    if (t.dataset.confirm === '1') { await deleteTask(d.del); renderList(); }
    else {
      t.dataset.confirm = '1';
      t.classList.add('confirm');
      t.textContent = 'متأكد؟';
      setTimeout(() => { if (t.isConnected) { t.dataset.confirm = ''; t.classList.remove('confirm'); t.textContent = '✕'; } }, 4000);
    }
    return;
  }
  if (d.send) {
    const input = $(`[data-input="${d.send}"]`);
    const text = ((state.drafts.get(d.send) || (input ? input.value : '')) || '').trim();
    if (!text) return;
    await sendMessage(d.send, text, state.replyTo[d.send]);
    state.drafts.delete(d.send);
    delete state.replyTo[d.send];
    renderList();
    return;
  }
  if (d.reply) { state.replyTo[d.task] = d.reply; renderList(); const i = $(`[data-input="${d.task}"]`); if (i) i.focus(); return; }
  if (d.focus) { const i = $(`[data-input="${d.focus}"]`); if (i) i.focus(); return; }
  if (d.copyCode !== undefined) {
    try { await navigator.clipboard.writeText(state.workspace ? state.workspace.join_code : ''); t.textContent = 'اتنسخ'; }
    catch (e) { t.textContent = state.workspace ? state.workspace.join_code : ''; }
    return;
  }
  if (d.signout !== undefined) {
    localStorage.removeItem(SESSION_KEY);
    state.session = null; state.member = null; state.workspace = null; state.tasks = []; state.messages = []; state.hash = '';
    if (pollTimer) clearInterval(pollTimer);
    renderAuth('signin');
    return;
  }
});

document.addEventListener('input', (ev) => {
  const id = ev.target.dataset ? ev.target.dataset.input : null;
  if (!id) return;
  state.drafts.set(id, ev.target.value);
  const sendBtn = $(`[data-send="${id}"]`);
  if (sendBtn) sendBtn.disabled = !ev.target.value.trim();
});

document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  const id = ev.target.dataset ? ev.target.dataset.input : null;
  if (id) { ev.preventDefault(); const b = $(`[data-send="${id}"]`); if (b) b.click(); return; }
  if (ev.target.id === 'dt-title' || ev.target.id === 'dt-note') { ev.preventDefault(); const b = $('[data-create]'); if (b) b.click(); return; }
  if (ev.target.id === 'a-email' || ev.target.id === 'a-pass') { ev.preventDefault(); const b = $('[data-auth]'); if (b) b.click(); }
});

(() => {
  let sx = 0, sy = 0, tracking = false;
  document.addEventListener('touchstart', (ev) => {
    const panel = ev.target.closest && ev.target.closest('.dt-drawer-panel');
    if (!panel || !state.drawer) return;
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; tracking = true;
    panel.style.transition = 'none';
  }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (!tracking) return;
    const dx = ev.touches[0].clientX - sx, dy = ev.touches[0].clientY - sy;
    if (dx > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      const panel = document.querySelector('.dt-drawer-panel');
      if (panel) panel.style.transform = `translateX(${Math.max(0, dx)}px)`;
    }
  }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (!tracking) return;
    tracking = false;
    const panel = document.querySelector('.dt-drawer-panel');
    if (!panel) return;
    const dx = (ev.changedTouches[0] ? ev.changedTouches[0].clientX : sx) - sx;
    const dy = (ev.changedTouches[0] ? ev.changedTouches[0].clientY : sy) - sy;
    panel.style.transform = '';
    panel.style.transition = '';
    if (dx > 62 && Math.abs(dx) > Math.abs(dy) * 1.2) { state.drawer = false; renderDrawer(); }
  }, { passive: true });
})();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(false); });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => { if (ev.data && ev.data.type === 'push') sync(false); });
}

async function boot() {
  state.error = '';
  state.page = null;
  state.entries = null;
  state.doneList = null;
  state.cSearch = '';
  state.cform = false;
  state.cMsg = null;
  state.editEntry = null;
  state.confirmDelE = null;
  state.finishMsg = null;
  try { state.theme = localStorage.getItem('dt.theme') || 'dark'; } catch { state.theme = 'dark'; }
  applyTheme();
  const rec = takeRecoveryFromUrl();
  if (rec && rec.error) { state.error = rec.error; renderAuth('signin'); return; }
  if (rec && rec.session) {
    saveSession(rec.session);
    const me = await fetchMe(rec.session.access_token);
    if (!me) { state.session = null; localStorage.removeItem(SESSION_KEY); state.error = 'اللينك ده مش صالح أو انتهت صلاحيته — اطلب لينك جديد'; renderAuth('signin'); return; }
    state.session.user_id = me.id; state.session.email = me.email; saveSession(state.session);
    state.recoveryMode = true; renderSetPass(); return;
  }
  state.session = state.session || loadSession();
  if (!state.session) { renderAuth('signin'); return; }
  if (!(await ensureSession())) { renderAuth('signin'); return; }
  loadRead();
  await loadMember();
  if (!state.member) { renderSetup(); return; }
  if (state.member.status === 'pending') { renderPending(); return; }
  try {
    const ps = await api('rpc/my_password_state', { method: 'POST', body: {} });
    if (ps && ps.must_change) { renderSetPass(); return; }
  } catch (e) {}
  await sync(true);
  state.pushOn = await pushReady();
  if (!state.pushOn && pushSupported() && Notification.permission === 'granted') { await enablePush({ silent: true }); }
  else if (state.pushOn) {
    const sub = await localSub();
    if (sub) { try { await saveSub(sub); } catch (e) { state.pushOn = false; } }
  }
  renderApp();
  await openPage('collect');
  syncShahn(false);
  if (state.member && state.member.role === 'admin') autoAssignMine(state.member.workspace_id, cairoToday());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncShahn(false); });
  setInterval(() => { if (document.visibilityState === 'visible') syncShahn(false); }, 60 * 1000);
  startPolling();
  registerServiceWorker();
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (sessionStorage.getItem('dt.swreload')) return;
      sessionStorage.setItem('dt.swreload', '1');
      location.reload();
    });
  }
}

/* ---------- مزامنة الشيت (فوري + فاست باي) ----------
   بتقرا يوم واحد من كل شيت وتكتب في التطبيق قيم مطلقة (مش جمع)،
   وبتحترم أي صف عدّله حد في التطبيق بعد آخر مزامنة. */
const SYNC_SRC = {
  fawry: { key: 'fawry', type: 'fawry', label: 'فوري شهر 12', id: '10Mlkm_7uQO9nVPC6F5HCV-GkedjAPJTcdbt5GSKpwPs', tab: 'الشهر' },
  fastpay: { key: 'fastpay', type: 'fastpay', label: 'شحن فاست باي', id: '1QGPwt7rnjaOCBZym3kMZbi05OlNX8IgYlRgO-PJUuL4' },
};
const SYNC_EVERY_MS = 15 * 60 * 1000;
/* الشهر الجديد: ملفين جداد، تاب واحد «الشهر»، بلوكات أيام جنب بعض، 6 أعمدة لكل يوم */
const SYNC_SRC_V2 = {
  fawry: { key: 'fawry', type: 'fawry', label: 'فوري شهر 1/2027', id: '1kijE8RGDn16Zi7WvuW_PqIMnEDS-nryDttJlMvhwsz0', tab: 'الشهر', v2: true },
  fastpay: { key: 'fastpay', type: 'fastpay', label: 'فاست باي شهر 1/2027', id: '1Igsn9_JBAJk0iObzYP6e9DUZ2GdvcBuZFcTyjcVWlIc', tab: 'الشهر', v2: true },
};
const MONTH_SWITCH_DAY = '2027-01-01';
function srcFor(key, dayIso) { return dayIso >= MONTH_SWITCH_DAY ? SYNC_SRC_V2[key] : SYNC_SRC[key]; }
function isNewSheet(dayIso) { return dayIso >= MONTH_SWITCH_DAY; }

function syncCsvUrl(id, tab) {
  return 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(tab);
}
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch === '\r') { /* skip */ }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function syncNum(v) {
  const s = String(v == null ? '' : v).replace(/[^\d.-]/g, '');
  const n = Number(s);
  return isFinite(n) ? n : 0;
}
function syncCell(g, r, c) {
  const row = g[r]; if (!row || c < 0) return '';
  const v = row[c];
  return v == null ? '' : String(v).trim();
}
function syncDmy(s) {
  const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!m) return null;
  let y = m[3]; if (y.length === 2) y = '20' + y;
  return y + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
}
function fastpayTabs(dayIso) {
  const y = dayIso.slice(0, 4), mo = Number(dayIso.slice(5, 7)), d = Number(dayIso.slice(8, 10));
  const d2 = String(d).padStart(2, '0'), m2 = String(mo).padStart(2, '0');
  return [d + '/' + mo, d2 + '/' + m2, d + '/' + mo + '/' + y, d2 + '/' + m2 + '/' + y, d + '/' + m2];
}
const SYNC_LABELS = ['اسم التاجر', 'رقم الحساب', 'م', 'افتتاحي', 'افتتاحى', 'شحن', 'فودافون كاش', 'ايداع', 'انستا باي', 'نقدي', 'الباقي'];
function syncIsLabel(name) { return SYNC_LABELS.indexOf(String(name || '').trim()) >= 0; }
function syncIsTotal(name) { const s = String(name || '').trim(); return s === 'الاجمالي' || s === 'الإجمالي' || s.indexOf('ختامي') === 0; }
function parseFawryRows(grid, dayIso) {
  let start = -1;
  for (let n = 0; n < 31; n++) {
    const c = 2 + 5 * n;
    if (syncDmy(syncCell(grid, 0, c)) === dayIso) { start = c; break; }
  }
  if (start < 0) start = 2 + 5 * (Number(dayIso.slice(8, 10)) - 1);
  const out = [];
  for (let r = 2; r < grid.length; r++) {
    const name = syncCell(grid, r, 0);
    if (!name) continue;
    if (syncIsTotal(name)) break;
    if (syncIsLabel(name)) continue;
    const opening = syncNum(syncCell(grid, r, start));
    const charge = syncNum(syncCell(grid, r, start + 1));
    const vcash = syncNum(syncCell(grid, r, start + 2));
    const dep = syncNum(syncCell(grid, r, start + 3));
    out.push({ type: 'fawry', name, acc: syncCell(grid, r, 1), opening, charge, vcash, insta: 0, dep, paid: vcash + dep, rem: syncNum(syncCell(grid, r, start + 4)) });
  }
  return out;
}
function parseFastpayRows(grid) {
  const hdr = grid[1] || [];
  const at = (txt) => hdr.findIndex((c) => String(c == null ? '' : c).trim() === txt);
  /* الشيت العام بيرجّع خانات العناوين فاضية، فبنقرا بالأعمدة لو العنوان مش موجود:
     D=افتتاحى، E=شحن، F=فودافون كاش، G=انستا باي، H=نقدي، I=الباقي */
  const pick = (found, pos) => (found >= 0 ? found : pos);
  const cName = pick(at('اسم التاجر'), 1), cAcc = pick(at('رقم الحساب'), 2), cCharge = pick(at('شحن'), 4);
  const cVc = pick(at('فودافون كاش'), 5), cInsta = pick(at('انستا باي'), 6), cCash = pick(at('نقدي'), 7);
  const cRem = pick(at('الباقي'), 8);
  let cOpen = (grid[0] || []).findIndex((c) => /افتتاح/.test(String(c == null ? '' : c)));
  if (cOpen < 0) cOpen = 3;
  const out = [];
  for (let r = 2; r < grid.length; r++) {
    const name = syncCell(grid, r, cName < 0 ? 1 : cName);
    if (!name) continue;
    if (syncIsTotal(name)) break;
    if (syncIsLabel(name)) continue;
    const opening = syncNum(syncCell(grid, r, cOpen));
    const charge = syncNum(syncCell(grid, r, cCharge));
    const vcash = syncNum(syncCell(grid, r, cVc));
    const insta = syncNum(syncCell(grid, r, cInsta));
    const dep = syncNum(syncCell(grid, r, cCash));
    const paid = vcash + insta + dep;
    out.push({ type: 'fastpay', name, acc: syncCell(grid, r, cAcc < 0 ? 2 : cAcc), opening, charge, paid, vcash, insta, dep, rem: syncNum(syncCell(grid, r, cRem)) });
  }
  return out;
}
/* تخطيط الشهر الجديد: بلوكات أيام جنب بعض في تاب واحد.
   بنلاقي تاريخ اليوم في أول صفوف، وبنقرا 6 أعمدة من عنده بالعناوين اللي فوقهم. */
const V2_LABELS = { opening: ['افتتاحي', 'افتتاحى', 'افتتاح'], charge: ['شحن'], vcash: ['فودافون كاش', 'فودافون'], insta: ['انستا باي', 'انستاباي', 'إنستاباي', 'انستا'], dep: ['ايداع', 'إيداع', 'نقدي'], rem: ['الباقي'] };
function v2FieldOf(txt) {
  const t = String(txt || '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  for (const f in V2_LABELS) { if (V2_LABELS[f].indexOf(t) >= 0) return f; }
  return null;
}
/* صفوف ملخّص في آخر الشيت مش تجار */
function v2IsSummary(name) {
  const t = String(name || '').trim();
  return /^(افتتاح|الاجمالي|الإجمالي|اجمالي|إجمالي|ختامي|الباقى|الباقي|فودافون|حساب انستا|نقدى|نقدي|مع )/.test(t) || /رصيد/.test(t);
}
function parseV2Rows(grid, dayIso) {
  const rows = grid || [];
  const dateAt = [];
  for (let r = 0; r < Math.min(6, rows.length); r++) {
    for (let c = 0; c < (rows[r] || []).length; c++) {
      if (syncDmy(syncCell(rows, r, c)) === dayIso) dateAt.push({ r, c });
    }
  }
  if (!dateAt.length) throw new Error('مفيش عمود لليوم ده في الشيت');
  const start = dateAt[0].c;
  const dateRow = dateAt[0].r;
  let width = 6;
  const next = dateAt.filter((x) => x.r === dateRow && x.c > start).sort((a, b) => a.c - b.c)[0];
  if (next) width = next.c - start;
  /* العناوين: أي صف فوق أول تاجر */
  const cols = { opening: -1, charge: -1, vcash: -1, insta: -1, dep: -1, rem: -1 };
  let firstData = dateRow + 1;
  for (let r = dateRow + 1; r < Math.min(dateRow + 6, rows.length); r++) {
    let hit = 0;
    for (let i = 0; i < width; i++) {
      const f = v2FieldOf(syncCell(rows, r, start + i));
      if (f && cols[f] < 0) { cols[f] = start + i; hit++; }
    }
    if (hit) firstData = r + 1;
  }
  const fallback = { opening: 0, charge: 1, vcash: 2, insta: 3, dep: 4, rem: 5 };
  for (const f in fallback) { if (cols[f] < 0) cols[f] = start + fallback[f]; }
  /* عمود الاسم */
  let cName = -1;
  for (let r = 0; r < Math.min(6, rows.length); r++) {
    for (let c = 0; c < (rows[r] || []).length; c++) {
      if (String(syncCell(rows, r, c)).trim() === 'اسم التاجر') { cName = c; break; }
    }
    if (cName >= 0) break;
  }
  if (cName < 0) cName = 0;
  const out = [];
  for (let r = firstData; r < rows.length; r++) {
    const name = syncCell(rows, r, cName);
    if (!name) continue;
    if (syncIsTotal(name) || v2IsSummary(name)) break;
    if (syncIsLabel(name)) continue;
    const opening = syncNum(syncCell(rows, r, cols.opening));
    const charge = syncNum(syncCell(rows, r, cols.charge));
    const vcash = syncNum(syncCell(rows, r, cols.vcash));
    const insta = syncNum(syncCell(rows, r, cols.insta));
    const dep = syncNum(syncCell(rows, r, cols.dep));
    const rem = syncNum(syncCell(rows, r, cols.rem));
    out.push({ type: 'fawry', name, acc: '', opening, charge, vcash, insta, dep, paid: vcash + insta + dep, rem });
  }
  return out;
}
async function fetchSheetRows(srcKey, dayIso) {
  const cfg = srcFor(srcKey, dayIso);
  if (cfg.v2) {
    const res = await fetch(syncCsvUrl(cfg.id, cfg.tab), { cache: 'no-store' });
    const text = await res.text();
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (!text || /^\s*</.test(text)) throw new Error('الشيت مش متاح للتطبيق');
    const rows = parseV2Rows(parseCsv(text), dayIso);
    if (!rows.length) throw new Error('مفيش صفوف في الشيت');
    return { tab: cfg.tab, rows };
  }
  const tabs = srcKey === 'fastpay' ? fastpayTabs(dayIso) : [cfg.tab];
  let lastErr = null;
  for (let i = 0; i < tabs.length; i++) {
    const tab = tabs[i];
    try {
      const res = await fetch(syncCsvUrl(cfg.id, tab), { cache: 'no-store' });
      const text = await res.text();
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (!text || /^\s*</.test(text)) throw new Error('الشيت مش متاح للتطبيق');
      const grid = parseCsv(text);
      const rows = srcKey === 'fastpay' ? parseFastpayRows(grid) : parseFawryRows(grid, dayIso);
      if (!rows.length) throw new Error('مفيش صفوف في تاب ' + tab);
      return { tab, rows };
    } catch (e) { lastErr = e; }
  }
  throw new Error((lastErr && lastErr.message) || 'مش عارف أقرا الشيت');
}
async function syncMark(ws, dayIso, src, key, target, collected) {
  await api('sheet_sync', {
    method: 'POST', prefer: 'return=minimal,resolution=merge-duplicates',
    body: { workspace_id: ws, day: dayIso, src, mkey: key, last_target: target, last_collected: collected, updated_at: new Date().toISOString() },
  });
}
function syncNorm(name) {
  return String(name || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[0-9٠-٩]/g, ' ')
    .replace(/[^\w\u0600-\u06FF]+/g, ' ')
    .trim().toLowerCase();
}
function syncTokens(name) { return syncNorm(name).split(' ').filter(Boolean); }
/* تاجر التطبيق بيتطابق مع اسم الشيت لو كل كلمات اسمه موجودة في اسم الشيت (بشرط كلمتين على الأقل) */
function syncFuzzy(list, name, type) {
  const t = syncTokens(name);
  if (t.length < 2) return [];
  return (list || []).filter((e) => {
    if (!e || e.type !== type || !e.id) return false;
    const et = syncTokens(e.merchant_name);
    if (et.length < 2 || et.length > t.length) return false;
    return et.every((w) => t.indexOf(w) >= 0);
  });
}
/* الباقي اللي التطبيق بيعرضه دلوقتي لنفس التاجر */
function appRemainderOf(e) {
  if (!e) return null;
  const carry = (e._carry === undefined || e._carry === null)
    ? ((e.carry_in === null || e.carry_in === undefined || e.carry_in === '') ? 0 : Number(e.carry_in))
    : Number(e._carry);
  return carry + Number(e.target || 0) - Number(e.collected == null ? 0 : e.collected);
}
/* السحب: الباقي بس هو اللي يهم. بنضبط «حساب قديم» بحيث الباقي في التطبيق يطلع مساوي للباقي في الشيت،
   من غير ما نلمس المطلوب ولا التحصيل المسجّل. */
/* ---------- شحن اليوم لوحده ----------
   بيقرا الشيتين من غير أي صلاحية (الرابط مفتوح للعرض)، وبياخد بس التجار اللي ليهم شحن النهاردة.
   القاعدة: الباقي في التطبيق = الباقي في الشيت، والمطلوب = الشحن، والتحصيل المسجّل عمره ما بيتغيّر. */
const SHAHN_EVERY_MS = 15 * 60 * 1000;
/* كل تاجر جاي من الشيت بيتسند للمندوب لوحده. اللي الأدمن نقله لمندوب تاني بنفسه بيفضل معاه. */
async function autoAssignMine(ws, day) {
  try {
    if (!state.autoRep) {
      const mem = await api('members?workspace_id=eq.' + ws + '&status=eq.active&select=user_id,name,role');
      const cols = (mem || []).filter((m) => m.role === 'collector');
      if (!cols.length) return 0;
      const pick = cols.filter((m) => String(m.name || '').indexOf('مصطف') >= 0)[0] || (cols.length === 1 ? cols[0] : null);
      if (!pick) return 0;
      state.autoRep = pick.user_id;
    }
    const entries = await api('collect_entries?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=id');
    const assigns = await api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=entry_id,user_id');
    const have = {};
    (assigns || []).forEach((a) => { have[a.entry_id] = a.user_id; });
    const body = (entries || []).filter((e) => !have[e.id]).map((e) => ({ workspace_id: ws, day, entry_id: e.id, user_id: state.autoRep }));
    if (!body.length) return 0;
    await api('day_assign', { method: 'POST', prefer: 'return=minimal', body });
    state.assigns = await api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=entry_id,user_id');
    return body.length;
  } catch (e) { return 0; }
}
async function syncShahn(force) {
  try {
    if (!state.member || !state.session) return null;
    if (myRole() !== 'admin') return null;
    const now = Date.now();
    let last = 0;
    try { last = Number(localStorage.getItem('dt.shahnAt') || 0); } catch (e) { last = 0; }
    if (!force && last && now - last < SHAHN_EVERY_MS) return null;
    try { localStorage.setItem('dt.shahnAt', String(now)); } catch (e) {}
    const day = cairoToday();
    const ws = state.member.workspace_id;
    const rep = { day, created: 0, updated: 0, removed: 0, kept: 0, errors: [] };
    const sheetRows = [];
    const keys = ['fawry', 'fastpay'];
    for (let i = 0; i < keys.length; i++) {
      try {
        const got = await fetchSheetRows(keys[i], day);
        (got.rows || []).forEach((r) => {
          if (Number(r.rem || 0) > 0 || Number(r.paid || 0) > 0) sheetRows.push(Object.assign({ src: keys[i] }, r));
        });
      } catch (e) { rep.errors.push(keys[i]); }
    }
    if (rep.errors.length === keys.length) return rep;
    const appRows = await api('collect_entries?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=id,merchant_name,type,target,collected,carry_in,merchant_acc,sheet_src,pay_vcash,pay_insta,pay_dep');
    const byAcc = {}, byName = {};
    (appRows || []).forEach((e) => {
      if (e.merchant_acc) byAcc[e.type + '|' + e.merchant_acc] = e;
      byName[e.type + '|' + mkey(e.merchant_name)] = e;
    });
    const seen = {};
    for (let i = 0; i < sheetRows.length; i++) {
      const r = sheetRows[i];
      const charge = Number(r.charge || 0);
      const sheetRem = Number(r.rem || 0);
      let found = (r.acc && byAcc[r.type + '|' + r.acc]) || byName[r.type + '|' + mkey(r.name)] || null;
      if (!found) {
        const cands = syncFuzzy(appRows, r.name, r.type);
        if (cands.length === 1) found = cands[0];
      }
      if (found) seen[found.id] = true;
      const collected = found ? Number(found.collected == null ? 0 : found.collected) : 0;
      /* حساب قديم = الافتتاحي بالحرف من الشيت. المدفوع بيتخصم من الإجمالي،
         واللي حصّله المندوب بيتخصم من الباقي — مش بنعيد حساب الافتتاحي. */
      const carry = Number(r.opening || 0);
      if (!found) {
        const made = await api('collect_entries', {
          method: 'POST', prefer: 'return=representation',
          body: {
            workspace_id: ws, day, merchant_name: r.name, type: r.type,
            target: charge, collected: null, carry_in: carry,
            pay_vcash: Number(r.vcash || 0), pay_insta: Number(r.insta || 0), pay_dep: Number(r.dep || 0),
            created_by: state.session.user_id, merchant_acc: r.acc || null, sheet_src: r.src,
          },
        });
        if (made && made[0]) {
          if (r.acc) byAcc[r.type + '|' + r.acc] = made[0];
          byName[r.type + '|' + mkey(r.name)] = made[0];
          seen[made[0].id] = true;
        }
        rep.created++;
        continue;
      }
      if (found.sheet_src && found.sheet_src !== r.src) {
        /* نفس الاسم في الشيتين — كل واحد حسابه */
        continue;
      }
      const sameTarget = Math.abs(Number(found.target || 0) - charge) < 0.001;
      const curCarry = (found.carry_in === null || found.carry_in === undefined || found.carry_in === '') ? null : Number(found.carry_in);
      const sameCarry = curCarry !== null && Math.abs(curCarry - carry) < 0.001;
      const pv = Number(r.vcash || 0), pi = Number(r.insta || 0), pd = Number(r.dep || 0);
      const samePaid = Math.abs(Number(found.pay_vcash || 0) - pv) < 0.001
        && Math.abs(Number(found.pay_insta || 0) - pi) < 0.001
        && Math.abs(Number(found.pay_dep || 0) - pd) < 0.001;
      if (sameTarget && sameCarry && samePaid) continue;
      await api('collect_entries?id=eq.' + found.id, {
        method: 'PATCH', prefer: 'return=minimal',
        body: { target: charge, carry_in: carry, pay_vcash: pv, pay_insta: pi, pay_dep: pd, merchant_acc: r.acc || found.merchant_acc || null, sheet_src: found.sheet_src || r.src },
      });
      found.target = charge; found.carry_in = carry; found.pay_vcash = pv; found.pay_insta = pi; found.pay_dep = pd;
      rep.updated++;
    }
    /* اللي شيل شحنه النهاردة: بيتمسح لو لسه محدش حصّل منه، ولو فيه تحصيل بيفضل */
    for (let i = 0; i < (appRows || []).length; i++) {
      const e = appRows[i];
      if (!e.sheet_src || seen[e.id]) continue;
      if (e.collected != null || paidSum(e) > 0) { rep.kept++; continue; }
      await api('collect_entries?id=eq.' + e.id, { method: 'DELETE', prefer: 'return=minimal' });
      rep.removed++;
    }
    const assignedNow = await autoAssignMine(ws, day);
    rep.assigned = assignedNow;
    if (rep.created || rep.updated || rep.removed || assignedNow) {
      try { await loadCollect(); renderPage(true); } catch (e) {}
    }
    return rep;
  } catch (e) { return null; }
}

async function applySheetRows(srcKey, dayIso, rows, rep) {
  const ws = state.member.workspace_id;
  const type = SYNC_SRC[srcKey].type;
  const appRows = await api('collect_entries?workspace_id=eq.' + ws + '&day=eq.' + dayIso + '&select=id,merchant_name,type,target,collected,carry_in,merchant_acc');
  const byAcc = {}, byName = {};
  (appRows || []).forEach((e) => {
    if (e.merchant_acc) byAcc[e.type + '|' + e.merchant_acc] = e;
    byName[e.type + '|' + mkey(e.merchant_name)] = e;
  });
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const sheetRem = Number(r.rem || 0);
    const key = r.acc ? ('acc:' + r.acc) : ('name:' + mkey(r.name));
    let found = (r.acc && byAcc[type + '|' + r.acc]) || byName[type + '|' + mkey(r.name)] || null;
    if (!found) {
      const cands = syncFuzzy(appRows, r.name, type);
      if (cands.length === 1) found = cands[0];
      else if (cands.length > 1) { rep.ambiguous.push({ name: r.name, type, options: cands.map((c) => c.merchant_name) }); continue; }
    }
    if (!found) {
      const target = Number(r.charge || 0);
      const collected = 0;
      const carry = sheetRem - target + collected;
      const made = await api('collect_entries', {
        method: 'POST', prefer: 'return=representation',
        body: {
          workspace_id: ws, merchant_name: r.name, type, target, collected: null,
          pay_vcash: Number(r.vcash || 0), pay_insta: Number(r.insta || 0), pay_dep: Number(r.dep || 0),
          carry_in: carry, day: dayIso, created_by: state.session.user_id,
          merchant_acc: r.acc || null, sheet_src: srcKey,
        },
      });
      if (made && made[0]) {
        if (r.acc) byAcc[type + '|' + r.acc] = made[0];
        byName[type + '|' + mkey(r.name)] = made[0];
      }
      await syncMark(ws, dayIso, srcKey, key, target, collected);
      rep.created.push({ name: r.name, type, target, collected, carry, rem: sheetRem });
      continue;
    }
    const target = Number(found.target || 0);
    const collected = Number(found.collected == null ? 0 : found.collected);
    const carry = sheetRem - target + collected;
    const curCarry = (found.carry_in === null || found.carry_in === undefined || found.carry_in === '') ? null : Number(found.carry_in);
    const needAcc = r.acc && found.merchant_acc !== r.acc;
    if (curCarry !== null && Math.abs(curCarry - carry) < 0.001 && !needAcc) {
      await syncMark(ws, dayIso, srcKey, key, target, collected);
      continue;
    }
    await api('collect_entries?id=eq.' + found.id, {
      method: 'PATCH', prefer: 'return=minimal',
      body: { carry_in: carry, merchant_acc: r.acc || found.merchant_acc || null, sheet_src: srcKey },
    });
    found.carry_in = carry;
    await syncMark(ws, dayIso, srcKey, key, target, collected);
    rep.updated.push({ name: r.name, type, carry, target, collected, rem: sheetRem, was: curCarry });
  }
}
async function sheetSyncPreview() {
  if (state.syncBusy || !state.member) return null;
  if (myRole() !== 'admin') return null;
  state.syncBusy = true; state.syncPreview = null; state.syncTicked = {}; renderDrawer();
  const day = cairoToday();
  const p = { day, items: [], errors: [], tabs: {} };
  try {
    let appRows = (state.entries && state.entries.length) ? state.entries.slice() : [];
    if (!appRows.length) {
      try {
        appRows = await api('collect_entries?workspace_id=eq.' + state.member.workspace_id + '&day=eq.' + day + '&select=id,merchant_name,type,target,collected,carry_in,merchant_acc');
      } catch (e) { appRows = []; }
    }
    const keys = ['fawry', 'fastpay'];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      try {
        const got = await fetchSheetRows(key, day);
        p.tabs[key] = got.tab;
        got.rows.forEach((r) => {
          const k = key + '|' + (r.acc ? ('acc:' + r.acc) : ('name:' + mkey(r.name)));
          p.items.push({ key: k, src: key, type: r.type, name: r.name, acc: r.acc, opening: r.opening, charge: r.charge, paid: r.paid, rem: Number(r.rem || 0) });
        });
      } catch (e) {
        p.errors.push({ src: key, label: SYNC_SRC[key].label, text: (e && e.message) || 'خطأ' });
      }
    }
    p.items.forEach((it) => {
      let app = (appRows || []).filter((e) => e.type === it.type && ((it.acc && e.merchant_acc === it.acc) || mkey(e.merchant_name) === mkey(it.name)))[0] || null;
      if (!app) {
        const cands = syncFuzzy(appRows, it.name, it.type);
        if (cands.length === 1) app = cands[0];
      }
      const appRem = app ? appRemainderOf(app) : null;
      it.appRem = appRem;
      it.appId = app ? app.id : null;
      it.state = !app ? 'new' : (Math.abs(Number(appRem) - Number(it.rem)) < 0.001 ? 'same' : 'differs');
    });
  } finally {
    state.syncBusy = false;
    state.syncPreview = p;
    renderDrawer();
  }
  return p;
}
async function sheetSyncPull() {
  const p = state.syncPreview;
  if (!p || state.syncBusy) return null;
  const picked = p.items.filter((it) => state.syncTicked[it.key]);
  if (!picked.length) return null;
  state.syncBusy = true; renderDrawer();
  const rep = { at: new Date().toISOString(), day: p.day, picked: picked.length, created: [], updated: [], conflicts: [], ambiguous: [], errors: [], tabs: p.tabs };
  try {
    const keys = ['fawry', 'fastpay'];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const rows = picked.filter((it) => it.src === key);
      if (!rows.length) continue;
      try { await applySheetRows(key, p.day, rows, rep); }
      catch (e) { rep.errors.push({ src: key, label: SYNC_SRC[key].label, text: (e && e.message) || 'خطأ' }); }
    }
  } finally {
    state.syncBusy = false;
    state.syncReport = rep;
    state.syncAt = rep.at;
    try { localStorage.setItem('dt.sync.last', rep.at); } catch (e) {}
    try { await loadCollect(); } catch (e) {}
    renderPage(true);
    state.syncPreview = null;
    renderDrawer();
    await sheetSyncPreview();
  }
  return rep;
}
function syncWhen(iso) {
  if (!iso) return 'لسه مجرتش';
  try {
    return new Date(iso).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' });
  } catch (e) { return iso; }
}
function syncTagHTML(st) {
  const base = 'display:inline-block;margin-inline-start:6px;padding:1px 6px;border-radius:7px;font-size:10px;font-style:normal;';
  if (st === 'new') return `<i style="${base}background:rgba(52,211,153,.16);color:#34d399">جديد</i>`;
  if (st === 'differs') return `<i style="${base}background:rgba(248,113,113,.16);color:#f87171">مختلف</i>`;
  return `<i style="${base}background:rgb(var(--ink) / .08);opacity:.75">متطابق</i>`;
}
function syncRowHTML(it) {
  const on = !!state.syncTicked[it.key];
  return `<label data-syncrow="${esc(it.key)}" style="display:flex;align-items:flex-start;gap:9px;padding:9px 4px;border-bottom:1px solid rgb(var(--ink) / .07);cursor:pointer;${on ? 'background:rgb(var(--ink) / .06);border-radius:10px' : ''}">
    <input type="checkbox" data-tick="${esc(it.key)}" ${on ? 'checked' : ''} style="margin-top:2px;width:19px;height:19px;flex:none;accent-color:#34d399">
    <span style="flex:1;min-width:0">
      <b style="display:block;font-size:13px;font-weight:700">${esc(it.name)}${syncTagHTML(it.state)}</b>
      <span style="display:block;font-size:12.5px;font-weight:600;margin-top:2px">الباقي ${money(it.rem)}</span>
      ${it.state === 'differs' ? `<span style="display:block;font-size:11px;opacity:.7;margin-top:1px">الشيت ${money(it.rem)} · التطبيق ${money(it.appRem)}</span>` : ''}
    </span>
  </label>`;
}
function drawerSyncHTML() {
  const p = state.syncPreview;
  const r = state.syncReport;
  const errs = (p && p.errors) || [];
  const conf = (r && r.conflicts) || [];
  const picked = p ? p.items.filter((it) => state.syncTicked[it.key]) : [];
  const faw = p ? p.items.filter((it) => it.type === 'fawry') : [];
  const fast = p ? p.items.filter((it) => it.type === 'fastpay') : [];
  const errHTML = errs.length
    ? errs.map((e) => `<p class="dt-error">${esc(e.label)}: ${esc(e.text)}${/HTTP|متاح|Failed|fetch/i.test(e.text) ? ' — الشيت لازم يتفتح للتطبيق (Share ← anyone with the link ← Viewer)' : ''}</p>`).join('')
    : '';
  const confHTML = conf.length
    ? conf.map((c) => `<div class="dt-pendrow"><b>${esc(c.name)}</b><span>الشيت ${money(c.sheetTarget)} · التطبيق ${money(c.appTarget)}</span></div>`).join('')
    : '';
  const sum = r
    ? `<p class="dt-note">آخر سحب: ${esc(syncWhen(r.at))} · سحبت ${ar(r.picked || 0)} · جديد ${ar(r.created.length)} · اتحدّث ${ar(r.updated.length)} · فروق ${ar(conf.length)}</p>`
    : `<p class="dt-note">آخر سحب: ${esc(syncWhen(state.syncAt))}</p>`;
  const listHTML = p
    ? `${faw.length ? `<p class="dt-label" style="margin-top:12px">فوري (${ar(faw.length)})</p>${faw.map(syncRowHTML).join('')}` : ''}
      ${fast.length ? `<p class="dt-label" style="margin-top:16px;padding-top:12px;border-top:2px solid rgb(var(--ink) / .12)">فاست باي (${ar(fast.length)})</p>${fast.map(syncRowHTML).join('')}` : ''}
      <div class="dt-rowbtns" style="margin:16px 0 8px"><button type="button" class="dt-primary" data-syncrun ${(picked.length && !state.syncBusy) ? '' : 'disabled'}>${state.syncBusy ? 'بيسحب…' : ('اسحب دلوقتي' + (picked.length ? ' (' + ar(picked.length) + ')' : ''))}</button></div>
      <p class="dt-note">علّم على التجار اللي المندوب بيحصّل منهم بس، وبعدين اضغط «اسحب دلوقتي».</p>`
    : (state.syncBusy ? '<p class="dt-note">بيقرا الشيت…</p>' : '');
  return `<div class="dt-drawer-head"><b>سحب من الشيت</b><button type="button" class="dt-drawer-x" data-syncback aria-label="رجوع">‹</button></div>
    <div class="dt-drawer-body">
      ${sum}
      ${errHTML}
      ${p ? `<div class="dt-rowbtns" style="margin:8px 0 0"><button type="button" class="dt-ghost" data-syncreread ${state.syncBusy ? 'disabled' : ''}>اقرا الشيت تاني</button></div>` : ''}
      ${listHTML}
      ${conf.length ? `<p class="dt-label" style="margin-top:14px">فروق بين الشيت والتطبيق</p>${confHTML}
      <p class="dt-note">أي صف عدّلته بنفسك في التطبيق مش بيتغيّرش من الشيت — بيظهر هنا لحد ما يتطابق.</p>` : ''}
    </div>`;
}

boot();



/* ===== التحصيل — نسخة ٣٤ (أدمن + مندوبين) ===== */
var TYPE_WORD = { fawry: 'فوري', fastpay: 'فاست باي' };
var PAY_WORD = { cash: 'نقدي', vcash: 'فودافون كاش', insta: 'إنستاباي', dep: 'إيداع' };
var TYPE_KEYS = ['fawry', 'fastpay'];

function money(n) {
  const v = Number(n || 0);
  const s = Math.abs(v).toFixed(2).replace(/\.00$/, '');
  const parts = s.split('.');
  const grouped = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return (v < 0 ? '−' : '') + ar(grouped) + (parts[1] ? '٫' + ar(parts[1]) : '');
}
function cairoToday() {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); }
  catch { return new Date().toISOString().slice(0, 10); }
}
function dayWord(iso) {
  const p = String(iso || cairoToday()).split('-').map(Number);
  return `${ar(p[2])} ${MONTHS[p[1] - 1]}`;
}
function dayOpen() {
  if (state.dayClosed) return false;
  return !(state.dayState && state.dayState.is_open === false);
}
function closeTimeText() {
  const iso = state.dayState && state.dayState.closes_at;
  try {
    return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
  } catch (e) { return '١١:٣٠ م'; }
}
/* ---------- ملف إكسل (xlsx) من غير أي مكتبة: كتابة وقراءة ---------- */
var XLSXW = (function () {
  var enc = new TextEncoder();
  var dec = new TextDecoder('utf-8');
  var CRC = null;
  function crcTable() {
    if (CRC) return CRC;
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    CRC = t;
    return t;
  }
  function crc32(bytes) {
    var t = crcTable();
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zipStore(files) {
    var parts = [];
    var central = [];
    var offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    files.forEach(function (f) {
      var nameBytes = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var lh = new Uint8Array(30 + nameBytes.length);
      var v = new DataView(lh.buffer);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint16(6, 0x0800, true);
      v.setUint16(8, 0, true);
      v.setUint16(10, dosTime, true);
      v.setUint16(12, dosDate, true);
      v.setUint32(14, crc, true);
      v.setUint32(18, data.length, true);
      v.setUint32(22, data.length, true);
      v.setUint16(26, nameBytes.length, true);
      v.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      parts.push(lh, data);
      var cd = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    var out = new Uint8Array(offset + cdSize + 22);
    var p = 0;
    parts.forEach(function (part) { out.set(part, p); p += part.length; });
    central.forEach(function (c) { out.set(c, p); p += c.length; });
    out.set(eocd, p);
    return out;
  }
  function colName(i) {
    var s = '';
    var n = i + 1;
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function xmlEsc(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }
  function sheetXml(rows) {
    var out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
    rows.forEach(function (row, ri) {
      out += '<row r="' + (ri + 1) + '">';
      row.forEach(function (cell, ci) {
        if (cell === null || cell === undefined || cell === '') return;
        var ref = colName(ci) + (ri + 1);
        if (typeof cell === 'number' && isFinite(cell)) out += '<c r="' + ref + '"><v>' + cell + '</v></c>';
        else out += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(cell) + '</t></is></c>';
      });
      out += '</row>';
    });
    out += '</sheetData></worksheet>';
    return out;
  }
  function build(sheets) {
    var files = [];
    var overrides = sheets.map(function (s, i) {
      return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }).join('');
    files.push({
      name: '[Content_Types].xml',
      data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + overrides + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
    });
    files.push({
      name: '_rels/.rels',
      data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    });
    var sheetTags = sheets.map(function (s, i) {
      return '<sheet name="' + xmlEsc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    }).join('');
    files.push({
      name: 'xl/workbook.xml',
      data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheetTags + '</sheets></workbook>'),
    });
    var relTags = sheets.map(function (s, i) {
      return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
    }).join('');
    relTags += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    files.push({
      name: 'xl/_rels/workbook.xml.rels',
      data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + relTags + '</Relationships>'),
    });
    files.push({
      name: 'xl/styles.xml',
      data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'),
    });
    sheets.forEach(function (s, i) {
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: enc.encode(sheetXml(s.rows)) });
    });
    return zipStore(files);
  }
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('الجهاز ده مش قادر يفتح الملف ده — نزّله من إكسل تاني');
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    var buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }
  async function unzip(buf) {
    var dv = new DataView(buf);
    var len = buf.byteLength;
    var eocd = -1;
    for (var i = len - 22; i >= Math.max(0, len - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف مش نسخة احتياطية من التطبيق');
    var count = dv.getUint16(eocd + 10, true);
    var p = dv.getUint32(eocd + 16, true);
    var out = new Map();
    for (var k = 0; k < count; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true);
      var csize = dv.getUint32(p + 20, true);
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var cmtLen = dv.getUint16(p + 32, true);
      var lho = dv.getUint32(p + 42, true);
      var name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
      var lnameLen = dv.getUint16(lho + 26, true);
      var lextraLen = dv.getUint16(lho + 28, true);
      var start = lho + 30 + lnameLen + lextraLen;
      var raw = new Uint8Array(buf, start, csize);
      var data = method === 0 ? raw : await inflateRaw(raw);
      out.set(name, dec.decode(data));
      p += 46 + nameLen + extraLen + cmtLen;
    }
    return out;
  }
  function cellCol(ref) {
    var m = /^([A-Z]+)/.exec(String(ref || ''));
    if (!m) return -1;
    var n = 0;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
    return n - 1;
  }
  function parseSheet(xml, shared) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    var rows = [];
    var rowEls = doc.getElementsByTagName('row');
    for (var i = 0; i < rowEls.length; i++) {
      var row = [];
      var cells = rowEls[i].getElementsByTagName('c');
      for (var j = 0; j < cells.length; j++) {
        var c = cells[j];
        var idx = cellCol(c.getAttribute('r'));
        if (idx < 0) idx = row.length;
        var t = c.getAttribute('t');
        var val = '';
        if (t === 'inlineStr') {
          var isEl = c.getElementsByTagName('t');
          if (isEl.length) val = isEl[0].textContent || '';
        } else {
          var v = c.getElementsByTagName('v')[0];
          var raw = v ? (v.textContent || '') : '';
          val = t === 's' ? (shared[Number(raw)] || '') : raw;
        }
        row[idx] = val;
      }
      rows.push(row);
    }
    return rows;
  }
  async function read(file) {
    var buf = await file.arrayBuffer();
    var files = await unzip(buf);
    var wb = files.get('xl/workbook.xml');
    if (!wb) throw new Error('الملف مش نسخة احتياطية من التطبيق');
    var wbDoc = new DOMParser().parseFromString(wb, 'application/xml');
    var relsDoc = new DOMParser().parseFromString(files.get('xl/_rels/workbook.xml.rels') || '<Relationships/>', 'application/xml');
    var relMap = {};
    var relEls = relsDoc.getElementsByTagName('Relationship');
    for (var i = 0; i < relEls.length; i++) relMap[relEls[i].getAttribute('Id')] = relEls[i].getAttribute('Target');
    var shared = [];
    var ss = files.get('xl/sharedStrings.xml');
    if (ss) {
      var sd = new DOMParser().parseFromString(ss, 'application/xml');
      var sis = sd.getElementsByTagName('si');
      for (var s = 0; s < sis.length; s++) shared.push(sis[s].textContent || '');
    }
    var sheets = [];
    var sheetEls = wbDoc.getElementsByTagName('sheet');
    for (var q = 0; q < sheetEls.length; q++) {
      var name = sheetEls[q].getAttribute('name');
      var rid = sheetEls[q].getAttribute('r:id') || sheetEls[q].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      var target = relMap[rid] || ('worksheets/sheet' + (q + 1) + '.xml');
      if (target.charAt(0) === '/') target = target.slice(1); else target = 'xl/' + target;
      var xml = files.get(target);
      if (!xml) continue;
      sheets.push({ name: name, rows: parseSheet(xml, shared) });
    }
    return sheets;
  }
  return { build: build, read: read };
})();

/* ---------- النسخة الاحتياطية والاستعادة ---------- */
var BK_ENTRY_HEAD = ['اليوم', 'التاجر', 'النوع', 'المطلوب', 'اتحصل', 'حساب قديم (يدوي)', 'مفيش النهارده', 'اتحصل الساعة', 'اتضاف الساعة', 'رقم الصف', 'رقم اللي حصّل', 'اسم اللي حصّل'];
var BK_DONE_HEAD = ['اليوم', 'المندوب', 'رقم المندوب', 'الإجمالي', 'عدد التجار', 'فوري', 'فاست باي', 'الساعة'];

function bkNum(v) {
  if (v === null || v === undefined || v === '') return '';
  var s = String(v).replace(/[٬,\s]/g, '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  var n = Number(s);
  return isFinite(n) ? n : '';
}
function bkReadNum(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  var s = String(v).replace(/[٬,\s]/g, '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  var n = Number(s);
  return isFinite(n) ? n : NaN;
}
function bkDay(v) {
  var s = String(v == null ? '' : v).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

async function bkFetchAll() {
  var ws = state.member.workspace_id;
  var page = async function (path) {
    var out = [];
    for (var off = 0; off < 60000; off += 1000) {
      var rows = await api(path + '&limit=1000&offset=' + off);
      out = out.concat(rows || []);
      if (!rows || rows.length < 1000) break;
    }
    return out;
  };
  var wsRows = await api('workspaces?id=eq.' + ws + '&select=*');
  var members = await api('members?workspace_id=eq.' + ws + '&select=user_id,name,role,status,created_at&order=created_at.asc');
  var entries = await page('collect_entries?workspace_id=eq.' + ws + '&select=*&order=day.asc,created_at.asc');
  var dones = await page('day_done?workspace_id=eq.' + ws + '&select=*&order=day.asc,created_at.asc');
  return { ws: (wsRows || [])[0] || null, members: members || [], entries: entries, dones: dones };
}

function bkSheets(d) {
  var names = {};
  (d.members || []).forEach(function (m) { names[m.user_id] = m.name || ''; });
  var entryRows = [BK_ENTRY_HEAD];
  (d.entries || []).forEach(function (e) {
    entryRows.push([
      e.day || '', e.merchant_name || '', TYPE_WORD[e.type] || e.type || '',
      bkNum(e.target), bkNum(e.collected), bkNum(e.carry_in),
      e.nothing_today ? 'نعم' : 'لا',
      e.collected_at || '', e.created_at || '', e.id || '',
      e.collected_by || '', names[e.collected_by] || '',
    ]);
  });
  var doneRows = [BK_DONE_HEAD];
  (d.dones || []).forEach(function (x) {
    doneRows.push([x.day || '', x.user_name || '', x.user_id || '', bkNum(x.total), bkNum(x.count_entries), bkNum(x.fawry_total), bkNum(x.fastpay_total), x.created_at || '']);
  });
  var ws = d.ws || {};
  var infoRows = [
    ['الحقل', 'القيمة'],
    ['اسم المساحة', ws.name || ''],
    ['كود الدعوة', ws.join_code || ''],
    ['حساب فوري', ws.fawry_account || ''],
    ['حساب فاست باي', ws.fastpay_account || ''],
    ['جروب واتساب', ws.wa_group || ''],
    ['تاريخ النسخة', new Date().toISOString()],
    ['إصدار التطبيق', BUILD],
    [],
    ['الأعضاء', ''],
    ['الاسم', 'الصلاحية', 'الحالة', 'رقم المستخدم'],
  ];
  (d.members || []).forEach(function (m) { infoRows.push([m.name || '', m.role === 'admin' ? 'أدمن' : 'مندوب', m.status === 'active' ? 'مفعّل' : 'مستني موافقة', m.user_id || '']); });
  var readme = [
    ['نسخة احتياطية — تحصيلات فوري'],
    ['الملف ده فيه كل حاجة: التجار، وكل صفوف التحصيل في كل الأيام، والأرشيف.'],
    ['ورقة «التحصيلات»: كل يوم في صف — اليوم والتاجر والنوع والمطلوب واللي اتحصل.'],
    ['ورقة «الأرشيف»: الأيام اللي المندوبين قالوا عليها «خلصت تحصيل».'],
    ['ورقة «المساحة»: اسم المساحة وأرقام الحسابات والأعضاء.'],
    ['عشان ترجّع البيانات: من الإعدادات ← استعادة من نسخة ← اختار نفس الملف ده.'],
    ['الاستعادة بتمسح تحصيلات المساحة الحالية وتحط مكانها اللي في الملف، فخد نسخة جديدة قبلها لو مش متأكد.'],
    ['تاريخ النسخة: ' + new Date().toISOString()],
  ];
  return [
    { name: 'التحصيلات', rows: entryRows },
    { name: 'الأرشيف', rows: doneRows },
    { name: 'المساحة', rows: infoRows },
    { name: 'اقرأني', rows: readme },
  ];
}

async function bkDownload() {
  var d = await bkFetchAll();
  var bytes = XLSXW.build(bkSheets(d));
  var name = 'نسخة-احتياطية-' + cairoToday() + '.xlsx';
  var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  var days = new Set((d.entries || []).map(function (e) { return e.day; }));
  return { entries: (d.entries || []).length, dones: (d.dones || []).length, days: days.size, name: name };
}

function bkSheetRows(sheets, name) {
  for (var i = 0; i < sheets.length; i++) if (sheets[i].name === name) return sheets[i].rows;
  return null;
}
function bkHeaderIndex(header) {
  var map = {};
  (header || []).forEach(function (h, i) { map[String(h || '').trim()] = i; });
  return map;
}

async function bkParseFile(file) {
  var sheets = await XLSXW.read(file);
  var rows = bkSheetRows(sheets, 'التحصيلات');
  if (!rows || !rows.length) throw new Error('الملف مش نسخة احتياطية من التطبيق — مش لاقي ورقة التحصيلات');
  var h = bkHeaderIndex(rows[0]);
  var need = ['اليوم', 'التاجر', 'النوع', 'المطلوب'];
  for (var i = 0; i < need.length; i++) if (h[need[i]] === undefined) throw new Error('ورقة التحصيلات ناقصة عمود «' + need[i] + '»');
  var entries = [];
  var bad = [];
  var days = new Set();
  for (var r = 1; r < rows.length; r++) {
    var row = rows[r] || [];
    if (!row.length) continue;
    var day = bkDay(row[h['اليوم']]);
    var name = String(row[h['التاجر']] == null ? '' : row[h['التاجر']]).trim();
    var typeRaw = String(row[h['النوع']] == null ? '' : row[h['النوع']]).trim();
    var type = typeRaw === 'فوري' || typeRaw === 'fawry' ? 'fawry' : (typeRaw === 'فاست باي' || typeRaw === 'fastpay' ? 'fastpay' : '');
    var target = bkReadNum(row[h['المطلوب']]);
    var collected = h['اتحصل'] === undefined ? null : bkReadNum(row[h['اتحصل']]);
    var carry = h['حساب قديم (يدوي)'] === undefined ? null : bkReadNum(row[h['حساب قديم (يدوي)']]);
    var nothing = h['مفيش النهارده'] === undefined ? false : String(row[h['مفيش النهارده']] || '').trim() === 'نعم';
    var okRow = day && name && type && target !== null && isFinite(target) && target > 0 && (collected === null || isFinite(collected)) && (carry === null || isFinite(carry));
    if (!okRow) { bad.push(r + 1); continue; }
    days.add(day);
    entries.push({
      id: String(row[h['رقم الصف']] == null ? '' : row[h['رقم الصف']]).trim(),
      day: day,
      merchant_name: name,
      type: type,
      target: target,
      collected: collected === null ? '' : collected,
      carry_in: carry === null ? '' : carry,
      nothing_today: nothing ? 'true' : 'false',
      collected_at: String(row[h['اتحصل الساعة']] == null ? '' : row[h['اتحصل الساعة']]).trim(),
      created_at: String(row[h['اتضاف الساعة']] == null ? '' : row[h['اتضاف الساعة']]).trim(),
      collected_by: String(row[h['رقم اللي حصّل']] == null ? '' : row[h['رقم اللي حصّل']]).trim(),
    });
  }
  if (!entries.length) throw new Error('الملف مفيش فيه أي تحصيل — مش هينفع أستعيد بيه');
  var dones = [];
  var dRows = bkSheetRows(sheets, 'الأرشيف');
  if (dRows && dRows.length) {
    var dh = bkHeaderIndex(dRows[0]);
    for (var k = 1; k < dRows.length; k++) {
      var dr = dRows[k] || [];
      if (!dr.length) continue;
      var dday = bkDay(dr[dh['اليوم']]);
      if (!dday) continue;
      dones.push({
        day: dday,
        user_name: String(dr[dh['المندوب']] == null ? '' : dr[dh['المندوب']]).trim(),
        user_id: String(dr[dh['رقم المندوب']] == null ? '' : dr[dh['رقم المندوب']]).trim(),
        total: bkReadNum(dr[dh['الإجمالي']]) || 0,
        count_entries: bkReadNum(dr[dh['عدد التجار']]) || 0,
        fawry_total: bkReadNum(dr[dh['فوري']]) || 0,
        fastpay_total: bkReadNum(dr[dh['فاست باي']]) || 0,
        created_at: String(dr[dh['الساعة']] == null ? '' : dr[dh['الساعة']]).trim(),
      });
    }
  }
  var exportedAt = '';
  var info = bkSheetRows(sheets, 'المساحة');
  if (info) for (var q = 0; q < info.length; q++) if (String((info[q] || [])[0] || '').trim() === 'تاريخ النسخة') exportedAt = String(info[q][1] || '');
  var sorted = entries.map(function (e) { return e.day; }).sort();
  return {
    file: file.name,
    entries: entries,
    dones: dones,
    bad: bad,
    days: days.size,
    min: sorted[0] || '',
    max: sorted[sorted.length - 1] || '',
    exportedAt: exportedAt,
  };
}

function drawerRestoreHTML() {
  var head = '<div class="dt-drawer-head"><b>استعادة من نسخة</b><button type="button" class="dt-drawer-x" data-setacc aria-label="رجوع">‹</button></div>';
  var p = state.rest;
  if (!p) {
    return head + '<div class="dt-drawer-body">'
      + '<p class="dt-note">اختار ملف النسخة الاحتياطية (إكسل) اللي نزّلته من هنا. الاستعادة بترجّع التجار والتحصيلات والأرشيف زي ما كانوا في الملف.</p>'
      + '<input id="bk-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="dt-field">'
      + (state.restErr ? '<p class="dt-error">' + esc(state.restErr) + '</p>' : '')
      + (state.restBusy ? '<p class="dt-note">بيقرا الملف…</p>' : '')
      + '</div>';
  }
  return head + '<div class="dt-drawer-body">'
    + '<div class="dt-sheet">'
    + '<div class="dt-sheethead"><b>اللي في الملف</b></div>'
    + '<p class="dt-label">اسم الملف</p><div class="dt-field" dir="ltr" style="font-size:12px">' + esc(p.file) + '</div>'
    + '<div class="dt-nums" style="margin-top:10px">'
    + '<div><span>صفوف التحصيل</span><b>' + ar(p.entries.length) + '</b></div>'
    + '<div><span>أيام</span><b>' + ar(p.days) + '</b></div>'
    + '<div><span>سجلات الأرشيف</span><b>' + ar(p.dones.length) + '</b></div>'
    + '</div>'
    + '<p class="dt-note" style="margin-top:8px">' + (p.min ? 'من ' + dayWord(p.min) + ' لحد ' + dayWord(p.max) : 'مفيش أيام') + (p.exportedAt ? ' · اتعملت ' + esc(String(p.exportedAt).slice(0, 10)) : '') + '</p>'
    + '</div>'
    + (p.bad && p.bad.length ? '<p class="dt-error">فيه ' + ar(p.bad.length) + ' صف مش مفهوم في الملف (سطر ' + ar(p.bad.slice(0, 5).join('، ')) + ') — مش هينفع نستعيد قبل ما يتصلح.</p>' : '')
    + '<p class="dt-error">الاستعادة هتمسح كل تحصيلات المساحة دلوقتي وتحط مكانها اللي في الملف. مش ينفع ترجع في الخطوة دي، فخد نسخة احتياطية جديدة الأول لو مش متأكد.</p>'
    + (p.error ? '<p class="dt-error">' + esc(p.error) + '</p>' : '')
    + '<div class="dt-rowbtns" style="margin-top:10px">'
    + '<button type="button" class="dt-primary" data-restconf ' + (state.restBusy || (p.bad && p.bad.length) ? 'disabled' : '') + '>' + (state.restBusy ? 'بيستعيد…' : 'أيوه، استعيد البيانات') + '</button>'
    + '<button type="button" class="dt-ghost" data-restcancel>إلغاء</button>'
    + '</div>'
    + '</div>';
}

async function bkRunRestore() {
  var p = state.rest;
  if (!p || !p.entries || state.restBusy) return;
  if (p.bad && p.bad.length) return;
  state.restBusy = true;
  renderDrawer();
  try {
    var res = await api('rpc/restore_backup', {
      method: 'POST',
      body: { p_workspace: state.member.workspace_id, p_entries: p.entries, p_dones: p.dones },
    });
    state.rest = null;
    state.restBusy = false;
    state.restErr = '';
    state.drawerPage = 'setacc';
    state.bkMsg = { ok: true, text: 'الاستعادة تمت — ' + ar((res && res.entries) || p.entries.length) + ' صف تحصيل و' + ar((res && res.dones) || p.dones.length) + ' سجل أرشيف' };
    renderDrawer();
    await syncCollect();
    renderPage(true);
  } catch (e) {
    var m = (e && e.message) || '';
    state.restBusy = false;
    state.rest = Object.assign({}, p, {
      error: m.indexOf('not_admin') >= 0 ? 'الاستعادة للأدمن بس'
        : m.indexOf('bad_input') >= 0 ? 'الملف فيه بيانات مش مفهومة'
        : m.indexOf('restore_backup') >= 0 || m.indexOf('does not exist') >= 0 ? 'الاستعادة مش متاحة على السيرفر دلوقتي — كلّم إبراهيم'
        : m,
    });
    renderDrawer();
  }
}

async function loadCollect() {
  if (!state.member) return;
  const ws = state.member.workspace_id;
  const day = cairoToday();
  const res = await Promise.all([
    api(`collect_entries?workspace_id=eq.${ws}&day=eq.${day}&select=id,merchant_name,type,target,collected,collected_at,collected_by,created_at,carry_in,nothing_today,pay_vcash,pay_insta,pay_dep&order=created_at.asc`),
    api(`day_done?workspace_id=eq.${ws}&day=eq.${day}&select=user_id,user_name,total,count_entries,fawry_total,fastpay_total,created_at&order=created_at.asc`),
    api('rpc/today_state', { method: 'POST', body: {} }).catch(() => null),
    api('day_close?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=day,closed_at,closed_by_name').catch(() => []),
    api('day_assign?workspace_id=eq.' + ws + '&day=eq.' + day + '&select=entry_id,user_id').catch(() => []),
  ]);
  state.entries = res[0];
  state.doneList = res[1];
  state.dayClosed = (res[3] && res[3][0]) || null;
  state.assigns = res[4] || [];
  try {
    const prior = await api(`collect_entries?workspace_id=eq.${ws}&day=lt.${day}&select=id,merchant_name,type,target,collected,day,created_at,carry_in,nothing_today&order=day.asc&limit=2000`);
    applyCarry((prior || []).concat(res[0]));
  } catch (e) { applyCarry(res[0]); }
  state.prevDayClosed = false;
  if (!res[0].length) {
    const y = new Date(day + 'T12:00:00');
    y.setDate(y.getDate() - 1);
    const prev = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(y);
    try {
      const oldRows = await api('collect_entries?workspace_id=eq.' + ws + '&day=eq.' + prev + '&select=id&limit=1');
      state.prevDayClosed = Array.isArray(oldRows) && oldRows.length > 0;
    } catch (e) { state.prevDayClosed = false; }
  }
  if (res[2]) state.dayState = res[2];
  await maybeReopenDay();
}

/* لو اليوم مفتوح ومفيش أي تحصيل متسجل، «خلصت تحصيل» القديم بيترجع لحالته الأولى */
async function maybeReopenDay() {
  if (state.reopening) return;
  const me = (state.doneList || []).find((r) => r.user_id === state.session.user_id);
  if (!me) return;
  if (Number(me.total || 0) === 0) return;
  if ((state.entries || []).some((x) => x.collected != null)) return;
  if (!dayOpen()) return;
  state.reopening = true;
  try {
    await api('rpc/reopen_day', { method: 'POST', body: {} });
    state.doneList = (state.doneList || []).filter((r) => r.user_id !== state.session.user_id);
    state.finishMsg = null; state.finishData = null;
    if (state.panel === 'done') state.panel = null;
    state.cMsg = { ok: true, text: 'التحصيل رجع مفتوح — تقدر تبعت تحصيل من جديد' };
  } catch (e) {} finally { state.reopening = false; }
}

async function openPage(p) {
  state.page = p;
  state.drawer = false;
  state.cform = false;
  state.cMsg = null;
  state.editEntry = null;
  state.confirmDelE = null;
  state.confirmUndo = null;
  state.confirmCancel = false;
  state.finishMsg = null;
  renderDrawer();
  renderPage(true);
  try {
    if (p === 'archive') await loadArchive();
    else if (p === 'day') { if (!state.archiveAll) await loadArchive(); await loadDay(state.dayPick); }
    else await loadCollect();
  } catch (e) { state.cMsg = { ok: false, text: e.message || 'مش عارف أجيب البيانات' }; }
  renderPage(true);
}

function renderPage(force, keepExcept) {
  const host = $('#dt-page');
  if (!host) return;
  if (!state.page) { host.className = ''; host.innerHTML = ''; return; }
  const ae = document.activeElement;
  /* التحديث التلقائي بس هو اللي بيستنى لما يكون فيه خانة مفتوحة — أي دوسة من المستخدم لازم تعيد الرسم */
  if (!force && ae && host.contains(ae) && ae.tagName === 'INPUT') return;
  host.className = 'dt-page open';
  if (!force) { host.innerHTML = collectPageHTML(); return; }
  /* دوسة من المستخدم: بنحافظ على اللي مكتوب في الخانات التانية ونعيد رسم الباقي */
  const keep = {};
  host.querySelectorAll('input[id]').forEach((el) => { if (el.id !== keepExcept) keep[el.id] = el.value; });
  host.innerHTML = collectPageHTML();
  Object.keys(keep).forEach((id) => { const el = document.getElementById(id); if (el) el.value = keep[id]; });
}

function pageHead(title, sub, right) {
  return `<header class="dt-phead">
      ${state.page === 'collect' ? '<button type="button" class="dt-phead-menu" data-menu aria-label="الإعدادات"><span></span><span></span><span></span></button>' : '<button type="button" class="dt-pback" data-pageback aria-label="رجوع">‹</button>'}
      <div class="dt-ptitles"><h2>${esc(title)}</h2><p id="dt-psub">${esc(sub)}</p></div>
      ${right ? `<div class="dt-headacts">${bellBtn()}${right}</div>` : `<div class="dt-headacts">${bellBtn()}</div>`}
    </header>`;
}
function msgLine() {
  return state.cMsg ? `<p class="${state.cMsg.ok ? 'dt-note' : 'dt-error'} dt-pmsg">${esc(state.cMsg.text)}</p>` : '';
}
function typeChipsHTML(attr, current) {
  return `<div class="dt-typepick">${TYPE_KEYS.map((k) => `<button type="button" data-${attr}="${k}" aria-pressed="${current === k}">${TYPE_WORD[k]}</button>`).join('')}</div>`;
}

function undoHTML(id) {
  return `<button type="button" class="dt-undobtn" data-undo="${id}">↺ تراجع عن التحصيل</button>`;
}
function actRowHTML(e, isDone) {
  if (state.confirmUndo === e.id) {
    return `<div class="dt-undoask"><span>هيرجع المبلغ فاضي للتاجر ده</span>
        <div class="dt-rowbtns"><button type="button" class="dt-mini no" data-undoyes="${e.id}">أكيد تراجع</button><button type="button" class="dt-mini" data-undocancel="1">إلغاء</button></div>
      </div>`;
  }
  const nothing = !!(e && e.nothing_today);
  const nothingBtn = (!isDone && dayOpen())
    ? (nothing
      ? `<button type="button" class="dt-nothingbtn back" data-nothing="${e.id}">تراجع</button>`
      : `<button type="button" class="dt-nothingbtn" data-nothing="${e.id}">مفيش النهارده</button>`)
    : '';
  return `<div class="dt-actrow">
      <button type="button" class="dt-primary dt-gotbtn" data-got="${e.id}">حصلت ✓</button>
      ${isDone && dayOpen() ? undoHTML(e.id) : nothingBtn}
    </div>`;
}
function mkey(name) { return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase(); }

/* الحساب القديم: الباقي من آخر يوم بيتحوّل لوحده على اليوم الجديد لنفس التاجر.
   carry_in لو متسجل بقيمة يبقى تصحيح يدوي من الأدمن، ولو فاضي يتحسب من السلسلة. */
function applyCarry(rows) {
  const groups = new Map();
  (rows || []).forEach((r) => {
    /* التاجر بيتعرف بالاسم + النوع: نفس الاسم بنوعين مختلفين = حسابين منفصلين تمامًا */
    const k = mkey(r.merchant_name) + '|' + String(r.type || 'fawry');
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  });
  groups.forEach((list) => {
    list.sort((a, b) => (a.day === b.day
      ? String(a.created_at || '').localeCompare(String(b.created_at || ''))
      : (a.day < b.day ? -1 : 1)));
    let running = 0;
    list.forEach((r) => {
      const manual = (r.carry_in === null || r.carry_in === undefined || r.carry_in === '') ? null : Number(r.carry_in);
      const carry = manual === null ? running : manual;
      r._carry = carry;
      running = carry + Number(r.target || 0) - Number(r.collected == null ? 0 : r.collected);
    });
  });
  return rows;
}
function numsOf(e) {
  const oldC = Number(e && e._carry ? e._carry : 0);
  const today = Number(e && e.target ? e.target : 0);
  const got = Number(e && e.collected != null ? e.collected : 0);
  const paid = paidSum(e);
  const total = oldC + today - paid;
  let rem = total - got;
  /* لو الشيت سجّل نفس التحصيل في عمود ايداع، الإجمالي بينزل لحد ما الباقي يبقى صفر — مش سالب */
  if (rem < 0 && paid > 0) rem = 0;
  return { oldC, today, got, paid, total, rem };
}
/* السطر اللي تحت اسم التاجر: الإجمالي · تم التحصيل النهارده · باقي عليه */
function sumText(e) {
  const n = numsOf(e);
  const paidBit = paidSum(e) > 0 ? ` · ${paidText(e)}` : '';
  if (n.rem > 0) return `الإجمالي ${money(n.total)} · تم التحصيل النهارده ${money(n.got)}${paidBit} · باقي عليه ${money(n.rem)}`;
  if (n.rem === 0) return `الإجمالي ${money(n.total)} · تم التحصيل النهارده ${money(n.got)}${paidBit} · الحساب صافي`;
  return `تم التحصيل النهارده ${money(n.got)}${paidBit} · له رصيد ${money(-n.rem)} ج.م`;
}
/* ---------- المدفوع في الشيت (فودافون كاش / إنستاباي / إيداع) ----------
   النوع بييجي من عمود الشيت اللي عزام سجّل فيه التحويل، مش من اختيار في التطبيق.
   الفلوس دي اتحصلت مع عزام، فمش بتدخل في تحصيل المندوب النقدي ولا في التجميعة. */
function paidOf(e) {
  return {
    vcash: Number((e && e.pay_vcash) || 0),
    insta: Number((e && e.pay_insta) || 0),
    dep: Number((e && e.pay_dep) || 0),
  };
}
function paidSum(e) { const p = paidOf(e); return p.vcash + p.insta + p.dep; }
function paidTotals(rows) {
  const out = { vcash: 0, insta: 0, dep: 0 };
  (rows || []).forEach((e) => { const p = paidOf(e); out.vcash += p.vcash; out.insta += p.insta; out.dep += p.dep; });
  return out;
}
function payLabel(e, k) {
  if (k === 'dep') {
    if (e && e.type === 'fastpay') return 'نقدي';
    /* ديسمبر: مفيش عمود إنستاباي في فوري فالايداع هو التحويل. من يناير بقى فيه عمودين. */
    return isNewSheet(String((e && e.day) || '')) ? 'إيداع' : 'إنستاباي';
  }
  return PAY_WORD[k] || '';
}
function paidParts(e) {
  const p = paidOf(e);
  return ['vcash', 'insta', 'dep'].filter((k) => p[k] > 0).map((k) => ({ k, label: payLabel(e, k), amount: p[k] }));
}
function paidText(e) { return paidParts(e).map((x) => `مدفوع ${x.label} ${money(x.amount)}`).join(' · '); }
function paidWord(e) { return paidParts(e).map((x) => x.label).join(' + '); }
function paidChipsInline(e) {
  const p = paidOf(e);
  return ['vcash', 'insta', 'dep'].filter((k) => p[k] > 0)
    .map((k) => `<span class="dt-nothingchip" style="background:rgba(52,211,153,.16)">مدفوع ${payLabel(e, k)} ${money(p[k])}</span>`)
    .join(' ');
}
function paidNoteHTML(rows) {
  const t = paidTotals(rows);
  if (!t.vcash && !t.insta && !t.dep) return '';
  const bits = [];
  if (t.vcash) bits.push(`فودافون كاش ${money(t.vcash)}`);
  if (t.insta) bits.push(`إنستاباي ${money(t.insta)}`);
  if (t.dep) bits.push(`إيداع/نقدي ${money(t.dep)}`);
  return `<p class="dt-note">مدفوع في الشيت (بيتخصم من الباقي ومش داخل في تحصيل المندوب): ${bits.join(' · ')} ج.م</p>`;
}
function entryTypeTag(t) {
  return `<span class="dt-typetag ${t}">${TYPE_WORD[t] || 'فوري'}</span>`;
}

/* ---------- الأدمن ---------- */
function adminEntryRow(e) {
  const n = numsOf(e);
  return `<div class="dt-trow${e.collected != null ? ' done' : ''}" id="ent-${e.id}">
    <div class="dt-trow-top">
      <div class="dt-trow-l">
        <b>${esc(e.merchant_name)}</b>
        ${entryTypeTag(e.type)}
        ${e.nothing_today ? '<span class="dt-nothingchip">مفيش النهارده</span>' : ''}
        ${paidSum(e) > 0 ? `<span class="dt-donechip">${n.rem <= 0 ? 'مسدد — ' : ''}${paidText(e)}</span>` : ''}
        ${n.rem < 0 && n.total >= 0 ? `<span class="dt-donechip">له رصيد ${money(-n.rem)}</span>` : (n.rem === 0 ? '<span class="dt-donechip">الحساب صافي</span>' : '')}
      </div>
      <div class="dt-trow-r">
        <span>${n.total < 0 ? 'له رصيد' : 'الإجمالي'}</span>
        <b>${money(Math.abs(n.total))}</b><i>ج.م</i>
      </div>
    </div>
    <div class="dt-nums">
      <div><span>حساب قديم</span><b>${n.oldC < 0 ? `له ${money(-n.oldC)}` : money(n.oldC)}</b></div>
      <div><span>حساب النهارده</span><b>${money(n.today)}</b></div>
      <div><span>الإجمالي</span><b>${n.total < 0 ? `له ${money(-n.total)}` : money(n.total)}</b></div>
      <div><span>اتحصل</span><b class="${n.got ? 'ok' : ''}">${money(n.got)}</b></div>
      ${n.paid > 0 ? `<div><span>${paidParts(e).length === 1 ? 'مدفوع ' + paidWord(e) : 'مدفوع في الشيت'}</span><b>${money(n.paid)}</b></div>` : ''}
      <div><span>باقي</span><b>${n.rem < 0 ? `له ${money(-n.rem)}` : money(n.rem)}</b></div>
    </div>
    <div class="dt-trow-actions">
      <div class="dt-amtbox">
        <input id="adm-today-${e.id}" class="dt-field dt-trow-amt" value="${esc(String(Number(e.target || 0)))}" placeholder="حساب النهارده" dir="ltr" inputmode="decimal" autocomplete="off">
        <button type="button" class="dt-mini" data-etoday="${e.id}">احفظ مبلغ النهارده</button>
      </div>
      <div class="dt-rowbtns" style="align-self:flex-start">
        <button type="button" class="dt-mini" data-eedit="${e.id}">تعديل</button>
        <button type="button" class="dt-mini no" data-edel="${e.id}">مسح</button>
      </div>
    </div>
  </div>`;
}
function adminPageHTML() {
  const rows = state.entries || [];
  const collected = rows.reduce((s, e) => s + Number(e.collected || 0), 0);
  const target = rows.reduce((s, e) => s + Number(e.target || 0), 0);
  const fawry = rows.filter((e) => e.type === 'fawry').reduce((s, e) => s + Number(e.collected || 0), 0);
  const fast = rows.filter((e) => e.type === 'fastpay').reduce((s, e) => s + Number(e.collected || 0), 0);
  const gotN = rows.filter((e) => e.collected != null).length;
  const editing = state.editEntry ? rows.find((e) => e.id === state.editEntry) : null;
  const done = state.doneList || [];
  const editForm = editing ? `<section class="dt-sheet">
      <div class="dt-sheethead"><b>${esc(editing.merchant_name)}</b><button type="button" data-eecancel>إلغاء</button></div>
      <input id="e-name" class="dt-field" value="${esc(editing.merchant_name)}" autocomplete="off">
      <div class="dt-gap"></div>
      <p class="dt-label">النوع</p>
      ${typeChipsHTML('etype', state.editType)}
      <div class="dt-gap"></div>
      <input id="e-target" class="dt-field" value="${esc(String(Number(editing.target)))}" dir="ltr" inputmode="decimal" autocomplete="off">
      <div class="dt-gap"></div>
      <p class="dt-label">حساب قديم (تصحيح يدوي — سيبها فاضية وبتتحسب لوحدها)</p>
      <input id="e-carry" class="dt-field" value="${editing.carry_in == null ? '' : esc(String(Number(editing.carry_in)))}" placeholder="تلقائي ${numsOf(editing).oldC < 0 ? 'له رصيد ' + money(-numsOf(editing).oldC) : money(numsOf(editing).oldC)}" dir="ltr" inputmode="decimal" autocomplete="off">
      <div class="dt-rowbtns"><button type="button" class="dt-primary" data-eesave="${editing.id}">احفظ</button></div>
      ${state.confirmDelE === editing.id
        ? `<div class="dt-rowbtns"><button type="button" class="dt-mini no" data-eedelok="${editing.id}">أكيد امسح</button><button type="button" class="dt-mini" data-eedelcancel>إلغاء</button></div>`
        : `<div class="dt-rowbtns"><button type="button" class="dt-mini no" data-eedel="${editing.id}">امسح التاجر</button></div>`}
    </section>` : '';
  const closed = !!state.dayClosed;
  const missing = (state.closeAsk && state.closeAsk.missing) || [];
  const sumTotal = closed ? 0 : collected;
  const sumFawry = closed ? 0 : fawry;
  const sumFast = closed ? 0 : fast;
  const sumTarget = closed ? 0 : rows.reduce((s, e) => s + numsOf(e).total, 0);
  const closedBlock = `<section class="dt-sheet" style="margin-top:12px">
      <div class="dt-sheethead"><b>اليوم اتقفل ✓</b></div>
      <p class="dt-note">تحصيل النهاردة كله اتحوّل للأرشيف — مفيش حاجة لسه محتاجة تتحصّل، والأرقام محفوظة في الأرشيف.</p>
      <div class="dt-rowbtns" style="margin-top:10px"><button type="button" class="dt-primary" data-arch>افتح الأرشيف</button></div>
      <div class="dt-rowbtns"><button type="button" class="dt-mini" data-reopen>افتح اليوم تاني</button></div>
      ${state.closeMsg ? `<p class="dt-error">${esc(state.closeMsg)}</p>` : ''}
    </section>`;
  const closeBar = closed ? '' : (state.closeAsk
    ? `<div class="dt-undoask" style="margin-top:14px">
        <span>${missing.length ? ('لسه ما بعتوش «خلصت تحصيل»: ' + esc(missing.join('، ')) + '. لو قفلت اليوم مش هيعرفوا يسجّلوا تحصيل.') : 'كل المندوبين بعتوا «خلصت تحصيل».'}</span>
        <span>قفل اليوم بيحوّل تحصيل النهاردة للأرشيف. مفيش حاجة بتتمسح، وينفع تفتحه تاني.</span>
        <div class="dt-rowbtns"><button type="button" class="dt-mini no" data-closeyes ${state.closeBusy ? 'disabled' : ''}>${state.closeBusy ? 'بيقفل…' : 'أكيد اقفل اليوم'}</button><button type="button" class="dt-mini" data-closeno>إلغاء</button></div>
      </div>`
    : `<button type="button" data-closeask style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:10px 0 14px;padding:13px 16px;border:0;border-radius:14px;background:#34d399;color:#06251b;font-size:15px;font-weight:800;cursor:pointer">🔒 قفل اليوم</button>`);
  const doneRows = done.map((d) => `<div class="dt-donerow">
      <b>${esc(d.user_name)}</b>
      <span>${money(d.total)} ج.م · ${ar(d.count_entries)} تاجر · ${clock(d.created_at)}</span>
      <span class="dt-donesplit">فوري ${money(d.fawry_total || 0)} · فاست باي ${money(d.fastpay_total || 0)}</span>
    </div>`).join('');
  return `<div class="dt-pagewrap">
    ${pageHead('تحصيلات تجار فوري', closed ? `${dayWord()} · اليوم اتقفل` : `${dayWord()} · ${ar(rows.length)} تاجر · اتحصل ${ar(gotN)}`, '<button type="button" class="dt-archbtn" data-arch>الأرشيف</button>')}
    <div class="dt-sum">
      <div><span>إجمالي التحصيل</span><b class="ok" id="sum-total">${money(sumTotal)}</b></div>
    </div>
    <div class="dt-bytype">
      <div class="fawry"><span>تحصيل فوري</span><b id="sum-fawry">${money(sumFawry)}</b></div>
      <div class="fast"><span>تحصيل فاست باي</span><b id="sum-fast">${money(sumFast)}</b></div>
      <div><span>المطلوب</span><b>${money(sumTarget)}</b></div>
    </div>

    ${closed ? '' : `<button type="button" data-shahnnow ${state.shahnBusy ? 'disabled' : ''} style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:12px 0 6px;padding:13px 16px;border:0;border-radius:14px;background:#34d399;color:#06251b;font-size:15px;font-weight:800;cursor:pointer;opacity:${state.shahnBusy ? '.6' : '1'}">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4.5 3.5h15a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19V5a1.5 1.5 0 0 1 1.5-1.5Zm.5 5v3h5.5v-3H5Zm7.5 0v3H19v-3h-6.5ZM5 13.5v3h5.5v-3H5Zm7.5 0v3H19v-3h-6.5Z" fill="currentColor"/></svg>
      <span>${state.shahnBusy ? 'بيقرأ الشيت…' : 'اقرأ الشيت دلوقتي'}</span>
    </button>`}
    ${closed ? '' : (state.shahnMsg ? `<p class="${state.shahnMsg.ok ? 'dt-note' : 'dt-error'} dt-pmsg" style="margin:2px 0 0">${esc(state.shahnMsg.text)}</p>` : '')}
    ${closeBar}
    ${msgLine()}
    ${editForm}
    ${closed ? closedBlock : `<div class="dt-tlist">${state.entries === null ? '<p class="dt-note">بيحمّل…</p>' : (rows.map(adminEntryRow).join('') || '<div class="dt-empty"><b>مفيش تجار النهاردة</b><p>التجار بينزلوا لوحدهم من شيت جوجل — اضغط «اقرأ الشيت دلوقتي» فوق لو لسه مش ظاهرين.</p></div>')}</div>
    <div class="dt-sect"><b>المندوبين اللي خلّصوا</b><span>${done.length ? ar(done.length) : ''}</span></div>
    <div class="dt-donelist">${doneRows || '<p class="dt-note">لسه محدش قال «خلصت تحصيل».</p>'}</div>
    `}
  </div>`;
}

function depositMessage(d) {
  const num = (v) => String(Math.round(Number(v || 0)));
  const mine = (state.entries || []).filter((e) => e.collected != null && (!d.user_id || e.collected_by === d.user_id));
  return [
    'خلصت تحصيل النهارده ✓',
    `إجمالي اللي حصّلته: ${num(d.total)} ج.م`,
    `فوري: ${num(d.fawry_total)}`,
    `فاست باي: ${num(d.fastpay_total)}`,
  ].join('\n');
}
function waHref(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

/* ---------- المندوب ---------- */
function closedCollectorHTML(rows) {
  const me = state.session.user_id;
  const mine = (rows || []).filter((e) => e.collected != null && (e.collected_by === me || e.collected_by == null));
  const total = mine.reduce((s, e) => s + Number(e.collected || 0), 0);
  const fawry = mine.filter((e) => e.type === 'fawry').reduce((s, e) => s + Number(e.collected || 0), 0);
  const fast = mine.filter((e) => e.type === 'fastpay').reduce((s, e) => s + Number(e.collected || 0), 0);
  const list = mine.map((e) => `<div class="dt-trow done">
      <div class="dt-trow-top">
        <div class="dt-trow-l"><b>${esc(e.merchant_name)}</b>${entryTypeTag(e.type)}</div>
        <div class="dt-trow-r"><b>${money(e.collected)}</b><i>ج.م</i></div>
      </div>
    </div>`).join('');
  return `<div class="dt-pagewrap">
    ${pageHead('تحصيلات تجار فوري', `${dayWord()} · اليوم اتقفل`, '<button type="button" class="dt-archbtn" data-arch>الأرشيف</button>')}
    <div class="dt-sum">
      <div><span>إجمالي اللي حصّلته</span><b class="ok">${money(total)}</b></div>
    </div>
    <div class="dt-bytype">
      <div class="fawry"><span>تحصيل فوري</span><b>${money(fawry)}</b></div>
      <div class="fast"><span>تحصيل فاست باي</span><b>${money(fast)}</b></div>
      <div><span>عدد التجار</span><b>${ar(mine.length)}</b></div>
    </div>
    <section class="dt-sheet" style="margin-top:12px">
      <div class="dt-sheethead"><b>اليوم اتقفل ✓</b></div>
      <p class="dt-note">خلص تحصيل النهاردة — الأدمن قفل اليوم. مش ينفع تسجّل تحصيل ولا تراجع لحد ما يفتحه تاني.</p>
    </section>
    <div class="dt-tlist">${list || '<p class="dt-note">مفيش تحصيل مسجّل باسمك النهاردة.</p>'}</div>
  </div>`;
}
function myAssignMap() {
  const m = {};
  (state.assigns || []).forEach((a) => { m[a.entry_id] = a.user_id; });
  return m;
}
function collectorPageHTML() {
  if (state.dayClosed) return closedCollectorHTML((state.entries || []).filter((e) => myAssignMap()[e.id] === state.session.user_id));
  const assigned = myAssignMap();
  const allMine = (state.entries || []).filter((e) => assigned[e.id] === state.session.user_id);
  /* اللي خلص من الشيت (دفع كله) بيختفي من قايمة التحصيل، واللي حصّل منه مصطفى بيفضل ظاهر */
  const settled = allMine.filter((e) => e.collected == null && numsOf(e).rem <= 0 && paidSum(e) > 0);
  const rows = allMine.filter((e) => settled.indexOf(e) < 0);
  const mine = state.doneList || [];
  const doneMe = mine.find((d) => d.user_id === state.session.user_id);
  const got = rows.filter((e) => e.collected != null);
  const collected = got.reduce((s, e) => s + Number(e.collected || 0), 0);
  const list = rows.map((e) => {
    const isDone = e.collected != null;
    const n = numsOf(e);
    return `<div class="dt-trow${isDone ? ' done' : ''}${n.rem <= 0 ? ' paid' : ''}" id="ent-${e.id}">
      <div class="dt-trow-top">
        <div class="dt-trow-l">
          <b>${esc(e.merchant_name)}</b>
          ${entryTypeTag(e.type)}
          ${!isDone && e.nothing_today ? '<span class="dt-nothingchip">مفيش تحصيل النهارده</span>' : ''}
        </div>
        <div class="dt-trow-r">
          ${n.rem > 0
            ? `<span>باقي عليه</span><b>${money(n.rem)}</b><i>ج.م</i>`
            : (n.rem < 0
              ? `<span>له رصيد</span><b>${money(-n.rem)}</b><i>ج.م</i>`
              : '<b class="ok dt-paidword">الحساب صافي</b>')}
        </div>
      </div>
      <div class="dt-trow-sum" data-sum="${e.id}">${n.total < 0 ? '' : `الإجمالي ${money(n.total)} · `}تم التحصيل النهارده ${money(n.got)}${paidSum(e) > 0 ? ` · ${paidText(e)}` : ''}${n.rem < 0 ? ` · له رصيد ${money(-n.rem)} ج.م` : (n.rem === 0 ? ' · الحساب صافي' : '')}</div>
      <div class="dt-trow-actions">
        <div class="dt-amtbox">
          <input id="cam-${e.id}" class="dt-field dt-trow-amt" value="" placeholder="المبلغ اللي حصّلته" dir="ltr" inputmode="decimal" autocomplete="off">
          ${actRowHTML(e, isDone)}
        </div>
      </div>
      ${state.rowMsg && state.rowMsg.id === e.id ? `<p class="dt-error dt-rowmsg">${esc(state.rowMsg.text)}</p>` : ''}
    </div>`;
  }).join('');
  const finish = doneMe ? '' : `<button type="button" class="dt-primary dt-finishbtn" data-finish>خلصت تحصيل</button>`;
  const sentChip = doneMe
    ? (state.confirmCancel
      ? `<div class="dt-undoask"><span>هيتشال إرسال «خلصت تحصيل» وتقدر تبعت تاني</span>
          <div class="dt-rowbtns"><button type="button" class="dt-mini no" data-cancelyes="1">أكيد تراجع</button><button type="button" class="dt-mini" data-cancelno="1">إلغاء</button></div>
        </div>`
      : `<div class="dt-sentchip">
          <button type="button" class="dt-sentopen" data-donepop="1">✓ انت خلصت النهارده — ${clock(doneMe.created_at)} · ${money(doneMe.total)} ج.م</button>
        </div>`)
    : '';
  return `<div class="dt-pagewrap">
    ${pageHead('تحصيلات تجار فوري', `${dayWord()} · ${ar(rows.length)} تاجر · اتحصل ${ar(got.length)}`, '<button type="button" class="dt-archbtn" data-arch>الأرشيف</button>')}
    <div class="dt-sum">
      <div><span>إجمالي اللي حصّلته</span><b class="ok" id="sum-total">${money(collected)}</b></div>
    </div>

    <p class="dt-closeline">${dayOpen() ? `التراجع عن التحصيل متاح لحد ${closeTimeText()} — بعد كده اليوم يتقفل ويتحوّل للأرشيف` : `اليوم اتقفل ${closeTimeText()} — التحصيل بقى في الأرشيف ومش ينفع تراجع`}</p>
    ${settled.length ? `<p class="dt-note">${ar(settled.length)} تاجر مسددين من الشيت — اتحصلوا مع عزام ومش محتاجين تحصيل منك</p>` : ''}
    ${sentChip}
    ${msgLine()}
    ${state.finishMsg ? `<p class="${state.finishMsg.ok ? 'dt-note' : 'dt-error'} dt-pmsg">${esc(state.finishMsg.text)}</p>` : ''}
    <div class="dt-tlist">${state.entries === null ? '<p class="dt-note">بيحمّل…</p>' : (list || `<div class="dt-empty dt-emptyday">
      <b>مفيش تجار متسندين لك النهارده</b>
      <p>الأدمن لسه ما حددش تجارك. أول ما يحفظهم هتلاقيهم هنا.</p>
      ${state.prevDayClosed ? '<p class="dt-emptyarch">يوم أمس اتقفل وانحول للأرشيف — أرقامه محفوظة هناك.</p>' : ''}
    </div>`)}</div>
    ${rows.length ? finish : ''}
  </div>`;
}

/* ---------- الأرشيف: الأيام اللي خلصت ---------- */
/* ---------- قفل اليوم ---------- */
async function askCloseDay() {
  if (myRole() !== 'admin' || !state.member) return;
  const ws = state.member.workspace_id;
  let members = [];
  try { members = await api('members?workspace_id=eq.' + ws + '&status=eq.active&select=user_id,name,role'); } catch (e) { members = []; }
  const doneIds = (state.doneList || []).map((d) => d.user_id);
  const missing = (members || [])
    .filter((m) => m.role !== 'admin' && m.user_id !== state.session.user_id && doneIds.indexOf(m.user_id) < 0)
    .map((m) => m.name || 'مندوب');
  state.closeAsk = { missing };
  state.closeMsg = '';
  renderPage(true);
}
async function doCloseDay() {
  if (myRole() !== 'admin' || state.closeBusy || !state.member) return;
  state.closeBusy = true;
  renderPage(true);
  try {
    const ws = state.member.workspace_id, day = cairoToday();
    await api('day_close', {
      method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        workspace_id: ws, day,
        closed_by: state.session.user_id,
        closed_by_name: (state.member && state.member.name) || 'الأدمن',
        closed_at: new Date().toISOString(),
      },
    });
    state.closeAsk = null; state.closeMsg = '';
    await loadCollect();
  } catch (e) {
    state.closeMsg = friendlyError(e.message);
  }
  state.closeBusy = false;
  renderPage(true);
}
async function doReopenDay() {
  if (myRole() !== 'admin' || !state.member) return;
  try {
    const ws = state.member.workspace_id, day = cairoToday();
    await api('day_close?workspace_id=eq.' + ws + '&day=eq.' + day, { method: 'DELETE', prefer: 'return=minimal' });
    state.dayClosed = null; state.closeMsg = ''; state.closeAsk = null;
    await loadCollect();
  } catch (e) {
    state.closeMsg = friendlyError(e.message);
  }
  renderPage(true);
}

function archivePageHTML() {
  const days = state.archiveDays || [];
  const collector = myRole() === 'collector';
  if (collector) {
    const cards = days.map((d) => {
      const fawry = d.rows.filter((r) => r.type === 'fawry').reduce((s, r) => s + Number(r.collected || 0), 0);
      const fast = d.rows.filter((r) => r.type === 'fastpay').reduce((s, r) => s + Number(r.collected || 0), 0);
      return `<div class="dt-archcard">
        <div class="dt-archcard-h"><b>${dayWord(d.day)}</b><span>${money(d.collected)} ج.م</span></div>
        <div class="dt-archnums">
          <div><span>تحصيل فوري</span><b>${money(fawry)}</b></div>
          <div><span>تحصيل فاست باي</span><b>${money(fast)}</b></div>
        </div>
      </div>`;
    }).join('');
    return `<div class="dt-pagewrap">
      ${pageHead('الأرشيف', `${ar(days.length)} يوم محفوظ · الأرقام بس`, '')}
      <div class="dt-archlist">${cards || '<div class="dt-empty"><b>الأرشيف فاضي</b><p>أول ما اليوم يخلص بعد ١١:٣٠ بالليل، هينزل هنا لوحده.</p></div>'}</div>
    </div>`;
  }
  const rows = days.map((d) => {
    const fawry = d.rows.filter((r) => r.type === 'fawry').reduce((s, r) => s + Number(r.collected || 0), 0);
    const fast = d.rows.filter((r) => r.type === 'fastpay').reduce((s, r) => s + Number(r.collected || 0), 0);
    return `<button type="button" class="dt-archrow" data-day="${d.day}">
      <div><b>تحصيلات ${dayWord(d.day)}</b><span>فوري ${money(fawry)} · فاست باي ${money(fast)} · الإجمالي ${money(d.collected)} ج.م</span></div>
      <i>‹</i>
    </button>`;
  }).join('');
  return `<div class="dt-pagewrap">
    ${pageHead('الأرشيف', `${ar(days.length)} يوم محفوظ`, '')}
    <div class="dt-archlist">${rows || '<div class="dt-empty"><b>الأرشيف فاضي</b><p>أول ما اليوم يخلص بعد ١٢ بالليل، هينزل هنا لوحده.</p></div>'}</div>
  </div>`;
}

function dayPageHTML() {
  const rows = state.dayEntries || [];
  const dones = state.dayDones || [];
  const collected = rows.reduce((s, e) => s + Number(e.collected || 0), 0);
  const target = rows.reduce((s, e) => s + Number(e.target || 0), 0);
  const fawry = rows.filter((e) => e.type === 'fawry').reduce((s, e) => s + Number(e.collected || 0), 0);
  const fast = rows.filter((e) => e.type === 'fastpay').reduce((s, e) => s + Number(e.collected || 0), 0);
  const list = rows.map((e) => {
    const n = numsOf(e);
    return `<div class="dt-trow${e.collected != null ? ' done' : ''}" id="ent-${e.id}">
      <div class="dt-trow-top">
        <div class="dt-trow-l"><b>${esc(e.merchant_name)}</b>${entryTypeTag(e.type)}${e.nothing_today ? '<span class="dt-nothingchip">مفيش النهارده</span>' : ''}${n.rem < 0 && n.total >= 0 ? `<span class="dt-donechip">له رصيد ${money(-n.rem)}</span>` : (n.rem === 0 ? '<span class="dt-donechip">الحساب صافي</span>' : '')}</div>
        <div class="dt-trow-r"><span>${n.total < 0 ? 'له رصيد' : 'الإجمالي'}</span><b>${money(Math.abs(n.total))}</b><i>ج.م</i></div>
      </div>
      <div class="dt-nums">
        <div><span>حساب قديم</span><b>${n.oldC < 0 ? `له ${money(-n.oldC)}` : money(n.oldC)}</b></div>
        <div><span>حساب النهارده</span><b>${money(n.today)}</b></div>
        <div><span>الإجمالي</span><b>${n.total < 0 ? `له ${money(-n.total)}` : money(n.total)}</b></div>
        <div><span>اتحصل</span><b class="${n.got ? 'ok' : ''}">${money(n.got)}</b></div>
        <div><span>باقي</span><b>${n.rem < 0 ? `له ${money(-n.rem)}` : money(n.rem)}</b></div>
      </div>
    </div>`;
  }).join('');
  return `<div class="dt-pagewrap">
    ${pageHead('يوم ' + dayWord(state.dayView), `${ar(rows.length)} تاجر`, '')}
    <div class="dt-sum"><div><span>إجمالي التحصيل</span><b class="ok">${money(collected)}</b></div></div>
    <div class="dt-bytype">
      <div class="fawry"><span>تحصيل فوري</span><b>${money(fawry)}</b></div>
      <div class="fast"><span>تحصيل فاست باي</span><b>${money(fast)}</b></div>
      <div><span>المطلوب</span><b>${money(target)}</b></div>
    </div>
    <div class="dt-tlist">${list || '<p class="dt-note">مفيش تجار في اليوم ده.</p>'}</div>
    <div class="dt-sect"><b>المندوبين اللي خلّصوا</b><span>${dones.length ? ar(dones.length) : ''}</span></div>
    <div class="dt-donelist">${dones.map((x) => `<div class="dt-donerow"><b>${esc(x.user_name)}</b><span>${money(x.total)} ج.م · ${ar(x.count_entries)} تاجر · ${clock(x.created_at)}</span></div>`).join('') || '<p class="dt-note">مفيش.</p>'}</div>
  </div>`;
}

async function loadArchive() {
  const ws = state.member.workspace_id;
  const today = cairoToday();
  const res = await Promise.all([
    api(`collect_entries?workspace_id=eq.${ws}&day=lte.${today}&select=day,id,merchant_name,type,target,collected,created_at,carry_in,nothing_today&order=day.desc,created_at.asc&limit=1000`),
    api(`day_done?workspace_id=eq.${ws}&day=lte.${today}&select=day,user_name,total,count_entries,fawry_total,fastpay_total,created_at&order=day.desc&limit=1000`),
  ]);
  applyCarry(res[0] || []);
  const keepToday = !!state.dayClosed;
  const byDay = new Map();
  res[0].forEach((e) => {
    if (!keepToday && e.day === today) return;
    const g = byDay.get(e.day) || { day: e.day, rows: [], collected: 0 };
    g.rows.push(e);
    g.collected += Number(e.collected || 0);
    byDay.set(e.day, g);
  });
  state.archiveAll = byDay;
  state.archiveDones = (res[1] || []).filter((d) => keepToday || d.day !== today);
  state.archiveDays = [...byDay.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
}

async function loadDay(day) {
  state.dayView = day;
  const g = state.archiveAll && state.archiveAll.get(day);
  state.dayEntries = g ? g.rows : [];
  state.dayDones = (state.archiveDones || []).filter((d) => d.day === day);
}

function collectPageHTML() {
  const r = myRole();
  if (state.page === 'archive') return archivePageHTML();
  if (state.page === 'day') return dayPageHTML();
  if (r === 'admin') return adminPageHTML();
  if (r === 'collector') return collectorPageHTML();
  return `<div class="dt-pagewrap">${pageHead('التحصيل', '')}<div class="dt-empty"><b>التحصيل للمندوبين بس</b><p>شاشة التحصيل بتظهر لحساب المندوب. اسأل الأدمن يخلي حسابك مندوب.</p></div></div>`;
}

/* ---------- أحداث ---------- */
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button');
  if (!t) return;
  const d = t.dataset;

  if (d.page) { await openPage(d.page); return; }
  if (d.saveacc !== undefined) {
    const fw = (document.getElementById('acc-fawry') || {}).value || '';
    const fp = (document.getElementById('acc-fast') || {}).value || '';
    const wg = (document.getElementById('acc-wa') || {}).value || '';
    try {
      await api(`workspaces?id=eq.${state.member.workspace_id}`, { method: 'PATCH', prefer: 'return=minimal', body: { fawry_account: fw.trim(), fastpay_account: fp.trim(), wa_group: wg.trim() } });
      state.workspace = Object.assign({}, state.workspace, { fawry_account: fw.trim(), fastpay_account: fp.trim(), wa_group: wg.trim() });
      state.accMsg = { ok: true, text: 'الأرقام اتحفظت' };
    } catch (e) { state.accMsg = { ok: false, text: e.message }; }
    renderDrawer();
    return;
  }
  if (d.arch !== undefined) { await openPage('archive'); return; }
  if (d.backup !== undefined) {
    if (state.bkBusy) return;
    state.bkBusy = true; state.bkMsg = null; renderDrawer();
    try {
      const r = await bkDownload();
      state.bkMsg = { ok: true, text: `نزلت «${r.name}» — ${ar(r.entries)} صف تحصيل في ${ar(r.days)} يوم` };
    } catch (e) { state.bkMsg = { ok: false, text: (e && e.message) || 'مش عارف أعمل النسخة' }; }
    state.bkBusy = false; renderDrawer();
    return;
  }
  if (d.restore !== undefined) {
    state.drawerPage = 'restore'; state.rest = null; state.restErr = ''; state.restBusy = false;
    renderDrawer();
    return;
  }
  if (d.restcancel !== undefined) {
    state.drawerPage = 'setacc'; state.rest = null; state.restErr = ''; state.restBusy = false;
    renderDrawer();
    return;
  }
  if (d.restconf !== undefined) { await bkRunRestore(); return; }
  if (d.day !== undefined) { state.dayPick = d.day; await openPage('day'); return; }
  if (d.closeask !== undefined) { await askCloseDay(); return; }
  if (d.closeno !== undefined) { state.closeAsk = null; renderPage(true); return; }
  if (d.closeyes !== undefined) { await doCloseDay(); return; }
  if (d.reopen !== undefined) { await doReopenDay(); return; }
  if (d.cancelday !== undefined) { state.confirmCancel = true; state.cMsg = null; renderPage(true); return; }
  if (d.cancelno !== undefined) { state.confirmCancel = false; renderPage(true); return; }
  if (d.cancelyes !== undefined) {
    try {
      await api('rpc/cancel_submission', { method: 'POST', body: {} });
      state.doneList = (state.doneList || []).filter((x) => x.user_id !== state.session.user_id);
      state.confirmCancel = false;
      state.finishMsg = null; state.finishData = null;
      if (state.panel === 'done') { state.panel = null; renderPanel(); }
      state.cMsg = { ok: true, text: 'اتلغى الإرسال — تقدر تبعت «خلصت تحصيل» من جديد' };
    } catch (err) {
      state.confirmCancel = false;
      const em = err.message || '';
      state.cMsg = { ok: false, text: em.includes('day_closed') ? `اليوم اتقفل ${closeTimeText()} — مش ينفع تلغي الإرسال`
        : em.includes('nothing_to_cancel') ? 'مفيش إرسال ملغي'
        : em };
    }
    renderPage(true);
    return;
  }
  if (d.undo !== undefined) { state.confirmUndo = d.undo; state.cMsg = null; renderPage(true); return; }
  if (d.undocancel !== undefined) { state.confirmUndo = null; renderPage(true); return; }
  if (d.undoyes !== undefined) {
    const id = d.undoyes;
    try {
      await api('rpc/undo_collected', { method: 'POST', body: { p_entry: id } });
      const e = (state.entries || []).find((x) => x.id === id);
      if (e) { e.collected = null; e.collected_at = null; e.collected_by = null; }
      state.confirmUndo = null;
      let reopened = false;
      if (!(state.entries || []).some((x) => x.collected != null)) {
        try {
          await api('rpc/reopen_day', { method: 'POST', body: {} });
          state.doneList = (state.doneList || []).filter((r) => r.user_id !== state.session.user_id);
          state.finishMsg = null; state.finishData = null;
          if (state.panel === 'done') state.panel = null;
          reopened = true;
        } catch (err2) {}
      }
      state.cMsg = { ok: true, text: reopened ? 'اتلغى التحصيل — تقدر تبعت تحصيل من جديد' : 'اتلغى التحصيل' };
    } catch (err) {
      state.confirmUndo = null;
      const em = err.message || '';
      state.cMsg = { ok: false, text: em.includes('archived_day') ? 'اليوم ده في الأرشيف — مش ينفع تراجع عليه'
        : em.includes('day_closed') ? `اليوم اتقفل ${closeTimeText()} — مش ينفع تراجع`
        : em };
    }
    renderPage(true);
    return;
  }
  if (d.pageback !== undefined) {
    if (state.page === 'day') { await openPage('archive'); return; }
    if (state.page === 'archive') { await openPage('collect'); return; }
    state.cMsg = null; state.cform = false; state.editEntry = null; state.confirmDelE = null;
    renderPage(true);
    return;
  }
  if (d.assignpick !== undefined) {
    state.assignPick = d.assignpick;
    const cur = myAssignMap();
    const ticks = {};
    (state.entries || []).forEach((e) => { if (cur[e.id] === d.assignpick) ticks[e.id] = true; });
    state.assignTicks = ticks;
    state.assignMsg = null;
    renderDrawer();
    return;
  }
  if (d.assignsave !== undefined) { await saveAssign(); return; }
  if (d.setrole !== undefined) {
    try {
      await api(`members?user_id=eq.${d.setrole}&workspace_id=eq.${state.member.workspace_id}`, { method: 'PATCH', prefer: 'return=minimal', body: { role: d.role } });
      state.roles = Object.assign({}, state.roles, { [d.setrole]: d.role });
      state.usersMsg = { ok: true, text: 'الصلاحية اتغيرت' };
      await loadUsers(true);
    } catch (e) { state.usersMsg = { ok: false, text: e.message }; }
    renderDrawer();
    return;
  }
  if (d.shahnnow !== undefined) {
    if (state.shahnBusy) return;
    state.shahnBusy = true; state.shahnMsg = null; renderPage(true);
    const rep2 = await syncShahn(true);
    state.shahnBusy = false;
    if (!rep2) state.shahnMsg = { ok: false, text: 'مش عارف يقرا الشيت دلوقتي — جرّب تاني بعد شوية' };
    else if (rep2.errors && rep2.errors.length >= 2) state.shahnMsg = { ok: false, text: 'الشيت مش متاح دلوقتي — جرّب تاني بعد شوية' };
    else {
      const bits = [];
      if (rep2.created) bits.push(`${ar(rep2.created)} تاجر جديد`);
      if (rep2.updated) bits.push(`${ar(rep2.updated)} اتحدّث`);
      if (rep2.removed) bits.push(`${ar(rep2.removed)} اتشال`);
      if (rep2.assigned) bits.push(`${ar(rep2.assigned)} اتسند لمصطفى`);
      state.shahnMsg = { ok: true, text: bits.length ? `اتقرأ الشيت — ${bits.join(' · ')}` : 'الشيت اتقرأ — مفيش جديد' };
    }
    try { await loadCollect(); } catch (e) {}
    renderPage(true);
    return;
  }
  if (d.cform !== undefined) { state.cform = !state.cform; state.cFormType = 'fawry'; state.cMsg = null; state.editEntry = null; renderPage(true); return; }
  if (d.ctype !== undefined) {
    state.cFormType = d.ctype;
    document.querySelectorAll('[data-ctype]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ctype === state.cFormType)));
    return;
  }
  if (d.etype !== undefined) {
    state.editType = d.etype;
    document.querySelectorAll('[data-etype]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.etype === state.editType)));
    return;
  }
  if (d.eedit !== undefined) {
    const e = (state.entries || []).find((x) => x.id === d.eedit);
    state.editEntry = d.eedit; state.editType = e ? e.type : 'fawry';
    state.cform = false; state.confirmDelE = null; state.cMsg = null;
    renderPage(true);
    return;
  }
  if (d.eecancel !== undefined) { state.editEntry = null; state.confirmDelE = null; renderPage(true); return; }
  if (d.eedel !== undefined) { state.confirmDelE = d.eedel; renderPage(true); return; }
  if (d.eedelcancel !== undefined) { state.confirmDelE = null; renderPage(true); return; }
  if (d.eedelok !== undefined) {
    try {
      await api(`collect_entries?id=eq.${d.eedelok}`, { method: 'DELETE', prefer: 'return=minimal' });
      state.editEntry = null; state.confirmDelE = null;
      state.cMsg = { ok: true, text: 'اتمسح' };
      await loadCollect();
    } catch (e) { state.cMsg = { ok: false, text: e.message }; }
    renderPage(true);
    return;
  }
  if (d.ccreate !== undefined) {
    const nameEl = $('#c-name'); const tgtEl = $('#c-target');
    const name = nameEl ? nameEl.value.trim() : '';
    const raw = tgtEl ? tgtEl.value.trim().replace(/[^\d.-]/g, '') : '';
    const target = Number(raw);
    if (!name) { state.cMsg = { ok: false, text: 'اكتب اسم التاجر' }; renderPage(true); return; }
    if (!raw || !isFinite(target) || target <= 0) { state.cMsg = { ok: false, text: 'اكتب المبلغ المطلوب' }; renderPage(true); return; }
    try {
      await api('collect_entries', {
        method: 'POST', prefer: 'return=minimal',
        body: {
          workspace_id: state.member.workspace_id, merchant_name: name, type: state.cFormType || 'fawry',
          target, day: cairoToday(), created_by: state.session.user_id,
        },
      });
      state.cform = false;
      state.cMsg = { ok: true, text: 'التاجر اتضاف' };
      await loadCollect();
    } catch (e) { state.cMsg = { ok: false, text: e.message }; }
    renderPage(true);
    return;
  }
  if (d.got !== undefined) {
    const el = document.getElementById('cam-' + d.got);
    const raw = el ? el.value.trim().replace(/[^\d.]/g, '') : '';
    const amount = Number(raw);
    if (!raw) { state.rowMsg = { id: d.got, text: 'اكتب المبلغ اللي حصّلته الأول' }; renderPage(true); return; }
    if (!isFinite(amount) || amount <= 0) { state.rowMsg = { id: d.got, text: 'المبلغ لازم يكون أكبر من صفر' }; renderPage(true); return; }
    try {
      const e = (state.entries || []).find((x) => x.id === d.got);
      const before = Number(e && e.collected != null ? e.collected : 0);
      const next = before + amount;
      await api('rpc/record_collected', { method: 'POST', body: { p_entry: d.got, p_amount: next } });
      if (e) e.collected = next;
      state.rowMsg = null;
      state.cMsg = { ok: true, text: `اتسجل ${money(amount)} ج.م — إجمالي النهارده ${money(next)} ج.م` };
    } catch (err) { state.rowMsg = { id: d.got, text: err.message }; }
    renderPage(true, 'cam-' + d.got);
    return;
  }
  if (d.nothing !== undefined) {
    const e = (state.entries || []).find((x) => x.id === d.nothing);
    const on = !(e && e.nothing_today);
    t.disabled = true;
    try {
      await api('rpc/mark_nothing', { method: 'POST', body: { p_entry: d.nothing, p_on: on } });
      if (e) e.nothing_today = on;
      state.rowMsg = null;
      state.cMsg = { ok: true, text: on ? 'اتسجل — عدّيت على التاجر ده ومحصّلتش النهارده' : 'اتشال — التاجر رجع عادي' };
    } catch (err) {
      const em = err.message || '';
      state.rowMsg = { id: d.nothing, text: em.includes('day_closed') ? `اليوم اتقفل ${closeTimeText()} — مش ينفع بعد كده` : em };
    }
    renderPage(true);
    return;
  }
  if (d.etoday !== undefined) {
    const el = document.getElementById('adm-today-' + d.etoday);
    const raw = el ? el.value.trim().replace(/[^\d.]/g, '') : '';
    const v = Number(raw);
    if (!raw || !isFinite(v) || v <= 0) { state.cMsg = { ok: false, text: 'اكتب مبلغ النهارده' }; renderPage(true); return; }
    try {
      const saved = await api(`collect_entries?id=eq.${d.etoday}`, { method: 'PATCH', prefer: 'return=representation', body: { target: v } });
      if (!Array.isArray(saved) || !saved.length) throw new Error('السيرفر مردش على الحفظ — جرّب تحديث الصفحة');
      state.cMsg = { ok: true, text: 'اتحفظ مبلغ النهارده' };
      await loadCollect();
    } catch (e) { state.cMsg = { ok: false, text: e.message }; }
    renderPage(true, 'adm-today-' + d.etoday);
    return;
  }
  if (d.eesave !== undefined) {
    const nameEl = $('#e-name'); const tgtEl = $('#e-target'); const carryEl = $('#e-carry');
    const name = nameEl ? nameEl.value.trim() : '';
    const raw = tgtEl ? tgtEl.value.trim().replace(/[^\d.-]/g, '') : '';
    const target = Number(raw);
    const craw = carryEl ? carryEl.value.trim().replace(/[^\d.-]/g, '') : '';
    if (!name) { state.cMsg = { ok: false, text: 'اكتب اسم التاجر' }; renderPage(true); return; }
    if (!raw || !isFinite(target) || target <= 0) { state.cMsg = { ok: false, text: 'اكتب المبلغ المطلوب' }; renderPage(true); return; }
    if (craw !== '' && !isFinite(Number(craw))) { state.cMsg = { ok: false, text: 'حساب قديم مش رقم' }; renderPage(true); return; }
    try {
      const savedE = await api(`collect_entries?id=eq.${d.eesave}`, {
        method: 'PATCH', prefer: 'return=representation',
        body: { merchant_name: name, type: state.editType || 'fawry', target, carry_in: craw === '' ? null : Number(craw) },
      });
      if (!Array.isArray(savedE) || !savedE.length) throw new Error('السيرفر مردش على الحفظ — جرّب تحديث الصفحة');
      state.editEntry = null;
      state.cMsg = { ok: true, text: 'اتحفظ' };
      await loadCollect();
    } catch (e) { state.cMsg = { ok: false, text: e.message }; }
    renderPage(true);
    return;
  }
  if (d.finish !== undefined) {
    t.disabled = true;
    try {
      const r = await api('rpc/finish_day', { method: 'POST', body: {} });
      state.finishMsg = { ok: true, text: `اتبعت للأدمن — حصّلت ${money(r.total)} ج.م من ${ar(r.count)} تاجر` };
      state.finishData = r;
      await loadCollect();
      state.panel = 'done';
      renderPanel();
    } catch (e) { state.finishMsg = { ok: false, text: e.message }; }
    renderPage(true);
    return;
  }
});

/* ملف النسخة الاحتياطية اللي بيختاره الأدمن للاستعادة */
document.addEventListener('change', async (ev) => {
  if (!ev.target || ev.target.id !== 'bk-file') return;
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  state.restBusy = true; state.restErr = ''; state.rest = null;
  renderDrawer();
  try {
    const parsed = await bkParseFile(f);
    state.rest = parsed;
  } catch (e) {
    state.restErr = (e && e.message) || 'مش عارف أقرا الملف';
  }
  state.restBusy = false;
  renderDrawer();
});

/* تعليم التجار في صفحة سحب الشيت */
document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (!el || !el.getAttribute || !el.getAttribute('data-tick')) return;
  const k = el.getAttribute('data-tick');
  if (el.checked) state.syncTicked[k] = true; else delete state.syncTicked[k];
  const row = el.closest('[data-syncrow]');
  if (row) { row.style.background = el.checked ? 'rgb(var(--ink) / .06)' : ''; row.style.borderRadius = el.checked ? '10px' : ''; }
  const btn = document.querySelector('[data-syncrun]');
  if (btn) {
    const n = Object.keys(state.syncTicked).length;
    btn.textContent = n ? ('اسحب دلوقتي (' + ar(n) + ')') : 'اسحب دلوقتي';
    btn.disabled = !n || state.syncBusy;
  }
});

/* علّم/شيل تاجر في التوزيع */
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (!t || !t.hasAttribute || !t.hasAttribute('data-assigntick')) return;
  const id = t.getAttribute('data-assigntick');
  if (t.checked) state.assignTicks[id] = true; else delete state.assignTicks[id];
  renderDrawer();
});

/* صور الإيداع اللي بيختارها المندوب */
document.addEventListener('change', (ev) => {
  if (!ev.target || !ev.target.hasAttribute('data-wafile')) return;
  const picked = Array.from(ev.target.files || []);
  if (!picked.length) return;
  const room = Math.max(0, 6 - (state.waFiles || []).length);
  const add = picked.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }));
  state.waFiles = (state.waFiles || []).concat(add);
  ev.target.value = '';
  renderPanel();
});

/* المندوب: المبلغ مش بيتسجل لوحده — بيقفل على «حصلت ✓» */
