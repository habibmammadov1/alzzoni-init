export default function run(navigate, setTimeout) {
        (() => {
            const rows = [...document.querySelectorAll('#report-table tbody tr')];
            const money = v => v.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\s/g, ' ') + ' AZN';
            const update = period => {
                const sum = { count: 0, sale: 0, material: 0, expense: 0, profit: 0 };
                rows.forEach(tr => {
                    const show = period === 'all' || tr.dataset.month === period;
                    tr.hidden = !show;
                    if (!show) return;
                    sum.count++;
                    ['sale', 'material', 'expense', 'profit'].forEach(k => sum[k] += +tr.dataset[k]);
                });
                document.querySelector('[data-sum="count"]').textContent = sum.count;
                ['sale', 'material', 'profit'].forEach(k => document.querySelector(`[data-sum="${k}"]`).textContent = money(sum[k]));
                ['sale', 'material', 'expense', 'profit'].forEach(k => document.querySelector(`[data-foot="${k}"]`).textContent = money(sum[k]));
                document.querySelector('[data-foot="margin"]').textContent = sum.sale ? (sum.profit / sum.sale * 100).toFixed(1).replace('.', ',') + '%' : '—';
            };
            document.querySelector('.report-filter').addEventListener('change', e => update(e.target.value));
            update('all');
        })();
    
}
