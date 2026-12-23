export default function run(navigate, setTimeout) {
        (() => {
            const today = '26.11.2026';
            document.addEventListener('click', e => {
                const btn = e.target.closest('[data-finish], [data-start-proc], [data-save-note]');
                if (!btn) return;
                if (btn.matches('[data-save-note]')) {
                    const s = btn.parentElement.querySelector('[data-saved]');
                    s.hidden = false;
                    setTimeout(() => s.hidden = true, 2000);
                    return;
                }
                const tr = btn.closest('tr');
                if (btn.matches('[data-start-proc]')) {
                    tr.querySelector('[data-started]').textContent = today;
                    tr.querySelector('[data-proc-action]').innerHTML = '<button class="btn btn-small btn-primary" type="button" data-finish>Bitir</button>';
                } else {
                    tr.querySelector('[data-finished]').textContent = today;
                    tr.querySelector('[data-proc-action]').innerHTML = '<span class="badge badge-green">Bitib</span>';
                }
            });
        })();
    
}
