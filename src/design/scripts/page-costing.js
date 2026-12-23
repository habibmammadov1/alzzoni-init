import { esc } from '../escape.js'

export default function run(navigate, setTimeout) {
        const money = value => value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' AZN';
        const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
        const num = id => Number(document.getElementById(id).value) || 0;
        const set = (id, value) => document.getElementById(id).textContent = money(value);
            const fmt = v => String(Math.round(v * 1000) / 1000).replace('.', ',');
        const orderQty = Number(document.getElementById('r-order').dataset.orderQty) || 1;
        const lines = [...document.querySelectorAll('#cost-lines tbody tr[data-name]')];
        const restock = () => {
            const sexBy = {};
            lines.forEach(r => {
                const v = Math.max(0, Number(r.querySelector('.input-stock').value) || 0);
                sexBy[r.dataset.name] = (sexBy[r.dataset.name] || 0) + v;
            });
            const left = {};
            lines.forEach(r => {
                const d = r.dataset, u = d.unit, base = Number(d.central);
                const central = Math.max(0, base - sexBy[d.name]);
                if (!(d.name in left)) left[d.name] = central;
                const need = Number(d.per) * orderQty;
                const sex = Math.max(0, Number(r.querySelector('.input-stock').value) || 0);
                const fromSex = Math.min(sex, need);
                const fromCentral = Math.min(left[d.name], need - fromSex);
                left[d.name] -= fromCentral;
                const buy = Math.round((need - fromSex - fromCentral) * 1000) / 1000;
                Object.assign(d, { need, fromSex, fromCentral, buy, centralNow: central });
                r.querySelector('[data-need]').textContent = `${fmt(need)} ${u}`;
                const cc = r.querySelector('[data-central-cell]');
                cc.innerHTML = `${fmt(central)} ${esc(u)}` + (sexBy[d.name] ? `<small class="stock-was" title="Sex anbarına keçən ${fmt(sexBy[d.name])} ${esc(u)} çıxılıb">${fmt(base)} − ${fmt(sexBy[d.name])}</small>` : '');
                const parts = [fromSex && `sex anbarından ${fmt(fromSex)}`, fromCentral && `mərkəzi anbardan ${fmt(fromCentral)}`, buy && `satınalmadan ${fmt(buy)}`].filter(Boolean).join(', ');
                r.querySelector('[data-buy-cell]').innerHTML = buy
                    ? `<span class="badge badge-red" title="${esc(parts)} ${esc(u)}">${fmt(buy)} ${esc(u)}</span>`
                    : `<span class="badge badge-green" title="${esc(parts)} ${esc(u)}">Anbardan ${fmt(need)}</span>`;
            });
            document.querySelector('[data-buy-count]').textContent = lines.filter(r => +r.dataset.buy > 0).length + ' xammal';
        };
        const recalc = () => {
            let material = 0;
            restock();
            lines.forEach(row => {
                const fixed = row.querySelector('[data-price]')?.dataset.price;
                const price = fixed ? Number(fixed) : Number(row.querySelector('.input-price').value) || 0;
                const amount = price * Number(row.dataset.per);
                row.querySelector('[data-amount]').textContent = money(amount);
                material += amount;
            });
            material = round(material);
            const expense = round(material * num('expensePct') / 100);
            const total = material + expense;
            const profit = round(total * num('profitPct') / 100);
            const unit = total + profit;
            set('r-material', material);
            set('r-expense', expense);
            set('r-total', total);
            set('r-profit', profit);
            set('r-unit', unit);
            set('r-order', unit * Number(document.getElementById('r-order').dataset.orderQty));
        };
        document.querySelector('form.stack').addEventListener('input', recalc);
        recalc();
    

        (() => {
            const dialog = document.getElementById('purchase-dialog');
            const form = dialog.querySelector('form');
            const tbody = dialog.querySelector('[data-purchase-rows]');
            const openBtn = document.querySelector('[data-open-purchase]');
            const sent = document.querySelector('[data-purchase-sent]');
            const rows = lines;
            const render = () => {
                tbody.innerHTML = rows.map((r, i) => {
                    const d = r.dataset, buy = +d.buy;
                    return `<tr${buy ? '' : ' class="is-muted"'}>
                        <td>${esc(d.name)}</td>
                        <td class="nowrap">${esc(d.sex)}</td>
                        <td class="num">${fmt(d.need)} ${esc(d.unit)}</td>
                        <td class="num">${fmt(d.fromSex)} ${esc(d.unit)}</td>
                        <td class="num">${fmt(d.fromCentral)} ${esc(d.unit)}</td>
                        <td class="num">${buy ? `<strong>${fmt(buy)} ${esc(d.unit)}</strong>` : '<span class="badge badge-green">Anbarda var</span>'}</td>
                        <td>${buy ? `<input type="date" name="needBy_${i}" required aria-label="Nə vaxt lazımdır: ${esc(d.name)}">` : '<span class="muted">—</span>'}</td>
                    </tr>`;
                }).join('');
            };

            openBtn.addEventListener('click', () => { render(); dialog.showModal(); });
            dialog.querySelectorAll('[data-close-purchase]').forEach(b => b.addEventListener('click', () => dialog.close()));
            form.addEventListener('submit', event => {
                event.preventDefault();
                dialog.close();
                sent.textContent = `${rows.filter(r => +r.dataset.buy > 0).length} xammal satınalmaya göndərildi. Satınalma mütəxəssisi cavab verəndə burada görünəcək.`;
                sent.hidden = false;
                openBtn.textContent = 'Göndərildi ✓';
                openBtn.disabled = true;
            });
        })();
    
}
