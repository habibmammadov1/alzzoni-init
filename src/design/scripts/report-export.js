export default function run(navigate, setTimeout) {
// Hesabatlar: səhifədəki cədvəlləri Excel (.xlsx) və PDF faylı kimi yükləmək.
// Kitabxanalar yalnız düymə basılanda yüklənir.
(() => {
    const LIBS = {
        xlsx: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
        pdf: 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js'
    };
    const loaded = {};
    const load = key => loaded[key] ||= new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = LIBS[key];
        s.onload = resolve;
        s.onerror = () => { delete loaded[key]; reject(new Error('Kitabxana yüklənmədi')); };
        document.head.append(s);
    });

    const main = document.querySelector('main');
    const title = () => main.querySelector('h1').textContent.trim();
    const period = () => document.querySelector('.report-filter input:checked')?.parentElement.textContent.trim();
    const fileBase = () => {
        const p = period();
        const base = 'Alzzoni ' + title() + (p && p !== 'Hamısı' ? ' ' + p : '');
        return base.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_');
    };
    const today = () => new Date().toLocaleDateString('ru-RU');
    const visible = el => !el.closest('[hidden]');
    const cellText = td => [...td.childNodes].map(n => n.nodeName === 'BR' ? '\n' : n.textContent)
        .join('').replace(/[ \t]+/g, ' ').split('\n').map(s => s.trim()).filter(Boolean).join(' — ');

    // "1 016,40 AZN" → 1016.4 (AZN formatı), "33,3%" → 0.333 (faiz formatı)
    function toCell(text) {
        const m = text.match(/^(-?[\d\s ]+(?:,\d+)?)\s*(AZN|%)?$/);
        if (!m || !/\d/.test(m[1])) return { v: text, t: 's' };
        const n = Number(m[1].replace(/[\s ]/g, '').replace(',', '.'));
        if (m[2] === '%') return { v: Math.round(n * 1e4) / 1e6, t: 'n', z: '0.0%' };
        if (m[2] === 'AZN') return { v: n, t: 'n', z: '#,##0.00 "AZN"' };
        return { v: n, t: 'n' };
    }

    // Səhifəni sətirlərə çevirir: başlıq, faktlar, hər bölmənin başlığı və cədvəli.
    function collect() {
        const rows = [[{ v: title(), t: 's' }]];
        const sub = main.querySelector('.report-filter') ? null : main.querySelector('.page-head p');
        rows.push([{ v: [sub?.textContent.trim(), period(), 'Tarix: ' + today()].filter(Boolean).join(' · '), t: 's' }], []);
        main.querySelectorAll('dl.facts > div').forEach(d =>
            rows.push([{ v: d.querySelector('dt').textContent.trim(), t: 's' }, toCell(cellText(d.querySelector('dd')))]));
        main.querySelectorAll('table').forEach(table => {
            if (!visible(table)) return;
            const head = table.closest('section')?.querySelector('h2');
            rows.push([]);
            if (head) rows.push([{ v: head.textContent.trim(), t: 's' }]);
            table.querySelectorAll('tr').forEach(tr => {
                if (!visible(tr)) return;
                rows.push([...tr.cells].flatMap(td => {
                    const c = td.tagName === 'TH' ? { v: td.textContent.trim(), t: 's' } : toCell(cellText(td));
                    return [c, ...Array(td.colSpan - 1).fill({ v: '', t: 's' })];
                }));
            });
        });
        return rows;
    }

    async function exportExcel() {
        await load('xlsx');
        const rows = collect();
        const ws = XLSX.utils.aoa_to_sheet([]);
        rows.forEach((r, i) => r.forEach((c, j) => { ws[XLSX.utils.encode_cell({ r: i, c: j })] = c; }));
        const width = Math.max(...rows.map(r => r.length));
        ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: width - 1 } });
        ws['!cols'] = Array.from({ length: width }, (_, j) => ({
            wch: Math.min(48, Math.max(12, ...rows.slice(3).map(r => String(r[j]?.v ?? '').length + 2)))
        }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Hesabat');
        XLSX.writeFile(wb, fileBase() + '.xlsx');
    }

    async function exportPdf() {
        await load('pdf');
        const sheet = main.cloneNode(true);
        sheet.className = 'pdf-sheet';
        sheet.querySelectorAll('[data-export-hide], .report-filter, .form-actions, script').forEach(n => n.remove());
        sheet.querySelectorAll('[hidden]').forEach(n => n.remove());
        sheet.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes));
        const stamp = document.createElement('p');
        stamp.className = 'pdf-stamp';
        stamp.textContent = `ALZZONI · ${[period(), 'Tarix: ' + today()].filter(Boolean).join(' · ')}`;
        sheet.prepend(stamp);
        await html2pdf().set({
            margin: [10, 10, 12, 10],
            filename: fileBase() + '.pdf',
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: { scale: 2, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: main.querySelector('#report-table') ? 'landscape' : 'portrait' },
            pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.status-tile', 'dl.facts', '.columns'] }
        }).from(sheet).save();
    }

    document.addEventListener('click', async e => {
        const btn = e.target.closest('[data-export]');
        if (!btn) return;
        const label = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = 'Hazırlanır…';
        try {
            await (btn.dataset.export === 'xlsx' ? exportExcel() : exportPdf());
        } catch (err) {
            alert('Fayl hazırlanmadı: ' + err.message + '. İnternet bağlantısını yoxlayın.');
        } finally {
            btn.disabled = false;
            btn.innerHTML = label;
        }
    });
})();
}
