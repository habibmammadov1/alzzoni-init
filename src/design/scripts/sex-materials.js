import { esc } from '../escape.js'

export default function run(navigate, setTimeout) {
// Sex səhifəsi: hər sifariş üzrə planlanan və istifadə olunan xammal, fərq avtomatik hesablanır.
(() => {
    const fmt = n => String(Math.round(n * 1000) / 1000).replace('.', ',');
    const num = v => Number(String(v).replace(',', '.'));

    function update(row) {
        const plan = num(row.dataset.plan), unit = row.dataset.unit;
        const input = row.querySelector('[data-used]');
        const raw = input ? input.value : row.dataset.usedFixed;
        const cell = row.querySelector('[data-diff]');
        const done = row.closest('[data-use]').dataset.use === 'done';
        if (raw === '' || raw == null) {
            cell.innerHTML = '<span class="muted">—</span>';
            row.dataset.state = 'empty';
            return;
        }
        const used = num(raw), d = Math.round((used - plan) * 1000) / 1000;
        let html, state;
        if (d > 0) { html = `<span class="use-diff is-over" title="Plandan çox istifadə olunub">+${fmt(d)} ${esc(unit)} artıq</span>`; state = 'over'; }
        else if (d === 0) { html = '<span class="use-diff is-ok">Plan üzrə</span>'; state = 'ok'; }
        else if (done) { html = `<span class="use-diff is-saved" title="Anbara qaytarılmalıdır">${fmt(-d)} ${esc(unit)} qənaət</span>`; state = 'saved'; }
        else { html = `<span class="use-diff">${fmt(-d)} ${esc(unit)} qalıb</span>`; state = 'left'; }
        cell.innerHTML = html;
        row.dataset.state = state;
    }

    function summary(box) {
        const rows = [...box.querySelectorAll('tbody tr')];
        const filled = rows.filter(r => r.dataset.state !== 'empty').length;
        const over = rows.filter(r => r.dataset.state === 'over').length;
        const sum = box.querySelector('[data-use-sum]');
        sum.innerHTML = `${filled}/${rows.length} xammal yazılıb` + (over ? ` · <span class="use-diff is-over">${over} xammalda artıq istifadə</span>` : '');
    }

    document.querySelectorAll('[data-use]').forEach(box => {
        box.querySelectorAll('tbody tr').forEach(update);
        summary(box);
        box.addEventListener('input', e => {
            const row = e.target.closest('tr');
            if (!row) return;
            update(row);
            summary(box);
        });
    });
})();
}
