export default function run(navigate, setTimeout) {
        document.querySelector('.review-filter').addEventListener('change', e => {
            document.querySelectorAll('#refused-table tbody tr').forEach(tr => {
                tr.hidden = e.target.value !== 'all' && tr.dataset.reason !== e.target.value;
            });
        });
    
}
