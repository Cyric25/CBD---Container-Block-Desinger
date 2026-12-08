/*
 * Prüfungen "Text-Werkzeug: Umbruch am Rand" (Plugin 3.1.152).
 *
 * Abgedeckt:
 *   - lange Eingabe wird am rechten Rand des sichtbaren Ausschnitts
 *     umbrochen (keine Zeile ragt hinaus), x bleibt, EIN Undo-Schritt;
 *     kurze Eingabe bleibt eine Zeile
 *   - Eingabe knapp am rechten Rand rückt nach links und bleibt sichtbar
 *   - eigene Zeilenwechsel (Umschalt+Enter) bleiben erhalten
 *   - rückwirkend beim Laden (_elementeLesen): überlange unverdrehte Texte
 *     umbrochen, kurze/gedrehte/randnahe unverändert, Formatierung bleibt
 *     gültig
 *
 * Wird von tools/test-board-zeiger.html NACH test-board-skalieren.js geladen
 * und hängt sich an den Haken window.__zusatzTests an (vorhandene zuerst).
 */
(function() {
    'use strict';

    var B = window.CBDBoardMode;
    var E = window.CBDBoardElemente;
    var ctx;
    var vorherSync = window.__zusatzTests;
    var LANG = 'Dies ist ein ziemlich langer Satz, der ohne Umbruch weit über den rechten Rand der Tafel hinauslaufen würde, ' +
        'weil er einfach immer weiter und weiter geht und kein Ende findet, bis endlich doch ein Punkt kommt.';

    function el() {
        return (B.modell && B.modell.elemente) ? B.modell.elemente : [];
    }

    function ergebnis(f) {
        return f.length ? { ok: false, detail: f.join('; ') } : true;
    }

    function tippen(x, y, inhalt) {
        B.setTool('text');
        ctx.zeiger('pointerdown', 1, 'mouse', x, y);
        var feld = document.querySelector('.cbd-board-text-input');
        if (!feld) throw new Error('kein Textfeld');
        feld.value = inhalt;
        feld.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        return el()[el().length - 1];
    }

    function rechterRand(e) {
        var r = B._rahmen(e);
        return r.x + r.b;
    }

    function sichtRand() {
        var s = B._sichtbarerBereich();
        return s.x + s.b;
    }

    // ------------------------------------------------------------------
    function langeEingabe() {
        ctx.oeffnen();
        var f = [];
        var undoVor = B.undoStapel.length;
        var e = tippen(100, 100, LANG + ' ' + LANG);
        if (!e || e.typ !== 'text') return { ok: false, detail: 'kein Text-Element' };
        var zeilen = e.text.split('\n');
        if (zeilen.length < 2) f.push('nicht umbrochen');
        if (rechterRand(e) > sichtRand() + 0.5) f.push('ragt hinaus: ' + rechterRand(e).toFixed(1) + ' > ' + sichtRand().toFixed(1));
        if (Math.abs(e.x - 100) > 1) f.push('x verschoben: ' + e.x);
        if (e.text.replace(/\n/g, ' ') !== LANG + ' ' + LANG) f.push('Wortlaut verändert');
        if (B.undoStapel.length !== undoVor + 1) f.push('Undo-Schritte: ' + (B.undoStapel.length - undoVor));
        if (e.teile !== undefined) f.push('teile bei Klartext');
        var kurz = tippen(100, 400, 'Kurz');
        if (kurz.text !== 'Kurz' || Math.abs(kurz.x - 100) > 1) f.push('kurzer Text verändert');
        return ergebnis(f);
    }

    function amRechtenRand() {
        ctx.oeffnen();
        var f = [];
        var rand = sichtRand();
        var e = tippen(rand - 40, 120, LANG);
        if (rechterRand(e) > rand + 0.5) f.push('ragt hinaus: ' + rechterRand(e).toFixed(1) + ' > ' + rand.toFixed(1));
        if (!(e.x < rand - 40)) f.push('nicht nach links gerückt (x ' + e.x + ')');
        if (e.text.replace(/\n/g, ' ') !== LANG) f.push('Wortlaut verändert');
        var k = tippen(rand - 30, 400, 'Hallo Welt');
        if (k.text !== 'Hallo Welt') f.push('kurzer Text am Rand umbrochen: ' + JSON.stringify(k.text));
        if (rechterRand(k) > rand + 0.5) f.push('kurzer Text ragt hinaus');
        return ergebnis(f);
    }

    function eigeneZeilenwechsel() {
        ctx.oeffnen();
        var f = [];
        var e = tippen(100, 100, 'Erste Zeile\nZweite Zeile\n' + LANG + ' ' + LANG);
        var zeilen = e.text.split('\n');
        if (zeilen[0] !== 'Erste Zeile' || zeilen[1] !== 'Zweite Zeile') f.push('eigene Zeilen verändert');
        if (zeilen.length < 4) f.push('lange Zeile nicht umbrochen');
        if (rechterRand(e) > sichtRand() + 0.5) f.push('ragt hinaus');
        return ergebnis(f);
    }

    function rueckwirkend() {
        ctx.oeffnen();
        var f = [];
        var b = B.cssWidth, h = B.cssHeight;
        var formatiert = [{ t: 'Fett ', f: 1 }, { t: LANG + ' ' }, { t: LANG, farbe: '#ff0000' }];
        var modell = { v: 1, breite: b, hoehe: h, elemente: [
            { id: 'e1', typ: 'text', farbe: '#000000', breite: 2, text: LANG + ' ' + LANG, x: 60, y: 60 },
            { id: 'e2', typ: 'text', farbe: '#000000', breite: 2, text: 'Kurz', x: 60, y: 300 },
            { id: 'e3', typ: 'text', farbe: '#000000', breite: 2, text: LANG + ' ' + LANG, x: 60, y: 340, winkel: 20 },
            { id: 'e4', typ: 'text', farbe: '#000000', breite: 2, text: LANG, x: b - 60, y: 380 },
            { id: 'e5', typ: 'text', farbe: '#000000', breite: 2, text: 'Fett ' + LANG + ' ' + LANG, x: 60, y: 420, teile: formatiert },
            { id: 'e6', typ: 'strich', werkzeug: 'pen', farbe: '#000000', breite: 3, punkte: [[10, 10], [b + 200, 10]] }
        ] };
        var geladen = B._elementeLesen(E.serialisiere(modell));
        if (!geladen) return { ok: false, detail: '_elementeLesen liefert nichts' };
        var g = {};
        geladen.elemente.forEach(function(e) { g[e.id] = e; });
        if (geladen.elemente.length !== 6) f.push('Elementzahl ' + geladen.elemente.length);
        if (g.e1.text.split('\n').length < 2) f.push('langer Text nicht umbrochen');
        if (rechterRand(g.e1) > b + 0.5) f.push('langer Text ragt hinaus');
        if (g.e1.x !== 60 || g.e1.y !== 60) f.push('Lage verändert');
        if (g.e1.text.replace(/\n/g, ' ') !== LANG + ' ' + LANG) f.push('Wortlaut verändert');
        if (g.e2.text !== 'Kurz') f.push('kurzer Text verändert');
        if (g.e3.text.indexOf('\n') !== -1) f.push('gedrehter Text umbrochen');
        if (g.e4.text.indexOf('\n') !== -1 || g.e4.x !== b - 60) f.push('randnaher Text verändert (R3)');
        if (g.e5.text.split('\n').length < 2) f.push('formatierter Text nicht umbrochen');
        var p = E.pruefeModell(JSON.parse(E.serialisiere(geladen)));
        if (!p || p.verworfen) f.push('Ergebnis besteht die Prüfung nicht');
        else {
            var t5 = p.modell.elemente.filter(function(e) { return e.id === 'e5'; })[0];
            if (!t5.teile) f.push('Formatierung verloren');
            else if (t5.teile[0].f !== 1 || !t5.teile.some(function(t) { return t.farbe === '#ff0000'; })) f.push('fett/Farbe verloren');
        }
        // zweiter Durchlauf ändert nichts mehr (stabil)
        var nochmal = B._geladeneTexteUmbrechen(geladen);
        if (nochmal !== geladen) f.push('zweiter Durchlauf ändert erneut');
        return ergebnis(f);
    }

    window.__zusatzTests = function(c) {
        if (typeof vorherSync === 'function') vorherSync(c);
        ctx = c;
        var p = c.pruefe;
        p('3.1.152: lange Texteingabe wird am Rand umbrochen (x bleibt, 1 Undo), kurze bleibt', langeEingabe);
        p('3.1.152: Eingabe knapp am rechten Rand rückt nach links und bleibt sichtbar', amRechtenRand);
        p('3.1.152: eigene Zeilenwechsel bleiben, nur die lange Zeile wird umbrochen', eigeneZeilenwechsel);
        p('3.1.152: rückwirkend beim Laden - überlange Texte umbrochen, andere unverändert, Formatierung bleibt', rueckwirkend);
    };
})();
