// =========================================================================
// 🔇 One switch for every sound of the games. Every game makes its own sounds,
// so each sound machine of the page gets one master volume at its end.
// Sound FX OFF = this volume is 0, also for sounds that play right now.
// The music buttons have their own switch: they use CubeSound.Music.
// =========================================================================
(function () {
    'use strict';
    const KEY = 'cube_arcade_sfx', Real = window.AudioContext || window.webkitAudioContext, masters = [];
    let on = true;
    try { on = localStorage.getItem(KEY) !== '0'; } catch (_) { /* no memory: sound on */ }
    const setLevel = (m) => { try { if (m.gain.cancelScheduledValues) m.gain.cancelScheduledValues(0); m.gain.value = on ? 1 : 0; } catch (_) { /* a closed one */ } };
    function gate(ctx) {
        try {
            const end = ctx.destination, master = ctx.createGain();
            setLevel(master); master.connect(end); masters.push(master);
            Object.defineProperty(ctx, 'destination', { configurable: true, get: () => master });
        } catch (_) { /* a very old browser: the sound stays as it was */ }
        return ctx;
    }
    if (Real) {
        const Gated = function (options) { return gate(options === undefined ? new Real() : new Real(options)); };
        Gated.prototype = Real.prototype;
        window.AudioContext = Gated;
        if (window.webkitAudioContext) window.webkitAudioContext = Gated;
    }
    window.CubeSound = {
        Music: Real,
        isOn: () => on,
        set(value) {
            on = Boolean(value); masters.forEach(setLevel);
            try { for (const key of [KEY, 'cube_gm2_sound', 'cube_gm3_sound']) localStorage.setItem(key, on ? '1' : '0'); } catch (_) { /* not saved */ }
            return on;
        }
    };
})();
