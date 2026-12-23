export default function run(navigate, setTimeout) {
        document.querySelector('.review-filter').addEventListener('change', e => {
            const f = e.target.value;
            document.querySelectorAll('#review-table tbody tr').forEach(tr => {
                tr.hidden = !(f === 'all' || (f === 'late' ? tr.hasAttribute('data-late') : tr.dataset.status === f));
            });
        });
    
}
