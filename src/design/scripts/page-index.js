export default function run(navigate, setTimeout) {
        (() => {
            const now = new Date();
            const h = now.getHours();
            const hello = h < 5 ? 'Gecəniz xeyrə qalsın' : h < 12 ? 'Sabahınız xeyir' : h < 18 ? 'Günortanız xeyir' : 'Axşamınız xeyir';
            document.getElementById('greeting').textContent = hello + ', Valeh 👋';
            const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
            const days = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə'];
            document.getElementById('today').textContent = now.getDate() + ' ' + months[now.getMonth()] + ', ' + days[now.getDay()];
        })();
    
}
