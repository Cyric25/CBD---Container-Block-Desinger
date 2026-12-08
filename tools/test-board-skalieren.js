/*
 * Prüfungen "Lasso: Skalieren über die Eck-Anfasser" (Plugin 3.1.151).
 *
 * Abgedeckt:
 *   - Anfasser an den vier Ecken des Auswahlrahmens (nur Auswahl-Ebene,
 *     nicht im Drehmodus)
 *   - Ziehen am Anfasser skaliert gleichmäßig um die gegenüberliegende Ecke:
 *     Punkte, Strichbreite und Schrift wachsen mit; EIN Undo-Schritt, die
 *     Auswahl bleibt, Strg+Z nimmt zurück
 *   - Antippen eines Anfassers ohne Bewegung: kein Undo-Eintrag
 *   - Aufsetzen in der Mitte des Rahmens verschiebt weiterhin
 *   - Pinch verwirft das Skalieren (Elemente zurück, kein Undo-Rest)
 *
 * Wird von tools/test-board-zeiger.html NACH test-board-drehen.js geladen
 * und hängt sich an den Haken window.__zusatzTests an (vorhandene zuerst).
 */
(function() {
    'use strict';

    var B = window.CBDBoardMode;
    var ctx;
    var vorherSync = window.__zusatzTests;

    function el() {
        return (B.modell && B.modell.elemente) ? B.modell.elemente : [];
    }

    function element(id) {
        var l = el();
        for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
        return null;
    }

    function ergebnis(f) {
        return f.length ? { ok: false, detail: f.join('; ') } : true;
    }

    function nah(a, b, tol) {
        return Math.abs(a - b) <= (tol === undefined ? 0.01 : tol);
    }

    function strich(x1, y1, x2, y2) {
        B.setTool('pen');
        B.setColor('#000000');
        var n = Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 10));
        ctx.zeiger('pointerdown', 3, 'mouse', x1, y1);
        for (var i = 1; i <= n; i++) {
            ctx.zeiger('pointermove', 3, 'mouse', x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n);
        }
        ctx.zeiger('pointerup', 3, 'mouse', x2, y2);
        return el()[el().length - 1].id;
    }

    function text(x, y, inhalt) {
        B.setTool('text');
        ctx.zeiger('pointerdown', 1, 'mouse', x, y);
        var feld = document.querySelector('.cbd-board-text-input');
        if (!feld) throw new Error('kein Textfeld');
        feld.value = inhalt;
        feld.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        return el()[el().length - 1].id;
    }

    function lasso(x1, y1, x2, y2) {
        B.setTool('lasso');
        var p = [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1 + 2]];
        ctx.zeiger('pointerdown', 7, 'mouse', p[0][0], p[0][1]);
        for (var i = 1; i < p.length; i++) {
            var a = p[i - 1], b = p[i];
            for (var k = 1; k <= 8; k++) {
                ctx.zeiger('pointermove', 7, 'mouse', a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8);
            }
        }
        ctx.zeiger('pointerup', 7, 'mouse', p[p.length - 1][0], p[p.length - 1][1]);
    }

    /** Ecke unten rechts des gezeichneten Rahmens und ihr Festpunkt (oben links, ohne Rand). */
    function griffUntenRechts() {
        var r = B.auswahlRahmen();
        return { gx: r.x + r.b, gy: r.y + r.h, cx: r.x + 8, cy: r.y + 8 };
    }

    /** Am Anfasser unten rechts aufsetzen und auf den Faktor f ziehen. */
    function skalieren(f, optionen) {
        optionen = optionen || {};
        var g = griffUntenRechts();
        var zx = g.cx + (g.gx - g.cx) * f, zy = g.cy + (g.gy - g.cy) * f;
        ctx.zeiger('pointerdown', 9, 'mouse', g.gx, g.gy);
        for (var i = 1; i <= 6; i++) {
            ctx.zeiger('pointermove', 9, 'mouse', g.gx + (zx - g.gx) * i / 6, g.gy + (zy - g.gy) * i / 6);
        }
        if (!optionen.ohneAbheben) ctx.zeiger('pointerup', 9, 'mouse', zx, zy);
        return g;
    }

    function alphaUm(canvas, x, y) {
        var dpr = B.dpr || 1, max = 0;
        for (var dx = -2; dx <= 2; dx++) {
            for (var dy = -2; dy <= 2; dy++) {
                var d = canvas.getContext('2d').getImageData(Math.round((x + dx) * dpr), Math.round((y + dy) * dpr), 1, 1).data;
                max = Math.max(max, d[3]);
            }
        }
        return max > 100;
    }

    // ------------------------------------------------------------------
    function strichDoppelt() {
        ctx.oeffnen();
        var f = [];
        var id = strich(100, 100, 200, 100);
        var vor = element(id);
        var breite = vor.breite, x0 = vor.punkte[0][0], x1 = vor.punkte[vor.punkte.length - 1][0], y = vor.punkte[0][1];
        lasso(80, 80, 220, 120);
        if (B.auswahl.length !== 1) return { ok: false, detail: 'Strich nicht gewählt' };
        var undoVor = B.undoStapel.length;
        var g = skalieren(2);
        var s = element(id);
        if (!s) return { ok: false, detail: 'Element weg' };
        if (!nah(s.breite, breite * 2)) f.push('Strichbreite ' + s.breite + ' statt ' + (breite * 2));
        if (!nah(s.punkte[0][0], g.cx + (x0 - g.cx) * 2) || !nah(s.punkte[0][1], g.cy + (y - g.cy) * 2)) f.push('Anfangspunkt falsch');
        if (!nah(s.punkte[s.punkte.length - 1][0], g.cx + (x1 - g.cx) * 2)) f.push('Endpunkt falsch');
        if (B.undoStapel.length !== undoVor + 1) f.push('Undo-Schritte: ' + (B.undoStapel.length - undoVor));
        if (B.auswahl.length !== 1 || B.auswahl[0] !== id) f.push('Auswahl nicht erhalten');
        if (B._ziehen) f.push('_ziehen nicht beendet');
        var r = B.auswahlRahmen();
        if (!nah(r.x + 8, g.cx, 0.01) || !nah(r.y + 8, g.cy, 0.01)) f.push('Festecke hat sich bewegt');
        B.undo();
        var z = element(id);
        if (!z || !nah(z.breite, breite) || !nah(z.punkte[0][0], x0)) f.push('Strg+Z stellt nicht wieder her');
        return ergebnis(f);
    }

    function kleinerUndText() {
        ctx.oeffnen();
        var f = [];
        var a = strich(100, 100, 200, 160);
        var t = text(120, 200, 'Hallo Tafel');
        var E = window.CBDBoardElemente;
        var breite = element(a).breite, schrift = E.schriftPx(element(t).breite);
        lasso(60, 60, 500, 300);
        if (B.auswahl.length !== 2) return { ok: false, detail: 'Auswahl: ' + B.auswahl.length };
        var undoVor = B.undoStapel.length;
        skalieren(1.5);
        if (!nah(element(a).breite, breite * 1.5)) f.push('Strichbreite ' + element(a).breite);
        var neu = E.schriftPx(element(t).breite);
        if (Math.abs(neu - schrift * 1.5) > 1) f.push('Schrift ' + neu + ' statt ' + (schrift * 1.5));
        skalieren(0.5);
        if (!nah(element(a).breite, breite * 0.75)) f.push('nach 0,5: Strichbreite ' + element(a).breite);
        if (B.undoStapel.length !== undoVor + 2) f.push('Undo-Schritte: ' + (B.undoStapel.length - undoVor));
        return ergebnis(f);
    }

    function antippenUndVerschieben() {
        ctx.oeffnen();
        var f = [];
        var id = strich(100, 100, 300, 200);
        lasso(60, 60, 340, 240);
        var undoVor = B.undoStapel.length;
        var g = griffUntenRechts();
        ctx.zeiger('pointerdown', 9, 'mouse', g.gx, g.gy);
        ctx.zeiger('pointerup', 9, 'mouse', g.gx, g.gy);
        if (B.undoStapel.length !== undoVor) f.push('Antippen legt Undo-Schritt an');
        if (B.auswahl.length !== 1) f.push('Antippen hebt die Auswahl auf');
        // Anfasser sichtbar, aber nur auf der Auswahl-Ebene
        if (!alphaUm(B.auswahlCanvas, g.gx, g.gy)) f.push('Anfasser nicht gezeichnet');
        // Mitte des Rahmens: verschieben, Breite bleibt
        var breite = element(id).breite, x0 = element(id).punkte[0][0];
        ctx.zeiger('pointerdown', 9, 'mouse', 200, 150);
        ctx.zeiger('pointermove', 9, 'mouse', 230, 150);
        ctx.zeiger('pointerup', 9, 'mouse', 230, 150);
        if (!nah(element(id).punkte[0][0], x0 + 30)) f.push('Mitte verschiebt nicht');
        if (!nah(element(id).breite, breite)) f.push('Verschieben ändert die Breite');
        // Im Drehmodus kein Skalieren
        B.auswahlDrehenStarten();
        if (B._skalierGriff(B.auswahlRahmen().x, B.auswahlRahmen().y)) f.push('Anfasser im Drehmodus aktiv');
        B._drehenAbbrechen();
        return ergebnis(f);
    }

    function pinchVerwirft() {
        ctx.oeffnen();
        var f = [];
        var id = strich(100, 100, 300, 200);
        var breite = element(id).breite;
        lasso(60, 60, 340, 240);
        var undoVor = B.undoStapel.length;
        B.setTool('lasso');
        var g = griffUntenRechts();
        ctx.zeiger('pointerdown', 20, 'touch', g.gx, g.gy);
        ctx.zeiger('pointermove', 20, 'touch', g.gx + 60, g.gy + 40);
        ctx.zeiger('pointerdown', 21, 'touch', 500, 400); // zweiter Finger
        ctx.zeiger('pointerup', 21, 'touch', 500, 400);
        ctx.zeiger('pointerup', 20, 'touch', g.gx + 60, g.gy + 40);
        if (!nah(element(id).breite, breite)) f.push('Breite nach Pinch: ' + element(id).breite);
        if (B.undoStapel.length !== undoVor) f.push('Undo-Rest: ' + (B.undoStapel.length - undoVor));
        if (B._ziehen) f.push('_ziehen bleibt hängen');
        return ergebnis(f);
    }

    window.__zusatzTests = function(c) {
        if (typeof vorherSync === 'function') vorherSync(c);
        ctx = c;
        var p = c.pruefe;
        p('3.1.151: Anfasser ziehen skaliert ×2 um die Gegenecke, Strichbreite wächst mit - 1 Undo, Auswahl bleibt', strichDoppelt);
        p('3.1.151: Strich + Text größer und kleiner, Schrift wächst mit', kleinerUndText);
        p('3.1.151: Antippen ohne Undo, Anfasser sichtbar, Mitte verschiebt, nicht im Drehmodus', antippenUndVerschieben);
        p('3.1.151: Pinch verwirft das Skalieren (kein Undo-Rest)', pinchVerwirft);
    };
})();
