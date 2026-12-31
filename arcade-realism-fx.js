/* Cube4Fun Visual Realism Polish
 * Applies a subtle, GPU-composited photographic tone, depth shadow and
 * key-light sheen to every game canvas and every game card across the arcade.
 * Pure CSS overlays/filters: zero layout changes and zero game-loop overhead.
 */
(function () {
    'use strict';
    if (typeof document === 'undefined') return;
    var VERSION = 3;
    var STYLE_ID = 'cube-realism-fx-style';
    var CSS = [
        '/* Realistic filmic tone + depth on every game canvas (active or dynamic) */',
        'html.cube-realism-on .game-panel canvas,',
        'html.cube-realism-on canvas.arcade-canvas,',
        'html.cube-realism-on [id^="panel-"] canvas,',
        'html.cube-realism-on #gm2-canvas,',
        'html.cube-realism-on #gm3-canvas,',
        'html.cube-realism-on #cosmic-arena-canvas {',
        '  filter: contrast(1.085) saturate(1.16) brightness(1.022) sepia(0.035) hue-rotate(-1.2deg);',
        '  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.50), 0 0 0 1px rgba(255, 255, 255, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.22);',
        '}',
        'html.cube-realism-on .game-panel.active canvas,',
        'html.cube-realism-on #gm2-canvas,',
        'html.cube-realism-on #gm3-canvas,',
        'html.cube-realism-on #cosmic-arena-canvas {',
        '  filter: contrast(1.105) saturate(1.2) brightness(1.03) sepia(0.035) hue-rotate(-1.2deg);',
        '}',
        '/* Soft studio key-light and ambient bounce behind game arenas */',
        'html.cube-realism-on .game-panel,',
        'html.cube-realism-on .gm2-stage,',
        'html.cube-realism-on .gm3-stage {',
        '  background-image: radial-gradient(120% 80% at 18% 0%, rgba(255, 246, 220, 0.09), transparent 46%), radial-gradient(120% 90% at 85% 100%, rgba(56, 189, 248, 0.07), transparent 55%);',
        '}',
        '/* Tactile lifted cards with specular hover depth for game tabs, picker, GM2 & GM3 cards */',
        'html.cube-realism-on .games-picker-item,',
        'html.cube-realism-on .game-tab-btn,',
        'html.cube-realism-on .gm2-shelf-card,',
        'html.cube-realism-on .gm3-shelf-card,',
        'html.cube-realism-on .gm2-tab,',
        'html.cube-realism-on .gm3-tab {',
        '  background-image: linear-gradient(160deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.03) 42%, rgba(0, 0, 0, 0.24));',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 4px 10px rgba(0, 0, 0, 0.30);',
        '  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);',
        '  transition: transform 0.16s ease, box-shadow 0.18s ease, border-color 0.18s ease;',
        '}',
        'html.cube-realism-on .games-picker-item:hover,',
        'html.cube-realism-on .game-tab-btn:hover,',
        'html.cube-realism-on .gm2-shelf-card:hover,',
        'html.cube-realism-on .gm3-shelf-card:hover,',
        'html.cube-realism-on .gm2-tab:hover,',
        'html.cube-realism-on .gm3-tab:hover {',
        '  transform: translateY(-2px);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 10px 22px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(255, 255, 255, 0.18);',
        '}',
        'html.cube-realism-on .gm2-overlay-card,',
        'html.cube-realism-on .gm3-overlay-card,',
        'html.cube-realism-on dialog.c4f-quick-nav {',
        '  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(255, 255, 255, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.22);',
        '}',
        'html.cube-realism-on .games-picker-item > span:first-child,',
        'html.cube-realism-on .game-tab-btn {',
        '  -webkit-font-smoothing: antialiased;',
        '}',
        'html.cube-realism-on .games-picker-item > span:first-child {',
        '  filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.45)) saturate(1.08);',
        '}',
        '@media (prefers-reduced-motion: reduce) {',
        '  html.cube-realism-on .games-picker-item,',
        '  html.cube-realism-on .game-tab-btn,',
        '  html.cube-realism-on .gm2-shelf-card,',
        '  html.cube-realism-on .gm3-shelf-card,',
        '  html.cube-realism-on .gm2-tab,',
        '  html.cube-realism-on .gm3-tab { transition: none !important; transform: none !important; }',
        '}',
        '/* Keep CCubeCraft stacked WebGL2 + 2D HUD canvases free of CSS filters to prevent Windows DWM/Intel Arc MPO blinking (tone grade runs inside CCubeCraft shader) */',
        'html.cube-realism-on #panel-cubecraft canvas,',
        'html.cube-realism-on #panel-cubecraft.active canvas,',
        'html.cube-realism-on #canvas-cubecraft,',
        'html.cube-realism-on #canvas-cubecraft-hud {',
        '  filter: none !important;',
        '  box-shadow: none !important;',
        '}'
    ].join('\n');

    function mount() {
        try {
            if (document.documentElement) document.documentElement.classList.add('cube-realism-on');
            if (!document.getElementById(STYLE_ID)) {
                var st = document.createElement('style');
                st.id = STYLE_ID;
                st.textContent = CSS;
                (document.head || document.documentElement).appendChild(st);
            }
        } catch (_) {}
    }

    mount();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    }

    try {
        window.CubeRealism = {
            version: VERSION,
            enabled: true,
            css: CSS,
            refresh: mount
        };
    } catch (_) {}
})();
