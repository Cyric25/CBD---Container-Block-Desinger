/**
 * Server-Side PDF Generation for Container Block Designer
 *
 * Hybrid approach:
 * 1. Expand all collapsed blocks (including nested)
 * 2. Extract clean HTML per block
 * 3. Convert KaTeX formulas to rendered HTML
 * 4. Screenshot only interactive elements (modular-blocks)
 * 5. Send structured data to server (mPDF renders the PDF)
 * 6. Restore original collapsed states
 *
 * @package ContainerBlockDesigner
 * @since 3.0.0
 */

(function () {
    'use strict';

    var $ = window.jQuery || window.$;
    if (!$) {
        console.error('[CBD PDF] jQuery not available');
        return;
    }

    // AP-2.9: Theme-Farben fuer die UI-Chrome dieses Skripts (Fortschritts-
    // Overlay in createProgressOverlay() weiter unten). Gleiches Muster wie
    // in floating-pdf-button.js: getComputedStyle einmalig beim Laden lesen,
    // Fallback ist der bisherige Literalwert. Betrifft NICHT die separate
    // collectCSSVariables()-Funktion weiter unten (bestehender, von diesem
    // AP nicht behobener Code mit abweichenden Variablennamen, siehe
    // Uebergabenotiz AP-2.9).
    var rootStyles = getComputedStyle(document.documentElement);
    var colorUiSurface = rootStyles.getPropertyValue('--color-ui-surface').trim() || '#e24614';
    var colorBackground = rootStyles.getPropertyValue('--color-background').trim() || '#ffffff';
    var colorBorderLight = rootStyles.getPropertyValue('--color-border-light').trim() || '#eeeeee';
    var colorTextMuted = rootStyles.getPropertyValue('--color-text-muted').trim() || '#666666';
    // AP-2.2: Text auf der orangen Akzentflaeche. NICHT --color-background
    // nehmen - die wird im Darkmode dunkel, waehrend die Akzentflaeche hell
    // bleibt; genau dieser Kontrastfehler ist in floating-pdf-button.js schon
    // einmal aufgetreten (CLAUDE.md, Abschnitt "Darkmode"). Diese Variable ist
    // in beiden Modi #ffffff.
    var colorOnAccent = rootStyles.getPropertyValue('--color-text-on-accent').trim() || '#ffffff';
    // AP-2.2: Textfarbe im Overlay-Kasten. Muss aus DERSELBEN Momentaufnahme
    // stammen wie colorBackground oben, sonst laufen Flaeche und Schrift
    // auseinander: Wer die Seite hell laedt und dann auf dunkel umschaltet,
    // haette sonst eine weisse Flaeche (gelesener Wert) mit heller,
    // vererbter Schrift darauf - praktisch unlesbar. Live im Dunkelmodus
    // gesehen und deshalb ergaenzt.
    var colorTextPrimary = rootStyles.getPropertyValue('--color-text-primary').trim() || '#333333';

    // iOS detection
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    // AP-2.3: Cache class_id -> Zeichnungen-Array, gueltig fuer EINEN
    // Export-Lauf (zurueckgesetzt am Anfang jedes cbdPDFExportServerSide()-
    // Aufrufs, siehe dort). Container werden sequentiell blockweise verarbeitet
    // (processBlocksSequentially/processOneBlock) - injectServerDrawings()
    // wird also PRO AUSGEWAEHLTEM TOP-LEVEL-CONTAINER erneut aufgerufen, nicht
    // nur einmal fuer den ganzen Export. Ohne diesen ueber alle Bloecke
    // geteilten Cache waeren zwei ausgewaehlte Container mit identischer
    // class_id zwei getrennte AJAX-Aufrufe (einer je processOneBlock-
    // Durchlauf) - das verletzt das Akzeptanzkriterium "GENAU EIN Aufruf je
    // class_id, nicht einer je Container". Die sequentielle Verarbeitung
    // macht ein einfaches synchrones Cache-Objekt ausreichend: Bis Block 2
    // dran ist, ist die Anfrage von Block 1 fuer dieselbe class_id laengst
    // abgeschlossen (Erfolg oder Fehler wird ebenfalls gecacht, damit eine
    // nicht zugreifbare/fehlerhafte class_id nicht bei jedem weiteren
    // Container erneut angefragt wird).
    var serverDrawingsCache = {};

    // N2 (PLAN-Nachtraege-Klassenmodus.md, Diagnose docs/diagnose-pdf-formeln.md):
    // Ergebnis des ersten foreignObjectRendering-Versuchs, gemerkt fuer den
    // ganzen Seitenaufruf. Liefert html2canvas mit foreignObjectRendering: true
    // eine leere Leinwand, ist das eine Eigenschaft des Browsers, nicht der
    // einzelnen Formel - der Versuch schlaegt dann fuer JEDE Formel fehl und
    // kostet trotzdem jedes Mal mehrere Sekunden. Ohne dieses Merken zahlt jede
    // Formel den aussichtslosen Versuch erneut; genau daran hing die gemessene
    // Exportdauer von mehreren Minuten fuer eine einzige Seite.
    var foRenderingLiefertLeerbild = false;

    // N4a: Einmal je Seitenaufruf gemeldet, dass der gepolsterte Capture mit
    // Zuschnitt gelaufen ist. Bewusst NICHT hinter window.cbdDebug - diese
    // Zeile existiert nur im reparierten Code und ist damit der Beleg, dass
    // er laeuft (die HTTP-Cache-Falle macht transferSize dafuer untauglich,
    // siehe CLAUDE.md, Abschnitt "PDF-Export").
    var inlineZuschnittGemeldet = false;

    // AP-1.2: Einmal je Seitenaufruf gemeldet, dass die Formeln im Klon auf
    // volle Deckkraft gesetzt werden. Aus demselben Grund wie oben bewusst
    // NICHT hinter window.cbdDebug.
    var formelDeckkraftGemeldet = false;

    // AP-2.2: Einmal je Seitenaufruf gemeldet, dass das Overlay nach fertigem
    // PDF eine Download-Schaltflaeche zeigt. Aus demselben Grund wie oben
    // bewusst NICHT hinter window.cbdDebug.
    var downloadSchaltflaecheGemeldet = false;

    // =====================================================================
    // MathJax (AP-1.1 aus PLAN-Formeln-als-Vektor-im-PDF.md)
    // =====================================================================

    // Einmal je Seitenaufruf: das Versprechen des Nachladens. Solange es
    // null ist, wurde MathJax nie angefordert - und genau das ist der
    // Normalfall, denn ein gewoehnlicher Seitenaufruf ruft ladeMathJax()
    // nicht auf.
    var mathJaxVersprechen = null;

    // Formelfarben dieses Exportlaufs, gemessen VOR jeder Veraenderung am
    // DOM (siehe sammleFormelfarben()). Wird bei jedem Export neu gefuellt.
    var formelfarbenKarte = null;

    // Einmal je Seitenaufruf melden, dass der Vektorweg abgeschaltet ist.
    var vektorAusGemeldet = false;
    var mathJaxGemeldet = false;

    /**
     * Laedt MathJax mit SVG-Ausgabe nach - ausschliesslich beim PDF-Export.
     *
     * Warum ueberhaupt: html2canvas rastert die Bildschirmdarstellung, statt
     * die Formel zu setzen. Jeder Formelfehler der letzten vier Vorhaben
     * stammt aus dieser einen Entscheidung (siehe CLAUDE.md, Abschnitte N2,
     * N4 und "Der Bruchstrich und der Bibliothekstausch"). MathJax setzt die
     * Formel und gibt SVG aus - eine Quelle statt zweier.
     *
     * Warum erst beim Export: Der normale Seitenaufruf soll sich nicht
     * aendern. KaTeX bleibt fuer den Bildschirm zustaendig; MathJax kommt nur
     * dazu, wenn wirklich exportiert wird, und dann einmal je Seitenaufruf.
     *
     * DREI EINSTELLUNGEN, DIE NICHT WEGDUERFEN:
     *
     * 1. `startup.typeset: false` und leere Delimiter-Listen.
     *    Ohne sie durchsucht MathJax beim Laden das ganze Dokument und
     *    fasst die von KaTeX bereits gerenderten Formeln ein zweites Mal an
     *    - sichtbares Springen der Seite mitten im Export.
     *
     * 2. `loader.paths.fonts` auf das lokale Verzeichnis.
     *    **Das ist die wichtigste Zeile dieser Funktion.** MathJax 4 hat die
     *    Schriften aus dem Hauptbuendel ausgelagert und laedt fehlende
     *    Zeichen zur Laufzeit nach - die Voreinstellung dafuer ist
     *    `https://cdn.jsdelivr.net/npm/@mathjax`. Gemessen: `oe`, `ue`, `Oe`
     *    in \text{} loesen genau das aus. Ein "Loesung" in einer Formel
     *    haette also stillschweigend einen Drittanbieter kontaktiert - auf
     *    einer deutschsprachigen Seite praktisch garantiert, und dem
     *    Betreiber im Betrieb nicht sichtbar. Mit dem lokalen Pfad ist der
     *    Weg fail-closed: Fehlt eine Schriftdatei, scheitert das Setzen
     *    dieser einen Formel und sie faellt auf den Rasterweg zurueck.
     *    **Wer diese Zeile entfernt, oeffnet eine DSGVO-Luecke.**
     *    Einzelheiten: assets/vendor/mathjax/HERKUNFT.md
     *
     * 3. `svg.fontCache: 'none'`.
     *    Jeder Glyph wird ein eigenes <path> statt einer <use>-Referenz auf
     *    einen <defs>-Block. Zwingend, denn CBD_SVG_Sanitizer laesst <use>
     *    und xlink:href **nicht** durch (bewusst - xlink:href kann auf
     *    fremde Dokumente zeigen). Mit 'local' kaemen die Formeln leer im
     *    PDF an.
     *
     * @return {Promise} erfuellt, sobald MathJax.tex2svg benutzbar ist
     */
    /**
     * Ein Skript per <script>-Element einreihen, als Versprechen.
     * @param {string} url
     * @return {Promise}
     */
    function ladeSkript(url) {
        return new Promise(function (erfuellen, ablehnen) {
            var s = document.createElement('script');
            s.src = url;
            s.async = false;   // Reihenfolge einhalten
            s.onload = function () { erfuellen(url); };
            s.onerror = function () {
                ablehnen(new Error('Skript nicht ladbar: ' + url));
            };
            document.head.appendChild(s);
        });
    }

    /**
     * Deutsche Sonderzeichen, die MathJax aus einer nachgeladenen
     * Schriftdatei holen muss. Gemessen, nicht geraten (AP-1.3): Sie sind
     * die EINZIGEN Ausloeser im gesamten Formelbestand der Website.
     */
    var AUFWAERM_ZEICHEN = '\u00e4\u00f6\u00fc\u00c4\u00d6\u00dc\u00df';

    /**
     * Waermt die drei Schriftlagen einmal je Seitenaufruf auf.
     *
     * DER GRUND, IN AP-2.2 GEMESSEN: MathJax wirft `retry` nicht einmal je
     * Schriftdatei, sondern beim ERSTEN KONTAKT MIT JEDEM ZEICHEN je
     * Schriftlage - obwohl die Datei laengst geladen und registriert ist.
     * Eine Formel, die mehrere solcher Zeichen zugleich einfuehrt, braucht
     * also mehrere Anlaeufe. Die Wiederholung in setzeFormelAlsSvg() ist
     * dafuer bewusst knapp gehalten (sie soll keine kaputte Formel minutenlang
     * durchprobieren), und genau daran ist beim Bauen dieses APs eine echte
     * Formel gescheitert:
     *
     *   E_{\text{Membran}} = E_{\text{aussen}} - ... - pH_{aussen}
     *
     * Sie fuehrt das scharfe s aufrecht UND kursiv zugleich ein, brauchte drei Anlaeufe
     * und fiel deshalb als einzige Formel der Seite auf den Rasterweg
     * zurueck. Schlimmer noch: ein \textbf{} mit Umlaut kam auch nach ZWANZIG
     * Anlaeufen nicht durch, solange die aufrechte Lage kalt war.
     *
     * Nach dem Aufwaermen gelingt jeder dieser Faelle im ERSTEN Anlauf -
     * auch der bis dahin unerreichbare Fettsatz. Kosten: einmalig rund
     * 135 ms je Seitenaufruf, gemessen, gegen bis zu einer verlorenen
     * Formel je Schriftlage.
     *
     * Die Saetze werden nur erzeugt und weggeworfen; sie beruehren das
     * Dokument nicht.
     *
     * @return {string} kurze Bilanz fuer die Konsolenzeile
     */
    function waermeSchriftenAuf() {
        var lagen = [
            ['aufrecht', '\\text{' + AUFWAERM_ZEICHEN + '}'],
            ['kursiv', '\\textit{' + AUFWAERM_ZEICHEN + '}'],
            ['fett', '\\textbf{' + AUFWAERM_ZEICHEN + '}']
        ];
        var bilanz = [];
        for (var i = 0; i < lagen.length; i++) {
            var gelungen = false;
            // Ein Anlauf je Zeichen plus einer - mehr kann es der Messung
            // nach nicht brauchen, und eine feste Obergrenze verhindert eine
            // Endlosschleife, falls sich MathJax kuenftig anders verhaelt.
            for (var v = 0; v < AUFWAERM_ZEICHEN.length + 2 && !gelungen; v++) {
                try {
                    window.MathJax.tex2svg(lagen[i][1], { display: false });
                    gelungen = true;
                } catch (e) { /* retry - genau dafuer ist die Schleife da */ }
            }
            bilanz.push(lagen[i][0] + (gelungen ? '' : ' OFFEN'));
        }
        return bilanz.join(', ');
    }

    /**
     * Ist der Vektorweg eingeschaltet? (Option `cbd_formeln_als_vektor`)
     *
     * FAIL-OPEN, mit Absicht: Nur ein ausdrueckliches `false` schaltet ab.
     * `cbdPDFData` wird an ZWEI unabhaengigen Stellen lokalisiert
     * (class-cbd-block-registration.php und class-cbd-classroom.php), und
     * genau diese Doppelung hat bei `pageId` schon einmal dazu gefuehrt,
     * dass ein Wert auf gewoehnlichen Seiten fehlte. Wuerde ein fehlender
     * Wert hier als "aus" gelten, schaltete ein vergessener Eintrag den
     * Regelweg still ab - der schlimmere Fehler.
     *
     * Der Wert kommt VERSCHACHTELT unter `optionen`, damit
     * wp_localize_script() ihn nicht in eine Zeichenkette giesst: Aus einer
     * 0 der obersten Ebene wuerde "0", und das ist in JavaScript wahr.
     *
     * @return {boolean}
     */
    function vektorwegEingeschaltet() {
        return !(typeof cbdPDFData !== 'undefined'
            && cbdPDFData.optionen
            && cbdPDFData.optionen.formelnAlsVektor === false);
    }

    function ladeMathJax() {
        if (mathJaxVersprechen) {
            return mathJaxVersprechen;
        }

        mathJaxVersprechen = new Promise(function (erfuellen, ablehnen) {
            if (window.MathJax && window.MathJax.tex2svg) {
                erfuellen(window.MathJax);
                return;
            }

            var basis = (window.cbdPDFData && cbdPDFData.pluginUrl)
                ? cbdPDFData.pluginUrl.replace(/\/+$/, '')
                : null;
            if (!basis) {
                ablehnen(new Error('cbdPDFData.pluginUrl fehlt - MathJax nicht ladbar'));
                return;
            }
            var verzeichnis = basis + '/assets/vendor/mathjax';

            // Muss VOR dem Laden stehen: MathJax liest window.MathJax beim Start.
            window.MathJax = {
                startup: { typeset: false },
                svg: {
                    fontCache: 'none',
                    // FUENFTE Pflichteinstellung, im Review von Phase 1
                    // gefunden - und die folgenreichste.
                    //
                    // MathJax 4 bricht Inline-Mathematik standardmaessig um
                    // (`linebreaks: {inline: true, width: "100%"}`). Passt
                    // eine Formel nicht in die angenommene Breite, gibt es
                    // statt EINER <svg>-Wurzel MEHRERE nebeneinander - eine
                    // je Zeile. Wer davon die erste nimmt, verliert den Rest.
                    //
                    // Gemessen an `\text{Ag}^+ + e^- \rightleftharpoons
                    // \text{Ag}`: display:true -> 1 Wurzel, 9 Pfade;
                    // display:false -> 3 Wurzeln, davon 3 Pfade in der
                    // ersten. Auf der Pruefseite waren 10 von 22
                    // Inline-Formeln betroffen.
                    //
                    // Das ist ein STILLER Fehler: kein merror, keine
                    // Ausnahme, kein Log - der Export meldet Erfolg und
                    // liefert eine mathematisch falsche Formel. "Ag+" statt
                    // "Ag+ + e- -> Ag" ist schlimmer als eine Luecke.
                    //
                    // Im PDF gibt es keinen Grund umzubrechen: Jede Formel
                    // wird einzeln gesetzt und als geschlossenes Bild in den
                    // Text gestellt; den Zeilenumbruch besorgt mPDF.
                    linebreaks: { inline: false }
                },
                tex: { inlineMath: [], displayMath: [] },
                loader: { paths: { fonts: verzeichnis + '/fonts' } },
                // Vierte Pflichteinstellung, beim Bauen von AP-1.1 gefunden:
                // MathJax 4 erzeugt zu jeder Formel Sprachausgabe fuer
                // Screenreader und startet dafuer einen Worker aus
                // `[mathjax]/sre/speech-worker.js`. Diese Datei liefern wir
                // nicht mit (sie gehoert zum Sprachpaket, das der Export
                // nicht braucht). Ohne die Abschaltung passiert Folgendes:
                // Der Worker laeuft in einen 404, und `tex2svgPromise()`
                // wird **nie erfuellt** - das Setzen haengt still, ohne
                // Fehler beim Aufrufer. Live gemessen: Ein Aufruf blieb
                // ueber 45 s unerledigt.
                // Fuer den PDF-Weg ist Sprachausgabe ohnehin sinnlos: Was
                // hier entsteht, ist ein Vektorbild im PDF, kein bedienbares
                // Element im Browser. Die Barrierefreiheit der Website
                // haengt an KaTeX im Frontend und bleibt unberuehrt.
                options: {
                    enableSpeech: false,
                    enableEnrichment: false,
                    enableMenu: false
                }
            };

            ladeSkript(verzeichnis + '/tex-svg.js').then(function () {
                var start = window.MathJax && window.MathJax.startup;
                if (!start || !start.promise) {
                    return Promise.reject(new Error('MathJax geladen, aber startup.promise fehlt'));
                }
                return start.promise;
            }).then(function () {
                // Schrifterweiterungen SELBST einreihen, statt MathJax sie
                // nachladen zu lassen. Zwei Gruende, beide gemessen:
                //
                // 1. MathJax' eigener Nachlader scheitert an diesen Dateien.
                //    Die Datei wird korrekt ausgeliefert (HTTP 200,
                //    text/javascript, volle Groesse), von Hand ausgefuehrt
                //    registriert sie ihre Glyphen anstandslos - der Loader
                //    meldet trotzdem "dynamic file 'latin' failed to load",
                //    und `tex2svgPromise()` wird dann **nie erfuellt**. Ein
                //    Aufruf blieb ueber 45 s unerledigt, ohne Fehler beim
                //    Aufrufer.
                // 2. Selbst geladen gibt es die Nachladewege gar nicht mehr,
                //    an denen die CDN-Voreinstellung haengt. Der Weg ist
                //    damit nicht nur fail-closed, sondern hat die
                //    Fehlerquelle nicht.
                //
                // WELCHE Dateien hier stehen muessen, ist GEMESSEN, nicht
                // geraten (AP-1.3): Der gesamte Formelbestand der Website
                // wurde ausgewertet - 5655 Vorkommen, 3096 eindeutige
                // Formeln auf 246 Seiten, 16 verschiedene Sonderzeichen -
                // und MathJax hat selbst benannt, welche Dateien es dafuer
                // anfordert. Es sind genau diese drei:
                //
                //   latin    aufrecht  (\text{ae}, \mathrm{...})
                //   latin-b  fett      (\mathbf, \textbf)
                //   latin-i  kursiv    (Sonderzeichen im Mathe-Modus)
                //
                // Ausloeser sind ausschliesslich die deutschen Umlaute und
                // ss. Alles andere im Bestand - °, →, ⇌, ≡, ‡, µ, α, β,
                // Tiefstellungen - steckt bereits im Grundbestand von
                // tex-svg.js (85 von 100 Pruefungen liefen ohne Nachladung).
                //
                // Wer neue Sonderzeichen in Formeln einfuehrt (kyrillisch,
                // hebraeisch, Braille), muss die Liste erweitern. Das
                // Verfahren dafuer steht in docs/inventar-formeln.md:
                // MathJax anfordern lassen, nicht raten.
                var erweiterungen = ['latin', 'latin-b', 'latin-i'];
                return Promise.all(erweiterungen.map(function (name) {
                    return ladeSkript(verzeichnis + '/fonts/mathjax-newcm-font/svg/dynamic/'
                        + name + '.js');
                }));
            }).then(function () {
                var warm = waermeSchriftenAuf();
                if (!mathJaxGemeldet) {
                    mathJaxGemeldet = true;
                    console.log('[CBD PDF] MathJax mit SVG-Ausgabe nachgeladen ' +
                        '(nur fuer den Export, Schriften lokal und vorab, AP-1.1). ' +
                        'Aufwaermen: ' + warm + ' (AP-2.2).');
                }
                erfuellen(window.MathJax);
            }).catch(ablehnen);
        });

        // Ein Fehlschlag darf nicht dauerhaft blockieren: beim naechsten
        // Aufruf wird erneut versucht.
        mathJaxVersprechen.catch(function () { mathJaxVersprechen = null; });

        return mathJaxVersprechen;
    }

    // Von aussen erreichbar fuer Messungen und Abnahmen (AP-1.1 bis AP-2.2).
    // Seit AP-2.2 ruft der Export die Funktion selbst auf - ein Aufruf von
    // aussen ist nur noch fuers Pruefen noetig und wegen des gemerkten
    // Versprechens folgenlos.
    window.cbdLadeMathJax = ladeMathJax;

    /**
     * 1 ex der Formelschrift in px - GEMESSEN, nicht geschaetzt.
     *
     * MathJax gibt Breite, Hoehe und Grundlinienversatz in `ex` an. mPDF
     * kennt die Einheit nicht und setzt die Grafik dann riesig (im Versuch
     * fuellte EINE Formel drei Viertel einer A4-Seite und verdraengte den
     * Folgetext). Der Umrechnungsfaktor haengt an der Schrift des jeweiligen
     * Elements und wird deshalb dort gemessen, statt als Konstante zu raten.
     *
     * @param {Element} el
     * @return {number} px je ex
     */
    function exInPx(el) {
        try {
            var probe = el.ownerDocument.createElement('div');
            probe.style.cssText = 'position:absolute;visibility:hidden;' +
                'width:1ex;height:1ex;padding:0;border:0;';
            el.appendChild(probe);
            var px = probe.getBoundingClientRect().height;
            el.removeChild(probe);
            if (px > 0.5 && px < 100) { return px; }
        } catch (e) { }
        // Ersatzwert: rund die halbe Schriftgroesse, so wie bei den meisten
        // Serifenschriften. Nur Notnagel - der Messweg oben greift praktisch
        // immer.
        var fs = parseFloat(el.ownerDocument.defaultView.getComputedStyle(el).fontSize);
        return (fs > 0 ? fs : 16) * 0.45;
    }

    /**
     * Loest verschachtelte <svg>-Elemente in gleichwertige <g transform>
     * auf.
     *
     * DRITTE PFLICHTUMFORMUNG, in AP-1.2 gefunden - sie stand nicht im Plan.
     * MathJax streckt Operatoren (\xrightarrow, \xleftarrow, \overbrace,
     * lange Pfeile) mit einem INNEREN <svg> samt eigenem viewBox:
     *
     *   <svg width="3237.1" height="188" x="0" y="156"
     *        viewBox="809.3 156 3237.1 188">
     *
     * **mPDF kann verschachtelte <svg> nicht** und laesst deren Inhalt
     * weg - gemessen an `\xrightarrow{\text{Oxidation}}`: 107 statt 427
     * Zeichenbefehle, im PDF blieb vom Pfeil ein Strichlein uebrig, die
     * Beschriftung fehlte ganz. Der Sanitizer ist unschuldig, er laesst das
     * Element durch (Pfadzahl vorher wie nachher 18).
     *
     * Ein solches Element ist gleichwertig zu
     *   translate(x, y) scale(w/vbW, h/vbH) translate(-vbX, -vbY)
     * Nach der Umformung: 427 Zeichenbefehle, Pfeil und Beschriftung
     * vollstaendig im PDF.
     *
     * @param {SVGElement} wurzel
     */
    function loeseVerschachtelteSvgAuf(wurzel) {
        var innere = wurzel.querySelectorAll('svg');
        for (var i = innere.length - 1; i >= 0; i--) {
            var s = innere[i];
            var x = parseFloat(s.getAttribute('x') || 0) || 0;
            var y = parseFloat(s.getAttribute('y') || 0) || 0;
            var w = parseFloat(s.getAttribute('width'));
            var h = parseFloat(s.getAttribute('height'));
            var vb = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(parseFloat);

            var tr;
            if (vb.length === 4 && w > 0 && h > 0 && vb[2] > 0 && vb[3] > 0) {
                var sx = w / vb[2];
                var sy = h / vb[3];

                // preserveAspectRatio beachten (Review Phase 1, Befund 9).
                //
                // Die Umrechnung mit zwei getrennten Faktoren ist nur fuer
                // `none` richtig. Fehlt das Attribut, gilt die SVG-Vorgabe
                // `xMidYMid meet`: gleichmaessige Skalierung mit dem
                // KLEINEREN Faktor, Rest zentriert.
                //
                // Ueber elf MathJax-Konstrukte gemessen ist immer
                // sx === sy === 1 - der Unterschied traegt heute also nichts
                // aus. Das ist aber Zufall der Erzeugung, keine Zusicherung:
                // Wer sich darauf verlaesst, baut auf Sand.
                var par = (s.getAttribute('preserveAspectRatio') || '').trim();
                var dx = 0, dy = 0;
                if (par !== 'none') {
                    var gleich = Math.min(sx, sy);
                    if (Math.abs(sx - sy) > 1e-9) {
                        // Rest zentrieren (xMidYMid; andere Ausrichtungen
                        // erzeugt MathJax nicht)
                        dx = (w - vb[2] * gleich) / 2;
                        dy = (h - vb[3] * gleich) / 2;
                        console.warn('[CBD PDF] verschachteltes <svg> mit ungleicher ' +
                            'Skalierung (' + sx.toFixed(3) + '/' + sy.toFixed(3) +
                            '), preserveAspectRatio="' + (par || 'xMidYMid meet') +
                            '" - gleichmaessig skaliert.');
                    }
                    sx = sy = gleich;
                }

                tr = 'translate(' + (x + dx) + ',' + (y + dy) + ') scale(' + sx + ',' +
                    sy + ') translate(' + (-vb[0]) + ',' + (-vb[1]) + ')';
            } else {
                tr = 'translate(' + x + ',' + y + ')';
            }

            var g = s.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('transform', tr);
            while (s.firstChild) { g.appendChild(s.firstChild); }
            s.parentNode.replaceChild(g, s);
        }
    }

    /**
     * Bereitet ein MathJax-SVG fuer mPDF auf. VIER Umformungen, jede Pflicht.
     *
     * Herausgezogen in AP-2.1, damit die Regeln an EINER Stelle stehen und
     * einzeln pruefbar sind (`tools/test-svg-aufbereitung.js`). Jede der vier
     * scheitert in mPDF **still** - ohne Fehler, ohne Platzhalter, ohne
     * Logzeile. Genau deshalb brauchen sie einen Ort und einen Harnisch.
     *
     * Die Funktion arbeitet auf dem uebergebenen Element (in place) und
     * bekommt alle Messwerte hereingereicht - sie liest selbst nichts aus
     * dem DOM. Nur so ist sie ohne Browser testbar.
     *
     * @param {SVGElement} svg   Wurzel-<svg> aus MathJax
     * @param {number}     proEx px je ex, GEMESSEN am Formelelement
     * @param {string}     farbe aufgeloeste Textfarbe dieses Blocks
     */
    function bereiteSvgFuerMpdfAuf(svg, proEx, farbe) {
        // ---------------------------------------------------------------
        // (1) currentColor -> aufgeloeste Blockfarbe
        //
        // mPDF kennt das Schluesselwort nicht: Es baut den Pfad und malt ihn
        // NICHT (PDF-Operator `n` statt `f`) - die Formel ist unsichtbar.
        //
        // Die Farbe wird JE FORMEL hereingereicht, nie fest eingetragen. Eine
        // pauschale Farbe war in diesem Projekt schon zweimal ein Fehler
        // (N4b) und plaettet alle Blockfarben auf einen Wert.
        // ---------------------------------------------------------------
        ['fill', 'stroke'].forEach(function (attr) {
            var treffer = svg.querySelectorAll('[' + attr + '="currentColor"]');
            for (var i = 0; i < treffer.length; i++) {
                treffer[i].setAttribute(attr, farbe);
            }
        });
        if (svg.getAttribute('fill') === 'currentColor') { svg.setAttribute('fill', farbe); }
        if (svg.getAttribute('stroke') === 'currentColor') { svg.setAttribute('stroke', farbe); }

        // Auch in `style`-Attributen - so verlangt es AP-2.1, und so stand es
        // bis AP-2.fix1 nicht im Code (AP-2.rev, Befund B4). MathJax 4
        // schreibt `currentColor` in dieser Konfiguration ausschliesslich als
        // Attribut; ueber alle sechs Fixtures nachgezaehlt. Der Fall tritt
        // heute also nicht ein - aber die serverseitige Notbremse wuerde eine
        // solche Formel abweisen, und weil der Vektorweg kein Rasterbild
        // mitschickt, bliebe nur der Ersatztext. Zwei Zeilen sind billiger.
        var alleKnoten = svg.querySelectorAll('*');
        for (var s = 0; s < alleKnoten.length; s++) {
            var wert = alleKnoten[s].getAttribute('style');
            if (wert && wert.indexOf('currentColor') !== -1) {
                alleKnoten[s].setAttribute('style', wert.replace(/currentColor/g, farbe));
            }
        }
        var eigenerStil = svg.getAttribute('style');
        if (eigenerStil && eigenerStil.indexOf('currentColor') !== -1) {
            svg.setAttribute('style', eigenerStil.replace(/currentColor/g, farbe));
        }

        // ---------------------------------------------------------------
        // (2) ex -> px
        //
        // mPDF versteht die Einheit nicht; eine einzige Formel fuellte im
        // Versuch drei Viertel einer A4-Seite und verdraengte den Folgetext.
        // ---------------------------------------------------------------
        var masse = {};
        ['width', 'height'].forEach(function (a) {
            var v = svg.getAttribute(a);
            var m = v && /^([\d.]+)ex$/.exec(v);
            if (m) {
                masse[a] = parseFloat(m[1]) * proEx;
                svg.setAttribute(a, masse[a].toFixed(2) + 'px');
            } else if (v && /^([\d.]+)px$/.test(v)) {
                masse[a] = parseFloat(v);
            }
        });

        // ---------------------------------------------------------------
        // (3) Grundlinie - nur MESSEN, nicht mehr am SVG herumschneiden
        //
        // VORGESCHICHTE, damit der Fehler nicht ein drittes Mal gemacht
        // wird. Drei Messungen an mPDF, die dritte hat die zweite widerlegt:
        //
        //   a) mPDF wertet `vertical-align` an einem inline <svg>
        //      UEBERHAUPT NICHT aus - weder in px noch in ex, middle,
        //      baseline oder Prozent. Alle sechs Varianten setzten die
        //      UNTERKANTE des Kastens exakt auf die Textgrundlinie
        //      (Abweichung 0,00 pt). Dasselbe gilt fuer `margin-bottom`.
        //      Gemessen in AP-2.1, in AP-2.2 bestaetigt.
        //
        //   b) AP-2.1 schloss daraus: den Kasten unten um die
        //      Grundlinientiefe kuerzen, dann IST die Unterkante die
        //      Formelgrundlinie; die Unterlaengen ragen darunter hinaus.
        //      Grundlage war die Messung "mPDF beschneidet nicht".
        //
        //   c) DIESE MESSUNG WAR FALSCH. Sie zaehlte Zeichenobjekte im
        //      PDF-Inhaltsstrom - die stehen auch dann darin, wenn sie
        //      beschnitten sind. Am Bild nachgesehen: mPDF beschneidet
        //      sehr wohl an der viewBox. Im Vollexport der Seite 1676 war
        //      der NENNER des Inline-Bruchs `L = 1/R` abgeschnitten, vom
        //      `R` blieb ein Streifen. Isoliert nachgestellt: mit vollem
        //      Kasten vollstaendig, mit gekuerztem Kasten abgeschnitten.
        //
        // KONSEQUENZ: Am SVG wird nichts mehr gekuerzt. Die Ausrichtung
        // loest die Serverseite - sie setzt das SVG als
        // <img src="data:image/svg+xml;base64,...">, und an einem <img>
        // wertet mPDF `vertical-align` sehr wohl aus (gemessen: der Bruch
        // sitzt damit auf der Zeile, vollstaendig, ohne Beschnitt). mPDF
        // zeichnet ein solches <img> weiterhin VEKTORIELL - im Versuch
        // 0 Rasterbilder, 62 Zeichenobjekte.
        //
        // Hier wird `vertical-align` deshalb nur noch ENTFERNT. Die
        // Ausrichtung entscheidet die Serverseite, indem sie das SVG als
        // <img style="vertical-align:middle"> setzt - Naeheres samt
        // Messreihe in CBD_PDF_Generator::insert_formula_image().
        //
        // Stehenlassen waere schlimmer als entfernen: Die Angabe sieht aus,
        // als wuerde sie etwas bewirken, tut es aber nicht.
        // ---------------------------------------------------------------
        var stil = svg.getAttribute('style') || '';
        stil = stil.replace(/vertical-align:\s*[^;]*;?\s*/g, '').trim();
        if (stil) { svg.setAttribute('style', stil); } else { svg.removeAttribute('style'); }

        // ---------------------------------------------------------------
        // (4) verschachtelte <svg> aufloesen
        // ---------------------------------------------------------------
        loeseVerschachtelteSvgAuf(svg);

        // ---------------------------------------------------------------
        // Ballast abwerfen: MathJax haengt an jeden Knoten
        // `data-semantic-*`- und `data-mml-node`-Attribute fuer die
        // Sprachausgabe. Sie machen rund zwei Drittel des Markups aus, gehen
        // durch die Leitung und zaehlen gegen die 400-KB-Grenze der
        // Nutzlast - im PDF haben sie keine Wirkung. Der Sanitizer wuerde
        // sie serverseitig ohnehin verwerfen; billiger ist es hier.
        //
        // (Der saubere Weg waere, sie gar nicht erst erzeugen zu lassen -
        // `enableSpeech`/`enableEnrichment` sind aber in MathJax 4 an dieser
        // Stelle keine gueltigen Optionen, siehe Review Phase 1, Befund 8.)
        // ---------------------------------------------------------------
        var alle = svg.querySelectorAll('*');
        for (var i = 0; i < alle.length; i++) {
            var n = alle[i];
            for (var j = n.attributes.length - 1; j >= 0; j--) {
                var name = n.attributes[j].name;
                if (name.indexOf('data-semantic') === 0 || name === 'data-mml-node'
                    || name === 'data-latex' || name === 'data-c'
                    || name === 'data-mjx-texclass') {
                    n.removeAttribute(name);
                }
            }
        }
    }

    /**
     * Textfarbe je Formel, EINMAL zu Beginn des Exports gemessen.
     *
     * DER FEHLER, DEN DAS VERHINDERT - im Dunkelmodus gemessen: Die Farbe
     * kommt aus `getComputedStyle(el).color` der LAUFENDEN Seite. Steht die
     * auf dunkel, ist das rgb(232,232,232) - im PDF also fast weisse Glyphen
     * auf weissem Papier. Am erzeugten PDF nachgezaehlt: 470 von 727
     * Zeichenobjekten unlesbar.
     *
     * Der Rasterweg hat das Problem nicht: Er malt in einem Klon, dem
     * `neutralisiereDarkmodeImKlon()` das Attribut `data-theme` abnimmt.
     * Einen solchen Klon gibt es hier nicht - MathJax setzt aus dem
     * LaTeX-Quelltext, nicht aus dem DOM.
     *
     * WARUM ZU BEGINN UND NICHT JE BLOCK - das ist der Kern:
     * Dasselbe Verfahren mitten im Lauf (je Block, in captureFormulaImages)
     * hat NICHT funktioniert. Gemessen: `data-theme` war nachweislich
     * entfernt (Attribut === null), und getComputedStyle lieferte trotzdem
     * weiter den Dunkelmodus-Wert - fuer 30 von 47 Formeln. Auch ein
     * erzwungener Reflow (`offsetHeight`) half nicht. Im ruhigen Zustand vor
     * dem Export dagegen liefert dieselbe Abfolge fuer ALLE Formeln den
     * Hellmodus-Wert. Deshalb wird hier gemessen, bevor `expandAllBlocks()`
     * das erste Inline-Stil setzt.
     *
     * Kein Flackern: Entfernen, Messen und Wiederherstellen liegen in EINEM
     * synchronen Block ohne Rueckkehr in die Ereignisschleife - der Browser
     * malt erst dazwischen. Ein Umschalten mit dazwischenliegendem `await`
     * waere sichtbar; genau das ist auf diesem Weg schon einmal vermieden
     * worden (N2).
     *
     * @param {jQuery} containerBlocks die zu exportierenden Bloecke
     */
    function sammleFormelfarben(containerBlocks) {
        formelfarbenKarte = new Map();

        var elemente = [];
        containerBlocks.each(function () {
            var treffer = this.querySelectorAll('.cbd-latex-formula');
            for (var i = 0; i < treffer.length; i++) { elemente.push(treffer[i]); }
        });
        if (!elemente.length) { return; }

        var wurzel = document.documentElement;
        var vorher = wurzel.getAttribute('data-theme');
        if (vorher === 'dark') { wurzel.removeAttribute('data-theme'); }

        for (var j = 0; j < elemente.length; j++) {
            var farbe = '';
            try {
                farbe = getComputedStyle(elemente[j]).color;
            } catch (e) { }
            formelfarbenKarte.set(elemente[j], farbe || '#333333');
        }

        if (vorher === 'dark') { wurzel.setAttribute('data-theme', vorher); }
    }

    /**
     * @param {Element} el
     * @return {string} gemessene Farbe, ersatzweise die Vorgabe
     */
    function formelfarbe(el) {
        if (formelfarbenKarte && formelfarbenKarte.has(el)) {
            return formelfarbenKarte.get(el);
        }
        // Kein Eintrag: Die Formel gehoerte nicht zur gemessenen Auswahl.
        // Dann lieber die Blockfarbe von jetzt als gar keine - im Hellmodus
        // ist sie richtig, im Dunkelmodus faellt es auf.
        try { return getComputedStyle(el).color || '#333333'; } catch (e) { }
        return '#333333';
    }

    /**
     * Setzt eine Formel mit MathJax und bereitet das SVG fuer mPDF auf.
     *
     * Drei Umformungen, alle drei Pflicht - jede von ihnen scheitert in mPDF
     * STILL, also ohne Fehlermeldung und ohne Platzhalter:
     *
     * 1. `currentColor` -> aufgeloeste Textfarbe DIESES Elements. mPDF kennt
     *    das Schluesselwort nicht und malt den Pfad dann gar nicht (PDF-
     *    Operator `n` statt `f`) - die Formel ist unsichtbar.
     *    **Die Farbe wird je Formel aus dem DOM gelesen, nie fest
     *    eingetragen.** Eine pauschale Farbe war in diesem Projekt schon
     *    zweimal ein Fehler (N4b) und plaettet alle Blockfarben auf einen
     *    Wert.
     * 2. `ex` -> `px` in width/height. Siehe exInPx().
     * 3. verschachtelte <svg> aufloesen. Siehe loeseVerschachtelteSvgAuf().
     *
     * @param {Object} item  {id, element, isDisplay}
     * @param {string} farbe im Hellmodus gemessene Textfarbe dieser Formel
     * @return {string|null} aufbereitetes SVG-Markup, oder null fuer den
     *         Rasterweg
     */
    function setzeFormelAlsSvg(item, farbe) {
        var el = item.element;
        var latex = el.getAttribute('data-latex');
        if (!latex) {
            // Der einzige Rueckfall, der frueher STILL war. Er kommt vor,
            // wenn eine Formel nicht von CBD_LaTeX_Parser stammt, sondern
            // clientseitig nachgerendert wurde.
            console.warn('[CBD PDF] Formel ohne data-latex, Rueckfall auf den ' +
                'Rasterweg: ' + (item.id || '(ohne id)'));
            return null;
        }

        try {
            // Beim ERSTEN Kontakt mit einem Zeichen aus einer nachgeladenen
            // Schriftdatei wirft MathJax einmalig "retry -- an asynchronous
            // action is required", obwohl die Daten laengst da sind. Ein
            // zweiter Aufruf gelingt dann. In AP-1.3 gemessen: 15 von 100
            // Proben beim ersten Durchgang, 0 beim zweiten - und alle 15
            // waren deutsche Umlaute oder ss.
            //
            // Ohne diese Wiederholung fiele je Seitenaufruf die erste Formel
            // mit Umlaut ohne Not auf den Rasterweg zurueck.
            //
            // DREI Anlaeufe statt zwei seit AP-2.2: Der Wurf kommt je
            // ZEICHEN und Schriftlage, nicht je Schriftdatei - eine Formel,
            // die mehrere neue Zeichen zugleich einfuehrt, braucht mehr als
            // einen zweiten Anlauf. Gemessen an einer echten Formel der
            // Seite 1676, die ss aufrecht und kursiv zugleich einfuehrt: drei
            // Anlaeufe. Das Aufwaermen in waermeSchriftenAuf() nimmt dem Fall
            // heute die Grundlage; die Wiederholung bleibt als Netz fuer
            // Zeichen ausserhalb der dortigen Liste. Bewusst NICHT hoeher:
            // eine Formel, die MathJax gar nicht setzen kann, soll schnell
            // auf den Rasterweg fallen statt lange zu probieren.
            var knoten = null;
            for (var versuch = 0; versuch < 3 && !knoten; versuch++) {
                try {
                    knoten = window.MathJax.tex2svg(latex, { display: !!item.isDisplay });
                } catch (wieder) {
                    if (versuch === 2 || !/retry/i.test(String(wieder))) { throw wieder; }
                }
            }
            if (!knoten) { return null; }
            if (knoten.querySelector('[data-mml-node="merror"], mjx-merror')) {
                console.warn('[CBD PDF] MathJax kann diese Formel nicht setzen, ' +
                    'Rueckfall auf den Rasterweg: ' + latex);
                return null;
            }

            // WAECHTER GEGEN STILLE VERSTUEMMELUNG (Review Phase 1, Befund 1).
            //
            // Zwei Faelle, die beide ein scheinbar gueltiges SVG liefern und
            // ohne diesen Waechter unbemerkt ins PDF wandern:
            //
            // 1. MEHRERE <svg>-Wurzeln. Sollte durch `linebreaks.inline =
            //    false` nicht mehr vorkommen - aber genau darauf hat sich der
            //    Durchstich verlassen, und genau da ist er hereingefallen.
            //    Der Waechter macht die Annahme pruefbar, statt sie zu
            //    glauben.
            // 2. NULL Zeichenobjekte - ein SVG mit korrekter Breite, aber
            //    ohne einen einzigen Pfad. Im PDF waere das eine unsichtbare
            //    Luecke, ohne merror und ohne Ausnahme.
            //
            //    ACHTUNG, die urspruengliche Begruendung war falsch (AP-2.rev,
            //    Befund B3): CJK-Zeichen sind KEIN Beispiel dafuer. Gemessen:
            //    `中文漢字` liefert 3 Pfade, `مرحبا` 4 - MathJax setzt dort
            //    Ersatzkaestchen, der Waechter greift also nicht und die
            //    Formel landet als Kaestchenreihe im PDF. Nur ein Emoji
            //    (`😀`) liefert wirklich 0 Pfade. Fuer den deutschsprachigen
            //    Bestand ohne Folge; wer CJK in Formeln braucht, muss den
            //    Waechter erweitern.
            //
            // In beiden Faellen ist der Rasterweg die bessere Antwort: Er
            // liefert die Formel, wenn auch als Bild.
            // NUR die WURZELN zaehlen, nicht jedes <svg> im Baum.
            //
            // Das war ein Fehler mit Ansage (AP-3.1): Der Waechter benutzte
            // `querySelectorAll('svg')`, und das findet auch die INNEREN
            // <svg>, mit denen MathJax gestreckte Operatoren baut - allen
            // voran `\xrightarrow`. Jede Formel mit einem beschrifteten
            // Pfeil galt damit als "zwei Wurzeln" und fiel auf den
            // Rasterweg zurueck. Im Bestand kommt `\xrightarrow` 89-mal vor.
            //
            // Bitter daran: Genau fuer diese Konstruktion ist in AP-1.2
            // loeseVerschachtelteSvgAuf() gebaut worden - der Waechter aus
            // AP-1.fix1 hat sie danach unerreichbar gemacht. Die Pruefseite
            // 1676 enthaelt keinen einzigen solchen Pfeil, deshalb ist es
            // dort nie aufgefallen. **Eine Abnahme braucht Seiten, auf denen
            // die gebauten Sonderfaelle wirklich vorkommen.**
            var alleSvg = knoten.querySelectorAll('svg');
            var wurzeln = [];
            for (var w = 0; w < alleSvg.length; w++) {
                var eltern = alleSvg[w].parentElement;
                if (!eltern || !eltern.closest || !eltern.closest('svg')) {
                    wurzeln.push(alleSvg[w]);
                }
            }
            if (wurzeln.length !== 1) {
                console.warn('[CBD PDF] MathJax lieferte ' + wurzeln.length +
                    ' SVG-Wurzeln statt einer (Zeilenumbruch?), Rueckfall auf ' +
                    'den Rasterweg: ' + latex);
                return null;
            }
            var svg = wurzeln[0];
            if (svg.querySelectorAll('path, rect').length === 0) {
                console.warn('[CBD PDF] MathJax lieferte ein SVG ohne ' +
                    'Zeichenobjekte, Rueckfall auf den Rasterweg: ' + latex);
                return null;
            }

            bereiteSvgFuerMpdfAuf(svg, exInPx(el), farbe || '#333333');

            return svg.outerHTML;
        } catch (e) {
            console.warn('[CBD PDF] MathJax-Satz fehlgeschlagen, Rueckfall auf ' +
                'den Rasterweg: ' + latex, e);
            return null;
        }
    }

    /**
     * Main export function - called by floating-pdf-button.js
     *
     * @param {jQuery|Array} containerBlocks jQuery collection or array of jQuery elements
     * @param {string} mode 'visual'|'print'|'text'
     * @param {number} quality Scale factor (only for screenshots of interactive elements)
     */
    window.cbdPDFExportServerSide = function (containerBlocks, mode, quality, includeDrawings) {
        mode = mode || 'visual';
        quality = quality || (isIOS ? 1 : 1.5);
        // AP-2.3: Vierter Parameter steuert, ob lokale ("Eigene Notizen") UND
        // serverseitige Zeichnungen (Tafelbilder) ins PDF eingefuegt werden.
        // Default true bei fehlendem/undefined Parameter erhaelt das bisherige
        // Verhalten bestehender Aufrufer (Apple-PDF-Weiche in
        // interactivity-store.js/interactivity-fallback.js, die den Parameter
        // nicht kennen).
        includeDrawings = (includeDrawings === undefined) ? true : !!includeDrawings;
        // Frischer Cache je Export-Lauf - siehe Kommentar bei der Deklaration
        // von serverDrawingsCache oben. Verhindert sowohl fehlende Aufrufe
        // (neue Zeichnung seit dem letzten Export uebersehen) als auch
        // unbegrenztes Wachstum ueber mehrere Exportlaeufe einer Sitzung.
        serverDrawingsCache = {};

        // Normalize to jQuery collection
        if (Array.isArray(containerBlocks)) {
            var $merged = $();
            for (var i = 0; i < containerBlocks.length; i++) {
                $merged = $merged.add(containerBlocks[i]);
            }
            containerBlocks = $merged;
        } else if (!containerBlocks.jquery) {
            containerBlocks = $(containerBlocks);
        }

        if (containerBlocks.length === 0) {
            alert('Keine Container-Blöcke zum Exportieren gefunden.');
            return false;
        }

        window.cbdDebug && console.log('[CBD PDF] Starting export:', containerBlocks.length, 'blocks, mode:', mode);

        // Show progress overlay
        var $overlay = createProgressOverlay(containerBlocks.length);
        $('body').append($overlay);

        // Die Formelfarben JETZT messen - vor jeder Veraenderung am DOM.
        // Warum nicht spaeter, je Block: siehe sammleFormelfarben().
        //
        // Nur wenn der Vektorweg ueberhaupt laeuft. Abgeschaltet soll der
        // Export sich verhalten wie vor diesem Vorhaben, und dazu gehoert,
        // dass gar nichts Zusaetzliches am DOM misst: Der Aufruf erzwingt
        // eine Stilberechnung, und im Vergleich zweier PDFs war genau EIN
        // Formelbild dadurch anders zugeschnitten (242x34 statt 2038x128).
        if (mode !== 'text' && vektorwegEingeschaltet()) {
            sammleFormelfarben(containerBlocks);
        } else {
            formelfarbenKarte = null;
        }

        // Step 1: Expand all collapsed blocks
        var collapsedStates = expandAllBlocks(containerBlocks);

        // AP-2.2: MathJax SOFORT anfordern, damit das Nachladen parallel zur
        // Aufklapp-Animation laeuft statt danach. Der Textmodus braucht es
        // nicht - dort gilt ohnehin der lesbare Ersatztext.
        //
        // Ein Fehlschlag bricht den Export NICHT ab: Ohne MathJax faellt
        // captureFormulaImages() fuer jede Formel auf den Rasterweg zurueck,
        // also auf genau das Verhalten vor diesem Vorhaben. Deshalb wird die
        // Ablehnung hier verschluckt und nur gemeldet.
        var mathJaxBereit;
        if (mode === 'text' || !vektorwegEingeschaltet()) {
            // Abgeschaltet: MathJax wird gar nicht erst geladen, und
            // captureFormulaImages() findet kein window.MathJax.tex2svg vor -
            // der Export verhaelt sich wie vor diesem Vorhaben.
            if (!vektorwegEingeschaltet() && !vektorAusGemeldet) {
                vektorAusGemeldet = true;
                console.log('[CBD PDF] Formeln als Vektor ist abgeschaltet ' +
                    '(Einstellung cbd_formeln_als_vektor) - Formeln werden gerastert.');
            }
            mathJaxBereit = Promise.resolve(null);
        } else {
            mathJaxBereit = ladeMathJax().catch(function (fehler) {
                console.warn('[CBD PDF] MathJax nicht ladbar - Formeln werden gerastert ' +
                    '(Rueckfall auf den Weg vor AP-2.2).', fehler);
                return null;
            });
        }

        // Step 2: Wait for expansion animation, then process
        setTimeout(function () {
            updateProgress($overlay, 0, containerBlocks.length, 'Formelsatz wird vorbereitet...');
            mathJaxBereit.then(function () {
                processBlocksSequentially(containerBlocks, mode, quality, includeDrawings, $overlay, collapsedStates);
            });
        }, 400);

        return true;
    };

    // =========================================================================
    // Block Expansion (reuse proven logic from old implementation)
    // =========================================================================

    /**
     * Container-Erkennung, wortgleich mit assets/js/classroom-page-filter.js.
     * Der zweite Teil faengt Container ohne data-wp-interactive ab.
     */
    var CONTAINER_SELEKTOR = '[data-wp-interactive="container-block-designer"], [data-stable-id^="cbd-"]';

    /**
     * Expand all collapsed blocks (including nested ones)
     * Returns array of states to restore later
     */
    function expandAllBlocks(containerBlocks) {
        var states = [];

        containerBlocks.each(function () {
            var $block = $(this);

            // Find ALL containers (including nested).
            //
            // N2: Bis dahin wurde ausschliesslich nach
            // [data-wp-interactive="container-block-designer"] gesucht. Dieses
            // Attribut traegt nur das interaktive Wurzelelement eines Containers -
            // ein Container ohne dieses Attribut bleibt zugeklappt, seine Formeln
            // haben dann Mass 0 und werden von der Groessenbremse in
            // captureFormulaImages() still uebersprungen; im PDF bleibt der
            // Textrueckfall stehen.
            //
            // Bewusst KEINE neue Erkennungsregel: Dies ist derselbe
            // Doppel-Selektor, den assets/js/classroom-page-filter.js bereits
            // benutzt, um Container-Bloecke einer Seite einzusammeln.
            var $allContainers = $block.find(CONTAINER_SELEKTOR);
            if ($block.is(CONTAINER_SELEKTOR)) {
                $allContainers = $allContainers.add($block);
            }

            $allContainers.each(function () {
                var $container = $(this);
                var $content = $container.find('.cbd-container-content').first();

                if ($content.length > 0) {
                    var computed = window.getComputedStyle($content[0]);
                    var isHidden = computed.display === 'none' ||
                        computed.visibility === 'hidden' ||
                        computed.maxHeight === '0px';

                    if (isHidden) {
                        states.push({
                            element: $content[0],
                            type: 'content',
                            display: $content[0].style.display,
                            visibility: $content[0].style.visibility,
                            maxHeight: $content[0].style.maxHeight,
                            overflow: $content[0].style.overflow,
                            height: $content[0].style.height,
                            opacity: $content[0].style.opacity
                        });

                        $content[0].style.setProperty('display', 'block', 'important');
                        $content[0].style.setProperty('visibility', 'visible', 'important');
                        $content[0].style.setProperty('opacity', '1', 'important');
                        $content[0].style.setProperty('max-height', 'none', 'important');
                        $content[0].style.setProperty('overflow', 'visible', 'important');
                        $content[0].style.setProperty('height', 'auto', 'important');
                    }
                }
            });

            // Expand <details> elements
            $block.find('details').each(function () {
                if (!this.open) {
                    states.push({ element: this, type: 'details', open: false });
                    this.open = true;
                }
            });

            // Note: Drawings (Tafelbilder/Notizen) are injected directly from
            // localStorage in processOneBlock() via injectDrawingsFromStorage()
        });

        return states;
    }

    /**
     * Restore original collapsed states
     */
    function restoreStates(states) {
        for (var i = 0; i < states.length; i++) {
            var s = states[i];
            if (s.type === 'details') {
                s.element.open = s.open;
            } else if (s.type === 'content') {
                var el = s.element;
                el.style.removeProperty('display');
                el.style.removeProperty('visibility');
                el.style.removeProperty('opacity');
                el.style.removeProperty('max-height');
                el.style.removeProperty('overflow');
                el.style.removeProperty('height');
                el.style.display = s.display || '';
                el.style.visibility = s.visibility || '';
                el.style.maxHeight = s.maxHeight || '';
                el.style.overflow = s.overflow || '';
                el.style.height = s.height || '';
                el.style.opacity = s.opacity || '';
            }
        }
    }

    // =========================================================================
    // Block Processing Pipeline
    // =========================================================================

    /**
     * Process blocks one by one (sequential to avoid memory issues on iOS)
     */
    function processBlocksSequentially(containerBlocks, mode, quality, includeDrawings, $overlay, collapsedStates) {
        var blocksData = [];
        var totalBlocks = containerBlocks.length;
        var currentIndex = 0;

        function processNext() {
            if (currentIndex >= totalBlocks) {
                // All blocks processed - restore states and send to server
                restoreStates(collapsedStates);
                updateProgress($overlay, totalBlocks, totalBlocks, 'PDF wird auf dem Server erstellt...');
                sendToServer(blocksData, mode, $overlay);
                return;
            }

            var $block = $(containerBlocks[currentIndex]);
            updateProgress($overlay, currentIndex + 1, totalBlocks, 'Block ' + (currentIndex + 1) + ' wird verarbeitet...');

            processOneBlock($block, mode, quality, includeDrawings, function (blockData) {
                blocksData.push(blockData);
                currentIndex++;
                // Use setTimeout to prevent UI freeze
                setTimeout(processNext, 50);
            });
        }

        processNext();
    }

    /**
     * Process a single block: extract HTML, formulas, and screenshots
     */
    function processOneBlock($block, mode, quality, includeDrawings, callback) {
        // Step 1: Find interactive elements FIRST and ensure they have IDs
        // (must happen before cloning so the IDs are included in the clone)
        var interactiveElements = findInteractiveElements($block);

        // Step 1b: Formel-IDs vergeben - ebenfalls VOR dem Klonen.
        //
        // N2: Bis dahin geschah das erst nach $block.clone(). Der Klon truege
        // dann leere id-Attribute und der Server koennte den Platzhalter keiner
        // Formel zuordnen. Praktisch trat das nicht ein, weil CBD_LaTeX_Parser
        // jede Formel bereits mit id ausliefert - fuer clientseitig
        // nachgerenderte Formeln ohne id waere die Falle aber zugeschnappt.
        // Dieselbe Reihenfolge gilt aus demselben Grund bereits fuer die
        // interaktiven Elemente in Schritt 1.
        var formulaElements = [];
        var formulaCounter = 0;
        $block.find('.cbd-latex-formula').each(function () {
            var el = this;
            if (!el.id) {
                el.id = 'cbd-pdf-formula-' + Date.now() + '-' + (formulaCounter++);
            }
            formulaElements.push({
                id: el.id,
                element: el,
                isDisplay: $(el).hasClass('cbd-latex-display')
            });
        });

        // Step 2: Clone block for HTML extraction (don't modify original)
        var $clone = $block.clone();

        // Remove interactive controls and unnecessary elements from clone
        $clone.find('.cbd-action-buttons').remove();
        $clone.find('.cbd-collapse-toggle').remove();
        $clone.find('.cbd-header-menu').remove();
        $clone.find('.cbd-container-number').remove();
        $clone.find('.cbd-selection-menu').remove();
        $clone.find('.cbd-board-overlay').remove();
        $clone.find('.cbd-drawing-canvas').remove();
        $clone.find('script').remove();        // Remove isolated scripts (not needed in PDF)
        $clone.find('svg').remove();           // Remove SVG icons (controls)

        // Remove existing drawing sections (we'll rebuild from localStorage/server data)
        $clone.find('.cbd-drawing-section').remove();
        $clone.find('.cbd-local-drawing-section').remove();
        $clone.find('.cbd-class-drawing-section').remove();
        // AP-1.2 (PLAN-PDF-Export-und-Tafelmodus-Fixes.md, AP-1.1-Fund):
        // injectDrawingsFromStorage() erzeugt tatsaechlich .cbd-pdf-drawing-section
        // (nicht einen der drei Namen oben) - ohne diese Zeile griff die
        // Aufraeumung nie und wiederholte Exports haetten Notizen dupliziert.
        $clone.find('.cbd-pdf-drawing-section').remove();

        // AP-2.3: injectServerDrawings() braucht einen asynchronen AJAX-Aufruf
        // (Bulk-Endpoint cbd_get_page_drawings aus AP-2.1). Der Rest der bisher
        // synchronen Verarbeitung (inkl. der html-Extraktion aus $clone) darf
        // erst NACH dessen Abschluss laufen, sonst fehlten serverseitige
        // Tafelbilder im bereits ausgelesenen $clone-HTML. continueProcessing()
        // buendelt deshalb den kompletten bisherigen Rest dieser Funktion und
        // wird entweder sofort (kein includeDrawings) oder als Callback nach
        // den Drawing-Injections aufgerufen (siehe Funktionsende).
        function continueProcessing() {

        // KaTeX-Formeln: Im Klon durch Platzhalter mit Fallback-Text ersetzen.
        // Die Originale werden unten per html2canvas als PNG erfasst und
        // serverseitig als <img> eingesetzt (mPDF kann KaTeX-HTML nicht rendern).
        // Schlägt der Capture fehl, ersetzt der Server nichts und der lesbare
        // Fallback-Text bleibt stehen (bisheriges Verhalten).
        // Die IDs dafuer sind bereits VOR dem Klonen vergeben worden - siehe
        // Schritt 1b am Anfang dieser Funktion.

        $clone.find('.cbd-latex-formula').each(function () {
            var $formula = $(this);
            var isDisplay = $formula.hasClass('cbd-latex-display');
            var formulaId = this.id || '';

            // Lesbaren Fallback-Text aus dem gerenderten KaTeX extrahieren
            var readableText = '';
            var $katexHtml = $formula.find('.katex-html');
            if ($katexHtml.length > 0) {
                var $kClone = $katexHtml.clone();
                $kClone.find('.katex-mathml').remove();
                readableText = $kClone.text().replace(/\s+/g, ' ').trim();
            }
            if (!readableText) {
                var latex = $formula.attr('data-latex') || '';
                readableText = latexToReadable(latex);
            }

            var style = isDisplay
                ? 'display:block; text-align:center; margin:10px 0; font-size:12pt; font-family:dejavusans,sans-serif;'
                : 'display:inline; font-family:dejavusans,sans-serif;';
            var tag = isDisplay ? 'div' : 'span';
            var replacement = '<' + tag + ' class="cbd-pdf-formula" data-cbd-formula-id="' + formulaId + '" style="' + style + '">' +
                $('<span>').text(readableText || ' ').html() +
                '</' + tag + '>';
            $formula.replaceWith(replacement);
        });

        // Ensure all content is visible in clone
        $clone.find('.cbd-container-content, .cbd-content, .cbd-collapsible-content').each(function () {
            this.style.setProperty('display', 'block', 'important');
            this.style.setProperty('visibility', 'visible', 'important');
            this.style.setProperty('opacity', '1', 'important');
            this.style.setProperty('max-height', 'none', 'important');
        });
        $clone.find('.cbd-collapsed').removeClass('cbd-collapsed');

        // Force page-break-inside:avoid on the container block itself (inline style for mPDF)
        $clone.find('.cbd-container-block').each(function () {
            this.style.setProperty('page-break-inside', 'avoid', 'important');
        });
        // Also on the outermost wrapper
        $clone[0].style.setProperty('page-break-inside', 'avoid', 'important');

        // Step 3: Replace interactive elements in clone with simple placeholders
        // This avoids the server having to regex-match complex nested HTML
        for (var i = 0; i < interactiveElements.length; i++) {
            var item = interactiveElements[i];
            var $cloneEl = $clone.find('#' + CSS.escape(item.id));
            if ($cloneEl.length > 0) {
                $cloneEl.replaceWith(
                    '<div data-cbd-screenshot-id="' + item.id + '" ' +
                    'style="page-break-inside:avoid; margin:8px 0; text-align:center;">' +
                    '[Screenshot: ' + item.id + ']</div>'
                );
            }
        }

        // Extract title
        var title = $clone.find('.cbd-block-title').first().text().trim() || '';

        // Get clean HTML from clone
        var html = $clone[0].outerHTML;

        // Formeln als PNG erfassen (aus dem Original-DOM, das gerade aufgeklappt ist),
        // danach Screenshots der interaktiven Elemente.
        // Im Text-Modus bewusst kein Capture – dort gilt der lesbare Fallback-Text.
        captureFormulaImages(mode === 'text' ? [] : formulaElements, function (formulas) {
            if (interactiveElements.length > 0 && mode !== 'text') {
                // Take screenshots of interactive elements (from original DOM)
                screenshotInteractiveElements(interactiveElements, quality, function (screenshots) {
                    callback({
                        html: html,
                        title: title,
                        formulas: formulas,
                        screenshots: screenshots
                    });
                });
            } else {
                callback({
                    html: html,
                    title: title,
                    formulas: formulas,
                    screenshots: []
                });
            }
        });

        } // Ende continueProcessing()

        if (includeDrawings) {
            // Lokale "Eigene Notizen" (localStorage) bleiben synchron wie bisher.
            injectDrawingsFromStorage($block, $clone);
            // Serverseitige Tafelbilder (AP-2.1/AP-2.2) NACH den lokalen
            // Notizen einfuegen (asynchron), dann erst mit der Formel-/
            // Screenshot-Verarbeitung fortfahren.
            injectServerDrawings($block, $clone, continueProcessing);
        } else {
            continueProcessing();
        }
    }

    /**
     * Prueft, ob eine Leinwand ueberhaupt bemalt ist - also mindestens ein
     * Pixel mit nennenswerter Deckkraft traegt.
     *
     * Die Schwelle ist bewusst niedrig (EIN Pixel genuegt): Ein Bruchstrich,
     * ein Komma oder ein einzelner Buchstabe darf nicht als "leer" gelten.
     * Ist die Leinwand nicht auslesbar, gilt sie als bemalt - annehmen ist
     * dann besser als grundlos verwerfen.
     */
    function canvasIstBemalt(canvas) {
        if (!canvas || !canvas.width || !canvas.height) {
            return false;
        }
        var daten;
        try {
            var ctx = canvas.getContext('2d');
            if (!ctx) { return true; }
            daten = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        } catch (e) {
            return true;
        }
        // Bei sehr grossen Leinwaenden mit Schrittweite abtasten, damit die
        // Pruefung nicht selbst bremst. Bis rund 1 Mio. Pixel bleibt sie exakt.
        var schritt = Math.max(1, Math.round(Math.sqrt((canvas.width * canvas.height) / 1000000)));
        for (var y = 0; y < canvas.height; y += schritt) {
            var basis = y * canvas.width * 4;
            for (var x = 0; x < canvas.width; x += schritt) {
                if (daten[basis + x * 4 + 3] > 10) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Liefert Capture-Ziel und Masse einer Formel.
     *
     * N2: Eine abgesetzte Formel ist ein <span class="cbd-latex-formula
     * cbd-latex-display">. Als Inline-Element hat der Span keine eigene
     * Breite - getBoundingClientRect() meldet dort Breite 0, obwohl das
     * gerenderte KaTeX-Kind darin sichtbar ist. Die Groessenbremse unten hat
     * diese Formeln deshalb still uebersprungen; im PDF blieb der bei
     * Bruechen mathematisch falsche Textrueckfall stehen (Zaehler und Nenner
     * vertauscht). Gemessen: Bloecke mit ausschliesslich abgesetzten Formeln
     * meldeten "Captured 0/5".
     *
     * Ist das Element selbst zu klein, wird das erste gerenderte Kind mit
     * echtem Kasten zum Capture-Ziel. Findet sich keines, gilt die Formel wie
     * bisher als unsichtbar und wird uebersprungen (Fallback-Text greift).
     */
    function messeFormel(el) {
        var rect = el.getBoundingClientRect();
        if (rect.width >= 2 && rect.height >= 2) {
            return { ziel: el, rect: rect };
        }
        var kandidaten = el.querySelectorAll('.katex-display, .katex, .cbd-latex-content');
        for (var i = 0; i < kandidaten.length; i++) {
            var r = kandidaten[i].getBoundingClientRect();
            if (r.width >= 2 && r.height >= 2) {
                return { ziel: kandidaten[i], rect: r };
            }
        }
        return null;
    }

    /**
     * N2 (U3): Formelfarbe fuer den Capture auf den Hellmodus-Wertesatz
     * zwingen. Ein PDF bildet den Darkmode grundsaetzlich nicht ab (siehe
     * collectCSSVariables() weiter unten) - ohne diesen Eingriff kaemen im
     * Darkmode weisse Glyphen auf weissem Papier heraus, weil die
     * Darkmode-Neutralisierung erst NACH allen Captures laeuft.
     *
     * Der Eingriff passiert ausschliesslich im KLON, den html2canvas vor dem
     * Malen anlegt, NICHT an der laufenden Seite. Ein Umschalten von
     * data-theme am echten <html> waere sichtbares Flackern - und genau das
     * ist auf diesem Branch gerade behoben worden (N1).
     *
     * N4b - KORREKTUR der N2-Fassung. Bis 3.1.119 setzte diese Funktion
     * zusaetzlich
     *
     *     .cbd-latex-formula, .cbd-latex-formula * {
     *         color: var(--color-text-primary, #333333) !important;
     *         -webkit-text-fill-color: ... !important; }
     *
     * Das war ein Rueckschritt und ist ENTFERNT: `latex-formulas.css` gibt
     * Formeln bewusst `color: inherit` (Zeilen 25, 61, 85, 92), damit sie die
     * Textfarbe ihres Blocks tragen - etwa #71230a in Spezialtext-Bloecken.
     * Die pauschale Erzwingung plaettete im PDF ALLE Glyphen auf #333333,
     * unabhaengig vom Block (am erzeugten PDF nachgemessen: 8 von 8 Formeln
     * grau, auch im Block mit #71230a).
     *
     * Das Entfernen von data-theme allein reicht, weil der Darkmode des
     * Themes ausschliesslich ueber `:root[data-theme="dark"]` ausgeloest wird
     * (Theme/style.css, Zeile 96: "Ausgeloest ausschliesslich durch das
     * Attribut data-theme='dark' auf <html>"; kein
     * prefers-color-scheme-Zweig). Mit dem Attribut faellt sowohl der
     * Darkmode-Wertesatz der CSS-Variablen als auch die Regel
     * `[data-theme="dark"] .cbd-container-block { color: ... !important }`
     * aus cbd-frontend-clean.css weg - danach greift wieder `color: inherit`
     * und liefert die richtige Blockfarbe. `color-scheme: light` sperrt
     * zusaetzlich die Formularsteuerelemente-Umfaerbung des Browsers aus.
     *
     * Wer hier je wieder eine feste Farbe erzwingen will: Das war schon
     * einmal falsch. Der Darkmode wird durch die Wertesaetze
     * zurueckgedreht, nicht durch Ueberschreiben der Formelfarbe.
     */
    function neutralisiereDarkmodeImKlon(klonDokument) {
        try {
            klonDokument.documentElement.removeAttribute('data-theme');
            var stil = klonDokument.createElement('style');
            stil.textContent = ':root { color-scheme: light !important; }';
            (klonDokument.head || klonDokument.documentElement).appendChild(stil);
        } catch (e) {
            // Ohne Neutralisierung wird trotzdem erfasst - bisheriges Verhalten.
        }
    }

    /**
     * AP-1.2: Deckkraft und Animationen der Formeln im Klon neutralisieren.
     *
     * WARUM (gemessen in AP-1.1, nicht vermutet): assets/css/latex-formulas.css
     * gibt jeder erfolgreich gerenderten Formel eine Einblendblende
     *
     *     .cbd-latex-rendered { animation: fadeIn 0.3s ease-in; }   (Zeile 169)
     *
     * Der Klon, den html2canvas anlegt, ist ein FRISCHES Dokument in einem
     * <iframe> - CSS-Animationen beginnen dort von vorn. html2canvas rastert,
     * waehrend die Blende noch laeuft, und das Formelbild traegt dann nur die
     * Teil-Deckkraft dieses Augenblicks. Die Deckkraft ist damit ein WETTLAUF
     * zwischen der 300-ms-Blende und der Zeit, die html2canvas zwischen
     * Klonaufbau und Rasterung braucht - deshalb war der Fehler nicht immer
     * sichtbar: Ein grosses Dokument gewinnt den Wettlauf, eine kleine
     * Pruefseite verliert ihn.
     *
     * Gemessen an derselben Formel, Phase im Klon gezielt gesetzt:
     *
     *     Phase    0 ms   60 ms  120 ms  180 ms  240 ms  300 ms
     *     maxAlpha    0      16      55     109     176     255
     *
     * Vier vom Betreiber erzeugte PDFs lagen zwischen maxAlpha 19 und 155,
     * mit NULL Pixeln >= 250 - alle 15 Werte liegen auf dieser Kurve. Ein
     * fuenftes, grosses PDF (10 Seiten) hatte durchgehend 255.
     *
     * WARUM IM KLON und nicht an der laufenden Seite: Ein Eingriff an der
     * echten Seite waere sichtbares Flackern - genau der Fehler, der auf dem
     * Vorgaengerbranch (N1, Flackerschutz beim Erstaufbau) behoben wurde.
     * Dieselbe Begruendung traegt bereits neutralisiereDarkmodeImKlon().
     *
     * WARUM KEINE FARBE: Diese Funktion setzt opacity, animation und
     * transition - NIEMALS color oder -webkit-text-fill-color. Bis 3.1.119
     * erzwang neutralisiereDarkmodeImKlon() zusaetzlich eine feste
     * Formelfarbe; das plaettete im PDF alle Glyphen auf #333333, unabhaengig
     * vom Block, und wurde in N4b wieder entfernt. latex-formulas.css gibt
     * Formeln bewusst `color: inherit` (Zeilen 25, 61, 85, 92), damit sie die
     * Textfarbe ihres Blocks tragen. Wer hier je wieder eine feste Farbe
     * erzwingen will: Das war schon einmal falsch.
     *
     * WARUM NICHT ueber window.cbdPrepareFormulasForPDF() / den vorhandenen
     * Haken .cbd-latex-formula[data-pdf-ready="true"]: Jene CSS-Regel
     * (latex-formulas.css:309-314) setzt neben opacity: 1 auch
     * `display: block !important`. Das machte jede Inline-Formel zum Block und
     * hebelte polstereInlineFormel() aus, die auf display === 'inline' prueft -
     * der N4a-Zuschnitt waere gebrochen. Ausserdem schriebe jener Weg
     * Attribute an die LAUFENDE Seite statt an den Klon.
     *
     * Die Alpha-Schwelle 10 in canvasIstBemalt() und beschneideAufTinte()
     * bleibt bewusst unveraendert: Sie ist so niedrig, damit ein Bruchstrich
     * oder ein Komma nicht als "leer" gilt.
     *
     * @param {Document} klonDokument Klon, den html2canvas vor dem Malen anlegt
     */
    function entblasseFormelnImKlon(klonDokument) {
        try {
            var stil = klonDokument.createElement('style');
            stil.textContent =
                '.cbd-latex-formula, .cbd-latex-formula * {' +
                ' opacity: 1 !important;' +
                ' animation: none !important;' +
                ' transition: none !important; }';
            (klonDokument.head || klonDokument.documentElement).appendChild(stil);
        } catch (e) {
            // Ohne Neutralisierung wird trotzdem erfasst - bisheriges Verhalten.
        }
    }

    /**
     * AP-1.2: Gemeinsamer onclone-Rueckruf fuer den Formel-Capture.
     *
     * Bewusst zwei getrennte Funktionen statt einer erweiterten: Der Docblock
     * von neutralisiereDarkmodeImKlon() beschreibt ausschliesslich die
     * Darkmode-Neutralisierung und traegt die N4b-Warnung. Ein zweiter,
     * thematisch fremder Eingriff in derselben Funktion wuerde diesen Docblock
     * stillschweigend falsch machen.
     *
     * @param {Document} klonDokument
     */
    function bereiteKlonVor(klonDokument) {
        neutralisiereDarkmodeImKlon(klonDokument);
        entblasseFormelnImKlon(klonDokument);
        if (!formelDeckkraftGemeldet) {
            formelDeckkraftGemeldet = true;
            // Bewusst NICHT hinter window.cbdDebug: Diese Zeile ist der Beleg
            // dafuer, dass der reparierte Codestand laeuft. Die HTTP-Cache-
            // Falle (?ver=CBD_VERSION) macht transferSize dafuer untauglich.
            console.log('[CBD PDF] Formeln werden im Klon auf volle Deckkraft gesetzt ' +
                '(fadeIn-Blende neutralisiert, AP-1.2).');
        }
    }

    /**
     * N4a: Temporaerer senkrechter Innenabstand am Capture-Ziel einer
     * INLINE-Formel.
     *
     * ACHTUNG, seit AP-3.3 nur noch halb gueltig: Der urspruengliche Anlass
     * ist mit dem Bibliothekstausch entfallen, die Polsterung bleibt aber.
     * Der Absatz darunter beschreibt html2canvas 1.4.1 und ist als
     * Geschichte zu lesen, nicht als heutige Begruendung.
     *
     * HEUTE (html2canvas-pro 2.4.1): Die Bibliothek nimmt die Grundlinie aus
     * Canvas-`TextMetrics` (`fontBoundingBoxAscent ?? actualBoundingBoxAscent`)
     * und kennt `offsetTop` gar nicht mehr - der systematische Versatz ist
     * weg. Die Polsterung ist damit **Sicherheitsmarge, keine Korrektur**:
     * Sie kostet nichts (der Tintenzuschnitt schneidet den Ueberschuss
     * wieder weg) und faengt Restabweichungen ab, etwa auf Browsern, auf
     * denen `fontBoundingBoxAscent` fehlt und die Bibliothek auf die
     * glyphenbezogene zweite Stufe zurueckfaellt (Safari vor 17.4).
     * Belegt: An 22 von 22 Inline-Formelbildern beginnt die Tinte in
     * Zeile 2 und endet drei Zeilen vor dem unteren Rand - kein Randkontakt,
     * aber auch keine Verschwendung.
     *
     * DAMALS (html2canvas 1.4.1, gemessen, nicht vermutet): Die Bibliothek
     * setzte Text ueber `ctx.fillText(text, bounds.left, bounds.top +
     * baseline)`, wobei `baseline` aus ihrer eigenen `FontMetrics`-Messung
     * stammte (`img.offsetTop - span.offsetTop + 2` in einem Hilfs-<div> am
     * document.body). Diese Messung fiel fuer die KaTeX-Schriften deutlich
     * zu gross aus - fuer `18px KaTeX_Main` lieferte sie 27 px, waehrend die
     * echte Grundlinie rund 17 px unter der Textkastenoberkante liegt. Jede
     * KaTeX-Glyphe wurde dadurch rund 7-11 px zu tief gemalt.
     *
     * Bei einer ABGESETZTEN Formel faellt das nicht auf: Ihr Ausschnitt ist
     * die Blockbox samt `padding: 15px 0` (gemessen 712,8x89,8 px), die
     * Verschiebung bleibt darin. Bei einer INLINE-Formel ist der Ausschnitt
     * genau die Zeilenbox - 24 px hoch -, und die um 7-11 px nach unten
     * verschobene Glyphe faellt unten heraus. Im PDF des Betreibers sass der
     * Inhalt deshalb in den untersten zehn von 48 Pixelzeilen und lief dort
     * ueber den Rand (nachgestellt und bestaetigt: Tinte nur in Zeile 35..47
     * von 48, an allen sechs Inline-Formeln der Pruefseite).
     *
     * Der Ausschnitt, den html2canvas malt, ist `getBoundingClientRect()`
     * des uebergebenen Elements. Senkrechter Innenabstand an einem
     * INLINE-Kasten vergroessert genau diesen Kasten, **ohne die Seite neu
     * umzubrechen** - CSS laesst Innenabstand oben/unten bei Inline-Boxen
     * nicht in die Zeilenhoehe einfliessen. Nachgemessen: Nachbarformel und
     * `document.documentElement.scrollHeight` bleiben unveraendert. Deshalb
     * ist der Eingriff hier zulaessig, obwohl er die laufende Seite beruehrt
     * - er ist unsichtbar (kein Hintergrund, kein Rahmen an
     * `.cbd-latex-formula`) und wird in jedem Ausgang wieder entfernt.
     *
     * Fuer `display: inline-block`/`block` gilt das NICHT (dort waere
     * Innenabstand ein echter Umbruch), deshalb die Pruefung des berechneten
     * display-Werts.
     *
     * @param {Element} el Capture-Ziel
     * @return {Object|null} Handle zum Zuruecknehmen oder null
     */
    var CBD_FORMEL_POLSTER_PX = 48;

    function polstereInlineFormel(el) {
        try {
            var stil = el.ownerDocument.defaultView.getComputedStyle(el);
            if (stil.display !== 'inline') {
                return null;
            }
            var vorher = el.getAttribute('style');
            el.style.setProperty('padding-top', CBD_FORMEL_POLSTER_PX + 'px', 'important');
            el.style.setProperty('padding-bottom', CBD_FORMEL_POLSTER_PX + 'px', 'important');
            return { el: el, vorher: vorher };
        } catch (e) {
            return null;
        }
    }

    function polsterZuruecknehmen(handle) {
        if (!handle) return;
        try {
            if (handle.vorher === null) {
                handle.el.removeAttribute('style');
            } else {
                handle.el.setAttribute('style', handle.vorher);
            }
        } catch (e) {
            // Im schlimmsten Fall bleibt unsichtbarer Innenabstand stehen.
        }
    }

    /**
     * N4a: Schneidet eine Leinwand auf ihren bemalten Bereich zu.
     *
     * Gegenstueck zur Polsterung oben: Erfasst wird grosszuegig, geliefert
     * wird der Tintenkasten. Damit ist das Formelbild im PDF genau die
     * Formel - der Server setzt es mit `vertical-align:middle` in die Zeile
     * (class-cbd-pdf-generator.php, insert_formula_image()), die Formel sitzt
     * also mittig zur Textzeile.
     *
     * Liefert null, wenn nichts zu holen ist (leere oder nicht auslesbare
     * Leinwand) - der Aufrufer bleibt dann beim ungeschnittenen Bild.
     *
     * @param {HTMLCanvasElement} leinwand
     * @param {number} skala html2canvas-Skalierung (Leinwandpixel je CSS-px)
     * @return {Object|null} {leinwand, breite, hoehe} - Masse in CSS-px
     */
    function beschneideAufTinte(leinwand, skala) {
        if (!leinwand || !leinwand.width || !leinwand.height) {
            return null;
        }
        var daten;
        try {
            daten = leinwand.getContext('2d').getImageData(0, 0, leinwand.width, leinwand.height).data;
        } catch (e) {
            return null; // verunreinigte Leinwand - ungeschnitten weiterverwenden
        }
        var b = leinwand.width, h = leinwand.height;
        var oben = -1, unten = -1, links = b, rechts = -1;
        for (var y = 0; y < h; y++) {
            for (var x = 0; x < b; x++) {
                if (daten[(y * b + x) * 4 + 3] > 10) {
                    if (oben < 0) oben = y;
                    unten = y;
                    if (x < links) links = x;
                    if (x > rechts) rechts = x;
                }
            }
        }
        if (oben < 0) {
            return null;
        }
        // Zwei Pixel Luft, damit die Kantenglaettung nicht am Bildrand
        // abgeschnitten wird (bei einem Pixel Rand beruehrte die
        // Unterlaenge von "p" in $pK_S$ im erzeugten PDF noch die letzte
        // Zeile). Zwei Leinwandpixel sind bei scale 2 genau ein CSS-px.
        var LUFT = 2;
        oben = Math.max(0, oben - LUFT);
        links = Math.max(0, links - LUFT);
        unten = Math.min(h - 1, unten + LUFT);
        rechts = Math.min(b - 1, rechts + LUFT);
        var neueB = rechts - links + 1;
        var neueH = unten - oben + 1;
        var ziel = document.createElement('canvas');
        ziel.width = neueB;
        ziel.height = neueH;
        ziel.getContext('2d').drawImage(leinwand, links, oben, neueB, neueH, 0, 0, neueB, neueH);
        return {
            leinwand: ziel,
            breite: Math.max(1, Math.round(neueB / skala)),
            hoehe: Math.max(1, Math.round(neueH / skala))
        };
    }

    /**
     * Bereitet alle Formeln eines Blocks fuer den Server auf.
     *
     * REGELWEG SEIT AP-2.2 IST DER VEKTORWEG: Jede Formel wird aus ihrem
     * LaTeX-Quelltext von MathJax **gesetzt** und als SVG geschickt
     * ({id, svg, isDisplay}). Der Rasterweg (html2canvas -> PNG,
     * {id, image, width, height, isDisplay}) bleibt vollstaendig erhalten
     * und greift **je Formel**, wenn der Vektorweg fuer genau diese Formel
     * nichts liefert - etwa weil MathJax das Makro nicht kennt (mhchem) oder
     * der Waechter in setzeFormelAlsSvg() anschlaegt.
     *
     * Warum ueberhaupt: Ein Bild der Bildschirmdarstellung ist etwas anderes
     * als eine gesetzte Formel. Aus dieser einen Entscheidung stammt jeder
     * Formelfehler der letzten vier Vorhaben - fehlende, abgeschnittene,
     * blasse, durchgestrichene Formeln (CLAUDE.md, Abschnitte N2, N4,
     * "blasse Formeln" und "Der Bruchstrich und der Bibliothekstausch").
     *
     * Der Server setzt beides ein: `svg` inline (vektoriell), `image` als
     * <img>. Welcher Weg gegriffen hat, sagt die Konsolenzeile am Ende.
     */
    function captureFormulaImages(formulaElements, callback) {
        if (!formulaElements.length) {
            callback([]);
            return;
        }

        var formulas = [];
        var index = 0;
        var zahlVektor = 0;
        var zahlRaster = 0;

        function nextFormula() {
            // ---------------------------------------------------------------
            // Der Vektorweg ist der REGELWEG (AP-2.2) - kein Schalter mehr
            // davor. Fehlt MathJax (Nachladen fehlgeschlagen, siehe
            // ladeMathJax()), faellt der ganze Export auf den Rasterweg
            // zurueck; liefert MathJax fuer EINE Formel nichts, faellt nur
            // sie zurueck. Das ist der Rueckfall je Formel (A4).
            //
            // Er laeuft in EINER Schleife durch, statt sich je Formel ueber
            // setTimeout neu aufzurufen. Das ist kein Feinschliff: Chrome
            // drosselt Zeitgeber in einem Tab im Hintergrund - nach einigen
            // Minuten auf einen Aufruf je MINUTE. Beim Bauen dieses APs
            // gemessen: neun Formeln eines Blocks brauchten so ueber vier
            // Minuten, obwohl das Setzen selbst rund 10 ms je Formel kostet.
            // Der Rasterweg weiter unten behaelt sein setTimeout - er ist
            // asynchron und teuer genug, dass der Zwischenschritt sich lohnt.
            // ---------------------------------------------------------------
            while (index < formulaElements.length) {
                var kandidat = formulaElements[index];

                if (vektorwegEingeschaltet() && window.MathJax && window.MathJax.tex2svg) {
                    var svgMarkup = setzeFormelAlsSvg(kandidat, formelfarbe(kandidat.element));
                    if (svgMarkup) {
                        formulas.push({
                            id: kandidat.id,
                            svg: svgMarkup,
                            isDisplay: kandidat.isDisplay ? 1 : 0
                        });
                        zahlVektor++;
                        index++;
                        continue;
                    }
                }

                // Ohne html2canvas gibt es keinen Rasterweg - dann bleibt der
                // lesbare Ersatztext im Platzhalter stehen. Vor AP-2.2 stand
                // diese Pruefung am Anfang der Funktion und haette den
                // Vektorweg gleich mit abgeschaltet.
                if (typeof html2canvas === 'undefined') {
                    index++;
                    continue;
                }

                break;   // diese Formel braucht den Rasterweg
            }

            if (index >= formulaElements.length) {
                // Bewusst NICHT hinter window.cbdDebug: Diese Zeile ist der
                // Beleg dafuer, welcher Weg tatsaechlich gelaufen ist - die
                // ?ver=-Cache-Falle macht transferSize dafuer untauglich
                // (CLAUDE.md, N2, "Die HTTP-Cache-Falle").
                console.log('[CBD PDF] Formeln: ' + zahlVektor + ' als Vektor (MathJax), ' +
                    zahlRaster + ' als Rasterbild, ' +
                    (formulaElements.length - zahlVektor - zahlRaster) + ' ohne Ergebnis ' +
                    '(von ' + formulaElements.length + ').');
                callback(formulas);
                return;
            }

            var item = formulaElements[index];
            var mass = messeFormel(item.element);

            // Unsichtbare/leere Formeln überspringen (Fallback-Text greift)
            if (!mass) {
                index++;
                nextFormula();
                return;
            }
            var el = mass.ziel;
            var rect = mass.rect;

            // N4a: Inline-Formeln grosszuegig erfassen und danach auf die
            // Tinte zuschneiden (Begruendung an polstereInlineFormel()).
            // Abgesetzte Formeln bleiben unveraendert - ihr Ausschnitt ist
            // die Blockbox samt Innenabstand, dort sitzt der Inhalt bereits
            // vollstaendig drin (gemessen: Tinte Zeile 56..110 von 128).
            var polster = item.isDisplay ? null : polstereInlineFormel(el);
            if (polster) {
                rect = el.getBoundingClientRect();
            }

            // Jeder Ausgang dieser Formel muss die Polsterung zuruecknehmen.
            function weiterZurNaechsten() {
                polsterZuruecknehmen(polster);
                polster = null;
                index++;
                setTimeout(nextFormula, 10);
            }

            // foreignObjectRendering rendert KaTeX' komplexe vertikale Stapelung
            // (Brüche, \xrightarrow-Beschriftungen, Wurzeln) über den nativen
            // SVG-foreignObject des Browsers KORREKT – der Standard-Canvas-Painter
            // von html2canvas kollabiert diese Stapelung (Label über Pfeil rutscht
            // auf den Pfeil). Bei Fehler/leer Fallback auf den Standard-Painter.
            function attemptCapture(useForeignObject, onDone) {
                html2canvas(el, {
                    scale: 2,
                    backgroundColor: null,
                    logging: false,
                    useCORS: true,
                    foreignObjectRendering: useForeignObject,
                    // AP-1.2: bereiteKlonVor() ruft nacheinander
                    // neutralisiereDarkmodeImKlon() und entblasseFormelnImKlon()
                    // auf - Darkmode zurueckdrehen UND die fadeIn-Blende
                    // neutralisieren, die im frischen Klondokument sonst neu
                    // startet und das Formelbild blass macht.
                    onclone: bereiteKlonVor
                }).then(function (canvas) {
                    onDone(canvas);
                }).catch(function (err) {
                    console.warn('[CBD PDF] Formula capture (' + (useForeignObject ? 'FO' : 'std') + ') failed for', item.id, err);
                    onDone(null);
                });
            }

            function store(canvas) {
                try {
                    var bild = canvas;
                    var breite = Math.round(rect.width);
                    var hoehe = Math.round(rect.height);
                    if (polster) {
                        // N4a: Der Ausschnitt war absichtlich zu gross -
                        // jetzt auf die Formel selbst zurueckschneiden.
                        var zu = beschneideAufTinte(canvas, 2);
                        if (zu) {
                            bild = zu.leinwand;
                            breite = zu.breite;
                            hoehe = zu.hoehe;
                            if (!inlineZuschnittGemeldet) {
                                inlineZuschnittGemeldet = true;
                                console.log('[CBD PDF] Inline-Formeln werden gepolstert erfasst und auf die Tinte ' +
                                    'zugeschnitten (N4a) - erste Formel: ' + breite + 'x' + hoehe + ' CSS-px.');
                            }
                        } else {
                            // Kein Zuschnitt moeglich: wenigstens die
                            // Polsterung nicht als Bildmass melden.
                            breite = Math.round(mass.rect.width);
                            hoehe = Math.round(mass.rect.height);
                        }
                    }
                    formulas.push({
                        id: item.id,
                        image: bild.toDataURL('image/png'),
                        width: breite,
                        height: hoehe,
                        isDisplay: item.isDisplay ? 1 : 0
                    });
                    zahlRaster++;
                } catch (e) {
                    console.warn('[CBD PDF] Formula toDataURL failed for', item.id, e);
                }
                weiterZurNaechsten();
            }

            // 2. Versuch: Standard-Painter
            function standardPainter() {
                attemptCapture(false, function (canvas2) {
                    if (canvasIstBemalt(canvas2)) {
                        store(canvas2);
                    } else {
                        // Beide fehlgeschlagen – Fallback-Text im Platzhalter bleibt
                        weiterZurNaechsten();
                    }
                });
            }

            // Ist foreignObjectRendering in dieser Sitzung bereits als untauglich
            // erkannt, gar nicht erst versuchen (N2).
            if (foRenderingLiefertLeerbild) {
                standardPainter();
                return;
            }

            // 1. Versuch: foreignObjectRendering (beste KaTeX-Treue).
            //
            // N2 - der Kern der Reparatur: Geprueft wird jetzt der INHALT der
            // Leinwand, nicht nur ihre Masse. Eine korrekt dimensionierte, aber
            // vollstaendig transparente Leinwand bestand die alte Pruefung
            // (width > 0 && height > 0) und wurde angenommen - der
            // funktionierende Standard-Painter war damit unerreichbar. Der Server
            // bettete das leere PNG korrekt ein, im PDF blieb an der Formelstelle
            // eine Luecke. Belegt in docs/diagnose-pdf-formeln.md: 742 Byte fuer
            // ein 276x48-PNG mit 0 opaken Pixeln.
            attemptCapture(true, function (canvas) {
                if (canvasIstBemalt(canvas)) {
                    store(canvas);
                    return;
                }
                if (!foRenderingLiefertLeerbild) {
                    foRenderingLiefertLeerbild = true;
                    // Bewusst NICHT hinter window.cbdDebug: Diese Zeile ist der
                    // Beleg dafuer, dass der reparierte Codestand laeuft.
                    console.warn('[CBD PDF] foreignObjectRendering liefert eine leere Leinwand - ' +
                        'ab jetzt Standard-Painter fuer alle Formeln dieser Sitzung.');
                }
                standardPainter();
            });
        }

        nextFormula();
    }

    // =========================================================================
    // LaTeX to Readable Text Conversion
    // =========================================================================

    /**
     * Convert raw LaTeX string to human-readable Unicode text.
     * Used as fallback when KaTeX rendered output is not available.
     */
    function latexToReadable(latex) {
        if (!latex) return '';
        var s = latex;

        // Greek letters
        var greekMap = {
            '\\alpha': '\u03B1', '\\beta': '\u03B2', '\\gamma': '\u03B3',
            '\\delta': '\u03B4', '\\epsilon': '\u03B5', '\\zeta': '\u03B6',
            '\\eta': '\u03B7', '\\theta': '\u03B8', '\\iota': '\u03B9',
            '\\kappa': '\u03BA', '\\lambda': '\u03BB', '\\mu': '\u03BC',
            '\\nu': '\u03BD', '\\xi': '\u03BE', '\\pi': '\u03C0',
            '\\rho': '\u03C1', '\\sigma': '\u03C3', '\\tau': '\u03C4',
            '\\upsilon': '\u03C5', '\\phi': '\u03C6', '\\chi': '\u03C7',
            '\\psi': '\u03C8', '\\omega': '\u03C9',
            '\\Delta': '\u0394', '\\Sigma': '\u03A3', '\\Omega': '\u03A9',
            '\\Pi': '\u03A0', '\\Lambda': '\u039B', '\\Gamma': '\u0393'
        };
        for (var cmd in greekMap) {
            s = s.split(cmd).join(greekMap[cmd]);
        }

        // Math symbols
        s = s.replace(/\\approx/g, '\u2248');    // ≈
        s = s.replace(/\\neq/g, '\u2260');       // ≠
        s = s.replace(/\\leq/g, '\u2264');       // ≤
        s = s.replace(/\\geq/g, '\u2265');       // ≥
        s = s.replace(/\\pm/g, '\u00B1');        // ±
        s = s.replace(/\\times/g, '\u00D7');     // ×
        s = s.replace(/\\cdot/g, '\u00B7');      // ·
        s = s.replace(/\\rightarrow/g, '\u2192'); // →
        s = s.replace(/\\leftarrow/g, '\u2190');  // ←
        s = s.replace(/\\infty/g, '\u221E');     // ∞

        // \text{...} → content
        s = s.replace(/\\text\{([^}]*)\}/g, '$1');
        s = s.replace(/\\textbf\{([^}]*)\}/g, '$1');
        s = s.replace(/\\mathrm\{([^}]*)\}/g, '$1');

        // \frac{a}{b} → (a)/(b)
        s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)');

        // \sqrt{x} → √(x)
        s = s.replace(/\\sqrt\{([^}]*)\}/g, '\u221A($1)');

        // Subscripts: _{...} → content (just inline)
        s = s.replace(/\_\{([^}]*)\}/g, '$1');
        s = s.replace(/\_([a-zA-Z0-9])/g, '$1');

        // Superscripts: ^{...} → content
        s = s.replace(/\^\{([^}]*)\}/g, '$1');
        s = s.replace(/\^([a-zA-Z0-9+\-])/g, '$1');

        // Remove remaining LaTeX commands
        s = s.replace(/\\[a-zA-Z]+/g, '');

        // Clean up braces and extra spaces
        s = s.replace(/[{}]/g, '');
        s = s.replace(/\s+/g, ' ').trim();

        return s;
    }

    // =========================================================================
    // Drawing Injection from localStorage
    // =========================================================================

    /**
     * Read drawing data from localStorage and inject as <img> tags into clone.
     * Works for both local drawings (Eigene Notizen) and multi-page drawings.
     *
     * localStorage keys:
     *   cbd-board-{stableId}        → Page 0 PNG data URL
     *   cbd-board-{stableId}:pN     → Page N PNG data URL
     *   cbd-board-pagecount-{stableId} → Total page count
     *   cbd-board-{stableId}-bgcolor   → Board background color
     *
     * @param {jQuery} $original - Original block (to read data-stable-id)
     * @param {jQuery} $clone    - Cloned block (to inject images into)
     */
    function injectDrawingsFromStorage($original, $clone) {
        // Find all containers with data-stable-id (including the block itself)
        var containers = [];

        // Check the block itself
        var blockStableId = $original.attr('data-stable-id');
        if (blockStableId) {
            containers.push({
                stableId: blockStableId,
                $cloneTarget: $clone
            });
        }

        // Check nested containers (skip duplicates with same stableId as block)
        $original.find('[data-stable-id]').each(function () {
            var stableId = $(this).attr('data-stable-id');
            if (stableId && stableId !== blockStableId) {
                // Find corresponding element in clone
                var $cloneEl = $clone.find('[data-stable-id="' + stableId + '"]');
                if ($cloneEl.length > 0) {
                    containers.push({
                        stableId: stableId,
                        $cloneTarget: $cloneEl
                    });
                }
            }
        });

        var totalInjected = 0;

        for (var c = 0; c < containers.length; c++) {
            var stableId = containers[c].stableId;
            var $target = containers[c].$cloneTarget;

            // Read page count
            var pageCountStr = null;
            try { pageCountStr = localStorage.getItem('cbd-board-pagecount-' + stableId); } catch (e) {}
            var totalPages = pageCountStr ? Math.max(1, parseInt(pageCountStr, 10)) : 1;

            // Collect all page images
            var pages = [];
            for (var p = 0; p < totalPages; p++) {
                var key = p === 0
                    ? 'cbd-board-' + stableId
                    : 'cbd-board-' + stableId + ':p' + p;
                var dataUrl = null;
                try { dataUrl = localStorage.getItem(key); } catch (e) {}

                if (dataUrl && dataUrl.indexOf('data:image/') === 0) {
                    // Read optional background color
                    var bgColor = null;
                    try { bgColor = localStorage.getItem(key + '-bgcolor'); } catch (e) {}

                    // Compress drawing for PDF (PNG → smaller JPEG)
                    var compressed = recompressBase64(dataUrl, 0.75, 1200, 'image/png');
                    pages.push({
                        dataUrl: compressed || dataUrl,
                        bgColor: bgColor,
                        pageIndex: p
                    });
                }
            }

            if (pages.length === 0) continue;

            // Build HTML for drawing section
            var drawingHtml = '<div class="cbd-pdf-drawing-section" style="' +
                'margin: 12px 0; padding: 8px; page-break-inside: avoid;">';

            drawingHtml += '<div style="font-size: 11px; color: #666; margin-bottom: 6px; ' +
                'font-style: italic;">Eigene Notiz' +
                (pages.length > 1 ? ' (' + pages.length + ' Seiten)' : '') +
                '</div>';

            for (var j = 0; j < pages.length; j++) {
                var page = pages[j];
                var bgStyle = page.bgColor
                    ? 'background-color:' + page.bgColor + ';'
                    : '';

                drawingHtml += '<div style="margin: 4px 0; text-align: center; ' +
                    bgStyle + ' page-break-inside: avoid;">';
                drawingHtml += '<img src="' + page.dataUrl + '" style="' +
                    'max-width: 100%; height: auto; display: block; margin: 0 auto;" ' +
                    'alt="Zeichnung Seite ' + (page.pageIndex + 1) + '" />';
                drawingHtml += '</div>';
            }

            drawingHtml += '</div>';

            // Inject after the content area of this container
            var $content = $target.find('.cbd-container-content').first();
            if ($content.length > 0) {
                $content.append(drawingHtml);
            } else {
                $target.append(drawingHtml);
            }

            totalInjected += pages.length;
        }

        if (totalInjected > 0) {
            window.cbdDebug && console.log('[CBD PDF] Injected', totalInjected, 'drawing page(s) from localStorage');
        }
    }

    // =========================================================================
    // AP-2.3: Server-Tafelbilder (serverseitig gespeicherte Klassenzeichnungen)
    // =========================================================================

    /**
     * Liest fuer jeden Container mit `data-stable-id` den von board-mode.js
     * (AP-2.2) gepflegten Begleitschluessel `cbd-board-<stableId>-classid` aus
     * localStorage und laedt fuer JEDE dort gefundene class_id GENAU EINMAL
     * (nicht je Container) alle Tafelbilder der aktuellen Seite ueber den
     * Bulk-Endpoint `cbd_get_page_drawings` (AP-2.1) nach. Das Ergebnis wird
     * anschliessend auf alle betroffenen Container verteilt (der Server
     * liefert `container_id` je Zeichnung mit, siehe applyServerDrawings()).
     *
     * @param {jQuery}   $original Original-Block (zum Lesen von data-stable-id)
     * @param {jQuery}   $clone    Geklonter Block (zum Einfuegen der Bilder)
     * @param {Function} callback  Aufgerufen, sobald ALLE Anfragen fertig sind
     *                             (Erfolg oder Fehler) - immer ohne Argument.
     */
    function injectServerDrawings($original, $clone, callback) {
        // Fehlt cbdPDFData oder dessen ajaxurl (z. B. weil eine aeltere
        // Fassung von class-cbd-classroom.php ohne pageId/classroomNonce
        // ausliefert), gibt es nichts zu laden - unschaedlicher Rueckfall auf
        // "keine Server-Tafelbilder", der Rest des Exports laeuft normal weiter.
        if (typeof cbdPDFData === 'undefined' || !cbdPDFData.ajaxurl) {
            callback();
            return;
        }

        // Dieselbe Sammel-Logik wie injectDrawingsFromStorage(): Block selbst
        // plus alle verschachtelten Container mit data-stable-id.
        var containers = [];
        var blockStableId = $original.attr('data-stable-id');
        if (blockStableId) {
            containers.push({ stableId: blockStableId, $cloneTarget: $clone });
        }
        $original.find('[data-stable-id]').each(function () {
            var stableId = $(this).attr('data-stable-id');
            if (stableId && stableId !== blockStableId) {
                var $cloneEl = $clone.find('[data-stable-id="' + stableId + '"]');
                if ($cloneEl.length > 0) {
                    containers.push({ stableId: stableId, $cloneTarget: $cloneEl });
                }
            }
        });

        // Begleitschluessel aus AP-2.2 lesen, nach class_id gruppieren - so
        // entsteht GENAU EIN AJAX-Aufruf je class_id, nicht einer je Container
        // (Akzeptanzkriterium AP-2.3).
        var classGroups = {};
        for (var c = 0; c < containers.length; c++) {
            var stableId = containers[c].stableId;
            var classId = null;
            try {
                classId = localStorage.getItem('cbd-board-' + stableId + '-classid');
            } catch (e) { /* localStorage nicht verfuegbar - Container ueberspringen */ }

            if (!classId) {
                continue; // Kein Server-Tafelbild fuer diesen Container bekannt
            }
            if (!classGroups[classId]) {
                classGroups[classId] = [];
            }
            classGroups[classId].push(containers[c]);
        }

        var classIds = Object.keys(classGroups);
        if (classIds.length === 0) {
            callback();
            return;
        }

        // pageId/classroomNonce kommen bevorzugt aus cbdPDFData (ergaenzt in
        // class-cbd-classroom.php fuer Seiten mit dem [cbd_classroom]-
        // Shortcode). Auf GEWOEHNLICHEN Seiten (der weit ueberwiegende Fall
        // fuer den PDF-Export) lokalisiert stattdessen
        // class-cbd-block-registration.php dieselben Werte unter dem eigenen
        // Namen window.cbdClassroomData (dort bereits vorhanden, unveraendert
        // von diesem AP) - als Rueckfall gelesen, damit Server-Tafelbilder
        // nicht nur auf Klassenraum-Shortcode-Seiten funktionieren, ohne eine
        // dritte Datei aendern zu muessen.
        var classroomData = window.cbdClassroomData || {};
        var pageId = cbdPDFData.pageId || classroomData.pageId || 0;
        var nonce = cbdPDFData.classroomNonce || classroomData.nonce || '';
        var pending = classIds.length;

        function requestDone() {
            pending--;
            if (pending <= 0) {
                callback();
            }
        }

        classIds.forEach(function (classId) {
            // Bereits in einem FRUEHEREN processOneBlock()-Durchlauf desselben
            // Export-Laufs abgefragt (anderer Top-Level-Container, gleiche
            // class_id)? Dann Cache-Treffer verwenden statt eines weiteren
            // AJAX-Aufrufs - siehe Kommentar bei serverDrawingsCache oben.
            if (serverDrawingsCache.hasOwnProperty(classId)) {
                if (serverDrawingsCache[classId].length > 0) {
                    applyServerDrawings(classGroups[classId], serverDrawingsCache[classId]);
                }
                requestDone();
                return;
            }

            $.ajax({
                url: cbdPDFData.ajaxurl,
                type: 'POST',
                timeout: 30000,
                data: {
                    action: 'cbd_get_page_drawings',
                    nonce: nonce,
                    class_id: classId,
                    page_id: pageId
                },
                success: function (response) {
                    // AP-2.1-Vertrag: {success:true, data:{drawings:[...]}} bei
                    // Erfolg, {success:false, data:{message:"..."}} bei
                    // Capability-/Zugriffsfehlern (z. B. fremde class_id) - in
                    // BEIDEN Faellen liefert der Server gueltiges JSON.
                    var drawings = (response && response.success && response.data && response.data.drawings)
                        ? response.data.drawings
                        : [];
                    // Auch ein leeres Ergebnis (Fehler, keine Zeichnungen) wird
                    // gecacht - sonst wuerde eine class_id ohne Zugriff/Daten
                    // bei JEDEM weiteren Container mit derselben class_id im
                    // selben Export-Lauf erneut angefragt.
                    serverDrawingsCache[classId] = drawings;
                    if (drawings.length > 0) {
                        applyServerDrawings(classGroups[classId], drawings);
                    }
                    requestDone();
                },
                error: function () {
                    // WICHTIG (Uebergabenotiz AP-2.1): Bei ungueltigem Nonce
                    // antwortet check_ajax_referer() mit HTTP 403 und LEEREM
                    // Rumpf (kein JSON) - das landet hier im error-Zweig, NICHT
                    // im success-Zweig mit response.success === false. Deshalb
                    // ein eigener, separater Zweig statt nur response.success
                    // zu pruefen. Beide Faelle (error und success:false) enden
                    // unschaedlich: keine Server-Tafelbilder fuer diese
                    // class_id, der PDF-Export laeuft mit dem Rest normal
                    // weiter (kein Abbruch des gesamten Exports).
                    serverDrawingsCache[classId] = [];
                    requestDone();
                }
            });
        });
    }

    /**
     * Fuegt die vom Bulk-Endpoint gelieferten Zeichnungen in die passenden
     * Klon-Container ein. `container_id` traegt bei mehrseitigen Tafelbildern
     * das Suffix `:pN` (siehe class-cbd-classroom.php, zerlege_container_id())
     * - der Teil vor dem Doppelpunkt ist die stableId, ueber die hier auf den
     * richtigen Container gematcht wird. Mehrere Seiten desselben Containers
     * werden nach Seitenzahl sortiert und alle eingefuegt (analog zum
     * bestehenden Mehrseiten-Verhalten der lokalen Notizen).
     *
     * @param {Array} containerGroup [{stableId, $cloneTarget}, ...] - alle
     *                Container dieser class_id (aus injectServerDrawings()).
     * @param {Array} drawings [{container_id, drawing_data}, ...] - Antwort
     *                des Bulk-Endpoints cbd_get_page_drawings.
     */
    function applyServerDrawings(containerGroup, drawings) {
        for (var i = 0; i < containerGroup.length; i++) {
            var stableId = containerGroup[i].stableId;
            var $target = containerGroup[i].$cloneTarget;

            var matched = [];
            for (var d = 0; d < drawings.length; d++) {
                var containerId = drawings[d].container_id || '';
                var baseId = containerId.split(':')[0];
                if (baseId === stableId && drawings[d].drawing_data &&
                    drawings[d].drawing_data.indexOf('data:image/') === 0) {
                    var pageMatch = /^:p(\d+)$/.exec(containerId.slice(baseId.length));
                    matched.push({
                        dataUrl: drawings[d].drawing_data,
                        pageIndex: pageMatch ? parseInt(pageMatch[1], 10) : 0
                    });
                }
            }
            if (matched.length === 0) continue;

            matched.sort(function (a, b) { return a.pageIndex - b.pageIndex; });

            // Label "Tafelbild" statt "Eigene Notiz" - Unterscheidung im PDF
            // zwischen lokalen und serverseitigen Zeichnungen (Plan-Vorgabe).
            var drawingHtml = '<div class="cbd-pdf-drawing-section" style="' +
                'margin: 12px 0; padding: 8px; page-break-inside: avoid;">';
            drawingHtml += '<div style="font-size: 11px; color: #666; margin-bottom: 6px; ' +
                'font-style: italic;">Tafelbild' +
                (matched.length > 1 ? ' (' + matched.length + ' Seiten)' : '') +
                '</div>';

            for (var m = 0; m < matched.length; m++) {
                var compressed = recompressBase64(matched[m].dataUrl, 0.75, 1200, 'image/png');
                drawingHtml += '<div style="margin: 4px 0; text-align: center; ' +
                    'page-break-inside: avoid;">';
                drawingHtml += '<img src="' + (compressed || matched[m].dataUrl) + '" style="' +
                    'max-width: 100%; height: auto; display: block; margin: 0 auto;" ' +
                    'alt="Tafelbild Seite ' + (matched[m].pageIndex + 1) + '" />';
                drawingHtml += '</div>';
            }

            drawingHtml += '</div>';

            var $content = $target.find('.cbd-container-content').first();
            if ($content.length > 0) {
                $content.append(drawingHtml);
            } else {
                $target.append(drawingHtml);
            }

            window.cbdDebug && console.log('[CBD PDF] Injected', matched.length, 'server drawing page(s) for', stableId);
        }
    }

    // =========================================================================
    // Formula Extraction
    // =========================================================================

    /**
     * TOTER CODE - wird an keiner Stelle aufgerufen (Stand N2, 2026-09-04).
     *
     * Diese Funktion sammelt gerendertes KaTeX-HTML (renderedHtml) fuer den
     * Serverzweig CBD_PDF_Generator::insert_formula(). Beide Seiten sind tot:
     * Der Weg rastert Formeln seit v3.1.58/59 im Browser zu PNG
     * (captureFormulaImages() weiter oben), und die an den Server gehende
     * Nutzlast enthaelt ausschliesslich id/image/width/height/isDisplay -
     * kein renderedHtml, kein latex.
     *
     * NICHT wiederbeleben: mPDFs CSS-Maschine kann KaTeX-Markup (.vlist,
     * .strut, absolute Positionierung, negative Raender, em-Ketten) nicht
     * setzen, und die KaTeX-Schriften sind dort nicht registriert.
     * Vollstaendige Begruendung samt Messwerten: docs/diagnose-pdf-formeln.md,
     * Abschnitte 3 und 8 (Variante B, ausdruecklich nicht empfohlen).
     *
     * Extract KaTeX formula data from block
     * Captures the rendered HTML so mPDF can display it
     */
    function extractFormulas($block) {
        var formulas = [];

        $block.find('.cbd-latex-formula').each(function (index) {
            var $formula = $(this);
            var latex = $formula.attr('data-latex') || '';
            var id = $formula.attr('id') || 'formula-' + index + '-' + Date.now();

            // Ensure element has an ID for server-side replacement
            if (!$formula.attr('id')) {
                $formula.attr('id', id);
            }

            // Get the rendered KaTeX HTML (already rendered in the browser)
            var $content = $formula.find('.cbd-latex-content').first();
            var renderedHtml = '';

            if ($content.length > 0 && $content.find('.katex').length > 0) {
                // KaTeX already rendered - grab the HTML
                // Clone to remove MathML annotations (cause doubled text in PDF)
                var $contentClone = $content.clone();
                $contentClone.find('.katex-mathml').remove();
                renderedHtml = $contentClone.html();
            } else if (latex && typeof katex !== 'undefined') {
                // Render now with KaTeX
                try {
                    var isDisplay = $formula.hasClass('cbd-latex-display');
                    var rawHtml = katex.renderToString(latex, {
                        displayMode: isDisplay,
                        throwOnError: false,
                        output: 'html'
                    });
                    // Remove MathML annotations to prevent doubled text
                    var $tmp = $('<div>').html(rawHtml);
                    $tmp.find('.katex-mathml').remove();
                    renderedHtml = $tmp.html();
                } catch (e) {
                    renderedHtml = '<span style="color:red;">Formula Error</span>';
                }
            }

            if (latex || renderedHtml) {
                formulas.push({
                    id: id,
                    latex: latex,
                    renderedHtml: renderedHtml
                });
            }
        });

        return formulas;
    }

    // =========================================================================
    // Interactive Element Screenshots
    // =========================================================================

    /**
     * Find interactive elements from "Eigene WP Blocks" that need screenshots.
     * Tags each element with a capture method: 'webgl', 'canvas', or 'html2canvas'.
     */
    function findInteractiveElements($block) {
        var elements = [];

        // Modular blocks (educational interactive blocks)
        var selectors = [
            '[class*="wp-block-modular-blocks-"]',
            '.modular-block-drag-and-drop',
            '.modular-block-multiple-choice',
            '.modular-block-drag-the-words',
            '.modular-block-statement-connector',
            '.modular-block-summary-block',
            '.modular-block-image-comparison',
            '.modular-block-point-of-interest',
            '.modular-block-molecule-viewer',
            '.modular-block-chart-block'
        ];

        $block.find(selectors.join(', ')).each(function (index) {
            var $el = $(this);

            // Skip if already inside another interactive element (avoid nested screenshots)
            if ($el.parents(selectors.join(', ')).length > 0) {
                return;
            }

            // Ensure it has an ID
            var id = this.id || 'interactive-' + index + '-' + Date.now();
            if (!this.id) {
                this.id = id;
            }

            // Determine best capture method
            var method = 'html2canvas';
            var webglCanvas = this.querySelector('canvas');
            if (webglCanvas) {
                try {
                    var gl = webglCanvas.getContext('webgl') || webglCanvas.getContext('webgl2');
                    if (gl) {
                        method = 'webgl';
                    } else {
                        method = 'canvas';
                    }
                } catch (e) {
                    // Canvas exists but context check failed - try direct export
                    method = 'canvas';
                }
            }

            elements.push({ element: this, id: id, method: method, canvas: webglCanvas });
        });

        return elements;
    }

    // Max screenshot dimensions to keep payload small
    var MAX_SCREENSHOT_WIDTH = 1200;
    var MAX_SCREENSHOT_HEIGHT = 900;

    /**
     * Downscale a canvas if it exceeds max dimensions, then export as JPEG.
     * Returns base64 string.
     */
    function canvasToCompressedBase64(sourceCanvas, jpegQuality) {
        var w = sourceCanvas.width;
        var h = sourceCanvas.height;
        var ratio = Math.min(1, MAX_SCREENSHOT_WIDTH / w, MAX_SCREENSHOT_HEIGHT / h);

        if (ratio < 1) {
            // Downscale via offscreen canvas
            var nw = Math.round(w * ratio);
            var nh = Math.round(h * ratio);
            var tmp = document.createElement('canvas');
            tmp.width = nw;
            tmp.height = nh;
            var ctx = tmp.getContext('2d');
            ctx.drawImage(sourceCanvas, 0, 0, nw, nh);
            return tmp.toDataURL('image/jpeg', jpegQuality);
        }

        return sourceCanvas.toDataURL('image/jpeg', jpegQuality);
    }

    /**
     * Take screenshots of interactive elements.
     * Uses direct canvas export for WebGL/canvas elements (fast & reliable),
     * falls back to html2canvas for DOM-only elements.
     * Sequential processing to avoid memory issues on iOS.
     */
    function screenshotInteractiveElements(elements, quality, callback) {
        var screenshots = [];
        var index = 0;
        var jpegQuality = 0.75; // Slightly lower for smaller payload

        // iOS canvas pixel limit
        var maxPixels = isIOS ? 16000000 : 64000000;

        function nextScreenshot() {
            if (index >= elements.length) {
                callback(screenshots);
                return;
            }

            var item = elements[index];
            var el = item.element;

            // --- WebGL / Canvas: direct export (fast, no html2canvas needed) ---
            if ((item.method === 'webgl' || item.method === 'canvas') && item.canvas) {
                try {
                    // For WebGL: force a render before capture if viewer has a render method
                    if (item.method === 'webgl') {
                        var viewer = item.canvas._symmetryViewer || item.canvas._3dmolViewer ||
                            (window.$3Dmol && item.canvas.__3dmolViewer);
                        if (viewer && typeof viewer.render === 'function') {
                            viewer.render();
                        }
                        // Ensure preserveDrawingBuffer by reading pixels immediately
                        var gl = item.canvas.getContext('webgl', { preserveDrawingBuffer: true }) ||
                                 item.canvas.getContext('webgl2', { preserveDrawingBuffer: true });
                    }

                    var base64 = canvasToCompressedBase64(item.canvas, jpegQuality);

                    // Check if canvas export produced valid data (not blank)
                    if (base64 && base64.length > 1000) {
                        window.cbdDebug && console.log('[CBD PDF] Direct canvas export for', item.id, '(' + Math.round(base64.length / 1024) + ' KB)');
                        screenshots.push({ id: item.id, base64: base64 });
                        index++;
                        setTimeout(nextScreenshot, 20);
                        return;
                    }
                    // Blank canvas - fall through to html2canvas
                    console.warn('[CBD PDF] Canvas export blank for', item.id, '- trying html2canvas');
                } catch (err) {
                    console.warn('[CBD PDF] Direct canvas export failed for', item.id, err);
                }
            }

            // --- html2canvas fallback for DOM elements ---
            if (typeof html2canvas === 'undefined') {
                console.warn('[CBD PDF] html2canvas not available, skipping', item.id);
                index++;
                setTimeout(nextScreenshot, 20);
                return;
            }

            var scale = quality;
            var totalPixels = el.offsetWidth * el.offsetHeight * scale * scale;
            if (totalPixels > maxPixels) {
                scale = Math.max(1, Math.sqrt(maxPixels / (el.offsetWidth * el.offsetHeight)));
            }

            html2canvas(el, {
                useCORS: true,
                allowTaint: false,
                scale: scale,
                logging: false,
                backgroundColor: '#ffffff'
            }).then(function (canvas) {
                var base64 = canvasToCompressedBase64(canvas, jpegQuality);
                window.cbdDebug && console.log('[CBD PDF] html2canvas for', item.id, '(' + Math.round(base64.length / 1024) + ' KB)');

                screenshots.push({ id: item.id, base64: base64 });
                index++;
                setTimeout(nextScreenshot, 50);
            }).catch(function (err) {
                console.warn('[CBD PDF] Screenshot failed for', item.id, err);
                index++;
                setTimeout(nextScreenshot, 50);
            });
        }

        nextScreenshot();
    }

    // =========================================================================
    // Image Recompression (synchronous via existing canvas)
    // =========================================================================

    /**
     * Synchronously recompress a base64 image to lower quality/smaller size.
     * Returns new base64 string or null on failure.
     *
     * AP-1.2 (PLAN-PDF-Export-und-Tafelmodus-Fixes.md): outputFormat
     * defaults to 'image/jpeg' (bisheriges Verhalten, unveraendert fuer
     * Screenshots interaktiver Elemente - die haben keine Transparenz).
     * Fuer Tafelmodus-Zeichnungen (drawingCanvas.toDataURL('image/png') in
     * board-mode.js liefert NUR die Zeichenebene mit transparentem
     * Hintergrund, siehe injectDrawingsFromStorage()/applyServerDrawings())
     * MUSS 'image/png' uebergeben werden: JPEG kennt keine Transparenz,
     * ctx.drawImage() auf eine neue Canvas komponiert transparente Pixel
     * beim Export als JPEG automatisch auf Schwarz - aus duennen schwarzen
     * Strichen auf transparentem Grund wurde dadurch ein durchgehend
     * schwarzes Rechteck (im Live-Test nach dem data:-Praefix-Fix
     * gefunden).
     */
    function recompressBase64(base64, quality, maxWidth, outputFormat) {
        outputFormat = outputFormat || 'image/jpeg';
        try {
            var img = document.createElement('img');
            img.src = base64;
            // img should load synchronously from data URI
            if (!img.complete || img.naturalWidth === 0) return null;

            var w = img.naturalWidth;
            var h = img.naturalHeight;
            var ratio = Math.min(1, maxWidth / w);
            var nw = Math.round(w * ratio);
            var nh = Math.round(h * ratio);

            var canvas = document.createElement('canvas');
            canvas.width = nw;
            canvas.height = nh;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, nw, nh);
            return canvas.toDataURL(outputFormat, quality);
        } catch (e) {
            return null;
        }
    }

    // =========================================================================
    // Server Communication
    // =========================================================================

    /**
     * Send structured block data to server for PDF generation
     * First runs a diagnosis check, then sends the actual PDF request
     */
    function sendToServer(blocksData, mode, $overlay) {
        // Step 1: Run diagnosis via REST API (bypasses admin-ajax.php)
        window.cbdDebug && console.log('[CBD PDF] Running server diagnosis via REST API...');

        var diagnoseUrl = cbdPDFData.resturl ? cbdPDFData.resturl + 'pdf-diagnose' : null;

        if (!diagnoseUrl) {
            console.warn('[CBD PDF] No REST URL, trying PDF directly');
            sendPDFRequest(blocksData, mode, $overlay);
            return;
        }

        $.ajax({
            url: diagnoseUrl,
            type: 'GET',
            timeout: 15000,
            success: function (info) {
                window.cbdDebug && console.log('[CBD PDF] Server info:', info);

                // Check for missing extensions
                var problems = [];
                if (!info.ext_mbstring) problems.push('PHP-Erweiterung "mbstring" fehlt');
                if (!info.ext_gd) problems.push('PHP-Erweiterung "gd" fehlt');
                if (!info.mpdf_available && !info.tcpdf_available) {
                    problems.push('Keine PDF-Bibliothek verfügbar (mPDF: ' + (info.mpdf_error || 'nicht geladen') + ')');
                }
                if (!info.temp_dir_writable) problems.push('Temp-Verzeichnis nicht beschreibbar');

                if (problems.length > 0) {
                    $overlay.remove();
                    handleError('Server-Voraussetzungen fehlen:\n- ' + problems.join('\n- '));
                    return;
                }

                // All checks passed - proceed with PDF generation
                sendPDFRequest(blocksData, mode, $overlay);
            },
            error: function (xhr) {
                console.warn('[CBD PDF] REST diagnosis failed:', xhr.status, xhr.responseText);
                // Try PDF generation anyway
                sendPDFRequest(blocksData, mode, $overlay);
            }
        });
    }

    /**
     * Actually send the PDF generation request
     */
    function sendPDFRequest(blocksData, mode, $overlay) {
        // Collect CSS variable values from the current page
        var cssVariables = collectCSSVariables();

        // Build filename
        var pageTitle = document.title.replace(/[^a-zA-Z0-9äöüÄÖÜß\s-]/g, '').trim();
        var filename = (pageTitle || 'container-blocks') + '-' + new Date().toISOString().slice(0, 10) + '.pdf';

        // Calculate payload size and warn if too large
        var payload = JSON.stringify(blocksData);
        var payloadKB = Math.round(payload.length / 1024);
        window.cbdDebug && console.log('[CBD PDF] Sending', blocksData.length, 'blocks to server, payload:', payloadKB, 'KB');

        // If payload > 6MB, try to reduce screenshot quality
        if (payload.length > 6 * 1024 * 1024) {
            console.warn('[CBD PDF] Payload too large (' + payloadKB + ' KB), recompressing screenshots...');
            for (var i = 0; i < blocksData.length; i++) {
                var block = blocksData[i];
                if (block.screenshots && block.screenshots.length > 0) {
                    for (var j = 0; j < block.screenshots.length; j++) {
                        var ss = block.screenshots[j];
                        if (ss.base64 && ss.base64.length > 200000) {
                            // Re-encode at lower quality via temp canvas
                            try {
                                var img = new Image();
                                var recompressed = recompressBase64(ss.base64, 0.5, 800);
                                if (recompressed) {
                                    ss.base64 = recompressed;
                                }
                            } catch (e) { /* keep original */ }
                        }
                    }
                }
            }
            payload = JSON.stringify(blocksData);
            window.cbdDebug && console.log('[CBD PDF] Recompressed payload:', Math.round(payload.length / 1024), 'KB');
        }

        // Use REST API (bypasses admin-ajax.php which may have issues)
        var pdfUrl = cbdPDFData.resturl ? cbdPDFData.resturl + 'generate-pdf' : null;

        if (pdfUrl) {
            // REST API endpoint
            $.ajax({
                url: pdfUrl,
                type: 'POST',
                timeout: 120000,
                contentType: 'application/json',
                data: JSON.stringify({
                    blocks_json: blocksData,
                    filename: filename,
                    mode: mode,
                    css_variables: cssVariables
                }),
                success: function (response) {
                    // AP-2.2: Das Overlay wird im Erfolgsfall NICHT mehr hier
                    // entfernt - es traegt jetzt die Download-Schaltflaeche
                    // (Begruendung an zeigeDownloadSchaltflaeche()). Im
                    // Fehlerfall muss es weiterhin verschwinden, sonst
                    // blockierte es im App-Fenster die ganze Anwendung.
                    // AP-2.fix1 (Review-Befund G1): `response &&` vorangestellt
                    // und der automatische Versuch gekapselt. Wirft
                    // downloadPDF() - oder schon der Zugriff auf .success bei
                    // einer leeren Antwort -, liefe die Ausnahme sonst am
                    // Overlay vorbei und es bliebe ohne Ausweg stehen; vor
                    // AP-2.2 deckte das vorgezogene $overlay.remove() diesen
                    // Fall mit ab. Die Regel "in JEDEM Fehlerfall entfernen"
                    // gilt auch fuer Ausnahmen.
                    if (response && response.success) {
                        window.cbdDebug && console.log('[CBD PDF] PDF generated with engine:', response.engine);
                        try {
                            downloadPDF(response.url, response.filename || filename);
                        } catch (e) {
                            console.warn('[CBD PDF] Automatischer Download fehlgeschlagen, Schaltflaeche bleibt:', e);
                        }
                        zeigeDownloadSchaltflaeche($overlay, response.url, response.filename || filename);
                    } else {
                        $overlay.remove();
                        console.error('[CBD PDF] Server error:', response && response.message);
                        handleError((response && response.message) || 'Unbekannter Fehler');
                    }
                },
                error: function (xhr, status, error) {
                    console.error('[CBD PDF] REST error:', status, error, 'Response:', xhr.responseText);

                    // Fallback: Try admin-ajax.php
                    window.cbdDebug && console.log('[CBD PDF] Falling back to admin-ajax.php...');
                    sendPDFViaAjax(payload, filename, mode, cssVariables, $overlay);
                }
            });
        } else {
            // No REST URL, use admin-ajax.php directly
            sendPDFViaAjax(payload, filename, mode, cssVariables, $overlay);
        }
    }

    /**
     * Fallback: Send PDF request via admin-ajax.php
     */
    function sendPDFViaAjax(payload, filename, mode, cssVariables, $overlay) {
        $.ajax({
            url: cbdPDFData.ajaxurl,
            type: 'POST',
            timeout: 120000,
            data: {
                action: 'cbd_generate_pdf',
                nonce: cbdPDFData.nonce,
                blocks_json: payload,
                filename: filename,
                mode: mode,
                css_variables: JSON.stringify(cssVariables),
                is_rest_fallback: '1'
            },
            success: function (response) {
                // AP-2.2: wie im REST-Zweig oben - im Erfolgsfall bleibt das
                // Overlay stehen und traegt die Download-Schaltflaeche, im
                // Fehlerfall wird es entfernt.
                // AP-2.fix1 (Review-Befund G1): dieselbe Absicherung wie im
                // REST-Zweig oben - siehe die Begruendung dort.
                if (response && response.success && response.data) {
                    window.cbdDebug && console.log('[CBD PDF] PDF generated via AJAX, engine:', response.data.engine);
                    try {
                        downloadPDF(response.data.url, response.data.filename || filename);
                    } catch (e) {
                        console.warn('[CBD PDF] Automatischer Download fehlgeschlagen, Schaltflaeche bleibt:', e);
                    }
                    zeigeDownloadSchaltflaeche($overlay, response.data.url, response.data.filename || filename);
                } else {
                    $overlay.remove();
                    var errorMsg = (response && response.data) ? response.data.message : 'Unbekannter Fehler';
                    console.error('[CBD PDF] AJAX error:', errorMsg);
                    handleError(errorMsg);
                }
            },
            error: function (xhr, status, error) {
                $overlay.remove();
                console.error('[CBD PDF] AJAX error:', status, error, 'Response:', xhr.responseText);

                if (status === 'timeout') {
                    handleError('Zeitüberschreitung - die Seite hat zu viele Inhalte.');
                } else {
                    var serverMsg = '';
                    try {
                        var resp = JSON.parse(xhr.responseText);
                        serverMsg = resp.data ? resp.data.message : (resp.message || '');
                    } catch (e) {
                        serverMsg = xhr.responseText ? xhr.responseText.substring(0, 300) : '';
                    }
                    handleError('Serverfehler: ' + (serverMsg || error || status));
                }
            }
        });
    }

    /**
     * AP-2.2: Schema der PDF-Adresse an die laufende Seite angleichen.
     *
     * WARUM: Die Adresse entsteht serverseitig aus
     * `wp_upload_dir()['baseurl']` (class-cbd-pdf-generator.php:250 und
     * :1031). Dieser Wert leitet sich aus der Option `siteurl` ab, NICHT aus
     * dem Schema der laufenden Anfrage. Auf einer ueber https aufgerufenen
     * Seite, deren `siteurl` noch als http gespeichert ist, entstuende damit
     * ein http-Link auf einer https-Seite - Chrome blockt das als unsicheren
     * Download, und der Hinweis erscheint NUR in der Adresszeile, die es im
     * App-Fenster nicht gibt.
     *
     * Angeglichen wird ausschliesslich das Schema, und nur bei GLEICHEM Host
     * samt Port. Eine fremde Herkunft bleibt unangetastet - dort waere ein
     * Schemawechsel eine Aenderung des Ziels, nicht eine Korrektur. Bei
     * jedem Zweifel (nicht parsbar, anderer Host) kommt die Adresse
     * unveraendert zurueck: Die Fehlerrichtung bleibt "so wie bisher".
     *
     * Auf dem Testserver ist der Fall nicht reproduzierbar (dort sind
     * `siteurl`, `home` und `baseurl` alle http) - die Angleichung ist
     * Vorsorge fuer die Produktivseite, gemessen begruendet in AP-2.1.
     *
     * @param {string} url Vom Server gemeldete Adresse
     * @return {string} Adresse, ggf. mit angeglichenem Schema
     */
    function gleicheSchemaAn(url) {
        try {
            var ziel = new URL(url, window.location.href);
            if (ziel.host === window.location.host && ziel.protocol !== window.location.protocol) {
                ziel.protocol = window.location.protocol;
                return ziel.href;
            }
        } catch (e) {
            // Nicht parsbar - unveraendert weiterreichen (bisheriges Verhalten).
        }
        return url;
    }

    /**
     * Download PDF file
     */
    function downloadPDF(url, filename) {
        // Fehlermeldung #7309 (iPad, Safari): Auf iOS/iPadOS gibt es KEINEN
        // automatischen Versuch mehr. Der frueher gesetzte target="_blank"
        // oeffnete - sofern Safari das Pop-up ohne frische Nutzeraktion
        // ueberhaupt zuliess - das PDF nur in einem neuen Tab zur Ansicht;
        // gespeichert war damit nichts, und der Weg von dort in die Dateien-
        // App ist fuer Schueler nicht auffindbar. Auf iOS fuehrt allein die
        // Schaltflaeche im Overlay zum Ziel (Teilen-Menue, siehe
        // bereiteTeilenVor()).
        if (isIOS) {
            return;
        }

        var link = document.createElement('a');
        link.href = gleicheSchemaAn(url);
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    /**
     * AP-2.2: Das Fortschritts-Overlay wird nach fertigem PDF nicht mehr
     * wortlos entfernt, sondern zeigt eine sichtbare Schaltflaeche
     * "PDF speichern".
     *
     * WARUM (gemessen in AP-2.1): `downloadPDF()` laeuft aus dem
     * AJAX-Erfolgszweig, also lange nach dem Klick des Nutzers. Chromes
     * transiente Nutzeraktivierung haelt gemessen **5003 ms**; schon ein
     * Export mit fuenf Containern braucht **6872 ms**, eine echte
     * Inhaltsseite 51-337 s. Auf JEDER realen Inhaltsseite trifft der
     * programmgesteuerte Klick die Aktivierung deshalb nicht mehr an -
     * Chrome behandelt den Download dann als "automatisch".
     * (AP-2.fix1, Review-Befund G4: Hier stand "NIE"; das ueberschrieb die
     * eigene Messung - ein Miniexport mit einem Container und ohne Formel
     * blieb unter 5 s und hatte die Aktivierung noch.)
     * Wird der Download blockiert, erscheint der Hinweis als
     * Symbol IN DER ADRESSLEISTE - und die gibt es im installierten
     * App-Fenster nicht. Der Nutzer sieht dann buchstaeblich nichts, weil
     * das Overlay im selben Moment verschwindet. Genau so lautete die
     * Meldung des Betreibers: "gar nichts, der Knopf reagiert, aber keine
     * Datei."
     *
     * Ein Klick auf diese Schaltflaeche erzeugt eine FRISCHE Aktivierung und
     * ist zugleich das sichtbare Feedback, das dem App-Fenster sonst fehlt.
     * Der automatische Versuch in `downloadPDF()` bleibt als erster Weg
     * erhalten - im normalen Browser-Tab funktioniert er heute, und ein
     * zweiter Download auf Klick ist harmlos.
     *
     * KEIN Zeitschloss: Das Overlay geht nur auf Klick weg. Ein automatisches
     * Schliessen traefe genau den langsamen Fall, fuer den das hier gebaut
     * ist.
     *
     * @param {jQuery} $overlay Das laufende Fortschritts-Overlay
     * @param {string} url      Vom Server gemeldete Adresse
     * @param {string} filename Dateiname fuer das download-Attribut
     */
    function zeigeDownloadSchaltflaeche($overlay, url, filename) {
        try {
            var ziel = gleicheSchemaAn(url);
            var $kasten = $overlay.children().first();
            if (!$kasten.length) {
                // Ohne Kasten kein Umbau - Overlay entfernen und den
                // automatischen Versuch wirken lassen (bisheriges Verhalten).
                $overlay.remove();
                return;
            }

            $kasten.empty();
            $('<h3></h3>')
                .text('PDF ist fertig')
                .css({ margin: '0 0 15px 0', 'font-size': '18px', color: colorTextPrimary })
                .appendTo($kasten);

            var $speichern = $('<a class="cbd-pdf-speichern"></a>')
                .attr({ href: ziel, download: filename })
                .text('PDF speichern')
                .css({
                    display: 'inline-block',
                    padding: '10px 22px',
                    'margin-bottom': '12px',
                    background: colorUiSurface,
                    // Text auf der Akzentflaeche: --color-text-on-accent, NICHT
                    // --color-background. Letztere wird im Darkmode dunkel,
                    // waehrend die orange Flaeche hell bleibt - genau dieser
                    // Kontrastfehler ist in floating-pdf-button.js schon
                    // einmal aufgetreten (CLAUDE.md, Abschnitt "Darkmode").
                    color: colorOnAccent,
                    'border-radius': '8px',
                    'text-decoration': 'none',
                    'font-size': '15px',
                    'font-weight': '600'
                })
                .appendTo($kasten);

            if (isIOS) {
                bereiteTeilenVor($speichern, ziel, filename);
            }

            $('<p></p>')
                .text(isIOS
                    ? 'Auf „PDF speichern“ tippen und im Menü '
                        + '„In Dateien sichern“ wählen.'
                    : 'Der Download startet normalerweise von selbst. '
                        + 'Passiert nichts, hier tippen.')
                .css({ margin: '0 0 14px 0', color: colorTextMuted, 'font-size': '13px' })
                .appendTo($kasten);

            $('<button type="button" class="cbd-pdf-schliessen"></button>')
                .text('Schliessen')
                .css({
                    display: 'block',
                    margin: '0 auto',
                    padding: '7px 18px',
                    background: 'transparent',
                    color: colorTextMuted,
                    border: '1px solid ' + colorBorderLight,
                    'border-radius': '6px',
                    cursor: 'pointer',
                    'font-size': '13px'
                })
                .on('click', function () { $overlay.remove(); })
                .appendTo($kasten);

            if (!downloadSchaltflaecheGemeldet) {
                downloadSchaltflaecheGemeldet = true;
                // Bewusst NICHT hinter window.cbdDebug: Beleg, dass der
                // reparierte Codestand laeuft (HTTP-Cache-Falle, siehe
                // CLAUDE.md).
                console.log('[CBD PDF] Download-Schaltflaeche im Overlay aktiv (App-Fenster-Fix, AP-2.2).');
            }
        } catch (e) {
            // Schlaegt der Umbau fehl, darf das Overlay nicht stehen bleiben -
            // im App-Fenster blockierte es sonst die ganze Anwendung.
            console.warn('[CBD PDF] Download-Schaltflaeche konnte nicht aufgebaut werden:', e);
            $overlay.remove();
        }
    }

    /**
     * Fehlermeldung #7309 (iPad, Safari): "PDF speichern" oeffnet auf
     * iOS/iPadOS das Teilen-Menue mit der fertigen Datei - dort stehen
     * "In Dateien sichern", "Drucken" und die Apps zur Auswahl. Das ist der
     * auf diesen Geraeten uebliche und verlaessliche Speicherweg; ein
     * <a download> landet dort bestenfalls unbemerkt in der Download-Liste
     * von Safari.
     *
     * Die Datei wird SOFORT vorgeladen, nicht erst beim Tippen:
     * navigator.share() verlangt eine frische Nutzeraktion, und die waere
     * nach einem erst im Klick gestarteten fetch() auf Safari nicht mehr
     * sicher vorhanden. Im Klick wird deshalb synchron geteilt.
     *
     * Rueckfall in jeder Richtung = der unveraenderte Link: Fehlt die
     * Web-Share-API, ist das Vorladen (noch) nicht fertig oder
     * fehlgeschlagen, greift der gewoehnliche href/download des Links.
     * Bewusst NUR `files`, ohne title/text - iOS legte sonst beim Sichern
     * zusaetzlich eine Textdatei ab.
     *
     * @param {jQuery} $link    Die Schaltflaeche "PDF speichern"
     * @param {string} url      Bereits schema-angeglichene Adresse
     * @param {string} filename Dateiname
     */
    function bereiteTeilenVor($link, url, filename) {
        if (!navigator.share || !navigator.canShare ||
            typeof File !== 'function' || typeof window.fetch !== 'function') {
            return;
        }

        var datei = null;

        window.fetch(url, { credentials: 'same-origin' })
            .then(function (antwort) {
                if (!antwort.ok) {
                    throw new Error('HTTP ' + antwort.status);
                }
                return antwort.blob();
            })
            .then(function (blob) {
                var name = /\.pdf$/i.test(filename) ? filename : filename + '.pdf';
                var kandidat = new File([blob], name, { type: 'application/pdf' });
                if (navigator.canShare({ files: [kandidat] })) {
                    datei = kandidat;
                }
            })
            .catch(function (e) {
                console.warn('[CBD PDF] Vorladen fuer das Teilen-Menue fehlgeschlagen, Link bleibt:', e);
            });

        $link.on('click', function (ereignis) {
            if (!datei) {
                return; // gewoehnlicher Link
            }
            ereignis.preventDefault();
            navigator.share({ files: [datei] }).catch(function (e) {
                if (e && e.name === 'AbortError') {
                    return; // Nutzer hat das Menue geschlossen
                }
                console.warn('[CBD PDF] Teilen fehlgeschlagen, direkter Abruf:', e);
                window.location.href = url;
            });
        });
    }

    /**
     * Collect current CSS variable values from the page.
     *
     * AP-1.fix1 (PLAN-PDF-Export-und-Tafelmodus-Fixes.md): PDFs sollen den
     * Darkmode grundsaetzlich NICHT abbilden, unabhaengig davon, ob die Seite
     * gerade im Hell- oder Dunkelmodus angezeigt wird - ein PDF ist ein
     * eigenstaendiges Dokument, kein Theme-Snapshot. AP-1.2 hatte
     * urspruenglich nur dafuer gesorgt, dass der Darkmode-Zustand *korrekt*
     * uebernommen wird (dunkler Text auf dunklem Grund -> heller Text auf
     * dunklem Grund) - das war nicht die gewuenschte Loesung. Fix: das
     * data-theme-Attribut auf <html> wird waehrend des synchronen Auslesens
     * kurzzeitig entfernt (erzwingt den Hellmodus-Wertesatz aus dem
     * bestehenden :root-Block, inkl. etwaiger Customizer-Anpassungen) und
     * direkt danach wiederhergestellt - kein sichtbarer Flackereffekt, da
     * synchron und ohne Repaint zwischen den beiden Zeilen.
     */
    function collectCSSVariables() {
        var htmlEl = document.documentElement;
        var previousTheme = htmlEl.getAttribute('data-theme');
        if (previousTheme === 'dark') {
            htmlEl.removeAttribute('data-theme');
        }

        var root = getComputedStyle(htmlEl);
        var result = {
            specialText: root.getPropertyValue('--color-special-text').trim() || '#71230a',
            uiSurface: root.getPropertyValue('--color-ui-surface').trim() || '#e24614',
            uiSurfaceDark: root.getPropertyValue('--color-ui-surface-dark').trim() || '#c93d12',
            uiSurfaceLight: root.getPropertyValue('--color-ui-surface-light').trim() || '#f5ede9',
            sidebarBorder: root.getPropertyValue('--color-sidebar-border').trim() || '#e0e0e0',
            primaryText: root.getPropertyValue('--color-text-primary').trim() || '#333333',
            background: root.getPropertyValue('--color-background').trim() || '#ffffff',
            lightBackground: root.getPropertyValue('--color-background-light').trim() || '#f8f9fa'
        };

        if (previousTheme === 'dark') {
            htmlEl.setAttribute('data-theme', previousTheme);
        }

        return result;
    }

    // =========================================================================
    // UI: Progress Overlay & Error Handling
    // =========================================================================

    /**
     * Create progress overlay
     */
    function createProgressOverlay(totalBlocks) {
        var $overlay = $('<div id="cbd-pdf-progress" style="' +
            'position:fixed; top:0; left:0; width:100%; height:100%; ' +
            'background:rgba(0,0,0,0.7); z-index:9999999; display:flex; ' +
            'align-items:center; justify-content:center;">' +
            '<div style="background:' + colorBackground + '; padding:30px 40px; border-radius:12px; ' +
            'text-align:center; min-width:300px; box-shadow:0 10px 40px rgba(0,0,0,0.3);">' +
            // AP-2.2: color explizit aus derselben Momentaufnahme wie der
            // Kastenhintergrund. Ohne die Angabe erbte die Ueberschrift die
            // Textfarbe der Seite - im Dunkelmodus hell auf weisser Flaeche
            // und damit unlesbar (live gesehen). Betrifft auch den bisherigen
            // Fortschrittstext waehrend des gesamten Exports.
            '<h3 style="margin:0 0 15px 0; font-size:18px; color:' + colorTextPrimary + ';">PDF wird erstellt</h3>' +
            '<div class="cbd-pdf-progress-bar" style="background:' + colorBorderLight + '; border-radius:8px; ' +
            'height:8px; margin:0 0 12px 0; overflow:hidden;">' +
            '<div class="cbd-pdf-progress-fill" style="background:' + colorUiSurface + '; height:100%; ' +
            'width:0%; border-radius:8px; transition:width 0.3s ease;"></div></div>' +
            '<p class="cbd-pdf-progress-text" style="margin:0; color:' + colorTextMuted + '; font-size:14px;">' +
            'Block 1 von ' + totalBlocks + ' wird verarbeitet...</p>' +
            '</div></div>');
        return $overlay;
    }

    /**
     * Update progress display
     */
    function updateProgress($overlay, current, total, message) {
        var pct = Math.round((current / total) * 100);
        $overlay.find('.cbd-pdf-progress-fill').css('width', pct + '%');
        $overlay.find('.cbd-pdf-progress-text').text(message || 'Block ' + current + ' von ' + total + '...');
    }

    /**
     * Handle errors with fallback to window.print()
     */
    function handleError(message) {
        var useprint = confirm(
            'PDF-Erstellung fehlgeschlagen:\n' + message +
            '\n\nMöchten Sie stattdessen die Browser-Druckfunktion verwenden?'
        );
        if (useprint) {
            window.print();
        }
    }

    window.cbdDebug && console.log('[CBD PDF] Server-side PDF export loaded (v3.0, iOS:', isIOS, ')');
})();
