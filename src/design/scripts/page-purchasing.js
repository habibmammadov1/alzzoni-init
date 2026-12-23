export default function run(navigate, setTimeout) {
        (() => {
            const dialog = document.getElementById('answer-dialog');
            const form = dialog.querySelector('form');
            const info = dialog.querySelector('[data-answer-info]');
            const late = dialog.querySelector('[data-late]');
            const buyBox = dialog.querySelector('[data-buy]');
            const refuseBox = dialog.querySelector('[data-refuse]');
            let row = null;
            const label = iso => iso.split('-').reverse().join('.');
            const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);

            const sync = () => {
                const buy = form.decision.value === 'buy';
                buyBox.hidden = !buy;
                refuseBox.hidden = buy;
                buyBox.querySelectorAll('[data-req]').forEach(i => i.required = buy);
                form.reason.required = !buy;
                const d = buy && form.arrival.value && row ? days(form.arrival.value, row.dataset.need) : 0;
                late.hidden = d <= 0;
                late.textContent = `Lazım olan tarixdən ${d} gün gec gələcək. Müdir bunu görəcək.`;
            };

            document.addEventListener('click', e => {
                const btn = e.target.closest('[data-answer]');
                if (!btn) return;
                row = btn.closest('tr');
                form.reset();
                info.textContent = `${row.dataset.request} · ${row.dataset.item} · ${row.dataset.qty} · lazımdır: ${row.dataset.needLabel}`;
                sync();
                dialog.showModal();
            });
            form.addEventListener('change', sync);
            form.addEventListener('input', sync);
            dialog.querySelectorAll('[data-close-answer]').forEach(b => b.addEventListener('click', () => dialog.close()));
            form.addEventListener('submit', e => {
                e.preventDefault();
                const cell = row.querySelector('[data-answer-slot]') || row.querySelector('[data-answer-cell]');
                if (form.decision.value === 'buy') {
                    const d = days(form.arrival.value, row.dataset.need);
                    const badge = d > 0 ? `<span class="badge badge-red" data-late-badge>${d} gün gec</span>` : '<span class="badge badge-green" data-late-badge>Vaxtında</span>';
                    cell.innerHTML = `<span class="answer-done">Alınacaq · ${label(form.arrival.value)}</span> ${badge}`;
                    row.dataset.arrival = form.arrival.value;
                } else {
                    cell.innerHTML = `<span class="badge badge-red">İmtina · ${form.reason.value}</span>`;
                    row.dispatchEvent(new CustomEvent('request:refused', { bubbles: true }));
                }
                dialog.close();
            });
        })();
    

        (() => {
            const dialog = document.getElementById('general-dialog');
            const form = dialog.querySelector('form');
            const body = document.querySelector('[data-general-rows]');
            const error = dialog.querySelector('[data-general-error]');
            const count = dialog.querySelector('[data-general-count]');
            const sent = document.querySelector('[data-general-sent]');
            let next = 4;
            const rows = () => [...dialog.querySelectorAll('tbody tr')];
            const picked = () => rows().filter(r => r.querySelector('[data-pick]').checked);
            const sync = () => {
                rows().forEach(r => {
                    const on = r.querySelector('[data-pick]').checked;
                    r.classList.toggle('is-off', !on);
                    r.querySelector('[data-qty]').disabled = !on;
                    r.querySelector('[data-need]').disabled = !on;
                });
                count.textContent = picked().length + ' xammal seçilib';
            };
            document.querySelector('[data-open-general]').addEventListener('click', () => { error.hidden = true; sync(); dialog.showModal(); });
            dialog.querySelectorAll('[data-close-general]').forEach(b => b.addEventListener('click', () => dialog.close()));
            form.addEventListener('change', sync);
            form.addEventListener('submit', e => {
                e.preventDefault();
                const list = picked();
                const bad = list.find(r => !(+r.querySelector('[data-qty]').value > 0) || !r.querySelector('[data-need]').value);
                if (!list.length || bad) {
                    error.textContent = !list.length ? 'Ən azı bir xammal seçin.' : `${bad.dataset.name}: miqdar və tarixi yazın.`;
                    error.hidden = false;
                    return;
                }
                list.forEach(r => {
                    const no = 'ÜS-2026-' + String(next++).padStart(4, '0');
                    const qty = r.querySelector('[data-qty]').value + ' ' + r.dataset.unit;
                    const iso = r.querySelector('[data-need]').value;
                    const lbl = iso.split('-').reverse().join('.');
                    body.insertAdjacentHTML('afterbegin', `<tr data-request="${no}" data-item="${r.dataset.name}" data-qty="${qty}" data-need="${iso}" data-need-label="${lbl}" class="is-new">
                        <td class="nowrap">${no} <span class="badge">Ümumi</span></td>
                        <td>${r.dataset.name}</td>
                        <td class="num">${qty}</td>
                        <td class="nowrap">${lbl}</td>
                        <td class="actions" data-answer-cell><button class="btn btn-small btn-primary" type="button" data-answer>Cavab ver</button></td>
                    </tr>`);
                });
                dialog.close();
                sent.textContent = `${list.length} ümumişlək xammal satınalmaya göndərildi. Vəziyyətini bu cədvəldə izləyə bilərsiniz.`;
                sent.hidden = false;
                document.getElementById('general').scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        })();
    

        // Təhvil verilməmiş satınalma tələbləri: redaktə, ləğv və dəyişiklik tarixçəsi.
        (() => {
            const USER = 'Valeh Ağayev';
            const label = iso => iso.split('-').reverse().join('.');
            const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);
            const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
            const splitQty = q => { const i = q.lastIndexOf(' '); return [q.slice(0, i), q.slice(i + 1)]; };
            const now = () => {
                const d = new Date(), p = n => String(n).padStart(2, '0');
                return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
            };
            const colOf = (row, names) => {
                const ths = [...row.closest('table').querySelectorAll('thead th')];
                const i = ths.findIndex(th => names.includes(th.textContent.trim()));
                return row.cells[i];
            };
            const parts = row => ({
                item: colOf(row, ['Xammal']),
                qty: colOf(row, ['Miqdar']),
                need: colOf(row, ['Nə vaxt lazımdır', 'Lazımdır']),
                last: row.cells[row.cells.length - 1]
            });

            function renderLog(row) {
                const log = JSON.parse(row.dataset.log || '[]');
                const { item } = parts(row);
                item.querySelector('.req-log')?.remove();
                if (!log.length) return;
                const edits = log.filter(e => e.changes.length).length;
                const li = log.map(e => `<li><span class="req-log-when">${esc(e.at)} · ${esc(e.by)}</span>
                    ${e.changes.map(([k, a, b]) => `<span>${esc(k)}: <s>${esc(a)}</s> → <strong>${esc(b)}</strong></span>`).join('')}
                    ${e.note ? `<span class="muted">Səbəb: ${esc(e.note)}</span>` : ''}</li>`).join('');
                const cancelled = row.classList.contains('is-cancelled');
                const tag = cancelled ? '' : `<span class="badge badge-purple">Redaktə edilib${edits > 1 ? ' · ' + edits : ''}</span>`;
                item.insertAdjacentHTML('beforeend', `<details class="req-log"><summary>${tag}<span class="req-log-toggle">Dəyişikliklər</span></summary><ul>${li}</ul></details>`);
            }

            function markWas(cell, field, was) {
                cell.querySelector(`[data-was="${field}"]`)?.remove();
                if (was) cell.insertAdjacentHTML('beforeend', `<s class="req-was" data-was="${field}" title="Əvvəlki dəyər">${esc(was)}</s>`);
            }

            function enhance(row) {
                if (row.dataset.enhanced) return;
                row.dataset.enhanced = '1';
                const { last } = parts(row);
                const slot = document.createElement('span');
                slot.dataset.answerSlot = '';
                slot.append(...last.childNodes);
                last.append(slot);
                last.insertAdjacentHTML('beforeend', `<span class="req-tools">
                    <button class="btn btn-small" type="button" data-edit-req>Redaktə</button>
                    <button class="btn btn-small btn-danger" type="button" data-cancel-req>Ləğv et</button></span>`);
                const log = JSON.parse(row.dataset.log || '[]');
                const first = {};
                log.forEach(e => e.changes.forEach(([k, a]) => { if (!(k in first)) first[k] = a; }));
                const p = parts(row);
                if (first['Miqdar']) markWas(p.qty, 'qty', first['Miqdar']);
                if (first['Nə vaxt lazımdır']) markWas(p.need, 'need', first['Nə vaxt lazımdır']);
                renderLog(row);
            }

            const rows = () => document.querySelectorAll('#requests tr[data-request], #general tr[data-request], #ordered tr[data-request]');
            rows().forEach(enhance);
            new MutationObserver(() => rows().forEach(enhance))
                .observe(document.querySelector('[data-general-rows]'), { childList: true });
            document.addEventListener('request:refused', e => e.target.querySelector('.req-tools')?.remove());

            // Redaktə
            const ed = document.getElementById('edit-dialog');
            const ef = ed.querySelector('form');
            let row = null;
            document.addEventListener('click', e => {
                const btn = e.target.closest('[data-edit-req]');
                if (!btn) return;
                row = btn.closest('tr');
                const [n, unit] = splitQty(row.dataset.qty);
                ef.reset();
                ef.qty.value = n.replace(',', '.').replace(/\s/g, '');
                ef.need.value = row.dataset.need;
                ed.querySelector('[data-edit-unit]').textContent = unit;
                ed.querySelector('[data-edit-info]').textContent = `${row.dataset.request} · ${row.dataset.item}`;
                ed.querySelector('[data-edit-warn]').hidden = !row.querySelector('.answer-done, [data-late-badge]');
                ed.querySelector('[data-edit-error]').hidden = true;
                ed.showModal();
            });
            ed.querySelectorAll('[data-close-edit]').forEach(b => b.addEventListener('click', () => ed.close()));
            ef.addEventListener('submit', e => {
                e.preventDefault();
                const [, unit] = splitQty(row.dataset.qty);
                const qty = `${String(+ef.qty.value).replace('.', ',')} ${unit}`;
                const changes = [];
                if (qty !== row.dataset.qty) changes.push(['Miqdar', row.dataset.qty, qty]);
                if (ef.need.value !== row.dataset.need) changes.push(['Nə vaxt lazımdır', row.dataset.needLabel, label(ef.need.value)]);
                if (!changes.length) { ed.querySelector('[data-edit-error]').hidden = false; return; }
                const p = parts(row);
                const oldQty = p.qty.querySelector('[data-was]')?.textContent;
                const oldNeed = p.need.querySelector('[data-was]')?.textContent;
                if (qty !== row.dataset.qty) {
                    p.qty.textContent = qty;
                    markWas(p.qty, 'qty', oldQty || row.dataset.qty);
                    row.dataset.qty = qty;
                }
                if (ef.need.value !== row.dataset.need) {
                    const was = oldNeed || row.dataset.needLabel;
                    row.dataset.need = ef.need.value;
                    row.dataset.needLabel = label(ef.need.value);
                    p.need.textContent = row.dataset.needLabel;
                    markWas(p.need, 'need', was);
                    const badge = row.querySelector('[data-late-badge]');
                    if (badge && row.dataset.arrival) {
                        const d = days(row.dataset.arrival, row.dataset.need);
                        badge.className = `badge ${d > 0 ? 'badge-red' : 'badge-green'}`;
                        badge.textContent = d > 0 ? `${d} gün gec` : 'Vaxtında';
                    }
                }
                const log = JSON.parse(row.dataset.log || '[]');
                log.push({ at: now(), by: USER, changes, note: ef.note.value.trim() });
                row.dataset.log = JSON.stringify(log);
                renderLog(row);
                row.querySelector('.req-log').open = true;
                row.classList.remove('is-flash'); void row.offsetWidth; row.classList.add('is-flash');
                ed.close();
            });

            // Ləğv
            const cd = document.getElementById('cancel-dialog');
            const cf = cd.querySelector('form');
            document.addEventListener('click', e => {
                const btn = e.target.closest('[data-cancel-req]');
                if (!btn) return;
                row = btn.closest('tr');
                cf.reset();
                cd.querySelector('[data-cancel-info]').textContent = `${row.dataset.request} · ${row.dataset.item} · ${row.dataset.qty}`;
                cd.showModal();
            });
            cd.querySelectorAll('[data-close-cancel]').forEach(b => b.addEventListener('click', () => cd.close()));
            cf.addEventListener('submit', e => {
                e.preventDefault();
                const reason = cf.reason.value;
                const log = JSON.parse(row.dataset.log || '[]');
                log.push({ at: now(), by: USER, changes: [], note: `Ləğv edildi · ${reason}${cf.note.value.trim() ? ' — ' + cf.note.value.trim() : ''}` });
                row.dataset.log = JSON.stringify(log);
                row.classList.add('is-cancelled');
                const { last, qty, need } = parts(row);
                qty.classList.add('is-struck');
                need.classList.add('is-struck');
                last.innerHTML = `<span class="badge badge-red" title="${esc(cf.note.value)}">Ləğv edilib · ${esc(reason)}</span>`;
                renderLog(row);
                cd.close();
            });
        })();
    

        // Satınalma filtri: axtarış, vəziyyət, sifariş və lazım olan tarix üzrə bütün cədvəllərdə.
        (() => {
            const box = document.querySelector('[data-pur-filters]');
            const count = box.querySelector('[data-f-count]');
            const reset = box.querySelector('[data-f-reset]');
            const pops = [...box.querySelectorAll('.pill-pop')];
            const f = k => box.querySelector(`[data-f="${k}"]`);
            const keys = ['q', 'status', 'order', 'from', 'to'];
            const toIso = t => t.split('.').reverse().join('-');
            const short = iso => iso.split('-').reverse().slice(0, 2).join('.');
            const SECTIONS = ['requests', 'general', 'ordered', 'received'];
            const STATUSES = ['Cavab gözləyir', 'Alınacaq', 'Gec gələcək', 'Qəbul edilib', 'İmtina', 'Ləğv edilib'];

            const cellOf = (tr, names) => {
                const ths = [...tr.closest('table').querySelectorAll('thead th')];
                const i = ths.findIndex(th => names.includes(th.textContent.trim()));
                return i < 0 ? null : tr.cells[i];
            };
            const rowsOf = sec => [...document.querySelectorAll(`#${sec} tbody tr`)].filter(tr => !tr.matches('[data-pur-empty]'));
            const info = (tr, sec) => {
                const t = tr.textContent;
                let status = 'Cavab gözləyir';
                if (sec === 'received' || t.includes('Anbara mədaxil')) status = 'Qəbul edilib';
                else if (tr.classList.contains('is-cancelled')) status = 'Ləğv edilib';
                else if (t.includes('İmtina ·')) status = 'İmtina';
                else if (sec === 'ordered' || tr.querySelector('.answer-done')) status = 'Alınacaq';
                const late = !!tr.querySelector('[data-late-badge].badge-red');
                const orderCell = cellOf(tr, ['Sifariş']);
                const order = orderCell ? orderCell.textContent.trim() : 'Ümumişlək';
                const needCell = cellOf(tr, ['Nə vaxt lazımdır', 'Lazımdır', 'Qəbul tarixi']);
                const date = tr.dataset.need || (needCell ? toIso(needCell.childNodes[0].textContent.trim()) : '');
                return { status, late, order, date, text: t.replace(/\s+/g, ' ').toLocaleLowerCase('az') };
            };

            const orders = () => [...new Set(SECTIONS.flatMap(sec => rowsOf(sec).map(tr => info(tr, sec).order)))]
                .sort((a, b) => a === 'Ümumişlək' ? 1 : b === 'Ümumişlək' ? -1 : a.localeCompare(b));
            const fill = () => box.querySelectorAll('[data-pick]').forEach(pop => {
                const list = pop.dataset.pick === 'status' ? STATUSES : orders();
                pop.querySelector('[data-options]').innerHTML = ['', ...list].map(v =>
                    `<button type="button" data-value="${v}">${v || 'Hamısı'}</button>`).join('');
            });

            const setLabel = (pop, text) => {
                const sum = pop.querySelector('summary');
                sum.textContent = text || sum.dataset.label;
                sum.classList.toggle('is-set', !!text);
            };
            const apply = () => {
                const v = Object.fromEntries(keys.map(k => [k, f(k).value.trim()]));
                const q = v.q.toLocaleLowerCase('az');
                let shown = 0;
                SECTIONS.forEach(sec => {
                    const section = document.getElementById(sec);
                    let any = 0;
                    rowsOf(sec).forEach(tr => {
                        const d = info(tr, sec);
                        const okStatus = !v.status || (v.status === 'Gec gələcək' ? d.late && d.status === 'Alınacaq' : d.status === v.status);
                        const ok = (!q || d.text.includes(q)) && okStatus && (!v.order || d.order === v.order) &&
                            (!v.from || (d.date && d.date >= v.from)) && (!v.to || (d.date && d.date <= v.to));
                        tr.hidden = !ok;
                        any += ok;
                    });
                    shown += any;
                    const body = section.querySelector('tbody');
                    let empty = body.querySelector('[data-pur-empty]');
                    if (!any && !empty) {
                        const cols = section.querySelectorAll('thead th').length;
                        body.insertAdjacentHTML('beforeend', `<tr data-pur-empty><td colspan="${cols}" class="empty">Filtrə uyğun tələb yoxdur.</td></tr>`);
                    } else if (any && empty) empty.remove();
                });
                const active = keys.some(k => v[k]);
                count.textContent = active ? `${shown} nəticə` : '';
                reset.hidden = !active;
                box.querySelectorAll('[data-pick]').forEach(pop => {
                    const val = v[pop.dataset.pick];
                    setLabel(pop, val);
                    pop.querySelectorAll('[data-value]').forEach(b => b.classList.toggle('is-selected', b.dataset.value === val));
                });
                const a = v.from, b = v.to;
                setLabel(box.querySelector('[data-date-pop]'),
                    a && b ? (a === b ? short(a) : `${short(a)} – ${short(b)}`) : a ? `${short(a)}-dən` : b ? `${short(b)}-dək` : '');
                const qs = new URLSearchParams(Object.entries(v).filter(([, x]) => x)).toString();
                history.replaceState(null, '', (qs ? '?' + qs : location.pathname) + location.hash);
            };

            fill();
            const params = new URLSearchParams(location.search);
            keys.forEach(k => { if (params.has(k)) f(k).value = params.get(k); });

            box.addEventListener('click', e => {
                const opt = e.target.closest('[data-value]');
                if (opt) {
                    const pop = opt.closest('[data-pick]');
                    f(pop.dataset.pick).value = opt.dataset.value;
                    pop.open = false;
                    apply();
                }
                const preset = e.target.closest('[data-preset]');
                if (preset) {
                    const iso = d => d.toLocaleDateString('sv');
                    const from = new Date(), to = new Date();
                    to.setDate(from.getDate() + Number(preset.dataset.preset));
                    f('from').value = iso(from);
                    f('to').value = iso(to);
                    preset.closest('details').open = false;
                    apply();
                }
            });
            pops.forEach(p => p.addEventListener('toggle', () => {
                if (!p.open) return;
                if (p.dataset.pick === 'order') { fill(); apply(); p.open = true; }
                pops.forEach(o => o !== p && (o.open = false));
            }));
            document.addEventListener('click', e => pops.forEach(p => { if (p.open && !p.contains(e.target)) p.open = false; }));
            document.addEventListener('keydown', e => { if (e.key === 'Escape') pops.forEach(p => p.open = false); });
            box.addEventListener('input', apply);
            reset.addEventListener('click', () => { keys.forEach(k => f(k).value = ''); apply(); });
            // Cavab, redaktə, ləğv və yeni ümumişlək tələbdən sonra filtr yenidən tətbiq olunur.
            document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => setTimeout(apply)));
            apply();
        })();
    
}
