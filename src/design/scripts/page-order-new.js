export default function run(navigate, setTimeout) {
        (() => {
            const list = document.querySelector('[data-products]');
            const template = document.querySelector('[data-product-template]');
            let uid = 0;
            const syncType = card => {
                const isNew = card.querySelector('[data-type]:checked').value === 'YENI';
                card.querySelector('[data-when="new"]').hidden = !isNew;
                card.querySelector('[data-when="existing"]').hidden = isNew;
                card.querySelector('[name="product"]').required = isNew;
                card.querySelector('[name="recipeCode"]').required = !isNew;
            };
            const count = document.querySelector('[data-product-count]');
            const renumber = () => {
                const all = [...list.children];
                all.forEach((card, i) => {
                    card.querySelector('[data-product-num]').textContent = 'Məhsul ' + (i + 1);
                    card.querySelector('[data-remove-product]').hidden = all.length === 1;
                });
                count.textContent = all.length > 1 ? all.length + ' məhsul' : '';
            };
            const add = () => {
                const card = template.content.firstElementChild.cloneNode(true);
                const name = 'type-' + (++uid);
                card.querySelectorAll('[data-type]').forEach(r => r.name = name);
                list.append(card);
                syncType(card);
                renumber();
                return card;
            };
            list.addEventListener('change', e => {
                if (e.target.matches('[data-type]')) syncType(e.target.closest('[data-product]'));
            });
            list.addEventListener('click', e => {
                const btn = e.target.closest('[data-remove-product]');
                if (!btn) return;
                btn.closest('[data-product]').remove();
                renumber();
            });
            document.querySelector('[data-add-product]').addEventListener('click', () => {
                const card = add();
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                card.querySelector('[name="product"]').focus({ preventScroll: true });
            });
            add();
        })();
    
}
