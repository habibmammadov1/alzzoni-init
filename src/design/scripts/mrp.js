export default function run(navigate, setTimeout) {
// Mock data for the MRP design prototype. Nothing here is read from or sent to the ERP.
const TODAY = '2026-12-11';
const CENTRAL = 'Mərkəzi anbar';
// Who is looking at the prototype. pages: menu entries; can: actions that show a button.
const ROLES = {
    office: {label: 'Ofis', user: 'Valeh Ağayev', pages: ['', 'orders', 'calc', 'results', 'plans', 'receipt', 'approval', 'production', 'reservation', 'transfers'], can: ['sell', 'plan', 'approve', 'produce', 'reserve']},
    purchasing: {label: 'Satınalma', user: 'Elşən Musayev', pages: ['', 'orders', 'calc', 'results', 'plans', 'receipt'], can: ['plan']},
    central: {label: 'Mərkəzi anbar', user: 'Vüqar İsmayılov', pages: ['', 'receipt', 'reservation', 'transfers'], can: ['receive', 'reserve', 'send']},
    workshop: {label: 'İstehsalat anbarı', user: 'Kamran Əliyev', pages: ['', 'production', 'reservation', 'transfers'], can: ['take']}
};
const SUPPLIERS = ['Laminat Servis MMC', 'Metal Təchizat MMC', 'Şüşə Dünyası', 'Toxuma Ticarət', 'Boya Market'];
const WORKSHOPS = ['Laminasiya (korpus)', 'Yumşaq', 'Çilingər', 'Boya sexi'];

// physical: what is on the shelf. Reserved is the sum of the production plans' `res` below.
const MATERIALS = {
    'XM-001': {name: 'Laminat lövhə 18 mm', unit: 'ədəd', price: 42.5, physical: 120},
    'XM-002': {name: 'MDF lövhə 16 mm', unit: 'ədəd', price: 38, physical: 60},
    'XM-003': {name: 'Menteşə', unit: 'ədəd', price: 1.8, physical: 400},
    'XM-004': {name: 'Güzgü şüşə 4 mm', unit: 'm²', price: 31, physical: 9},
    'XM-005': {name: 'Sünger 40 dns', unit: 'm²', price: 17.5, physical: 30},
    'XM-006': {name: 'Mebel parçası', unit: 'm', price: 12.4, physical: 45},
    'XM-007': {name: 'Metal profil', unit: 'm', price: 6.2, physical: 80},
    'XM-008': {name: 'Boya (poliuretan)', unit: 'kq', price: 14.9, physical: 18},
    'XM-009': {name: 'Dekorativ aksesuar (xüsusi)', unit: 'ədəd', price: 15, physical: 0}
};

// Raw material for one unit, semi-finished parts already broken down.
const PRODUCTS = {
    'HM-001': {name: 'Dolab 3 qapılı', bom: {'XM-001': 3, 'XM-003': 6, 'XM-004': 1.5}},
    'HM-002': {name: 'Yumşaq divan', bom: {'XM-005': 3, 'XM-006': 6, 'XM-007': 6}},
    'HM-003': {name: 'Metal ayaqlı stol', bom: {'XM-002': 1, 'XM-007': 4, 'XM-008': 0.5}}
};

const SALES = [
    {no: 'SF-2026-0021', date: '2026-12-11', customer: 'Dəniz Otel', manager: 'Nigar Həsənova', product: 'HM-002', qty: 8, due: '2027-01-29', status: 'draft'},
    {no: 'SF-2026-0020', date: '2026-12-11', customer: 'Araz Ofis MMC', manager: 'Rauf Quliyev', product: 'HM-003', qty: 10, due: '2027-01-27', status: 'pending'},
    {no: 'SF-2026-0019', date: '2026-12-10', customer: 'Nur Klinikası', manager: 'Rauf Quliyev', product: 'HM-001', qty: 6, due: '2027-01-25', status: 'new'},
    {no: 'SF-2026-0018', date: '2026-12-10', customer: 'Sahil Restoran', manager: 'Nigar Həsənova', product: 'HM-003', qty: 24, due: '2027-01-22', status: 'new'},
    {no: 'SF-2026-0017', date: '2026-12-09', customer: 'Atrium Dizayn MMC', manager: 'Nigar Həsənova', product: 'HM-002', qty: 4, due: '2027-01-20', status: 'new'},
    {no: 'SF-2026-0016', date: '2026-12-08', customer: 'Mənzil Plus MMC', manager: 'Nigar Həsənova', product: 'HM-001', qty: 20, due: '2027-01-18', status: 'calculated'},
    {no: 'SF-2026-0015', date: '2026-12-07', customer: 'Gənclik Kafe', manager: 'Rauf Quliyev', product: 'HM-003', qty: 16, due: '2027-01-15', status: 'calculated'},
    {no: 'SF-2026-0014', date: '2026-12-05', customer: 'Ofis Evi MMC', manager: 'Rauf Quliyev', product: 'HM-003', qty: 30, due: '2027-01-12', status: 'calculated'},
    {no: 'SF-2026-0013', date: '2026-12-04', customer: 'Xəzər Otel', manager: 'Nigar Həsənova', product: 'HM-002', qty: 10, due: '2027-01-10', status: 'calculated'},
    {no: 'SF-2026-0012', date: '2026-12-03', customer: 'Bakı Mebel MMC', manager: 'Nigar Həsənova', product: 'HM-001', qty: 12, due: '2027-01-08', status: 'calculated'},
    {no: 'SF-2026-0011', date: '2026-11-28', customer: 'Günəş Hotel', manager: 'Rauf Quliyev', product: 'HM-002', qty: 5, due: '2026-12-28', status: 'planned'},
    {no: 'SF-2026-0010', date: '2026-11-25', customer: 'Ramil Məmmədov', manager: 'Rauf Quliyev', product: 'HM-001', qty: 6, due: '2026-12-24', status: 'planned'},
    {no: 'SF-2026-0009', date: '2026-11-20', customer: 'Xəzər Otel', manager: 'Nigar Həsənova', product: 'HM-002', qty: 2, due: '2026-12-18', status: 'planned'},
    {no: 'SF-2026-0007', date: '2026-11-18', customer: 'Bilik Mərkəzi', manager: 'Nigar Həsənova', product: 'HM-003', qty: 20, due: '2026-12-30', status: 'planned'}
];

const RUNS = [
    {no: 'MRP-2026-0004', date: '2026-12-11', orders: 5, short: 5, user: 'Elşən Musayev'},
    {no: 'MRP-2026-0003', date: '2026-12-02', orders: 2, short: 3, user: 'Elşən Musayev'},
    {no: 'MRP-2026-0002', date: '2026-11-26', orders: 1, short: 2, user: 'Elşən Musayev'}
];

const PLANS = [
    {no: 'SP-2026-0006', date: '2026-12-10', supplier: 'Metal Təchizat MMC', due: '2026-12-22', run: 'MRP-2026-0003', status: 'draft', lines: [{m: 'XM-009', qty: 12, got: 0}]},
    {no: 'SP-2026-0005', date: '2026-12-09', supplier: 'Laminat Servis MMC', due: '2026-12-20', run: 'MRP-2026-0003', status: 'pending', lines: [{m: 'XM-002', qty: 30, got: 0}, {m: 'XM-003', qty: 200, got: 0}]},
    {no: 'SP-2026-0004', date: '2026-12-03', supplier: 'Laminat Servis MMC', due: '2026-12-11', run: 'MRP-2026-0003', status: 'approved', lines: [{m: 'XM-001', qty: 40, got: 0}, {m: 'XM-002', qty: 25, got: 0}, {m: 'XM-003', qty: 100, got: 0}]},
    {no: 'SP-2026-0003', date: '2026-12-02', supplier: 'Toxuma Ticarət', due: '2026-12-14', run: 'MRP-2026-0003', status: 'partial', lines: [{m: 'XM-006', qty: 60, got: 40}, {m: 'XM-005', qty: 20, got: 20}]},
    {no: 'SP-2026-0002', date: '2026-11-26', supplier: 'Boya Market', due: '2026-12-04', run: 'MRP-2026-0002', status: 'received', lines: [{m: 'XM-008', qty: 10, got: 10}]},
    {no: 'SP-2026-0001', date: '2026-11-26', supplier: 'Metal Təchizat MMC', due: '2026-12-05', run: 'MRP-2026-0002', status: 'rejected', reason: 'Qiymət təklifi yüksəkdir.', lines: [{m: 'XM-007', qty: 90, got: 0}]}
];

const RECEIPTS = [
    {no: 'QB-2026-0008', date: '2026-12-09', plan: 'SP-2026-0003', invoice: 'Q-4471', last: false, lines: [{m: 'XM-006', wait: 60, actual: 40}, {m: 'XM-005', wait: 20, actual: 22}]},
    {no: 'QB-2026-0007', date: '2026-12-04', plan: 'SP-2026-0002', invoice: 'Q-3390', last: true, lines: [{m: 'XM-008', wait: 10, actual: 11}, {m: 'XM-009', wait: 0, actual: 6, unplanned: true}]}
];

const APPROVALS = [
    {id: 1, type: 'excess', receipt: 'QB-2026-0008', plan: 'SP-2026-0003', m: 'XM-005', planned: 20, actual: 22, date: '2026-12-09', by: 'Vüqar İsmayılov', note: 'Rulon kəsilməyib, bütöv gəlib.', status: 'pending'},
    {id: 2, type: 'unplanned', receipt: 'QB-2026-0007', plan: 'SP-2026-0002', m: 'XM-009', planned: 0, actual: 6, date: '2026-12-04', by: 'Vüqar İsmayılov', note: 'Təchizatçı nümunə kimi göndərib.', status: 'pending'},
    {id: 3, type: 'excess', receipt: 'QB-2026-0007', plan: 'SP-2026-0002', m: 'XM-008', planned: 10, actual: 11, date: '2026-12-04', by: 'Vüqar İsmayılov', note: '', status: 'accepted'}
];

// res: held in the central warehouse for this plan. moved: already sent to the workshop.
const PRODUCTION = [
    {no: 'IP-2026-0005', order: 'SF-2026-0007', workshop: 'Çilingər', start: '2026-12-18', end: '2026-12-29', res: {}, moved: {}},
    {no: 'IP-2026-0004', order: 'SF-2026-0011', workshop: 'Yumşaq', start: '2026-12-15', end: '2026-12-26', res: {'XM-005': 10, 'XM-006': 12, 'XM-007': 30}, moved: {}},
    {no: 'IP-2026-0003', order: 'SF-2026-0010', workshop: 'Laminasiya (korpus)', start: '2026-12-12', end: '2026-12-22', res: {'XM-004': 4}, moved: {'XM-001': 18, 'XM-003': 36, 'XM-004': 5}},
    {no: 'IP-2026-0002', order: 'SF-2026-0009', workshop: 'Yumşaq', start: '2026-12-07', end: '2026-12-16', res: {}, moved: {'XM-005': 6, 'XM-006': 12, 'XM-007': 12}, stage: 'running'}
];

// qty: asked for, sent: left the central warehouse, got: counted in the workshop.
const TRANSFERS = [
    {no: 'TR-2026-0005', date: '2026-12-11', to: 'Laminasiya (korpus)', plan: 'IP-2026-0003', status: 'part', lines: [{m: 'XM-004', qty: 9, sent: 5, got: 3}]},
    {no: 'TR-2026-0004', date: '2026-12-11', to: 'Yumşaq', plan: 'IP-2026-0004', status: 'draft', lines: [{m: 'XM-007', qty: 30, sent: null, got: null}]},
    {no: 'TR-2026-0003', date: '2026-12-10', to: 'Laminasiya (korpus)', plan: 'IP-2026-0003', status: 'transit', lines: [{m: 'XM-001', qty: 18, sent: 18, got: null}, {m: 'XM-003', qty: 36, sent: 36, got: null}]},
    {no: 'TR-2026-0002', date: '2026-12-06', to: 'Yumşaq', plan: 'IP-2026-0002', status: 'diff', lines: [{m: 'XM-006', qty: 12, sent: 12, got: 11.5}, {m: 'XM-005', qty: 6, sent: 6, got: 6}], reason: 'Rulonun ucu zədəlidir.'},
    {no: 'TR-2026-0001', date: '2026-12-05', to: 'Yumşaq', plan: 'IP-2026-0002', status: 'done', lines: [{m: 'XM-007', qty: 12, sent: 12, got: 12}]}
];

// Label and badge colour for every status on the screens.
const STATUS = {
    sale: {draft: ['Qaralama', 'purple'], pending: ['Təsdiq gözləyir', 'yellow'], rejected: ['İmtina edilib', 'red'], new: ['Təsdiqlənib, MRP gözləyir', 'yellow'], calculated: ['Hesablanıb', 'blue'], planned: ['İstehsal planında', 'green']},
    plan: {draft: ['Qaralama', 'purple'], pending: ['Təsdiq gözləyir', 'yellow'], approved: ['Təsdiqlənib', 'blue'], partial: ['Qismən qəbul', 'yellow'], received: ['Qəbul edilib', 'green'], closed: ['Əskik bağlanıb', 'purple'], rejected: ['İmtina edilib', 'red']},
    approval: {pending: ['Qərar gözləyir', 'yellow'], accepted: ['Qəbul edilib', 'green'], returned: ['Geri qaytarılıb', 'red']},
    production: {planned: ['Planlaşdırılıb', 'blue'], part: ['Qismən rezerv', 'yellow'], ready: ['Material hazırdır', 'green'], running: ['İstehsalda', 'purple']},
    transfer: {draft: ['Hazırlanır', 'purple'], transit: ['Yolda', 'blue'], part: ['Qismən qəbul', 'yellow'], diff: ['Fərq: ofis qərarı', 'red'], done: ['Qəbul edilib', 'green'], closed: ['Fərqlə bağlanıb', 'purple']},
    type: {excess: ['Artıq miqdar', 'yellow'], unplanned: ['Plandan kənar', 'purple']}
};

// Clickable MRP design prototype: hash routes, mock data from data.js, no requests to the ERP's data.

// ---------- Helpers ----------
const el = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const sum = (list, fn) => list.reduce((total, item) => total + fn(item), 0);
const tidy = value => Math.round(value * 1000) / 1000;
const num = value => value == null ? '—' : tidy(value).toLocaleString('en-US', {maximumFractionDigits: 3});
const money = value => value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' AZN';
const day = iso => iso ? iso.split('-').reverse().join('.') : '—';
const badge = (group, key) => `<span class="badge badge-${STATUS[group][key][1]}">${STATUS[group][key][0]}</span>`;
const tag = (label, color) => `<span class="badge badge-${color}">${label}</span>`;
const mat = code => MATERIALS[code];
const qty = (code, value) => `${num(value)} ${esc(mat(code).unit)}`;
const next = (list, prefix) => `${prefix}-2026-${String(Math.max(...list.map(x => +x.no.slice(-4))) + 1).padStart(4, '0')}`;
const find = (list, no) => list.find(x => x.no === no);
const options = (list, selected) => list.map(o => {
    const [value, label] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
}).join('');
const statusOptions = group => options(Object.entries(STATUS[group]).map(([k, v]) => [k, v[0]]));

// ---------- Figures derived from the mock data ----------
const reserved = code => sum(PRODUCTION, p => p.res[code] || 0);
const available = code => mat(code).physical - reserved(code);
const incoming = code => sum(APPROVALS.filter(a => a.status === 'pending' && a.m === code), a => a.held || 0) + sum(PLANS.filter(p => p.status === 'approved' || p.status === 'partial'),
    p => sum(p.lines.filter(l => l.m === code), l => Math.max(0, l.qty - l.got)));
/** Already asked for, but the purchasing plan is not approved yet. */
const inPlan = code => sum(PLANS.filter(p => p.status === 'draft' || p.status === 'pending'), p => sum(p.lines.filter(l => l.m === code), l => l.qty));
/** The warehouse said "last delivery" and something is still missing. */
const lackingPlans = () => PLANS.filter(p => p.status === 'partial' && RECEIPTS.find(r => r.plan === p.no)?.last);
const decisions = () => pendingApprovals().length + lackingPlans().length + [PLANS, SALES].reduce((n, list) => n + list.filter(x => x.status === 'pending').length, 0) + TRANSFERS.filter(t => t.status === 'diff').length;
const planTotal = p => sum(p.lines, l => l.qty * mat(l.m).price);
const planDone = p => sum(p.lines, l => Math.min(l.got, l.qty) / l.qty) / p.lines.length;
const requirements = p => {
    const order = find(SALES, p.order);
    return Object.entries(PRODUCTS[order.product].bom).map(([m, per]) => {
        const need = per * order.qty, held = p.res[m] || 0, moved = p.moved[m] || 0;
        return {m, need, held, moved, left: tidy(Math.max(0, need - held - moved))};
    });
};
const coverage = p => {
    const reqs = requirements(p);
    return sum(reqs, r => (r.held + r.moved) / r.need) / reqs.length;
};
const stage = p => p.stage || (coverage(p) >= 0.999 ? 'ready' : coverage(p) > 0 ? 'part' : 'planned');
const unsent = p => Object.entries(p.res).map(([m, held]) => {
    const drafted = sum(TRANSFERS.filter(t => t.plan === p.no && t.status === 'draft'), t => sum(t.lines.filter(l => l.m === m), l => l.qty));
    return {m, qty: tidy(held - drafted)};
}).filter(l => l.qty > 0);
const openPlans = () => PLANS.filter(p => p.status === 'approved' || p.status === 'partial');
const short = t => t.lines.map(l => ({m: l.m, qty: tidy((l.sent ?? 0) - (l.got ?? 0))})).filter(l => l.qty > 0);
const pendingApprovals = () => APPROVALS.filter(a => a.status === 'pending');
const extra = a => a.actual - a.planned;

// ---------- State ----------
const asked = new URLSearchParams(location.search).get('role');
const state = {
    role: Object.keys(ROLES).includes(asked) ? asked : 'office',
    selected: new Set(['SF-2026-0012', 'SF-2026-0013', 'SF-2026-0014', 'SF-2026-0015', 'SF-2026-0016']),
    params: {incoming: true, safety: 0},
    onlyShort: false,
    receiptPlan: 'SP-2026-0004',
    unplanned: [],
    tab: 'pending',
    production: 'IP-2026-0005',
    result: null,
    filters: {},
    sort: {}
};

/** Material still needed for these orders: what their own production plans already hold is not needed again. */
function calcLines(orders) {
    const rows = {};
    orders.forEach(o => {
        const p = PRODUCTION.find(x => x.order === o.no);
        Object.entries(PRODUCTS[o.product].bom).forEach(([m, per]) => {
            const need = tidy(Math.max(0, per * o.qty - (p ? (p.res[m] || 0) + (p.moved[m] || 0) : 0)));
            if (!need) return;
            rows[m] ??= {m, need: 0, sources: []};
            rows[m].need += need;
            rows[m].sources.push({order: o, qty: need});
        });
    });
    return Object.values(rows).sort((a, b) => a.m.localeCompare(b.m)).map(r => {
        const need = tidy(r.need * (1 + state.params.safety / 100));
        const coming = state.params.incoming ? incoming(r.m) : 0;
        const lack = tidy(Math.max(0, need - available(r.m) - coming));
        return {...r, need, physical: mat(r.m).physical, reserved: reserved(r.m), available: available(r.m), coming,
            short: lack, asked: inPlan(r.m), buy: tidy(Math.max(0, lack - inPlan(r.m)))};
    });
}
const calculate = no => {
    const orders = SALES.filter(o => state.selected.has(o.no));
    return {no, date: TODAY, orders, lines: calcLines(orders)};
};
state.result = calculate(RUNS[0].no);

// ---------- Roles (look only: the prototype has no real permissions) ----------
const role = () => ROLES[state.role];
const can = action => role().can.includes(action);
const sees = page => role().pages.includes(page);
/** Warehouse staff count blind: ordered quantities never reach their screens. */
const blind = () => state.role === 'central' || state.role === 'workshop';

// ---------- Shared pieces ----------
const pageHead = (title, hint, actions = '', eyebrow = 'MRP') => `
    <div class="page-head">
        <div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${hint}</p></div>
        <div class="page-actions">${actions}</div>
    </div>`;
const tiles = list => `<section class="status-strip">${list.map(([value, label, color, href, preset]) =>
    `<a class="status-tile tile-${color}" href="${href}"${preset ? ` data-preset="${preset}"` : ''}><strong>${value}</strong><span>${label}</span></a>`).join('')}</section>`;
const table = (heads, rows, empty = 'Məlumat yoxdur.') => `<div class="table-wrap"><table class="table"><thead><tr>${
    heads.map(h => h.startsWith('#') ? `<th class="num">${h.slice(1)}</th>` : `<th>${h}</th>`).join('')
}</tr></thead><tbody>${rows.join('') || `<tr><td class="empty" colspan="${heads.length}">${empty}</td></tr>`}</tbody></table></div>`;
const meter = share => `<div class="meter"><span class="bar"><i style="width:${Math.round(share * 100)}%"></i></span>${Math.round(share * 100)}%</div>`;
const card = (title, body, side = '') => `<section class="card"><div class="card-head"><h2>${title}</h2>${side}</div>${body}</section>`;
const fact = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
const link = (act, id, label) => `<button class="link" type="button" data-act="${act}" data-id="${esc(id)}">${esc(label)}</button>`;

/** Filter row. Table rows carry data-row (search text), data-date and data-<key> for each select. */
const toolbar = (search, selects, dates = 'Tarix') => `
    <form class="toolbar" data-filter>
        <label class="grow">Axtarış <input type="search" name="q" placeholder="${search}"></label>
        ${dates ? `<label>${dates}, başlanğıc <input type="date" name="from"></label><label>${dates}, son <input type="date" name="to"></label>` : ''}
        ${selects.map(([key, label, opts]) => `<label>${label} <select name="${key}" data-key><option value="">Hamısı</option>${opts}</select></label>`).join('')}
        <button class="btn btn-ghost" type="reset">Təmizlə</button>
    </form>`;
const foot = (right = '') => `<div class="table-foot"><span data-count></span><span>${right}</span></div>`;
const row = (text, date, keys, cells) =>
    `<tr data-row="${esc(text.toLocaleLowerCase('az'))}" data-date="${date}" ${Object.entries(keys).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${cells}</tr>`;

function applyFilter() {
    const form = document.querySelector('[data-filter]');
    if (!form) return;
    const q = form.q.value.trim().toLocaleLowerCase('az');
    let shown = 0;
    const rows = document.querySelectorAll('tr[data-row]');
    rows.forEach(tr => {
        const ok = tr.dataset.row.includes(q)
            && (!form.from?.value || tr.dataset.date >= form.from.value)
            && (!form.to?.value || tr.dataset.date <= form.to.value)
            && [...form.querySelectorAll('[data-key]')].every(s => !s.value || tr.dataset[s.name] === s.value);
        tr.hidden = !ok;
        shown += ok;
    });
    document.querySelector('[data-count]').textContent = shown ? `${shown} / ${rows.length} sətir göstərilir` : rows.length ? 'Filtrə uyğun sətir yoxdur' : '';
}

/** Filters and sorting survive a redraw: both are kept per page. */
const pageKey = () => (location.hash || '#/').split('/')[1] || '';
function restoreFilter() {
    const form = document.querySelector('[data-filter]');
    if (form) Object.entries(state.filters[pageKey()] || {}).forEach(([name, value]) => { if (form.elements[name]) form.elements[name].value = value; });
    applyFilter();
}
function keepFilter() {
    const form = document.querySelector('[data-filter]');
    if (form) state.filters[pageKey()] = Object.fromEntries(new FormData(form));
    applyFilter();
}
const sortValue = td => {
    const text = td.firstChild?.textContent.trim() || '';
    const date = text.match(/^(\d\d)\.(\d\d)\.(\d{4})$/);
    if (date) return `${date[3]}-${date[2]}-${date[1]}`;
    const number = text.match(/^[+-]?[\d,]+(\.\d+)?(?=$|%| )/);
    return number ? +number[0].replace(/,/g, '') : text;
};
function sortTable() {
    const table = document.querySelector('#page .card:has([data-filter]) table, #page [data-sortable] table');
    if (!table) return;
    const {col, dir} = state.sort[pageKey()] || {};
    [...table.tHead.rows[0].cells].forEach((th, i) => {
        if (!th.textContent.trim()) return;
        th.innerHTML = `<button class="sort" type="button" data-act="sort" data-id="${i}">${th.textContent}</button>`;
        th.ariaSort = i === col ? (dir > 0 ? 'ascending' : 'descending') : 'none';
    });
    if (col === undefined) return;
    const body = table.tBodies[0];
    [...body.rows].filter(tr => tr.cells[col]).map(tr => [sortValue(tr.cells[col]), tr])
        .sort(([a], [b]) => dir * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'az')))
        .forEach(([, tr]) => body.append(tr));
}

function flash(message, error = false) {
    el('flash').innerHTML = message ? `<div class="flash flash-${error ? 'error' : 'success'}">${esc(message)}</div>` : '';
    if (message) scrollTo({top: 0});
}
function openDialog(id, title, body) {
    const box = el(id);
    box.innerHTML = `<div class="dialog-body"><div class="dialog-head"><h2>${esc(title)}</h2><button class="btn btn-small btn-ghost" type="button" data-act="close" aria-label="Bağla">Bağla</button></div>${body}</div>`;
    if (!box.open) box.showModal();
}
const modal = (title, body) => openDialog('modal', title, body);
const drawer = (title, body) => openDialog('drawer', title, body);
const closeAll = () => ['modal', 'drawer'].forEach(id => el(id).open && el(id).close());
const formActions = (label, danger = false) => `<div class="form-actions"><button class="btn" type="button" data-act="close">Ləğv et</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="submit">${label}</button></div>`;
function go(hash, message) {
    closeAll();
    pending = message;
    if (location.hash === hash) render(); else location.hash = hash;
}
let pending = '';

// ---------- 11. MRP paneli ----------
/** Every process with how many documents stand in each status. */
const processCard = () => card('Proseslərin vəziyyəti', table(['Proses', 'Statuslar', '#Cəmi'], [
    ['orders', 'Satış sifarişləri', 'sale', SALES.map(x => x.status)],
    ['plans', 'Satınalma planları', 'plan', PLANS.map(x => x.status)],
    ['approval', 'Artıq və plandan kənar mal', 'approval', APPROVALS.map(x => x.status)],
    ['production', 'İstehsal planları', 'production', PRODUCTION.map(stage)],
    ['transfers', 'Anbar transferləri', 'transfer', TRANSFERS.map(x => x.status)]
].filter(([page]) => sees(page)).map(([page, label, group, list]) => `<tr><td><a href="#/${page}">${label}</a></td><td><span class="badges">${
    Object.keys(STATUS[group]).filter(k => list.includes(k)).map(k => tag(`${STATUS[group][k][0]}: ${list.filter(x => x === k).length}`, STATUS[group][k][1])).join('')
}</span></td><td class="num">${list.length}</td></tr>`)));
function warehouseDashboard() {
    const central = state.role === 'central', at = status => TRANSFERS.filter(t => t.status === status).length;
    const todo = TRANSFERS.filter(t => central ? t.status === 'draft' : t.status === 'transit' || t.status === 'part');
    return pageHead(`${role().label} paneli`, central ? 'Bu gün qəbul ediləcək və sexlərə göndəriləcək mallar.' : 'Sexlərə gələn materiallar və istehsal planlarının hazırlığı.')
    + tiles(central ? [
        [openPlans().length, 'Qəbul gözləyən çatdırılma', 'yellow', '#/receipt'],
        [PRODUCTION.filter(p => !p.stage && coverage(p) < 0.999).length, 'Rezerv gözləyən plan', 'yellow', '#/reservation'],
        [at('draft'), 'Göndəriləcək transfer', 'purple', '#/transfers', 'status=draft'],
        [at('transit') + at('part'), 'Yolda olan transfer', 'blue', '#/transfers']
    ] : [
        [at('transit'), 'Yolda olan transfer', 'blue', '#/transfers', 'status=transit'],
        [at('part'), 'Qismən qəbul', 'yellow', '#/transfers', 'status=part'],
        [at('diff'), 'Fərq: ofis qərarı', 'red', '#/transfers', 'status=diff'],
        [PRODUCTION.length, 'Aktiv istehsal planı', 'purple', '#/production']])
    + (central ? card('Qəbul gözləyən çatdırılmalar', table(['Plan', 'Təchizatçı', 'Gözlənilir', 'Status', ''], openPlans().map(p =>
        `<tr><td>${p.no}</td><td>${esc(p.supplier)}</td><td>${day(p.due)}</td><td>${p.status === 'partial' ? tag('Qismən qəbul', 'yellow') : tag('Gözlənilir', 'blue')}</td><td class="actions"><a class="btn btn-small" href="#/receipt/${p.no}">Qəbul et</a></td></tr>`), 'Gözlənilən çatdırılma yoxdur.')) : '')
    + card(central ? 'Göndəriləcək transferlər' : 'Qəbul ediləcək transferlər', table(['Transfer', 'Sex', 'Material', 'Status', ''], todo.map(t =>
        `<tr><td>${t.no}</td><td>${esc(t.to)}</td><td>${t.lines.map(l => esc(mat(l.m).name)).join('<br>')}</td><td>${badge('transfer', t.status)}</td><td class="actions"><button class="btn btn-small" type="button" data-act="transfer" data-id="${t.no}">${central ? 'Göndər' : 'Qəbul et'}</button></td></tr>`), 'Gözləyən transfer yoxdur.'))
    + processCard();
}
function dashboard() {
    if (blind()) return warehouseDashboard();
    const r = state.result, shorts = r.lines.filter(l => l.short > 0);
    const open = openPlans();
    return pageHead('MRP paneli', `Son hesablama: ${r.no}, ${day(r.date)}. Çatışmazlıq, mal qəbulu və istehsal hazırlığı bir yerdə.`,
        '<a class="btn btn-primary" href="#/calc">Yeni hesablama</a>')
    + tiles([
        [SALES.filter(o => o.status === 'new').length, 'MRP gözləyən sifariş', 'yellow', '#/orders', 'status=new'],
        [shorts.length, 'Çatışmayan material', 'red', '#/results'],
        [open.length, 'Gözlənilən tədarük', 'blue', '#/plans'],
        [decisions(), 'Ofis qərarı gözləyir', 'yellow', '#/approval', 'type='],
        [PRODUCTION.length, 'Aktiv istehsal planı', 'purple', '#/production'],
        [TRANSFERS.filter(t => t.status === 'transit').length, 'Yolda olan transfer', 'blue', '#/transfers', 'status=transit']].filter(t => sees(t[3].slice(2))))
    + `<div class="${sees('production') ? 'columns' : ''}">
        <section class="card card-pad">
            <div class="card-title-row"><h2>Ehtiyacın qarşılanması</h2><a href="#/results">Nəticələr</a></div>
            <div class="bars">${r.lines.map(l => {
                const share = Math.min(1, (l.available + l.coming) / l.need);
                return `<div title="${esc(mat(l.m).name)}: ehtiyac ${qty(l.m, l.need)}, mövcud və yolda ${qty(l.m, l.available + l.coming)}"><span>${esc(mat(l.m).name)}</span>${meter(share)}<span class="num ${l.short ? 'text-red' : 'muted'}">${l.short ? '−' + qty(l.m, l.short) : 'Tam var'}</span></div>`;
            }).join('') || '<p class="muted">Sifariş seçilməyib.</p>'}</div>
        </section>
        ${sees('production') ? `<section class="card card-pad">
            <div class="card-title-row"><h2>İstehsal planlarının material hazırlığı</h2><a href="#/production">Planlar</a></div>
            <div class="bars">${PRODUCTION.map(p => `<div><a href="#/reservation/${p.no}">${p.no}</a>${meter(coverage(p))}<span class="num">${day(p.start)}</span></div>`).join('')}</div>
            <p class="note">Sağda planın başlama tarixi göstərilir.</p>
        </section>` : ''}
    </div>`
    + processCard()
    + (sees('approval') ? card('Ofis təsdiqi gözləyən mallar', table(['Qəbul', 'Material', 'Səbəb', '#Miqdar', '#Məbləğ'], pendingApprovals().map(a =>
        `<tr><td>${a.receipt}</td><td>${esc(mat(a.m).name)}</td><td>${badge('type', a.type)}</td><td class="num">${qty(a.m, extra(a))}</td><td class="num">${money(extra(a) * mat(a.m).price)}</td></tr>`), 'Gözləyən mal yoxdur.'), '<a href="#/approval">Təsdiqə keç</a>') : '')
    + card('Gözlənilən tədarük', table(['Plan', 'Təchizatçı', 'Gözlənilir', 'Qəbul', ''], open.map(p =>
        `<tr><td><a href="#/plans/${p.no}">${p.no}</a></td><td>${esc(p.supplier)}</td><td>${day(p.due)} ${p.due <= TODAY ? tag('Bu gün', 'yellow') : ''}</td><td>${meter(planDone(p))}</td><td class="actions"><a class="btn btn-small" href="#/plans/${p.no}">Aç</a></td></tr>`), 'Gözlənilən tədarük yoxdur.'));
}

// ---------- 1. Satış sifarişləri ----------
function orders() {
    return pageHead('Satış sifarişləri reyestri', 'Təsdiqlənmiş sifarişləri MRP hesablaması üçün seçin. Qaralamanı əvvəlcə təsdiqə göndərin.')
    + `<section class="card">${toolbar('Nömrə, müştəri, məhsul', [['status', 'Status', statusOptions('sale')], ['product', 'Məhsul', options(Object.entries(PRODUCTS).map(([k, p]) => [k, p.name]))]], 'Təhvil')}`
    + table(['<input type="checkbox" data-act="select-all" aria-label="Hamısını seç">', 'Sifariş', 'Müştəri', 'Məhsul', '#Miqdar', 'Təhvil', 'Status', ''], SALES.map(o => row(
        `${o.no} ${o.customer} ${PRODUCTS[o.product].name} ${o.manager}`, o.due, {status: o.status, product: o.product},
        `<td><input type="checkbox" data-act="select" data-id="${o.no}" aria-label="${o.no} seç" ${state.selected.has(o.no) ? 'checked' : ''} ${countable(o) ? '' : 'disabled'}></td>
         <td>${link('order', o.no, o.no)}<small class="muted">${day(o.date)}</small></td><td>${esc(o.customer)}<small class="muted">${esc(o.manager)}</small></td><td>${esc(PRODUCTS[o.product].name)}</td>
         <td class="num">${o.qty} ədəd</td><td>${day(o.due)}</td><td>${badge('sale', o.status)}</td><td class="actions">${saleTodo(o) ? `<button class="btn btn-small" type="button" data-act="order" data-id="${o.no}">${saleTodo(o)}</button>` : ''}</td>`)))
    + foot() + `</section><div class="select-bar" id="select-bar">${selectBar()}</div>`;
}
const countable = o => o.status === 'new' || o.status === 'calculated';
const saleTodo = o => can('sell') && (o.status === 'draft' || o.status === 'rejected') ? 'Göndər' : can('approve') && o.status === 'pending' ? 'Qərar ver' : '';
const selectBar = () => {
    const picked = SALES.filter(o => state.selected.has(o.no));
    return `<span>${picked.length} sifariş seçilib · ${sum(picked, o => o.qty)} ədəd məhsul</span>
        <button class="btn btn-primary" type="button" data-act="to-calc" ${picked.length ? '' : 'disabled'}>MRP hesablamasına keç</button>`;
};
function orderDrawer(no) {
    const o = find(SALES, no);
    drawer(o.no, `<div>${badge('sale', o.status)}</div><dl class="facts">${fact('Müştəri', esc(o.customer))}${fact('Menecer', esc(o.manager))}${fact('Məhsul', esc(PRODUCTS[o.product].name))}${fact('Miqdar', o.qty + ' ədəd')}${fact('Sifariş tarixi', day(o.date))}${fact('Təhvil', day(o.due))}</dl>
        <h2>Xammal ehtiyacı</h2>${table(['Material', '#1 ədəd', '#Cəmi', '#Mövcud'], Object.entries(PRODUCTS[o.product].bom).map(([m, per]) =>
        `<tr><td>${esc(mat(m).name)}</td><td class="num">${num(per)}</td><td class="num">${qty(m, per * o.qty)}</td><td class="num ${available(m) < per * o.qty ? 'text-red' : ''}">${num(available(m))}</td></tr>`))}
        ${o.reason ? `<p class="note">İmtina səbəbi: ${esc(o.reason)}</p>` : ''}${{
            'Göndər': `<div class="form-actions"><button class="btn btn-primary" type="button" data-act="sale-send" data-id="${o.no}">Təsdiqə göndər</button></div>`,
            'Qərar ver': `<div class="form-actions"><button class="btn btn-danger" type="button" data-act="sale-reject" data-id="${o.no}">İmtina et</button><button class="btn btn-primary" type="button" data-act="sale-approve" data-id="${o.no}">Təsdiqlə</button></div>`
        }[saleTodo(o)] || ''}`);
}

// ---------- 2. MRP hesablaması ----------
function calc() {
    const picked = SALES.filter(o => state.selected.has(o.no));
    return pageHead('MRP hesablaması', 'Seçilmiş sifarişlər resept üzrə xammala açılır, anbar qalığı və yoldakı mallarla müqayisə edilir.')
    + `<form class="stack" data-act="run">`
    + card(`Seçilmiş sifarişlər (${picked.length})`, table(['Sifariş', 'Müştəri', 'Məhsul', '#Miqdar', 'Təhvil', ''], picked.map(o =>
        `<tr><td>${link('order', o.no, o.no)}</td><td>${esc(o.customer)}</td><td>${esc(PRODUCTS[o.product].name)}</td><td class="num">${o.qty} ədəd</td><td>${day(o.due)}</td><td class="actions"><button class="btn btn-small btn-ghost" type="button" data-act="unselect" data-id="${o.no}">Çıxar</button></td></tr>`), 'Sifariş seçilməyib.'), '<a href="#/orders">Sifariş seç</a>')
    + `<section class="card card-pad"><h2>Hesablama parametrləri</h2>
        <div class="form-grid">
            <label>Planlama dövrü, başlanğıc <input type="date" value="${TODAY}"></label>
            <label>Planlama dövrü, son <input type="date" value="2027-01-31"></label>
            <label>Anbar <select><option>${CENTRAL}</option><option>Bütün anbarlar</option></select></label>
            <label>Ehtiyat payı, % <input name="safety" type="number" min="0" max="100" value="${state.params.safety}"></label>
        </div>
        <label class="check"><input type="checkbox" name="incoming" ${state.params.incoming ? 'checked' : ''}> Təsdiqlənmiş planlar üzrə yolda olan malları nəzərə al</label>
        <label class="check"><input type="checkbox" checked disabled> Digər istehsal planlarına rezerv edilmiş miqdarı çıx</label>
    </section>
    <div class="form-actions"><a class="btn" href="#/orders">Geri</a><button class="btn btn-primary" type="submit" ${picked.length ? '' : 'disabled'}>Hesablamanı başlat</button></div></form>`
    + card('Əvvəlki hesablamalar', table(['Hesablama', 'Tarix', '#Sifariş', '#Çatışmayan material', 'İstifadəçi'], RUNS.map(r =>
        `<tr><td>${r.no}</td><td>${day(r.date)}</td><td class="num">${r.orders}</td><td class="num">${r.short}</td><td>${esc(r.user)}</td></tr>`)));
}
function run(form) {
    state.params = {safety: Math.max(0, +form.safety.value || 0), incoming: form.incoming.checked};
    modal('Hesablama gedir', `<ul class="run-steps"><li class="on">Reseptlər xammala açılır</li><li>Anbar qalıqları yoxlanılır</li><li>Çatışmazlıq hesablanır</li></ul>`);
    const steps = el('modal').querySelectorAll('li');
    const wait = [1, 2].map(i => setTimeout(() => steps[i].classList.add('on'), i * 450));
    const done = setTimeout(() => {
        el('modal').onclose = null;
        state.result = calculate(next(RUNS, 'MRP'));
        state.result.orders.forEach(o => o.status = 'calculated');
        RUNS.unshift({no: state.result.no, date: TODAY, user: role().user, orders: state.result.orders.length, short: state.result.lines.filter(l => l.short).length});
        go('#/results', 'Hesablama tamamlandı.');
    }, 1400);
    el('modal').onclose = () => [...wait, done].forEach(clearTimeout);
}

// ---------- 3. Nəticələr ----------
function results() {
    const r = state.result, shorts = r.lines.filter(l => l.short > 0);
    return pageHead('Hesablama nəticələri', `${r.no} · ${day(r.date)} · ${r.orders.length} sifariş: ${r.orders.map(o => o.no.slice(-4)).join(', ')}`,
        `<a class="btn" href="#/calc">Yenidən hesabla</a><button class="btn btn-primary" type="button" data-act="new-plan" ${shorts.some(l => l.buy) ? '' : 'disabled'}>Satınalma planı yarat</button>`)
    + tiles([[r.lines.length, 'Lazım olan material', 'blue', '#/results'], [r.lines.length - shorts.length, 'Tam qarşılanır', 'green', '#/results'],
        [shorts.length, 'Çatışmır', 'red', '#/results'], [money(sum(shorts, l => l.short * mat(l.m).price)), 'Təxmini alış məbləği', 'yellow', '#/results']])
    + `<div class="filters"><a role="button" tabindex="0" data-act="short" data-id="" class="${state.onlyShort ? '' : 'active'}">Bütün materiallar</a><a role="button" tabindex="0" data-act="short" data-id="1" class="${state.onlyShort ? 'active' : ''}">Yalnız çatışmayan</a></div>
    <section class="card" data-sortable>` + table(['', 'Material', '#Ehtiyac', '#Fiziki', '#Rezerv', '#Mövcud', '#Yolda', '#Çatışmır', 'Nəticə'], (state.onlyShort ? shorts : r.lines).map(l =>
        `<tr><td><input type="checkbox" data-buy="${l.m}" aria-label="${esc(mat(l.m).name)} plana daxil et" ${l.buy ? 'checked' : 'disabled'}></td>
         <td>${link('source', l.m, mat(l.m).name)}<small class="muted">${l.m} · ${esc(mat(l.m).unit)}</small></td><td class="num">${num(l.need)}</td><td class="num">${num(l.physical)}</td><td class="num">${num(l.reserved)}</td><td class="num">${num(l.available)}</td><td class="num">${num(l.coming)}</td>
         <td class="num ${l.short ? 'text-red' : 'muted'}">${num(l.short)}</td><td>${l.short ? (l.available + l.coming > 0 ? tag('Qismən var', 'yellow') : tag('Heç yoxdur', 'red')) : tag('Tam var', 'green')}${l.short && l.asked ? `<br>${tag(`Planda: ${qty(l.m, l.asked)}`, 'blue')}` : ''}</td></tr>`), 'Çatışmayan material yoxdur.')
    + `<div class="table-foot"><span>Mövcud = fiziki − rezerv. Çatışmır = ehtiyac − mövcud − yolda. Qalıqlar cari vəziyyəti göstərir.</span></div></section>`;
}
function sourceDrawer(code) {
    const l = state.result.lines.find(x => x.m === code);
    drawer(mat(code).name, `<dl class="facts">${fact('Kod', code)}${fact('Ehtiyac', qty(code, l.need))}${fact('Mövcud', qty(code, l.available))}${fact('Yolda', qty(code, l.coming))}${fact('Çatışmır', qty(code, l.short))}${fact('Son alış qiyməti', money(mat(code).price))}</dl>
        <h2>Ehtiyac hansı sifarişlərdən yaranır</h2>${table(['Sifariş', 'Müştəri', '#Miqdar'], l.sources.map(s => `<tr><td>${s.order.no}</td><td>${esc(s.order.customer)}</td><td class="num">${qty(code, s.qty)}</td></tr>`))}
        ${state.params.safety ? `<p class="note">Ehtiyaca ${state.params.safety}% ehtiyat payı əlavə olunub.</p>` : ''}`);
}
function newPlanModal() {
    const codes = [...document.querySelectorAll('[data-buy]:checked')].map(i => i.dataset.buy);
    const lines = state.result.lines.filter(l => codes.includes(l.m));
    if (!lines.length) return flash('Plana daxil ediləcək material seçin.', true);
    modal('Satınalma planı yarat', `<form class="stack" data-act="create-plan" data-codes="${codes.join()}">
        ${table(['Material', '#Miqdar', 'Vahid', '#Qiymət'], lines.map(l => `<tr><td>${esc(mat(l.m).name)}</td><td class="num"><input class="qty" type="number" name="qty" min="0.001" step="any" value="${l.buy}" required aria-label="${esc(mat(l.m).name)} miqdarı"></td><td>${esc(mat(l.m).unit)}</td><td class="num">${money(mat(l.m).price)}</td></tr>`))}
        <div class="form-grid"><label>Təchizatçı <select name="supplier" required><option value="">Seçin</option>${options(SUPPLIERS)}</select></label><label>Çatdırılma tarixi <input name="due" type="date" min="${TODAY}" value="2026-12-23" required></label></div>
        ${formActions('Qaralama yarat')}</form>`);
}

// ---------- 4. Satınalma planları ----------
function plans() {
    return pageHead('Satınalma planları reyestri', 'MRP nəticəsindən yaranan alış planları və onların icrası.', '<a class="btn btn-primary" href="#/results">Nəticədən plan yarat</a>')
    + `<section class="card">${toolbar('Nömrə, təchizatçı, hesablama', [['status', 'Status', statusOptions('plan')], ['supplier', 'Təchizatçı', options(SUPPLIERS)]])}`
    + table(['Plan', 'Təchizatçı', 'Gözlənilir', '#Məbləğ', 'Qəbul', 'Status', ''], PLANS.map(p => row(`${p.no} ${p.supplier} ${p.run}`, p.date, {status: p.status, supplier: p.supplier},
        `<td><a href="#/plans/${p.no}">${p.no}</a><small class="muted">${day(p.date)}</small></td><td>${esc(p.supplier)}<small class="muted">${p.lines.length} material · ${p.run}</small></td><td>${day(p.due)}</td><td class="num">${money(planTotal(p))}</td><td>${meter(planDone(p))}</td><td>${badge('plan', p.status)}</td><td class="actions"><a class="btn btn-small" href="#/plans/${p.no}">Aç</a></td>`)))
    + foot(`Cəmi: ${money(sum(PLANS.filter(p => p.status !== 'rejected'), planTotal))} (imtinalar xaric)`) + '</section>';
}

// ---------- 5. Plan detalları ----------
const PLAN_STEPS = ['draft', 'pending', 'approved', 'partial', 'received'];
function planDetail(no) {
    const p = find(PLANS, no);
    if (!p) return pageHead('Plan tapılmadı', `${esc(no)} nömrəli plan yoxdur.`, '<a class="btn" href="#/plans">Planlara qayıt</a>');
    const at = PLAN_STEPS.indexOf(p.status), edit = p.status === 'draft' && can('plan');
    const actions = {
        draft: can('plan') && `<button class="btn btn-primary" type="button" data-act="plan-send" data-id="${p.no}">Təsdiqə göndər</button>`,
        pending: can('approve') ? `<button class="btn btn-danger" type="button" data-act="plan-reject" data-id="${p.no}">İmtina et</button><button class="btn btn-primary" type="button" data-act="plan-approve" data-id="${p.no}">Təsdiqlə</button>` : '<span class="muted">Ofisin qərarı gözlənilir</span>',
        approved: `<a class="btn" href="#/receipt/${p.no}">Qəbula bax</a>`,
        partial: (can('approve') ? `<button class="btn btn-danger" type="button" data-act="plan-close" data-id="${p.no}">Qalanı gözləmə, bağla</button>` : '') + `<a class="btn" href="#/receipt/${p.no}">Qəbula bax</a>`
    }[p.status] || '';
    const done = p.status === 'received' || p.status === 'closed';
    const excess = APPROVALS.filter(a => a.plan === p.no);
    return pageHead(p.no, `${esc(p.supplier)} · gözlənilir ${day(p.due)}`, badge('plan', p.status) + actions, '<a href="#/plans">Satınalma planları</a>')
    + (p.status === 'rejected' ? `<section class="next"><div class="next-row next-stop"><p>İmtina səbəbi: ${esc(p.reason)}</p></div></section>`
        : `<ol class="stepper">${PLAN_STEPS.map((s, i) => `<li class="step-${i < at || done ? 'done' : i === at ? 'current' : 'todo'}"><span class="step-dot"></span><span>${STATUS.plan[p.status === 'closed' && s === 'received' ? 'closed' : s][0]}</span></li>`).join('')}</ol>`)
    + (p.status === 'closed' ? `<section class="next"><div class="next-row"><p>Qalan miqdar gözlənilmir. Səbəb: ${esc(p.reason)}</p></div></section>` : '')
    + `<section class="card card-pad"><h2>Plan məlumatları</h2><dl class="facts">${fact('Təchizatçı', edit ? `<select data-plan-field="supplier" data-id="${p.no}" aria-label="Təchizatçı">${options(SUPPLIERS, p.supplier)}</select>` : esc(p.supplier))}${fact('Yaradılıb', day(p.date))}${fact('Çatdırılma tarixi', edit ? `<input type="date" data-plan-field="due" data-id="${p.no}" min="${TODAY}" value="${p.due}" aria-label="Çatdırılma tarixi">` : day(p.due))}${fact('Hesablama', p.run)}${fact('Qəbul anbarı', CENTRAL)}${fact('Cəmi məbləğ', money(planTotal(p)))}</dl></section>`
    + card('Materiallar', table(['Material', '#Plan miqdarı', '#Qəbul edilib', '#Qalıq', '#Qiymət', '#Məbləğ'], [...p.lines.map((l, i) =>
        `<tr><td>${esc(mat(l.m).name)}<small class="muted">${l.m} · ${esc(mat(l.m).unit)}</small></td><td class="num">${edit ? `<input class="qty" type="number" min="0.1" step="any" value="${l.qty}" data-plan-qty="${i}" data-id="${p.no}" aria-label="${esc(mat(l.m).name)} miqdarı">` : num(l.qty)}</td><td class="num">${num(l.got)}</td><td class="num">${num(Math.max(0, l.qty - l.got))}</td><td class="num">${money(mat(l.m).price)}</td><td class="num">${money(l.qty * mat(l.m).price)}</td></tr>`),
        `<tr class="total"><td>Cəmi</td><td></td><td></td><td></td><td></td><td class="num">${money(planTotal(p))}</td></tr>`]))
    + (excess.length ? card('Artıq və plandan kənar mallar', table(['Qəbul', 'Material', 'Səbəb', '#Miqdar', 'Qərar'], excess.map(a => `<tr><td>${a.receipt}</td><td>${esc(mat(a.m).name)}</td><td>${badge('type', a.type)}</td><td class="num">${qty(a.m, extra(a))}</td><td>${badge('approval', a.status)}</td></tr>`)), sees('approval') ? '<a href="#/approval">Ofis təsdiqi</a>' : '') : '');
}

// ---------- 6. Mal qəbulu ----------
const diffNote = r => {
    const count = fn => r.lines.filter(fn).length;
    const over = count(l => !l.unplanned && l.actual > l.wait), under = count(l => l.actual < l.wait), odd = count(l => l.unplanned);
    return [over && `${over} artıq`, under && `${under} əskik`, odd && `${odd} plandan kənar`].filter(Boolean).join(', ') || 'Fərq yoxdur';
};
/** What the warehouse learns about its own receipt: the office's verdict, not the comparison. */
const verdict = r => {
    const list = APPROVALS.filter(a => a.receipt === r.no), back = list.filter(a => a.status === 'returned');
    if (list.some(a => a.status === 'pending')) return tag('Ofis yoxlayır', 'yellow');
    return back.length ? tag('Geri qaytarın: ' + back.map(a => `${esc(mat(a.m).name)}, ${qty(a.m, extra(a))}`).join('; '), 'red') : tag('Qeydə alınıb', 'green');
};
const receiptHistory = () => card(blind() ? 'Son qəbullarım' : 'Son qəbullar', table(['Qəbul', 'Tarix', 'Plan', 'Qaimə', 'Çatdırılma', blind() ? 'Vəziyyət' : 'Fərq'], RECEIPTS.map(r =>
    `<tr><td>${link('receipt-open', r.no, r.no)}</td><td>${day(r.date)}</td><td>${sees('plans') ? `<a href="#/plans/${r.plan}">${r.plan}</a>` : r.plan}</td><td>${esc(r.invoice)}</td><td>${r.last ? 'Son' : 'Qismən'}</td><td>${blind() ? verdict(r) : diffNote(r)}</td></tr>`)));
function receiptDrawer(no) {
    const r = find(RECEIPTS, no);
    drawer(r.no, `<dl class="facts">${fact('Plan', r.plan)}${fact('Təchizatçı', esc(find(PLANS, r.plan).supplier))}${fact('Qaimə', esc(r.invoice))}${fact('Tarix', day(r.date))}${fact('Çatdırılma', r.last ? 'Son çatdırılma' : 'Qismən, qalanı gözlənilir')}</dl>`
    + (blind() ? `<div>${verdict(r)}</div>` + table(['Material', '#Faktiki'], r.lines.map(l => `<tr><td>${esc(mat(l.m).name)}${l.unplanned ? ' ' + tag('Siyahıda yoxdur', 'purple') : ''}</td><td class="num">${qty(l.m, l.actual)}</td></tr>`))
        : table(['Material', '#Gözlənilən', '#Faktiki', '#Fərq'], r.lines.map(l => {
            const d = tidy(l.actual - l.wait);
            return `<tr><td>${esc(mat(l.m).name)}</td><td class="num">${qty(l.m, l.wait)}</td><td class="num">${qty(l.m, l.actual)}</td><td class="num ${d > 0 ? 'text-yellow' : d < 0 ? 'text-red' : 'muted'}">${d > 0 ? '+' : ''}${num(d)}</td></tr>`;
        }))));
}
function receipt(no) {
    const open = openPlans(), write = can('receive');
    if (no && open.some(p => p.no === no) && no !== state.receiptPlan) { state.receiptPlan = no; state.unplanned = []; }
    if (!open.some(p => p.no === state.receiptPlan)) { state.receiptPlan = open[0]?.no; state.unplanned = []; }
    const p = find(PLANS, state.receiptPlan);
    const head = pageHead('Mərkəzi anbar: mal qəbulu', write ? 'Saydığınız faktiki miqdarı yazın. Planla müqayisəni ofis aparır.' : 'Qəbulun gedişi. Faktiki miqdarı mərkəzi anbar daxil edir.');
    if (!p) return head + '<section class="card"><div class="empty">Qəbul gözləyən plan yoxdur.</div></section>' + receiptHistory();
    const choose = `<label>Satınalma planı <select data-change="receipt-plan">${options(open.map(x => [x.no, `${x.no} · ${x.supplier}`]), p.no)}</select></label>`;
    const status = p.status === 'partial' ? tag('Qismən qəbul', 'yellow') : tag('Gözlənilir', 'blue');
    if (!write) return head + `<section class="card card-pad"><div class="form-grid">${choose}</div><dl class="facts">${fact('Təchizatçı', esc(p.supplier))}${fact('Gözlənilən tarix', day(p.due))}${fact('Status', status)}</dl></section>`
        + card('Plan üzrə mallar', table(['Material', '#Plan', '#Qəbul edilib', '#Qalıq', 'Gediş'], p.lines.map(l =>
            `<tr><td>${esc(mat(l.m).name)}<small class="muted">${l.m}</small></td><td class="num">${qty(l.m, l.qty)}</td><td class="num">${num(l.got)}</td><td class="num">${num(Math.max(0, l.qty - l.got))}</td><td>${meter(Math.min(1, l.got / l.qty))}</td></tr>`)))
        + receiptHistory();
    return head + `<form class="stack" data-act="receive">
        <section class="card card-pad"><div class="card-title-row"><h2>Sənəd</h2>${status}</div><div class="form-grid">${choose}
            <label>Qaimə nömrəsi <input name="invoice" placeholder="məs. Q-4512" required></label>
            <label>Qəbul tarixi <input type="date" value="${TODAY}" max="${TODAY}" required></label>
            <label>Çatdırılma <select name="delivery">${options([['last', 'Son: hamısı gəldi'], ['part', 'Qismən: qalanı gələcək']])}</select></label></div></section>`
    + card('Gələn mallar', table(['Material', '#İndi gələn', 'Vahid'], p.lines.map(l =>
        `<tr data-line="${l.m}"><td>${esc(mat(l.m).name)}<small class="muted">${l.m}</small></td><td class="num"><input class="qty" type="number" min="0" step="any" placeholder="0" aria-label="${esc(mat(l.m).name)} faktiki miqdar"></td><td>${esc(mat(l.m).unit)}</td></tr>`))
        + '<div class="table-foot"><span>Gəlməyən malın xanasını boş saxlayın.</span></div>')
    + card('Siyahıda olmayan mallar', table(['Material', '#Miqdar', 'Vəziyyət', ''], state.unplanned.map((u, i) =>
        `<tr><td>${esc(mat(u.m).name)}<small class="muted">${u.m}</small></td><td class="num">${qty(u.m, u.qty)}</td><td>${tag('Ofis təsdiqinə gedir', 'purple')}</td><td class="actions"><button class="btn btn-small btn-ghost" type="button" data-act="drop-unplanned" data-id="${i}">Sil</button></td></tr>`), 'Siyahıda olmayan mal yoxdur.'), '<button class="btn btn-small" type="button" data-act="add-unplanned">Mal əlavə et</button>')
    + `<label>Qeyd <textarea name="note" rows="2" placeholder="Qablaşdırma, zədə və s."></textarea></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">Qəbulu təsdiqlə</button></div></form>` + receiptHistory();
}
function confirmReceipt(form) {
    const counted = [...document.querySelectorAll('tr[data-line]')].map(tr => ({m: tr.dataset.line, actual: +tr.querySelector('input').value || 0}));
    const all = [...counted.filter(l => l.actual), ...state.unplanned.map(u => ({m: u.m, actual: u.qty}))];
    if (!all.length) return flash('Ən azı bir mal üçün faktiki miqdar daxil edin.', true);
    state.receiving = {invoice: form.invoice.value.trim(), note: form.note.value.trim(), last: form.delivery.value === 'last', counted};
    modal('Qəbulu təsdiqlə', `<form class="stack" data-act="receive-confirm"><dl class="facts">${fact('Plan', state.receiptPlan)}${fact('Qaimə', esc(state.receiving.invoice))}${fact('Çatdırılma', state.receiving.last ? 'Son' : 'Qismən')}</dl>
        ${table(['Material', '#Saydığım'], all.map(l => `<tr><td>${esc(mat(l.m).name)}</td><td class="num">${qty(l.m, l.actual)}</td></tr>`))}
        <p class="note">Təsdiqdən sonra miqdarı dəyişmək olmur.</p>${formActions('Qəbul et')}</form>`);
}
function postReceipt() {
    const p = find(PLANS, state.receiptPlan), no = next(RECEIPTS, 'QB'), data = state.receiving;
    const ask = (type, m, planned, actual, held) => APPROVALS.unshift({id: APPROVALS.length + 1, type, receipt: no, plan: p.no, m, planned, actual, held, date: TODAY, by: role().user, note: data.note, status: 'pending'});
    const lines = data.counted.map(({m, actual}) => {
        const line = p.lines.find(l => l.m === m), wait = tidy(Math.max(0, line.qty - line.got));
        // An over-delivered line stays out of stock as a whole until the office decides:
        // stocking only the planned part would tell the warehouse the ordered quantity.
        if (actual > wait) ask('excess', m, wait, actual, wait); else mat(m).physical += actual;
        line.got = tidy(line.got + Math.min(actual, wait));
        return {m, wait, actual};
    });
    state.unplanned.forEach(u => { ask('unplanned', u.m, 0, u.qty, 0); lines.push({m: u.m, wait: 0, actual: u.qty, unplanned: true}); });
    RECEIPTS.unshift({no, date: TODAY, plan: p.no, invoice: data.invoice, last: data.last, lines: lines.filter(l => l.actual || (l.wait && data.last))});
    p.status = p.lines.every(l => l.got >= l.qty) ? 'received' : 'partial';
    state.unplanned = [];
    go('#/receipt', `${no} qeyd edildi.`);
}

// ---------- 7. Ofis təsdiqi ----------
function approval() {
    const wait = pendingApprovals();
    const list = APPROVALS.filter(a => (a.status === 'pending') === (state.tab === 'pending'));
    return pageHead('Ofis təsdiqi', 'Artıq və plandan kənar mallar, satınalma planları və transfer fərqləri üzrə qərarlar.')
    + tiles([[wait.length, 'Qərar gözləyən mal', 'yellow', '#/approval', 'type='], [wait.filter(a => a.type === 'excess').length, 'Artıq miqdar', 'yellow', '#/approval', 'type=excess'], [wait.filter(a => a.type === 'unplanned').length, 'Plandan kənar', 'purple', '#/approval', 'type=unplanned'], [money(sum(wait, a => extra(a) * mat(a.m).price)), 'Gözləyən məbləğ', 'blue', '#/approval']])
    + `<div class="filters"><a role="button" tabindex="0" data-act="tab" data-id="pending" class="${state.tab === 'pending' ? 'active' : ''}">Qərar gözləyən</a><a role="button" tabindex="0" data-act="tab" data-id="done" class="${state.tab === 'done' ? 'active' : ''}">Qərar verilmiş</a></div>
    <section class="card">${toolbar('Qəbul, material, təchizatçı', [['type', 'Səbəb', statusOptions('type')]], 'Qəbul')}`
    + table(['Qəbul', 'Material', 'Səbəb', '#Plan', '#Faktiki', '#Fərq', '#Məbləğ', ''], list.map(a => row(`${a.receipt} ${mat(a.m).name} ${a.m} ${find(PLANS, a.plan).supplier}`, a.date, {type: a.type},
        `<td>${link('decide', a.id, a.receipt)}<small class="muted">${day(a.date)}</small></td><td>${esc(mat(a.m).name)}<small class="muted">${esc(find(PLANS, a.plan).supplier)}</small></td><td>${badge('type', a.type)}</td><td class="num">${num(a.planned)}</td><td class="num">${num(a.actual)}</td><td class="num text-yellow">+${qty(a.m, extra(a))}</td><td class="num">${money(extra(a) * mat(a.m).price)}</td>
         <td class="actions">${a.status === 'pending' ? `<button class="btn btn-small" type="button" data-act="decide" data-id="${a.id}">Qərar ver</button>` : badge('approval', a.status)}</td>`)), 'Bu bölmədə mal yoxdur.')
    + foot() + '</section>' + (state.tab === 'pending' ?
        card('Təsdiq gözləyən satış sifarişləri', table(['Sifariş', 'Müştəri', 'Məhsul', '#Miqdar', 'Təhvil', ''], SALES.filter(o => o.status === 'pending').map(o =>
            `<tr><td>${link('order', o.no, o.no)}</td><td>${esc(o.customer)}</td><td>${esc(PRODUCTS[o.product].name)}</td><td class="num">${o.qty} ədəd</td><td>${day(o.due)}</td><td class="actions"><button class="btn btn-small" type="button" data-act="order" data-id="${o.no}">Qərar ver</button></td></tr>`), 'Gözləyən sifariş yoxdur.'))
        + card('Əskik gələn planlar', table(['Plan', 'Təchizatçı', 'Əskik', ''], lackingPlans().map(p =>
            `<tr><td><a href="#/plans/${p.no}">${p.no}</a></td><td>${esc(p.supplier)}</td><td class="text-red">${p.lines.filter(l => l.qty > l.got).map(l => `${esc(mat(l.m).name)}, ${qty(l.m, l.qty - l.got)}`).join('<br>')}</td><td class="actions"><a class="btn btn-small" href="#/plans/${p.no}">Qərar ver</a></td></tr>`), 'Əskik plan yoxdur.'))
        + card('Təsdiq gözləyən satınalma planları', table(['Plan', 'Təchizatçı', 'Gözlənilir', '#Məbləğ', ''], PLANS.filter(p => p.status === 'pending').map(p =>
            `<tr><td><a href="#/plans/${p.no}">${p.no}</a></td><td>${esc(p.supplier)}</td><td>${day(p.due)}</td><td class="num">${money(planTotal(p))}</td><td class="actions"><a class="btn btn-small" href="#/plans/${p.no}">Qərar ver</a></td></tr>`), 'Gözləyən plan yoxdur.'))
        + card('Transfer fərqləri', table(['Transfer', 'Sex', 'Əskik', 'Səbəb', ''], TRANSFERS.filter(t => t.status === 'diff').map(t =>
            `<tr><td>${link('transfer', t.no, t.no)}</td><td>${esc(t.to)}</td><td class="text-red">${short(t).map(l => `${esc(mat(l.m).name)}, ${qty(l.m, l.qty)}`).join('<br>')}</td><td>${esc(t.reason)}</td><td class="actions"><button class="btn btn-small" type="button" data-act="transfer" data-id="${t.no}">Qərar ver</button></td></tr>`), 'Transfer fərqi yoxdur.')) : '');
}
function decideDrawer(id) {
    const a = APPROVALS.find(x => x.id === +id), p = find(PLANS, a.plan), wait = a.status === 'pending';
    drawer(mat(a.m).name, `<div>${badge('type', a.type)} ${badge('approval', a.status)}</div>
        <dl class="facts">${fact('Qəbul sənədi', a.receipt)}${fact('Satınalma planı', `<a href="#/plans/${p.no}">${p.no}</a>`)}${fact('Təchizatçı', esc(p.supplier))}${fact('Qəbul edən', esc(a.by))}${fact('Planlaşdırılan', qty(a.m, a.planned))}${fact('Faktiki gələn', qty(a.m, a.actual))}${fact('Təsdiq ediləcək', qty(a.m, extra(a)))}${fact('Məbləğ', money(extra(a) * mat(a.m).price))}${fact('Anbarda mövcud', qty(a.m, available(a.m)))}${fact('Son hesablamada çatışmır', qty(a.m, state.result.lines.find(l => l.m === a.m)?.short || 0))}</dl>
        ${a.note ? `<p class="note">Anbar qeydi: ${esc(a.note)}</p>` : ''}${a.comment ? `<p class="note">Ofis qeydi: ${esc(a.comment)}</p>` : ''}
        ${wait ? `<form class="stack" data-act="decision" data-id="${a.id}"><label>Ofis qeydi <textarea name="comment" rows="3" placeholder="Geri qaytarma üçün səbəb mütləqdir"></textarea></label>
        <div class="form-actions"><button class="btn btn-danger" type="submit" formnovalidate value="returned">Geri qaytar</button><button class="btn btn-primary" type="submit" formnovalidate value="accepted">Anbara qəbul et</button></div></form>` : ''}`);
}

// ---------- 8. İstehsal planları ----------
function production() {
    return pageHead('İstehsal planları reyestri', 'Sexlər üzrə istehsal planları və onların material hazırlığı.', can('produce') ? '<button class="btn btn-primary" type="button" data-act="new-production">Yeni plan</button>' : '')
    + `<section class="card">${toolbar('Plan, sifariş, məhsul', [['status', 'Status', statusOptions('production')], ['workshop', 'Sex', options(WORKSHOPS)]], 'Başlama')}`
    + table(['Plan', 'Məhsul', 'Sex', 'Müddət', 'Material', 'Status', ''], PRODUCTION.map(p => {
        const o = find(SALES, p.order);
        return row(`${p.no} ${p.order} ${PRODUCTS[o.product].name} ${o.customer}`, p.start, {status: stage(p), workshop: p.workshop},
            `<td>${link('production', p.no, p.no)}<small class="muted">${p.order}</small></td><td>${esc(PRODUCTS[o.product].name)}<small class="muted">${o.qty} ədəd · ${esc(o.customer)}</small></td><td>${esc(p.workshop)}</td><td>${day(p.start)}<small class="muted">${day(p.end)}</small></td><td>${meter(coverage(p))}</td><td>${badge('production', stage(p))}</td><td class="actions">${p.stage ? '' : `<a class="btn btn-small" href="#/reservation/${p.no}">Material</a>`}</td>`);
    })) + foot() + '</section>';
}
function productionDrawer(no) {
    const p = find(PRODUCTION, no), o = find(SALES, p.order);
    drawer(p.no, `<div>${badge('production', stage(p))}</div><dl class="facts">${fact('Sifariş', o.no)}${fact('Müştəri', esc(o.customer))}${fact('Məhsul', esc(PRODUCTS[o.product].name))}${fact('Miqdar', o.qty + ' ədəd')}${fact('Sex', esc(p.workshop))}${fact('Başlama', day(p.start))}${fact('Bitmə', day(p.end))}</dl>
        <h2>Material ehtiyacı</h2>${table(['Material', '#Tələb', '#Rezerv', '#Sexdə / yolda', '#Qalıq'], requirements(p).map(r => `<tr><td>${esc(mat(r.m).name)}</td><td class="num">${qty(r.m, r.need)}</td><td class="num">${num(r.held)}</td><td class="num">${num(r.moved)}</td><td class="num ${r.left ? 'text-red' : 'muted'}">${num(r.left)}</td></tr>`))}
        ${p.stage ? '' : `<div class="form-actions"><a class="btn btn-primary" href="#/reservation/${p.no}">Material rezervinə bax</a></div>`}`);
}
function newProductionModal() {
    const free = SALES.filter(o => countable(o) && !PRODUCTION.some(p => p.order === o.no));
    if (!free.length) return flash('Plansız sifariş qalmayıb.', true);
    modal('Yeni istehsal planı', `<form class="stack" data-act="create-production"><label>Satış sifarişi <select name="order">${options(free.map(o => [o.no, `${o.no} · ${PRODUCTS[o.product].name} × ${o.qty}`]))}</select></label>
        <div class="form-grid"><label>Sex <select name="workshop">${options(WORKSHOPS)}</select></label><label>Başlama <input name="start" type="date" value="2026-12-21" required></label><label>Bitmə <input name="end" type="date" value="2027-01-06" required></label></div>${formActions('Planı yarat')}</form>`);
}

// ---------- 9. Material rezervi ----------
function reservation(no) {
    const open = PRODUCTION.filter(p => !p.stage);
    if (no && open.some(p => p.no === no)) state.production = no;
    const p = find(PRODUCTION, state.production), o = find(SALES, p.order), reqs = requirements(p), edit = can('reserve');
    return pageHead('İstehsal üçün material rezervi', 'Fiziki qalıq, başqa planlara ayrılan və sərbəst miqdar görünür. Rezerv yalnız sərbəst qalıqdan edilir.',
        can('send') && unsent(p).length ? `<button class="btn" type="button" data-act="new-transfer" data-id="${p.no}">Transfer yarat</button>` : '')
    + `<section class="card card-pad"><label class="choose">İstehsal planı <select data-change="production">${options(open.map(x => [x.no, `${x.no} · ${PRODUCTS[find(SALES, x.order).product].name}`]), p.no)}</select></label>
        <dl class="facts">${fact('Sifariş', `${o.no}, ${esc(o.customer)}`)}${fact('Məhsul', `${esc(PRODUCTS[o.product].name)} × ${o.qty}`)}${fact('Sex', esc(p.workshop))}${fact('Başlama', day(p.start))}${fact('Hazırlıq', Math.round(coverage(p) * 100) + '%')}${fact('Status', badge('production', stage(p)))}</dl></section>
    <form data-act="reserve" data-id="${p.no}"><section class="card"><div class="card-head"><h2>Materiallar</h2>${edit ? '<button class="btn btn-small" type="button" data-act="fill-reserve">Mövcud olanı doldur</button>' : ''}</div>`
    + table(['Material', '#Tələb', '#Fiziki', '#Rezerv', '#Mövcud', 'Qalığın bölgüsü', '#Plana ayrılıb', ...(edit ? ['#Rezerv et'] : []), '#Çatışmır'], reqs.map(r => {
        const m = mat(r.m), free = Math.max(0, available(r.m)), max = tidy(Math.min(free, r.left)), share = m.physical ? reserved(r.m) / m.physical * 100 : 0;
        return `<tr><td>${esc(m.name)}<small class="muted">${r.m} · ${esc(m.unit)}</small></td><td class="num">${num(r.need)}</td><td class="num">${num(m.physical)}</td><td class="num">${num(reserved(r.m))}</td><td class="num">${num(free)}</td>
            <td title="Rezerv ${num(reserved(r.m))}, mövcud ${num(free)}"><span class="bar">${m.physical ? `<i class="res" style="width:${share}%"></i><i style="width:${100 - share}%"></i>` : ''}</span></td>
            <td class="num">${num(r.held + r.moved)}</td>${edit ? `<td class="num"><input class="qty" type="number" min="0" max="${max}" step="any" value="0" data-reserve="${r.m}" data-left="${r.left}" ${max ? '' : 'disabled'} aria-label="${esc(m.name)} rezerv miqdarı"></td>` : ''}<td class="num ${r.left ? 'text-red' : 'muted'}" data-short>${num(r.left)}</td></tr>`;
    }))
    + `<div class="table-foot"><span class="legend"><span><i class="res"></i>Rezerv</span><span><i></i>Mövcud</span><span><i class="rest"></i>Qalıq yoxdur</span></span><span>Rezerv bütün planlar üzrə cəmdir.</span></div></section>
    ${edit ? `<div class="form-actions" style="margin-top:24px">${sees('results') ? '<a class="btn" href="#/results">Çatışmazlığa bax</a>' : ''}<button class="btn btn-primary" type="submit">Rezerv et</button></div>` : ''}</form>`;
}
function updateReserve() {
    document.querySelectorAll('[data-reserve]').forEach(input => {
        const left = tidy(Math.max(0, +input.dataset.left - (+input.value || 0)));
        const cell = input.closest('tr').querySelector('[data-short]');
        cell.textContent = num(left);
        cell.className = 'num ' + (left ? 'text-red' : 'muted');
    });
}

// ---------- 10. Transferlər ----------
const transferTodo = t => can('send') && t.status === 'draft' ? 'Göndər' : can('take') && (t.status === 'transit' || t.status === 'part') ? 'Qəbul et' : can('approve') && t.status === 'diff' ? 'Qərar ver' : 'Bax';
const partSent = t => t.lines.some(l => l.sent != null && l.sent < l.qty);
function transfers() {
    return pageHead('Anbar transferləri', 'Rezerv edilmiş materialın mərkəzi anbardan sex anbarlarına göndərilməsi və qəbulu.', can('send') ? '<button class="btn btn-primary" type="button" data-act="new-transfer">Yeni transfer</button>' : '')
    + `<section class="card">${toolbar('Nömrə, plan, material', [['status', 'Status', statusOptions('transfer')], ['dest', 'Hara', options(WORKSHOPS)]])}`
    + table(['Transfer', 'Hara', 'Material', '#Tələb', '#Göndərilən', '#Qəbul edilən', 'Status', ''], TRANSFERS.map(t => row(`${t.no} ${t.plan} ${t.lines.map(l => mat(l.m).name).join(' ')}`, t.date, {status: t.status, dest: t.to},
        `<td>${link('transfer', t.no, t.no)}<small class="muted">${day(t.date)}</small></td><td>${esc(t.to)}<small class="muted">${t.plan}</small></td><td>${t.lines.map(l => esc(mat(l.m).name)).join('<br>')}</td><td class="num">${t.lines.map(l => qty(l.m, l.qty)).join('<br>')}</td>
         <td class="num">${t.lines.map(l => l.sent == null ? '—' : `<span class="${l.sent < l.qty ? 'text-yellow' : ''}">${qty(l.m, l.sent)}</span>`).join('<br>')}</td><td class="num">${t.lines.map(l => l.got == null ? '—' : `<span class="${l.got < l.sent ? 'text-red' : ''}">${qty(l.m, l.got)}</span>`).join('<br>')}</td>
         <td>${badge('transfer', t.status)}${partSent(t) ? `<br>${tag('Qismən göndərilib', 'yellow')}` : ''}</td>
         <td class="actions"><button class="btn btn-small" type="button" data-act="transfer" data-id="${t.no}">${transferTodo(t)}</button></td>`)))
    + foot() + '</section>';
}
function transferDrawer(no) {
    const t = find(TRANSFERS, no), todo = transferTodo(t), send = todo === 'Göndər', take = todo === 'Qəbul et';
    const at = {draft: 0, transit: 1, part: 1, diff: 2}[t.status] ?? 3;
    const input = (name, l, max) => `<input class="qty" type="number" name="${name}" min="0" max="${max}" step="any" value="${max}" required aria-label="${esc(mat(l.m).name)}">`;
    const form = {
        'Göndər': '<p class="note">Anbarda hamısı yoxdursa, miqdarı azaldın. Qalanı rezervdə qalır və sonra göndərilə bilər.</p><div class="form-actions"><button class="btn btn-primary" type="submit">Sexə göndər</button></div>',
        'Qəbul et': `<label>Göndəriləndən az gəlibsə <select name="rest">${options([['wait', 'Qalanı yoldadır, gözləyirəm'], ['diff', 'Daha gəlməyəcək, ofisə bildir']])}</select></label><label>Fərqin səbəbi <textarea name="reason" rows="2" placeholder="Ofisə bildirəndə mütləqdir"></textarea></label><div class="form-actions"><button class="btn btn-primary" type="submit">Qəbulu təsdiqlə</button></div>`,
        'Qərar ver': '<label>Ofis qeydi <textarea name="comment" rows="2" required></textarea></label><div class="form-actions"><button class="btn btn-danger" type="submit" value="loss">İtki kimi qeyd et</button><button class="btn btn-primary" type="submit" value="return">Mərkəzi anbara qaytar</button></div>'
    }[todo] || '';
    const rest = can('send') && t.status !== 'draft' && partSent(t) && unsent(find(PRODUCTION, t.plan)).length;
    drawer(t.no, `<ol class="stepper">${['Hazırlanır', 'Yolda', 'Qəbul edilib'].map((s, i) => `<li class="step-${i < at ? 'done' : i === at ? 'current' : 'todo'}"><span class="step-dot"></span><span>${s}</span></li>`).join('')}</ol>
        <dl class="facts">${fact('Haradan', CENTRAL)}${fact('Hara', esc(t.to))}${fact('İstehsal planı', t.plan)}${fact('Tarix', day(t.date))}${fact('Status', badge('transfer', t.status))}</dl>
        <form class="stack" data-act="${send ? 'transfer-send' : take ? 'transfer-receive' : 'transfer-decide'}" data-id="${t.no}">
        ${table(['Material', '#Tələb', '#Göndərilən', '#Qəbul edilən', ...(take ? ['#İndi gələn'] : [])], t.lines.map(l => `<tr><td>${esc(mat(l.m).name)}</td><td class="num">${qty(l.m, l.qty)}</td><td class="num">${send ? input('sent', l, l.qty) : l.sent == null ? '—' : qty(l.m, l.sent)}</td><td class="num">${l.got == null ? '—' : qty(l.m, l.got)}</td>${take ? `<td class="num">${input('got', l, tidy(l.sent - (l.got || 0)))}</td>` : ''}</tr>`))}
        ${t.reason ? `<p class="note">Sexin qeydi: ${esc(t.reason)}</p>` : ''}${t.decision ? `<p class="note">Ofis qərarı: ${esc(t.decision)}</p>` : ''}${form}</form>
        ${rest ? `<div class="form-actions"><button class="btn btn-primary" type="button" data-act="new-transfer" data-id="${t.plan}">Qalanı göndər</button></div>` : ''}`);
}
function newTransferModal(no) {
    const open = PRODUCTION.filter(p => !p.stage && unsent(p).length);
    if (!open.length) return flash('Göndərilməyə hazır rezerv yoxdur. Əvvəlcə material rezerv edin.', true);
    const p = open.find(x => x.no === no) || open[0];
    modal('Yeni transfer', `<form class="stack" data-act="create-transfer" data-id="${p.no}"><label>İstehsal planı <select data-change="transfer-plan">${options(open.map(x => [x.no, `${x.no} · ${x.workshop}`]), p.no)}</select></label>
        <dl class="facts">${fact('Haradan', CENTRAL)}${fact('Hara', esc(p.workshop))}</dl>
        ${table(['Material', '#Rezervdə', '#Göndər'], unsent(p).map(l => `<tr><td>${esc(mat(l.m).name)}</td><td class="num">${qty(l.m, l.qty)}</td><td class="num"><input class="qty" type="number" data-send="${l.m}" min="0" max="${l.qty}" step="any" value="${l.qty}" required aria-label="${esc(mat(l.m).name)} göndər"></td></tr>`))}${formActions('Transfer yarat')}</form>`);
}

// ---------- Routes ----------
const ROUTES = {
    '': [dashboard, 'MRP paneli'], orders: [orders, 'Satış sifarişləri'], calc: [calc, 'MRP hesablaması'], results: [results, 'Hesablama nəticələri'],
    plans: [plans, 'Satınalma planları'], receipt: [receipt, 'Mal qəbulu'], approval: [approval, 'Ofis təsdiqi'],
    production: [production, 'İstehsal planları'], reservation: [reservation, 'Material rezervi'], transfers: [transfers, 'Anbar transferləri']
};
function render() {
    const [, name = '', id] = (location.hash || '#/').split('/').map(decodeURIComponent);
    const key = ROUTES[name] ? name : '';
    state.result.lines = calcLines(state.result.orders);
    const open = status => TRANSFERS.filter(t => status.includes(t.status)).length;
    const counts = {
        plans: PLANS.filter(p => p.status === (can('approve') ? 'pending' : 'draft')).length,
        receipt: can('receive') ? openPlans().length : 0,
        approval: decisions(),
        transfers: can('send') ? open(['draft']) : can('take') ? open(['transit', 'part']) : open(['diff'])
    };
    el('nav-mrp').innerHTML = Object.entries(ROUTES).filter(([k]) => sees(k)).map(([k, [, label]]) => `<a href="#/${k}" class="${k === key ? 'active' : ''}"${k === key ? ' aria-current="page"' : ''}><span>${label}</span>${counts[k] ? `<span class="nav-count">${counts[k]}</span>` : ''}</a>`).join('');
    el('role').value = state.role;
    el('user-avatar').textContent = role().user.split(' ').map(w => w[0]).join('');
    el('user-name').textContent = role().user;
    el('user-role').textContent = role().label;
    el('page').innerHTML = !sees(key) ? pageHead(ROUTES[key][1], `Bu səhifə "${role().label}" rolu üçün açıq deyil.`, '<a class="btn" href="#/">MRP panelinə qayıt</a>')
        : key === 'plans' && id ? planDetail(id) : ROUTES[key][0](id);
    document.title = `${ROUTES[key][1]} · Alzoni ERP`;
    flash(pending);
    pending = '';
    sortTable();
    restoreFilter();
    updateReserve();
}
const showActive = () => document.querySelector('#nav-mrp .active')?.scrollIntoView({block: 'nearest', inline: 'nearest'});
addEventListener('hashchange', () => { closeAll(); scrollTo(0, 0); render(); showActive(); });

// ---------- Interactions ----------
const CLICK = {
    close: closeAll,
    order: b => orderDrawer(b.dataset.id),
    source: b => sourceDrawer(b.dataset.id),
    decide: b => decideDrawer(b.dataset.id),
    production: b => productionDrawer(b.dataset.id),
    transfer: b => transferDrawer(b.dataset.id),
    select: b => { state.selected[b.checked ? 'add' : 'delete'](b.dataset.id); el('select-bar').innerHTML = selectBar(); },
    'select-all': b => {
        document.querySelectorAll('tr[data-row]:not([hidden]) [data-act="select"]:not(:disabled)').forEach(c => { c.checked = b.checked; state.selected[b.checked ? 'add' : 'delete'](c.dataset.id); });
        el('select-bar').innerHTML = selectBar();
    },
    unselect: b => { state.selected.delete(b.dataset.id); render(); },
    'to-calc': () => go('#/calc'),
    sort: b => {
        const col = +b.dataset.id, now = state.sort[pageKey()];
        state.sort[pageKey()] = {col, dir: now?.col === col ? -now.dir : 1};
        sortTable();
        document.querySelectorAll('[data-act="sort"]').forEach(x => x.dataset.id === b.dataset.id && x.focus());
    },
    short: b => { state.onlyShort = !!b.dataset.id; render(); },
    tab: b => { state.tab = b.dataset.id; render(); },
    'new-plan': newPlanModal,
    'plan-send': b => { find(PLANS, b.dataset.id).status = 'pending'; go(location.hash, `${b.dataset.id} təsdiqə göndərildi.`); },
    'plan-approve': b => { find(PLANS, b.dataset.id).status = 'approved'; go(location.hash, `${b.dataset.id} təsdiqləndi.`); },
    'sale-send': b => { Object.assign(find(SALES, b.dataset.id), {status: 'pending', reason: ''}); go(location.hash, `${b.dataset.id} təsdiqə göndərildi.`); },
    'sale-approve': b => { find(SALES, b.dataset.id).status = 'new'; go(location.hash, `${b.dataset.id} təsdiqləndi. MRP hesablamasına daxil edə bilərsiniz.`); },
    'sale-reject': b => modal('Sifarişdən imtina', `<form class="stack" data-act="sale-reject-confirm" data-id="${b.dataset.id}"><label>İmtina səbəbi <textarea name="reason" rows="3" required></textarea></label>${formActions('İmtina et', true)}</form>`),
    'plan-close': b => modal('Planı əskik bağla', `<form class="stack" data-act="plan-close-confirm" data-id="${b.dataset.id}"><p class="note">Qalan miqdar bir daha gözlənilməyəcək və növbəti MRP hesablamasında yenidən çatışmaya bilər.</p><label>Səbəb <textarea name="reason" rows="3" required></textarea></label>${formActions('Planı bağla', true)}</form>`),
    'receipt-open': b => receiptDrawer(b.dataset.id),
    'plan-reject': b => modal('Plandan imtina', `<form class="stack" data-act="plan-reject-confirm" data-id="${b.dataset.id}"><label>İmtina səbəbi <textarea name="reason" rows="3" required></textarea></label>${formActions('İmtina et', true)}</form>`),
    'add-unplanned': () => modal('Plandan kənar mal', `<form class="stack" data-act="unplanned"><div class="form-grid"><label>Material <select name="m">${options(Object.entries(MATERIALS).filter(([k]) => !find(PLANS, state.receiptPlan).lines.some(l => l.m === k)).map(([k, m]) => [k, `${m.name} (${m.unit})`]), 'XM-009')}</select></label><label>Miqdar <input name="qty" type="number" min="0.1" step="any" required></label></div>${formActions('Əlavə et')}</form>`),
    'drop-unplanned': b => { state.unplanned.splice(+b.dataset.id, 1); rerenderReceipt(); },
    'fill-reserve': () => { document.querySelectorAll('[data-reserve]:not(:disabled)').forEach(i => i.value = i.max); updateReserve(); },
    'new-transfer': b => newTransferModal(b.dataset.id),
    'new-production': newProductionModal
};
const SUBMIT = {
    run,
    receive: confirmReceipt,
    'receive-confirm': postReceipt,
    'create-plan': f => {
        const no = next(PLANS, 'SP');
        const amounts = [...f.querySelectorAll('[name="qty"]')];
        const lines = f.dataset.codes.split(',').map((m, i) => ({m, qty: +amounts[i].value, got: 0}));
        PLANS.unshift({no, date: TODAY, supplier: f.supplier.value, due: f.due.value, run: state.result.no, status: 'draft', lines});
        go(`#/plans/${no}`, `${no} qaralama kimi yaradıldı.`);
    },
    'sale-reject-confirm': f => { Object.assign(find(SALES, f.dataset.id), {status: 'rejected', reason: f.reason.value.trim()}); go(location.hash, `${f.dataset.id} üzrə imtina qeyd edildi.`); },
    'plan-close-confirm': f => { Object.assign(find(PLANS, f.dataset.id), {status: 'closed', reason: f.reason.value.trim()}); go(location.hash, `${f.dataset.id} əskik bağlandı.`); },
    'plan-reject-confirm': f => { Object.assign(find(PLANS, f.dataset.id), {status: 'rejected', reason: f.reason.value.trim()}); go(location.hash, `${f.dataset.id} üzrə imtina qeyd edildi.`); },
    unplanned: f => { state.unplanned.push({m: f.m.value, qty: +f.qty.value}); closeAll(); rerenderReceipt(); },
    decision: (f, button) => {
        const a = APPROVALS.find(x => x.id === +f.dataset.id), comment = f.comment.value.trim();
        f.comment.setCustomValidity(button.value === 'returned' && !comment ? 'Geri qaytarma səbəbini yazın.' : '');
        if (!f.reportValidity()) return;
        Object.assign(a, {status: button.value, comment});
        mat(a.m).physical += (a.held || 0) + (button.value === 'accepted' ? extra(a) : 0);
        go(location.hash, `${mat(a.m).name}: ${button.value === 'accepted' ? 'anbara qəbul edildi' : 'təchizatçıya qaytarılır'}.`);
    },
    'create-production': f => {
        f.end.setCustomValidity(f.end.value < f.start.value ? 'Bitmə tarixi başlamadan əvvəl ola bilməz.' : '');
        if (!f.reportValidity()) return;
        const no = next(PRODUCTION, 'IP');
        PRODUCTION.unshift({no, order: f.order.value, workshop: f.workshop.value, start: f.start.value, end: f.end.value, res: {}, moved: {}});
        find(SALES, f.order.value).status = 'planned';
        state.selected.delete(f.order.value);
        go(`#/reservation/${no}`, `${no} yaradıldı. İndi material rezerv edin.`);
    },
    reserve: f => {
        const p = find(PRODUCTION, f.dataset.id), picked = [...f.querySelectorAll('[data-reserve]')].filter(i => +i.value > 0);
        if (!picked.length) return flash('Rezerv miqdarını daxil edin.', true);
        picked.forEach(i => p.res[i.dataset.reserve] = (p.res[i.dataset.reserve] || 0) + +i.value);
        go(location.hash, `${p.no} üçün ${picked.length} material rezerv edildi.`);
    },
    'create-transfer': f => {
        const p = find(PRODUCTION, f.dataset.id), lines = [...f.querySelectorAll('[data-send]')].filter(i => +i.value > 0).map(i => ({m: i.dataset.send, qty: +i.value, sent: null, got: null}));
        if (!lines.length) return;
        const no = next(TRANSFERS, 'TR');
        TRANSFERS.unshift({no, date: TODAY, to: p.workshop, plan: p.no, status: 'draft', lines});
        go('#/transfers', `${no} yaradıldı.`);
    },
    'transfer-send': f => {
        const t = find(TRANSFERS, f.dataset.id), p = find(PRODUCTION, t.plan), inputs = [...f.querySelectorAll('[name="sent"]')];
        inputs[0].setCustomValidity(sum(inputs, i => +i.value) ? '' : 'Ən azı bir materialın miqdarını yazın.');
        if (!f.reportValidity()) return;
        t.lines.forEach((l, i) => {
            l.sent = +inputs[i].value;
            mat(l.m).physical = tidy(mat(l.m).physical - l.sent);
            p.res[l.m] = tidy(p.res[l.m] - l.sent);
            p.moved[l.m] = tidy((p.moved[l.m] || 0) + l.sent);
        });
        t.status = 'transit';
        go(location.hash, `${t.no} sexə ${partSent(t) ? 'qismən ' : ''}göndərildi.`);
    },
    'transfer-receive': f => {
        const t = find(TRANSFERS, f.dataset.id), inputs = [...f.querySelectorAll('[name="got"]')];
        const lacking = t.lines.some((l, i) => (l.got || 0) + +inputs[i].value < l.sent), report = lacking && f.rest.value === 'diff', reason = f.reason.value.trim();
        f.reason.setCustomValidity(report && !reason ? 'Fərqin səbəbini yazın.' : '');
        if (!f.reportValidity()) return;
        t.lines.forEach((l, i) => l.got = tidy((l.got || 0) + +inputs[i].value));
        Object.assign(t, {status: !lacking ? 'done' : report ? 'diff' : 'part', reason: report ? reason : ''});
        go(location.hash, `${t.no} ${{done: 'tam qəbul edildi', part: 'qismən qəbul edildi, qalanı gözlənilir', diff: 'üzrə fərq ofisə göndərildi'}[t.status]}.`);
    },
    'transfer-decide': (f, button) => {
        const t = find(TRANSFERS, f.dataset.id), p = find(PRODUCTION, t.plan), back = button.value === 'return';
        short(t).forEach(l => {
            p.moved[l.m] = tidy((p.moved[l.m] || 0) - l.qty);
            if (back) mat(l.m).physical = tidy(mat(l.m).physical + l.qty);
        });
        Object.assign(t, {status: 'closed', decision: `${back ? 'mərkəzi anbara qaytarılır' : 'itki kimi qeyd edilib'}. ${f.comment.value.trim()}`});
        go(location.hash, `${t.no} üzrə qərar qeyd edildi.`);
    }
};

/** Redraws the receipt page for its unplanned list without losing what was typed. */
function rerenderReceipt() {
    const read = () => [...document.querySelectorAll('#page form[data-act="receive"] :is(input, select, textarea)')];
    const kept = read().map(i => i.value);
    render();
    read().forEach((input, i) => input.value = kept[i]);
}

document.addEventListener('click', event => {
    const erp = event.target.closest('[data-erp]');
    if (erp) {
        // Real ERP pages exist only when Spring Boot serves this folder.
        event.preventDefault();
        const missing = () => flash('Bu səhifə mövcud ERP-dədir. Açmaq üçün tətbiqi işə salın.', true);
        if (location.protocol === 'file:') return missing();
        fetch('/workshops', {method: 'HEAD'}).then(r => r.ok ? location.assign(erp.getAttribute('href')) : missing(), missing);
        return;
    }
    const tile = event.target.closest('[data-preset]');
    if (tile) {
        // A tile opens its list already filtered.
        event.preventDefault();
        state.filters[tile.hash.split('/')[1]] = Object.fromEntries(new URLSearchParams(tile.dataset.preset));
        state.tab = 'pending';
        return go(tile.hash);
    }
    const target = event.target.closest('[data-act]:not(form)');
    if (target && CLICK[target.dataset.act]) return CLICK[target.dataset.act](target);
    if (event.target.matches('dialog')) event.target.close();
});
document.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('a[role="button"]')) { event.preventDefault(); event.target.click(); }
});
document.addEventListener('submit', event => {
    event.preventDefault();
    SUBMIT[event.target.dataset.act]?.(event.target, event.submitter);
});
document.addEventListener('input', event => {
    [...(event.target.form?.elements || [])].forEach(i => i.setCustomValidity?.(""));
    if (event.target.closest('[data-filter]')) keepFilter();
    if (event.target.matches('[data-reserve]')) updateReserve();
});
document.addEventListener('reset', () => setTimeout(keepFilter));
document.addEventListener('change', event => {
    const t = event.target;
    if (t.id === 'role') {
        Object.assign(state, {role: t.value, filters: {}, unplanned: []});
        go(sees(pageKey()) ? location.hash || '#/' : '#/');
    }
    if (t.dataset.change === 'receipt-plan') { state.unplanned = []; go(`#/receipt/${t.value}`); }
    if (t.dataset.change === 'production') go(`#/reservation/${t.value}`);
    if (t.dataset.change === 'transfer-plan') newTransferModal(t.value);
    if (t.dataset.planField && t.value && t.checkValidity()) { find(PLANS, t.dataset.id)[t.dataset.planField] = t.value; render(); }
    if (t.dataset.planQty && +t.value > 0) { find(PLANS, t.dataset.id).lines[+t.dataset.planQty].qty = +t.value; render(); }
});
el('role').innerHTML = options(Object.entries(ROLES).map(([k, r]) => [k, r.label]), state.role);
render();
showActive();
}
