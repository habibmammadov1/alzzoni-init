import { esc } from '../escape.js'

export default function run(navigate, setTimeout) {
        (() => {
            const box = document.querySelector('[data-order-filters]');
            const tabs = document.querySelector('[data-source-tabs]');
            const list = document.querySelector('[data-order-list]');
            const count = box.querySelector('[data-f-count]');
            const reset = box.querySelector('[data-f-reset]');
            const pops = [...document.querySelectorAll('.pill-pop, .row-menu')];
            const f = k => box.querySelector(`[data-f="${k}"]`);
            const keys = ['q', 'status', 'delay', 'customer', 'from', 'to'];
            const toIso = t => t.split('.').reverse().join('-');
            const short = iso => iso.split('-').reverse().slice(0, 2).join('.');
            const DAY = 864e5;
            const today = new Date(new Date().toLocaleDateString('sv'));
            const delayOf = el => {
                const due = el.dataset.due, st = el.dataset.status;
                const title = due ? `İstənilən tarix: ${due.split('-').reverse().join('.')}` : '';
                if (st === 'Proses dayandırıldı') return { key: '', text: '—', cls: 'dl-none', title: 'Dayandırılmış sifariş' };
                if (st === 'Tamamlandı') return { key: 'Vaxtında', text: 'Vaxtında təhvil', cls: 'st-green', title };
                const left = Math.round((new Date(due) - today) / DAY);
                if (left < 0) return { key: 'Gecikir', text: `${-left} gün gecikir`, cls: 'st-red', title };
                if (left === 0) return { key: '3 gün içində', text: 'Bu gün təhvil', cls: 'st-yellow', title };
                if (left <= 3) return { key: '3 gün içində', text: `${left} gün qalıb`, cls: 'st-yellow', title };
                return { key: 'Vaxtında', text: `${left} gün qalıb`, cls: 'dl-ok', title };
            };
            const data = [...list.querySelectorAll('article.order-row')].map(el => {
                const dl = delayOf(el);
                const tag = document.createElement('span');
                tag.className = `or-delay ${dl.cls}`;
                tag.textContent = dl.text;
                if (dl.title) tag.title = dl.title;
                el.querySelector('.or-date').before(tag);
                return {
                    el, source: el.dataset.source, date: el.dataset.date, customer: el.dataset.customer, status: el.dataset.status, delay: dl.key,
                    text: el.textContent.replace(/\s+/g, ' ').toLocaleLowerCase('az')
                };
            });
            const empty = document.createElement('p');
            empty.className = 'empty';
            empty.textContent = 'Filtrə uyğun sifariş tapılmadı.';

            const options = {
                delay: ['Gecikir', '3 gün içində', 'Vaxtında'],
                status: ['Yeni', 'Dizayn mərhələsində', 'Kalkulyasiya / Gözləyir', 'Müştəri təsdiqlədi', 'Xammal təminatı', 'İstehsalda', 'Tamamlandı', 'Proses dayandırıldı'],
                customer: [...new Set(data.map(d => d.customer))].sort((a, b) => a.localeCompare(b, 'az'))
            };
            box.querySelectorAll('[data-pick]').forEach(pop => {
                const key = pop.dataset.pick;
                const buttons = ['', ...options[key]].map(v =>
                    `<button type="button" data-value="${esc(v)}">${esc(v || 'Hamısı')}</button>`).join('');
                const panel = pop.querySelector('[data-options]');
                if (key !== 'customer') { panel.innerHTML = buttons; return; }
                panel.classList.add('has-search');
                panel.innerHTML = `<input type="search" class="combo-search" placeholder="Müştəri axtar…" aria-label="Müştəri axtar" autocomplete="off" data-pick-search>
                    <div class="pop-options">${buttons}</div><p class="combo-none" hidden>Heç nə tapılmadı</p>`;
                const search = panel.querySelector('[data-pick-search]');
                const opts = [...panel.querySelectorAll('[data-value]')];
                const filter = () => {
                    const q = search.value.trim().toLocaleLowerCase('az');
                    let any = false;
                    opts.forEach(b => { const ok = !q || (b.dataset.value && b.textContent.toLocaleLowerCase('az').includes(q)); b.hidden = !ok; any ||= ok; });
                    panel.querySelector('.combo-none').hidden = any;
                };
                search.addEventListener('input', e => { e.stopPropagation(); filter(); });
                search.addEventListener('keydown', e => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    opts.find(b => !b.hidden)?.click();
                });
                pop.addEventListener('toggle', () => {
                    if (!pop.open) return;
                    search.value = '';
                    filter();
                    search.focus();
                });
            });

            const setLabel = (pop, text) => {
                const sum = pop.querySelector('summary');
                sum.textContent = text || sum.dataset.label;
                sum.classList.toggle('is-set', !!text);
            };
            const syncLabels = v => {
                box.querySelectorAll('[data-pick]').forEach(pop => {
                    const val = v[pop.dataset.pick];
                    setLabel(pop, val);
                    pop.querySelectorAll('[data-value]').forEach(b => b.classList.toggle('is-selected', b.dataset.value === val));
                });
                const a = v.from, b = v.to;
                setLabel(box.querySelector('[data-date-pop]'),
                    a && b ? (a === b ? short(a) : `${short(a)} – ${short(b)}`) : a ? `${short(a)}-dən` : b ? `${short(b)}-dək` : '');
            };

            const apply = () => {
                const v = Object.fromEntries(keys.map(k => [k, f(k).value.trim()]));
                const src = tabs.querySelector('input:checked').value;
                const q = v.q.toLocaleLowerCase('az');
                let shown = 0, total = 0;
                data.forEach(d => {
                    const inTab = !src || d.source === src;
                    const ok = inTab && (!q || d.text.includes(q)) && (!v.status || d.status === v.status) && (!v.delay || d.delay === v.delay) &&
                        (!v.customer || d.customer === v.customer) && (!v.from || d.date >= v.from) && (!v.to || d.date <= v.to);
                    d.el.hidden = !ok;
                    total += inTab; shown += ok;
                });
                const active = keys.some(k => v[k]);
                count.textContent = active ? `${shown} nəticə` : '';
                reset.hidden = !active;
                syncLabels(v);
                if (shown) empty.remove(); else list.append(empty);
                const qs = new URLSearchParams(Object.entries({ source: src, ...v }).filter(([, x]) => x)).toString();
                history.replaceState(null, '', qs ? '?' + qs : location.pathname);
            };

            const params = new URLSearchParams(location.search);
            keys.forEach(k => { if (params.has(k)) f(k).value = params.get(k); });
            const tab = tabs.querySelector(`input[value="${params.get('source') || ''}"]`);
            if (tab) tab.checked = true;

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
                    const to = new Date(), from = new Date();
                    from.setDate(to.getDate() - Number(preset.dataset.preset));
                    f('from').value = iso(from);
                    f('to').value = iso(to);
                    preset.closest('details').open = false;
                    apply();
                }
            });
            pops.forEach(p => p.addEventListener('toggle', () => { if (p.open) pops.forEach(o => o !== p && (o.open = false)); }));
            document.addEventListener('click', e => pops.forEach(p => { if (p.open && !p.contains(e.target)) p.open = false; }));
            document.addEventListener('keydown', e => { if (e.key === 'Escape') pops.forEach(p => p.open = false); });
            box.addEventListener('input', apply);
            tabs.addEventListener('change', apply);
            list.addEventListener('click', e => {
                const row = e.target.closest('.order-row[data-href]');
                if (row && !e.target.closest('a, button, details, .btn')) navigate(row.dataset.href);
            });
            reset.addEventListener('click', () => { keys.forEach(k => f(k).value = ''); apply(); });
            apply();
        })();
    
}
