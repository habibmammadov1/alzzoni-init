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
