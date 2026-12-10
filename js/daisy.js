
/* ===== DAISY FALLING ANIMATION ===== */

(function () {
    const layer = document.createElement('div');
    layer.id = 'daisy-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.prepend(layer);

    const total = 18;

    for (let i = 0; i < total; i++) {
        const flower = document.createElement('div');
        flower.className = 'daisy';

        flower.style.left = Math.random() * 100 + '%';
        flower.style.width = (18 + Math.random() * 22) + 'px';
        flower.style.height = flower.style.width;
        flower.style.animationDuration =
            (12 + Math.random() * 15) + 's';
        flower.style.animationDelay =
            (-Math.random() * 25) + 's';

        layer.appendChild(flower);
    }
})();
