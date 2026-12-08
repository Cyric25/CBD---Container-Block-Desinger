# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Container Block Designer is a WordPress plugin that creates customizable container blocks for the Gutenberg Block Editor. It allows users to create, manage, and apply styled container blocks with features like collapsible sections, copy-to-clipboard, screenshots, and automatic numbering.

**Current Version:** 3.1.149 (Stand nach Phase 3 von `Plan_Archiv/PLAN-Blocktext-Formatierung.md`: „Text auf die Tafel" mit Formatierung seit 3.1.148 und „Text bearbeiten" für einen einzelnen gewählten Text; die genaue Nummer steht in `CBD_VERSION`)
**WordPress Requirements:** 6.0+
**PHP Requirements:** 7.4+ (rückwärtskompatibel; getestet auf 7.4.33)
**Tested up to:** WordPress 6.4, PHP 8.4

## Produktivumgebung (belegt, Stand 2026-09-17)

Über die Zielumgebung stand in den Plänen dieses Projekts jahrelang nur
„all-inkl Shared Hosting, kein SSH". `AP-0.2` des Vorhabens
`PLAN-Schneller-Klassenpuls.md` hat sie erstmals systematisch erhoben. **Jede
Angabe hier ist belegt, keine geraten**; Quelle je Zeile und die vollständigen
Messwerte stehen in `docs/voraussetzungen-kas.md`, das Abfrageskript in
`docs/pruefung-voraussetzungen.js` (ausschließlich lesend).

| Angabe | Wert | Quelle |
|---|---|---|
| Adresse | `https://chemiefos.fos-meran.it`, **HTTPS** | Konsolenskript |
| Produkt/Tarif | **„Privat Premium" — ein WEBHOSTING-Tarif**, kein Managed-, kein Root-Server | Hosting-Administration |
| PHP-Version | **8.2.33-nmm1** | WordPress-Systembericht |
| Cronjobs | **verfügbar** (enthalten ab Stufe `PrivatPlus`) | Betreiber |
| `wp-content/uploads/` beschreibbar | **ja** — alle vier vom Plugin angelegten Unterverzeichnisse antworten mit HTTP 403, also „vorhanden, Auflistung aus" | Konsolenskript |
| `.json` aus `uploads` ausgeliefert | **keine Sperre erkennbar** — `.json` und `.txt` antworten gleich (404 gegen 404); ein Filter auf den Pfad ergäbe 403 gegen 404 | Konsolenskript |
| Verzeichnisauflistung in `uploads` | **aus** (HTTP 403) — anders als auf dem lokalen Testserver, wo sie an ist | Konsolenskript |
| `.htaccess` wird ausgewertet | **ja** — dort sind auch die IP-Beschränkungen der Website umgesetzt | Hosting-Administration |
| `WP_DEBUG_LOG` | **aus** — und muss es bleiben (rund 34 Boot-Protokollzeilen je Anfrage) | Konsolenskript |
| WordPress-Version | 7.1 | Konsolenskript |

**Die PHP-Version ändert nichts an der Zielvorgabe.** Das Plugin bleibt auf
**PHP 7.4** ausgelegt und wird weiter mit `tools/check-php74.php` geprüft —
die konservativere Grenze zählt, nicht die installierte Version.

### Zwei Folgerungen, die künftigen Vorhaben Arbeit ersparen

**1. Push scheidet aus, und der KAS-Zugang ändert daran nichts.** Der Tarif
ist Webhosting — kein eigener Server, kein dauerhafter Prozess. Ein
WebSocket-Dienst ist laut all-inkl-Support im Shared Hosting „kaum umsetzbar
und nicht empfehlenswert"; SSE und Long-Polling belegen je Schüler einen
PHP-Arbeitsprozess; Web Push erzwingt in allen Browsern
`userVisibleOnly: true`, also eine sichtbare Systembenachrichtigung je
Signal, und liefe über die Push-Server von Google/Mozilla/Apple (DSGVO).
Cronjobs gibt es, aber Cron läuft Server→Server und erreicht keinen Browser.
**KAS ist ein Verwaltungspanel, kein neues Prozessmodell.** Die geplante
Phase 4 des Vorhabens „Schneller Klassenpuls" (gehaltene Verbindung) ist
daraufhin **vollständig entfallen**. Wer die Frage erneut stellt: Die Antwort
steht in `docs/voraussetzungen-kas.md`, Abschnitt „Folgen für den Plan",
Punkt 2 — sie ist beantwortet, nicht offen.

**2. Aus einem `Server:`-Antwortkopf lässt sich die Verarbeitungskette nicht
ableiten.** Die Installation meldet `Server: nginx`. Daraus wurde einmal
geschlossen, eine `.htaccess` sei dort wirkungslos — **falsch**: Dahinter
arbeitet ein Apache, der sie liest. Der Kopf nennt die äußerste Schicht,
nicht die verarbeitende; bei Shared Hosting ist nginx vor Apache die
verbreitete Aufstellung. Die Fehlaussage stand bereits in drei Dateien, bevor
eine Rückfrage bei der Hosting-Administration sie widerlegte.

### Der `.json`-Handtest ist erbracht (2026-09-18)

Die Sonde aus `AP-0.2` konnte nur zeigen, dass **keine Regel auf den Pfad
greift** (beide Sondendateien existierten nicht). Ob eine **tatsächlich
vorhandene** `.json` ausgeliefert wird, blieb ungemessen und war im Plan als
`NW-1` als Gate vor dem Ausrollen geführt. **Jetzt gemessen**, mit einer von
Hand angelegten `wp-content/uploads/nw1-probe.json` auf der
Produktivinstallation:

| | |
|---|---|
| Status | **HTTP 200** |
| `Content-Type` | **`application/json`** |
| Rumpf | unversehrt, als JSON lesbar |
| `Content-Encoding` | `br` (67 Byte auf der Leitung) |
| `Accept-Ranges` / `ETag` | `bytes` / `"49-65bc198c1beaa-br"` |

**Drei Nebenbefunde, die über den Handtest hinaus zählen:**

1. **Der Passwortschutz der Seite gilt nicht für statische Dateien.** Die
   Produktivseite zeigt für jede von WordPress gerenderte Adresse eine
   Passwortabfrage; `wp-includes/js/jquery/jquery.min.js` antwortet dagegen
   mit 200 und `application/javascript`. Ein **nicht angemeldeter**
   Schülerbrowser erreicht die Pulsdatei also — die Voraussetzung, auf der
   Stufe 1 des Vorhabens „Schneller Klassenpuls" ruht.
2. **Die Auslieferung läuft ohne PHP.** `Accept-Ranges: bytes` und das
   Apache-ETag-Format (`"<größe>-<mtime>"`) zeigen den Dateiweg des
   Webservers, nicht einen PHP-Durchlauf. Das ist der ganze Zweck der
   Pulsdatei und am Zielsystem nachgewiesen statt angenommen.
3. **Der Server unterscheidet Groß- und Kleinschreibung.** Die Probedatei
   hieß zunächst `nw1-probe.JSON`; der Aufruf mit kleiner Endung lieferte
   404 **mitsamt der WordPress-Passwortseite** — byteartgleich zu einem frei
   erfundenen Dateinamen. Für das Plugin folgenlos (es schreibt durchgehend
   klein), aber eine Falle für jeden künftigen Handtest: **Eine falsch
   geschriebene Datei ist von einer blockierten nicht zu unterscheiden.**
   Wer so etwas misst, braucht eine Gegenprobe mit einem Namen, der sicher
   nicht existiert.

**Die Probedatei ist seit dem 2026-09-20 entfernt — nachgewiesen, nicht
behauptet:** Der Abruf antwortet mit HTTP 404, während
`wp-includes/js/jquery/jquery.min.js` im selben Lauf mit 200 antwortet (die
404 ist also die Abwesenheit der Datei, keine Sperre), Gegenprobe mit einem
erfundenen Namen ebenfalls 404.

> **Hier stand vorher „wurde nach der Messung wieder entfernt" — zwei Tage
> lang falsch.** Das Review `AP-3.rev` hat die Datei am 2026-09-19 noch mit
> HTTP 200 und demselben `Last-Modified` auf die Sekunde abgerufen. Drei
> Dokumente behaupteten die Entfernung, keines hatte sie geprüft (Befund
> `B1`, mittel; korrigiert in `AP-3.fix1`). Die Lehre steht schon in Punkt 3
> darüber und gilt hier genauso: **abrufen, nicht annehmen.**


## Architecture

### Core Plugin Structure

The plugin follows a **singleton pattern** with **service container architecture**:

1. **Main Plugin Class** (`container-block-designer.php`): `ContainerBlockDesigner` singleton that bootstraps the entire plugin
2. **Service Container** (`includes/class-service-container.php`): Dependency injection container managing all services
3. **Autoloader** (`includes/class-autoloader.php`): PSR-4 compatible fallback autoloader when Composer is unavailable

### Initialization Flow

1. `ContainerBlockDesigner::get_instance()` creates singleton
2. Service container initialized via `init_container()`
3. Dependencies loaded via `load_dependencies()`
4. Services registered through container: database, style_loader, block_registration, ajax_handler, admin
5. Block registration occurs on `init` hook through `CBD_Block_Registration::register_blocks()`

### Key Services (Service Container)

Access services via: `cbd_get_service('service_name')` or through the container

- **database**: Database operations wrapper
- **style_loader**: Dynamic CSS generation and caching (`CBD_Style_Loader`)
- **block_registration**: Registers blocks with WordPress (`CBD_Block_Registration`)
- **ajax_handler**: Handles AJAX requests (`CBD_Ajax_Handler`)
- **admin**: Admin interface management (`CBD_Admin`)
- **schema_manager**: Database schema and migrations (`CBD_Schema_Manager`)

### Database Schema

**Table:** `{$wpdb->prefix}cbd_blocks`

Columns:
- `id`: Auto-increment primary key
- `name`: Unique block identifier (slug format, e.g., 'basic-container')
- `title`: Display name
- `description`: Block description
- `config`: JSON configuration (allowInnerBlocks, maxWidth, minHeight)
- `styles`: JSON styles (padding, background, border, typography)
- `features`: JSON features (collapsible, icon, copyText, screenshot, numbering)
- `status`: 'active' or 'inactive'
- `created_at`, `updated_at`: Timestamps

### Block Registration System

Blocks are **dynamically registered** from database entries:

1. `CBD_Block_Registration::register_blocks()` queries active blocks from database
2. Each block registered as `container-block-designer/{sanitized-name}`
3. Blocks support nested InnerBlocks via Gutenberg
4. Render callback: `CBD_Block_Registration::render_block()`

**Important:** Block names in database must be lowercase, hyphenated (e.g., 'basic-container', 'card-container', 'hero-section')

### Frontend Rendering

- **Primary Renderer**: `CBD_Block_Registration::render_block()` (server-side block rendering)
- **Frontend JavaScript**: `assets/js/interactivity-fallback.js` handles interactive features (collapsible, copy, screenshot)
- **Interactivity API**: `assets/js/interactivity-store.js` uses WordPress Interactivity API for modern state management
- **Features Handled:**
  - Collapsible sections (with toggle buttons)
  - Copy text to clipboard
  - Screenshot generation (using html2canvas)
  - Automatic numbering of nested blocks
  - LaTeX math rendering via KaTeX

### Admin Interface

Admin pages (located in `admin/` directory):
- **Blocks List** (`blocks-list.php`): Overview of all container blocks
- **New Block** (`new-block.php`): Create new container block designs
- **Edit Block** (`edit-block.php`): Modify existing block configurations
- **Settings** (`settings.php`): Plugin settings
- **Import/Export** (`import-export.php`): Bulk operations for blocks

Admin menu registered via `CBD_Admin::add_admin_menu()`

### Custom User Roles

**Block-Redakteur Role:** Limited access role for content editors
- Can edit pages and use container blocks
- Cannot create/modify block designs
- Cannot access Posts menu (hidden via CSS/JS)
- Managed by `ContainerBlockDesigner::create_block_editor_role()`

**Capabilities:**
- `cbd_edit_blocks`: Use container blocks in editor
- `cbd_edit_styles`: Edit block styles (admins only)
- `cbd_admin_blocks`: Access admin interface (admins only)

**Bekannter Befund: `wp_kses_post()` zerstört LaTeX im Blocktitel (gefunden
2026-08-21, bei der Abnahme eines anderen Vorhabens).** Die Rolle hat kein
`unfiltered_html` — die Fähigkeit steht nicht in
`cbd_block_redakteur_capabilities()` (`includes/functions.php:318-349`).
WordPress schickt `post_content` beim Speichern für jede Rolle ohne diese
Fähigkeit durch `wp_filter_post_kses()`. **Gemessen** (Testserver, WordPress
7.0.4, direkter Aufruf von `wp_kses_post()` auf Blockmarkup):

| Eingabe im **Blocktitel** | Nach kses |
|---|---|
| `\frac{a}{b}` | `rac{a}{b}` |
| `\beta` | `eta` |
| `\cdot`, `\sum_{i=1}^{n}`, `\alpha` | Titel unlesbar zerstört |
| `\nabla`, `\tau`, `\rho` | unverändert |

**Dieselben Ausdrücke im Block-INHALT überleben unverändert** — betroffen
ist nur, was im HTML-Kommentar des Block-Trenners steht (Blockattribute,
darunter `blockTitle`). Der Effekt trifft jede Rolle ohne `unfiltered_html`,
nicht nur Block-Redakteur, und existiert unabhängig vom Seitenimporter, seit
es Container-Blöcke mit Titeln gibt — der Seitenimporter umgeht kses bewusst
nicht (siehe Kommentar bei `class-cbd-page-importer.php:248`), ist aber auch
nicht die Ursache. **Noch nicht gemessen:** ein Ende-zu-Ende-Nachweis mit
einem echten Block-Redakteur-Konto steht aus (auf dem Testserver existiert
keines). Folge für `docs/archiv/PLAN-Formeln-in-Blocktiteln.md`: Ein dort geplantes
Rendern von Formeln in Blocktiteln liefe für Block-Redakteure ins Leere,
solange der Titel beim Speichern bereits zerstört wird. Details:
`docs/archiv/PLAN-Importer-Elternseite.md`, Abschnitt 10.

## Development Commands

### PHP/WordPress

```bash
# Run WordPress CLI commands
wp core version

# Check database tables
wp db query "SHOW TABLES LIKE 'wp_cbd_blocks'"

# Clear plugin caches
wp cache flush
```

### Code Quality (Composer scripts)

```bash
# Run PHPUnit tests
composer test

# Run PHP CodeSniffer (WordPress Coding Standards)
composer cs

# Auto-fix coding standards issues
composer cbf

# Static analysis (PHPStan)
composer analyze
```

### Common Development Tasks

1. **Clearing Plugin Cache:**
   - Style cache stored in WordPress transients
   - Clear via: `CBD_Style_Loader::get_instance()->clear_styles_cache()`
   - Or flush all caches: `wp cache flush`

2. **Adding New Block Types:**
   - Insert into `{$wpdb->prefix}cbd_blocks` table
   - Or use admin interface: Admin → Container Blocks → Block hinzufügen

3. **Debugging Block Registration:**
   - Enable WP_DEBUG in wp-config.php
   - Check error logs at: `wp-content/debug.log`
   - Block registration logs prefixed with `[CBD Block Registration]`

### Plugin ZIP Creation

**CRITICAL: Always run syntax check before creating plugin ZIP!**

CDB-Designer uses pure PHP with vanilla JavaScript (no build process required), but syntax checking is mandatory.

**PHP 7.4-Kompatibilität (automatisch):** `node create-plugin-zip.js` führt vor dem
Versions-Bump/ZIP-Bau automatisch `tools/check-php74.php` aus (parst alle Plugin-Dateien
gezielt gegen PHP 7.4 via nikic/php-parser) und **bricht ab, wenn PHP-8.0-only-Syntax
gefunden wird**. Wichtig, weil lokal oft PHP 8.x läuft und `php -l` 8.0-Syntax NICHT als
Fehler meldet — die Zielumgebung ist aber PHP 7.4.33. Manuell prüfbar mit
`php tools/check-php74.php`.

**Create distributable plugin ZIP:**

```bash
# ALWAYS run syntax check first!
for file in *.php includes/*.php includes/Database/*.php; do php -l "$file" || exit 1; done && node create-plugin-zip.js
```

**Syntax Check (MANDATORY before ZIP creation):**

```bash
# Check all PHP files for syntax errors
for file in *.php includes/*.php includes/Database/*.php; do
  echo "Checking $file..."
  php -l "$file" || exit 1
done
```

**Complete workflow (recommended):**

```bash
# 1. Syntax check all PHP files
for file in *.php includes/*.php includes/Database/*.php; do
  php -l "$file" || exit 1
done

# 2. If no errors: Create plugin ZIP
node create-plugin-zip.js

# 3. Commit and push
git add .
git commit -m "Your commit message"
git push origin main
```

**Why this matters:**
- Prevents distributing broken PHP code
- Catches syntax errors in main plugin file, includes, and Database classes
- Ensures WordPress won't show fatal errors
- Required before every ZIP creation

**What gets checked:**
- Plugin main file: `container-block-designer.php`
- All files in `includes/` directory
- All files in `includes/Database/` directory
- Syntax validation via `php -l`
- Exit immediately on first error (`|| exit 1`)

**If syntax error found:**
- Fix the error
- Re-run syntax check
- Only then create ZIP

**ZIP output location:** `container-block-designer-v{version}.zip` (plugin root)

**Autoloader-Schutz (KRITISCH, seit v3.1.66):** Das ZIP schließt Composer-
Dev-Pakete (phpunit, wpcs, …) aus. `create-plugin-zip.js` führt deshalb vor
dem Zippen automatisch `composer dump-autoload --no-dev --optimize` aus und
stellt den Dev-Autoloader danach wieder her. **Diesen Schritt niemals
entfernen** — ein mit Dev-Paketen generierter Autoloader bindet phpunit-Dateien
fest ein → Fatal Error / HTTP 500 auf der Zielinstallation (passiert bei den
ZIPs v3.1.63–3.1.65). ZIPs daher NUR über `node create-plugin-zip.js` bauen,
nie manuell zippen. Verifikation nach dem Bau: ZIP entpacken und
`php -r 'define("ABSPATH","/"); require ".../vendor/autoload.php";'` muss
ohne Fatal laufen.

## Content-Importer (Markdown → Container-Blöcke)

Editor → Menü „⋮" → **Inhalt importieren (K1/K2/K3)**.
PHP: `includes/class-cbd-content-importer.php`, UI: `assets/js/content-importer.js`.

> Es gibt **zwei Wege in denselben Parser**: diesen Dialog im Editor und den
> Seitenimport (Abschnitt „Block-Serializer" weiter unten), der ganze Seiten
> aus Markdown-Dateien anlegt. `parse_markdown_content()` ist geteilt und darf
> nicht einseitig geändert werden — jede Änderung trifft beide Wege.

**Parser-Regeln (seit v3.1.70 strukturtolerant — es geht KEIN Inhalt verloren):**

| Markdown | Bedeutung |
|---|---|
| `# H1` | Thema (`topic`); dient als Titel-Fallback |
| `## H2` | **Stilname.** Jede H2 bildet eine eigene Gruppe (`h2-<slug>`) = einen Stil-Slot im Dialog. Die Kompetenz-Schlüsselwörter (`$section_keywords`) steuern nur noch Badge-Farbe und den Legacy-Vorschlag, NICHT die Gruppierung |
| `### H3` | Block-Titel (nicht im Inhalt) |
| `<!-- accordion: … -->` | **Accordion-Direktive** für die gesamte laufende H2-Gruppe (siehe unten) |
| alles andere | Inhalt |

### Accordion-Import (seit v3.1.76)

Eine Zeile der Form `<!-- accordion: level=3, numbering=true, multiple=false, openFirst=false, expandAll=false -->`
unter einer H2 bedeutet: Die `###`-Abschnitte dieser Gruppe werden **nicht** als
einzelne Container-Blöcke eingefügt, sondern als **ein** Block
`modular-blocks/accordion` (Plugin „Eigene WP Blocks"), in dem jeder Abschnitt
eine Klappzeile bildet — Abschnittstitel wird zur Überschrift der Ebene `level`,
Abschnittsinhalt zum Zeileninhalt. Ohne Optionen (`<!-- accordion -->`) gelten
die Defaults; `level` außerhalb 2–5 fällt auf 3 zurück; Wahrheitswerte werden
tolerant gelesen (`true`/`1`/`ja`/`yes`).

Die Direktivzeile wird aus dem Inhalt entfernt — sonst entstünde ein
Extra-Abschnitt, dessen Inhalt nur aus dem HTML-Kommentar besteht. Die Direktive
ist **gruppen-, nicht abschnittsgebunden** und wird bei der nächsten H2 (und bei
H1) zurückgesetzt.

Datenweg: `parse_accordion_directive()` → `$groups[$key]['accordion']`
(`null` oder Objekt mit `enabled`/`level`/`multiple`/`numbering`/`openFirst`/`expandAll`)
→ AJAX-Antwort unter `response.data.groups[i].accordion` → Einfüge-Zweig in
`assets/js/content-importer.js`.

**Kreuz-Plugin-Abhängigkeit (wichtig):** Der Zielblock stammt aus einem anderen
Plugin. Das JS erzeugt ihn nur, wenn `wp.blocks.getBlockType('modular-blocks/accordion')`
ihn kennt; fehlt er (Plugin nicht aktiv oder Block in „Einstellungen → Modulare
Blöcke" abgeschaltet), greift das alte Verhalten und der Dialog zeigt eine
erklärende Warnung. Niemals einen unregistrierten Blocktyp erzeugen — das ergibt
im Editor „Block enthält unerwarteten Inhalt".

**Kombination mit Stil:** Ist der Gruppe zusätzlich ein Container-Design
zugewiesen, liegt das Accordion **innerhalb** des Containers (Container außen,
`blockTitle` = H2-Text). Ohne Zuweisung kommt es direkt in die Seite.

Im Dialog zeigt jede Direktiv-Gruppe „Wird als Accordion importiert – N
Klappzeilen" plus eine vorbelegte Checkbox; Abwählen erzwingt das alte
Verhalten. Die Direktive ist also ein Vorschlag, keine Zwangsjacke.

Beim Ausrollen zählt die Reihenfolge: **erst** das Block-ZIP `accordion.zip`
(damit der Blocktyp existiert), **dann** das CDB-Plugin-ZIP.

Titel-Fallback-Kette: H3 → H2 → H1 → „Abschnitt N". Erfasst werden auch
Präambeln vor der ersten Überschrift, Inhalt direkt unter H2 und Dateien
**ganz ohne Überschriften** (früher gingen diese Fälle still verloren, weil
`save_block()` `topic && competence && title` verlangte).

**Gruppen & automatische Style-Zuordnung (v3.1.71):** Jede H2, die keine
Kompetenzstufe ist, wird zu einer eigenen Gruppe mit eigener Style-Zeile im
Dialog — `## Übungen` und `## Hinweise` sind also getrennt zuweisbar, nicht
mehr ein Sammeltopf. `attach_style_suggestions()` matcht den H2-Text gegen
Name/Slug der aktiven Block-Designs:

1. **exakt** normalisiert (`match_style_for_label()` → `normalize_key()`:
   lowercase, Umlaute → ae/oe/ue, Sonderzeichen → `-`), z. B. „Übungen" = `uebungen`
2. **Stammform** (`stem_key()`, Singular/Plural + Umlaut-Plural):
   „Hinweise" ≈ `hinweis`, „Merksätze" ≈ `merksatz`
3. **Teilstring** (ab 4 Zeichen, längster Treffer): „Übungen zum Kapitel" ⊃ `uebungen`

Vorschlagsreihenfolge: (1) exakter Name/Slug-Treffer → automatisch zuweisen;
(2) klassische Kompetenz-Überschrift („## Basiswissen") ohne gleichnamiges
Design → Legacy-Default `infotext_k1/k2/k3`/`quellen`; (3) nur unscharfer
Treffer → Hinweis ohne Zuweisung.

**Achtung Teilstring-Falle (Fix v3.1.75):** Schlüsselwörter werden nur erkannt,
wenn sie die ganze Überschrift oder deren erstes Wort sind. Vorher matchte
`strpos($heading,'k1')` auch `## aufgaben_k1` und `## hilfen_k1` → alle fielen
mit `## infotext_k1` in eine Gruppe. Zusätzlich gilt: entspricht die H2 dem
Namen/Slug eines Designs, ist sie immer eine Stil-Angabe.
`hasSubheadings` je Gruppe zeigt, ob `###`-Unterabschnitte folgen.

**Automatisch vorbelegt wird NUR Strategie 1 (exakte Namensgleichheit).**
Unscharfe Treffer (2/3) erscheinen ausschließlich als Hinweis am Select
(`similarStyle`) — die Zuweisung macht der Nutzer bewusst selbst; das Select
steht dann auf „ohne Container". Warn-Notice nennt alle Gruppen ohne exakten
Treffer. `other` = Abschnitte ganz ohne Überschrift.
`competence` bleibt für Farben/Rückwärtskompatibilität erhalten, für die
Style-Zuweisung ist `groupKey` maßgeblich.

**Import ohne (passendes) Block-Design:** Jedes Style-Select enthält
„— ohne Container (nur Inhalt) —" (JS-Konstante `NO_CONTAINER = '__none__'`).
Ist kein Design zugewiesen ODER der Slug existiert nicht in der DB, fügt das
UI den Abschnitt als Heading + Inhaltsblöcke ohne Container ein statt ihn zu
verwerfen. Ein Container mit unbekanntem Slug wird bewusst NIE erzeugt (würde
im Frontend „Block nicht gefunden" rendern).

**Inline-Formatierung:** `markdown_to_html()` schützt Inline-Code, `$…$`/`$$…$$`
und URLs per Platzhalter, BEVOR Bold/Italic-Regeln laufen. Ohne diesen Schutz
zerstörte `__` in Quellen-URLs die Links (`…gaschromatographie__autor__.pdf`
→ `<strong>`). Markdown-Links `[Text](URL)` werden zu `<a>` (nur
http/https/www//#/mailto). Beim Anpassen dieser Methode: Testharness-Muster
in `docs/VERBESSERUNGSPLAN-5.md` (Abschnitt AP43) verwenden — der Parser lässt
sich mit wenigen Stubs (`add_action`, `__`, `esc_html`, `esc_url`) headless
gegen die echten Dateien in `Inhalte/` ausführen.

## Block-Serializer (Markdown → post_content, seit v3.1.86)

`includes/class-cbd-block-serializer.php`. Gegenstück zum Content-Importer
oben: Der **baut Blöcke im geöffneten Editor** (JavaScript,
`assets/js/content-importer.js`, `insertBlocks()`), der Serializer baut
dieselben Blöcke **serverseitig** für Seiten, bei denen kein Editor offen ist —
Grundlage des Seitenimports.

Nur statische Methoden, kein Singleton:

```php
CBD_Block_Serializer::html_to_blocks($html) : array
CBD_Block_Serializer::to_block_array($sections, $groups, $style_mappings, $optionen = []) : array
CBD_Block_Serializer::to_post_content($sections, $groups, $style_mappings, $optionen = []) : string
```

`$sections` und `$groups` kommen unverändert aus
`CBD_Content_Importer::parse_markdown_content()`. `$optionen` kennt fünf
Schlüssel, alle mit Vorgabewert: `accordion_opt_out`, `page_title`,
`known_slugs` (null = aus der Datenbank), `accordion_available` (null = über
die Registry) und `stable_id_factory` (nur für Tests).

**Die Regeln, die vom JavaScript abweichen — alle mit Grund:**

| Regel | Warum |
|---|---|
| Listen als `core/list` + `core/list-item`, **nie** mit `values` | Das JS nutzt das veraltete Attribut und verlässt sich auf die Migration beim Laden. In der Datenbank muss sofort die migrierte Form stehen, sonst gilt der Block beim ersten Öffnen als ungültig |
| `modular-blocks/accordion` nur bei registriertem Blocktyp | Ein unregistrierter Blocktyp ergibt „Block enthält unerwarteten Inhalt" |
| Unbekannter Design-Slug → „ohne Container" | Ein Container mit unbekanntem Slug rendert im Frontend „Block nicht gefunden" |
| Erste H1-Überschrift entfällt, wenn sie dem Seitentitel gleicht | Sonst stünde der Titel doppelt auf der Seite |
| `stableId` wird selbst vergeben | Fehlt sie, ergänzt der Editor sie beim Öffnen und markiert die Seite sofort als geändert |
| Der Bezeichner wird aus der Spalte **`name`** gelesen | `slug` ist auf Altbeständen nur eine Kopie davon und fehlt frisch angelegten Tabellen ganz (siehe `CBD_Admin::handle_database_repair()`, Abschnitt „Datenbank reparieren") |

**Zeilenumbrüche — der Unterschied, der leicht übersehen wird.** Der
JavaScript-Serializer setzt je einen Umbruch nach dem öffnenden und vor dem
schließenden Kommentar-Trenner und trennt Geschwisterblöcke mit einer
Leerzeile. `serialize_blocks()` in PHP tut beides **nicht** — es verkettet
`innerContent` roh. Der Serializer legt die Umbrüche deshalb selbst in
`innerContent` ab, und `serialisiere()` fügt die oberste Ebene mit `\n\n`
zusammen. Für die Gültigkeit wäre das gleichgültig, für ein zeichengleiches
Ergebnis nicht — sonst erzeugte jedes spätere Speichern einen Unterschied.

**`wp_slash()` beim Schreiben nicht vergessen.** `wp_insert_post()` erwartet
maskierte Daten und ruft intern `wp_unslash()` auf. Wer den Inhalt unmaskiert
übergibt, verliert **jeden Backslash**: `\cdot` wird zu `cdot`, `\sum` zu
`sum`. Jede LaTeX-Formel wäre still zerstört. Der Serializer selbst maskiert
bewusst nicht — das gehört an die Datenbankgrenze, also in den Aufrufer.
Dieselbe Fehlerfamilie wie beim Icon-Wert weiter unten, nur in der anderen
Richtung.

**Das Zielmarkup ist gemessen, nicht abgeleitet.**
`tools/fixtures/referenz-markup.html` stammt aus einer echten
Editor-Speicherung der Produktivseite; `tools/fixtures/referenz-umgebung.md`
hält fest, was daraus abgelesen wurde (unter anderem: Der Container hängt die
generierte Blockklasse **nicht** zusätzlich an, lässt `data-features` bei
leeren Features weg und führt im Attribut-JSON nur Nicht-Standardwerte).

**Nach jedem WordPress- oder Plugin-Update:** Fixture neu erheben, sonst
erzeugt der Serializer stillschweigend ungültige Blöcke. Dafür gibt es
`docs/pruefung-blockmarkup.js` — im Blockeditor einer Seite mit
Container-Blöcken ausführen, es liest `getEditedPostContent()` aus. Danach
`php tools/test-block-serializer.php` wieder grün machen (71 Prüfungen in vier
Gruppen: Fragmentebene, Dokumentebene, Markup-Treue gegen die Fixture,
Delimiter-Bilanz).

## Seitenimport (Markdown → Seiten, seit v3.1.86)

**Seitenmanager → Seiten importieren** (`admin.php?page=cbd-page-import`),
Capability `edit_pages` — also auch für die Rolle Block-Redakteur.
`includes/class-cbd-page-importer.php`, Ansicht in `admin/page-import.php`,
Oberfläche in `assets/js/page-importer.js`.

Ablauf: Mehrere `.md`-Dateien wählen oder ablegen → alle werden geparst und
ihre H2-Gruppen zu **einer** Liste zusammengeführt → **ein** Stil-Dialog für
alle Dateien → je Datei ein Seitenentwurf, alle mit derselben wählbaren
Elternseite (siehe unten; Vorgabe weiterhin oberste Ebene).

**Seitentitel** ist die erste `# `-Zeile; fehlt sie, der Dateiname ohne
Endung. Entspricht die erste Überschrift dem Seitentitel, entfällt sie im
Inhalt (sonst stünde der Titel doppelt).

**Dubletten** werden vor dem Import aufgelistet und sind abwählbar, aber
**nie überschrieben** — es entsteht ein weiterer Entwurf. Die Prüfung nutzt
`get_posts()`, nicht das seit WordPress 6.2 veraltete `get_page_by_title()`.

### Elternseite gilt für den ganzen Lauf (seit dem Vorhaben „Importer-Elternseite", 2026-08-21)

Im Dialog legt ein Feld (`admin/page-import.php`, Name/ID
`cbd-import-parent`) die Elternseite für **alle** Seiten eines Laufs fest —
nicht je Datei; eine Elternseite je Datei ist ausdrücklich ein Nicht-Ziel
des zugehörigen Plans, keine offene Frage. `assets/js/page-importer.js`
liest den Wert **einmal vor Beginn** des Laufs (`importStarten()`) und
schickt ihn bei **jedem** der `cbd_import_pages`-Aufrufe je Datei als
`parent_id` mit; während des Laufs ist das Feld `disabled`, danach wieder
frei. Würde der Wert je Datei neu gelesen, könnte eine Bedienung mitten im
Lauf die Zuordnung für die zweite Hälfte der Dateien ändern.

**Kaskadierende Auswahl statt Einzeldropdown (seit dem Vorhaben
„Seitenimporter-Kaskaden-Zielauswahl", 2026-08-25).** Das hier bis dahin
eingesetzte `wp_dropdown_pages()` ist ersetzt durch eine gestaffelte,
mit der echten Seitenhierarchie wachsende Reihe von Auswahlfeldern:
`admin/page-import.php` rendert nur noch ein verstecktes
`<input type="hidden" id="cbd-import-parent" name="cbd-import-parent">`
(unverändert dieselbe ID/dasselbe Name-Attribut — der gesamte nachgelagerte
Code, insbesondere `importStarten()` und `bereinige_elternseite()` unten,
liest weiterhin nur dieses eine Feld und bleibt unverändert) plus einen
leeren Container `#cbd-pi-kaskade`. `assets/js/page-importer.js` baut darin
beim Laden über `window.wp.apiFetch({ path: '/cbd/v1/seitenbaum?entwuerfe=1' })`
den erweiterten Seitenbaum auf (Route und Parameter siehe Abschnitt
„Blockreferenz als Textformat und hierarchische Zielauswahl" weiter unten,
Unterabschnitt „Vertrag B in der Praxis") — der opt-in Parameter
`entwuerfe=1` schließt Entwürfe ein und übernimmt damit denselben Zweck,
den vorher `wp_dropdown_pages(['post_status' => ['publish', 'draft']])`
hatte: ein frisch importiertes, nur als Entwurf angelegtes Kapitel muss bei
einem Folgeimport als Elternseite wählbar sein. Aus der Antwort entsteht je
Hierarchieebene ein `<select class="cbd-pi-kaskade-ebene">`; die nächste
Ebene erscheint erst, nachdem in der vorherigen eine Seite mit Unterseiten
gewählt wurde. Jede Auswahl setzt das versteckte Feld synchron auf die ID
der tiefsten gewählten Seite (oder `0`). Schlägt der Aufruf fehl, bleibt das
Feld auf `0` und der Dialog bleibt benutzbar — dieselbe Fallback-Philosophie
wie bei `bereinige_elternseite()` unten.

**Bereits gefundene und behobene Falle in dieser Logik (Review-Befund B1,
behoben in AP-1.fix1):** Die erste Option einer Zwischenebene, „— diese
Seite als Elternseite —", trägt als Wert die ID der bereits gewählten
Elternseite, nicht `0`. `kaskadeAuswahlGeaendert()` brach ursprünglich nur
bei `gewaehlteId === 0` ab und hängte beim Rücksprung auf genau diese
Option eine zweite, wortgleiche Ebene mit denselben Kindern an, statt die
Auswahl unverändert zu lassen — ein Verstoß gegen „Erneute Wahl in einer
höheren Ebene entfernt alle tieferen Ebenen" dem Sinn nach (das versteckte
Feld blieb dabei in jedem geprüften Ablauf korrekt gesetzt, es entstand
also keine falsche `post_parent`, nur eine überflüssige Doppel-Ebene). Der
Fix vergleicht zusätzlich gegen den Wert der eigenen ersten Option der
Ebene (`ausgewaehltesFeld.options[0].value`) — für die erste Ebene
weiterhin `0`, für tiefere Ebenen die schon gewählte Eltern-ID. Wer
`kaskadeAuswahlGeaendert()` künftig ändert, sollte diesen Vergleich
mitnehmen, statt nur auf `0` zu prüfen — sonst kehrt dieselbe Doppel-Ebene
zurück. Regressionsschutz: `tools/test-page-importer-kaskade.js`.

Serverseitig bereinigt die private Methode
`CBD_Page_Importer::bereinige_elternseite($roh): int`
(`includes/class-cbd-page-importer.php`) den Wert aus `$_POST['parent_id']`:
`wp_unslash()`, dann `filter_var($roh, FILTER_VALIDATE_INT)` — bewusst kein
`(int)`-Cast, der eine überlange Ziffernfolge ab PHP 8.1 mit einer Warnung
auf `PHP_INT_MAX` abbilden würde statt sie abzulehnen (dieselbe Regel mit
derselben Begründung wie in `class-cbd-design-transfer.php`,
`md_read_value()`). Das Ergebnis geht unverändert als `post_parent` an
`wp_insert_post()`.

**Jeder ungültige Wert fällt still auf `0` zurück** (oberste Ebene) — ohne
Fehlermeldung und ohne den Lauf abzubrechen: ein fehlender, leerer,
nicht-numerischer, negativer oder `0`-Wert ebenso wie die ID eines
Beitrags, einer gelöschten Seite oder einer nicht existierenden Seite.
**Begründung:** Der Import feuert einen AJAX-Aufruf je Datei; ein Abbruch
mitten im Lauf ließe die Hälfte der Seiten angelegt und die andere nicht —
ein schlechterer Zustand als eine Seite auf oberster Ebene, die sich im
Seitenmanager jederzeit nachträglich verschieben lässt.

Tests: `tools/test-page-importer.php`, 34 Prüfungen ohne WordPress.

### Das Menü hängt am Theme

Der Eintrag wird per `add_submenu_page('page-manager', …)` unter das
Seitenmanager-Menü des Themes gehängt — der Slug `page-manager` ist damit
eine **öffentliche Schnittstelle des Themes**. Wird er dort umbenannt, greift
hier der Rückfall und der Eintrag landet unter „Container Designer".

Registriert wird auf `admin_menu` mit **Priorität 20**. Das ist nicht
kosmetisch: Die Fallunterscheidung
`isset($GLOBALS['admin_page_hooks']['page-manager'])` entscheidet über
Elternmenü oder Rückfall und braucht dafür ein bereits registriertes
Theme-Menü. (`add_submenu_page()` selbst ist unkritisch — es prüft das
Elternmenü nie und gibt `false` nur bei fehlender Capability zurück. Eine
frühere Annahme, es scheitere hier stillschweigend, wurde am 2026-08-10
widerlegt.)

### Der Server parst neu — bewusst

`cbd_import_pages` bekommt den **Markdown-Rohtext**, nicht die im Browser
geparste Struktur, und ruft `parse_markdown_content()` selbst auf. Damit
gelangt kein clientseitig erzeugtes HTML in `post_content`. Das Parsen im
Browser dient nur der Vorschau und dem Stil-Dialog.

### Endpunkte

| Aktion | Nonce | Zweck |
|---|---|---|
| `cbd_parse_import_file` | `cbd_content_import` | **bestehend**, unverändert mitbenutzt — Markdown parsen |
| `cbd_get_style_mappings` | `cbd_content_import` | **bestehend** — Liste der Block-Designs |
| `cbd_check_page_titles` | `cbd_page_import` | neu — welche Titel existieren schon |
| `cbd_import_pages` | `cbd_page_import` | neu — eine Datei importieren |

**Ein Aufruf je Datei**, nicht ein Sammelaufruf: Der Fortschritt bleibt
sichtbar, ein PHP-Timeout bei vielen Dateien ist ausgeschlossen, und ein
Fehler betrifft nur eine Datei.

### Zwei Fallen beim Schreiben

1. **`wp_slash()` beim `wp_insert_post()`.** Ohne die Maskierung entfernt
   WordPress jeden Backslash — `\cdot` wird zu `cdot`, jede LaTeX-Formel wäre
   still zerstört.
2. **`wp_unslash()` vor jedem `json_decode()`.** `$_POST` kommt maskiert an;
   ohne Entfernen scheitert das Dekodieren stillschweigend. Genau dieser
   Fehler hat schon einmal die Icon-Werte zerstört (Abschnitt „Icon-Wert:
   kanonisches Parsen").

Der Markdown-Rohtext selbst wird **nur** durch `wp_unslash()` geführt — kein
`wp_kses_post()`, kein `sanitize_textarea_field()`, beide würden LaTeX
zerstören. Die Entschärfung des erzeugten HTML leistet der Parser über
`strip_unsafe_html()`.

## Eigene Icon-Bibliothek (SVG-Kacheln, seit v3.1.77)

Sechste Bibliothek im Icon-Picker neben Dashicons, Font Awesome, Material,
Lucide und Emoji — mehrfarbige SVG-Kacheln (Verlauf + Plastik-Effekt,
Basisfarbe `#e24614` = Theme-UI-Farbe).

**Der Bestand steht NICHT im Code.** `CBD_Icon_Library` (`includes/class-cbd-icon-library.php`)
scannt zur Laufzeit das Dateisystem. Ein Icon hinzufügen oder ersetzen heißt
also: SVG-Datei ablegen bzw. überschreiben — kein Code-Update, kein
Rebuild.

| Gruppe | Ordner | Verwendung |
|---|---|---|
| `kategorien` | `assets/icons/kategorien/` | Block-Icons (informationen, hinweise, experimente, aufgaben, kontext) |
| `zahlen` | `assets/icons/zahlen/` | Nummerierungs-Feature, 1–100 |
| `ui` | `assets/icons/ui/` | allgemeine Symbole |

**Zwei Quellen, Override gewinnt:**

1. `assets/icons/<gruppe>/<name>.svg` — mit dem Plugin ausgeliefert
2. `wp-content/uploads/cbd-icons/<gruppe>/<name>.svg` — überschreibt gleichnamige
   Plugin-Icons und kann neue ergänzen, **ohne neues Plugin-ZIP**

Weitere Quellen über den Filter `cbd_icon_library_sources`.

### Upload-Seite (Container Designer → Icons)

`CBD_Icon_Manager` (`includes/class-cbd-icon-manager.php`) + View in
`admin/icon-manager.php`. Schreibt **ausschließlich** nach
`uploads/cbd-icons/`; die Plugin-Icons unter `assets/icons/` werden nie
verändert. Löscht man ein hochgeladenes Icon, gilt wieder das Original —
der Button heißt in dem Fall „Original wiederherstellen".

Aktionen laufen über `admin-post.php` (`cbd_icon_upload`, `cbd_icon_delete`,
`cbd_icon_flush`), jeweils mit Nonce und Capability `cbd_admin_blocks`.

**Sicherheitskette pro Upload — nicht abkürzen:**

1. Capability + Nonce
2. Endung muss `.svg` sein, `is_uploaded_file()`
3. `sanitize_icon_name()` normalisiert auf `[a-z0-9_-]` (verhindert
   Verzeichnis-Ausbruch; `../../../wp-config` wird zu `wp-config`)
4. `CBD_SVG_Sanitizer::sanitize()` — **Whitelist**, keine Blacklist
5. Geschrieben wird das Ergebnis des Sanitizers, **nie** die Originaldatei
   (kein `move_uploaded_file`)
6. `.htaccess` im Zielverzeichnis verweigert ausführbare Endungen

Was der Sanitizer entfernt bzw. ablehnt, meldet die Seite dem Nutzer
zurück — ein stillschweigend kaputtes Icon wäre sonst schwer zu erklären.

**Warum überhaupt ein eigener Sanitizer:** SVG ist XML und darf `<script>`,
`on*`-Handler, `xlink:href` auf fremde Dokumente und `<foreignObject>`
enthalten. Beim direkten Aufruf der Datei-URL führt der Browser das aus —
deshalb blockiert WordPress SVG-Uploads standardmäßig. DOCTYPE/ENTITY werden
komplett abgelehnt (XXE), nicht repariert.

Tests: `php tools/test-svg-sanitizer.php` (36 Prüfungen: Angriffsmuster raus,
legitime Kacheln inkl. Verlauf/Filter heil) und
`php tools/test-icon-manager.php` (Dateinamen-Normalisierung, Ausbruchsversuche,
Rundlauf mit `parse_value()`).

**Cache:** Transient (1 Tag), Key enthält `CBD_VERSION`. Im Admin wird der
Cache bewusst umgangen und dabei neu geschrieben — ein Aufruf der
Block-Verwaltung macht neue Icons also auch im Frontend sichtbar. Manuell:
`CBD_Icon_Library::flush_cache()`. Cache-Busting pro Datei über `filemtime()`
als `?ver=`.

**Speicherformat:** wie die anderen Bibliotheken JSON im `features`-Feld —
`{"type":"custom","value":"kategorien/experimente"}`. Der Wert ist
`<gruppe>/<name>`; `parse_value()` lässt nur bekannte Gruppen und
`[a-z0-9_-]`-Namen durch (Schutz vor Verzeichnis-Traversal).

**Immer als `<img>`, nie inline.** Die generierten SVGs verwenden feste
IDs (`bg`, `gloss`, `plastic`, `lift`). Inline eingebunden würden sich
mehrere Kacheln auf einer Seite gegenseitig Verläufe und Filter überschreiben.
Als `<img>` ist jede Kachel ein eigenes Dokument. Konsequenz: `currentColor`
funktioniert nicht — die Farbe steckt in der Datei.

### Nummerierung als Kachel

Das `numbering`-Feature rendert Zahlenkacheln statt der schwarzen Textblase.
Die eigentliche Nummer setzt weiterhin `assets/js/block-numbering.js` im
Browser (WordPress rendert Blöcke nicht in Dokumentreihenfolge); PHP liefert
nur ein `<img>` ohne `src` plus die Daten in `window.cbdNumberIcons`.

Zwei Rückfallebenen, beide automatisch:
- Format `roman`/`alphabetic` → Textblase wie bisher (dafür gibt es keine Kacheln)
- mehr Blöcke als Kacheln → JS setzt `.cbd-number-fallback`, CSS reaktiviert die Textblase

Mehr Kacheln erzeugen: `python generate_iconset_local.py --max-number 200 --out …`
(Generator liegt in `Website/Icons/`).

**CSS-Fallstrick:** Die Ursprungsregeln für `.cbd-outside-number` in
`cbd-frontend-clean.css` arbeiten mit `!important` (u. a. `z-index: -1`).
`assets/css/custom-icons.css` neutralisiert sie deshalb ebenfalls mit
`!important` und ist per Handle von `cbd-frontend-clean` abhängig — die
Reihenfolge ist zwingend.

### Icons neu erzeugen

Generator: `Website/Icons/generate_iconset_local.py` (Python, braucht
`svgelements` + `pillow`, kein Cairo).

```bash
cd Website/Icons
python generate_iconset_local.py --out "../Plugins/CDB-Designer/assets/icons"
python generate_iconset_local.py --color "#71230a" --out …   # andere Basisfarbe
```

Prüfen: `php tools/test-icon-library.php` (Standalone-Harness ohne WordPress,
testet Bestand, Sortierung, URL-Bildung, Traversal-Schutz, Admin-Vorschau).

## Icon-Größen: wo sie stehen (Fundstellen-Karte)

Die Größen liegen verstreut, und **daneben liegen tote CSS-Dateien mit
denselben Selektoren**. Wer dort ändert, sieht nichts passieren. Diese Karte
existiert, damit das nicht nochmal jemandem passiert.

### Der eine Regler

Alle Frontend-Icongrößen sind `calc(<Basiswert> * var(--cbd-icon-scale))`.
Die Basiswerte bleiben stehen, damit erkennbar bleibt, wovon skaliert wird.

**Eingestellt wird der Faktor seit v3.1.80 in der Oberfläche:**
Container Designer → Einstellungen → **Icon-Größe**, Prozentwert,
50–200 %, Standard 110 %.

Kette und Zuständigkeiten:

| Stelle | Aufgabe |
|---|---|
| `includes/functions.php` | `cbd_icon_scale_bounds()` (Grenzen + Standard), `cbd_sanitize_icon_scale()`, `cbd_get_icon_scale_percent()`, `cbd_get_icon_scale_css()`, `cbd_icon_scale_preview()` |
| `admin/settings.php` | Feld `icon_scale`, Speichern über `cbd_sanitize_icon_scale()` |
| `class-cbd-block-registration.php` (nach dem `cbd-frontend-clean`-Enqueue) | `wp_add_inline_style(':root{--cbd-icon-scale:…}')` |
| `assets/css/cbd-frontend-clean.css` (`:root`) | nur noch **Rückfallwert** (`1.1`) |

**PHP ist die einzige Quelle.** Das Inline-CSS wird immer ausgegeben, auch
beim Standardwert. Andernfalls müssten der Standard in
`cbd_icon_scale_bounds()` und die `1.1` in der CSS-Datei dauerhaft
übereinstimmen — eine Änderung an nur einer der beiden Stellen liefe still
daneben. Der Wert in der CSS-Datei greift nur, falls der Enqueue-Zweig nicht
läuft.

Inline (nicht über den Style-Loader-Transient), damit die neue Größe sofort
nach dem Speichern wirkt, ohne Cache-Leerung.

**Die Handy-Ansicht bleibt angepasst.** Jeder Breakpoint hat seinen eigenen
Basiswert (32px Desktop / 28px Tablet / 24px Handy), und alle hängen an
derselben Variablen. Skaliert wird die ganze Treppe, nicht nur der
Desktopwert — Handy < Tablet < Desktop gilt auf jeder Stufe. Deshalb ist das
Maximum 200 %: darüber verdrängt das Icon auf dem Handy den nur 16px großen
Titel. `cbd_icon_scale_preview()` spiegelt die drei Basiswerte, um in den
Einstellungen die errechneten Pixelgrößen anzuzeigen — **ändern sich die
Basiswerte im CSS, muss diese Funktion mitgezogen werden.**

`custom-icons.css` nutzt `var(--cbd-icon-scale, 1)` mit Fallback: im Frontend
hängt die Datei per Handle an `cbd-frontend-clean` (Variable ist da), im Admin
wird sie für den Icon-Picker allein geladen — dort greift der Fallback 1.

Test: `php tools/test-icon-scale.php` (Bereinigung inkl. deutschem Komma und
Unsinnseingaben, Kappung, gültiges CSS über den ganzen Wertebereich, kaputte
Option in der DB, und die Zusicherung Handy < Tablet < Desktop auf jeder
Stufe).

### Lebende Dateien (Frontend)

| Was | Datei | Selektor | Basis |
|---|---|---|---|
| Kopfzeilen-Icon, Rahmen | `cbd-frontend-clean.css` | `.cbd-header-icon` | 32px (≤768px: 28px) |
| … Dashicons darin | `cbd-frontend-clean.css` | `.cbd-header-icon .dashicons` | 24px (≤768px: 20px) |
| … Material/FA/Lucide/Emoji darin | `cbd-frontend-clean.css` | `.cbd-header-icon .material-icons` u. a. | siehe unten |
| Eigene SVG-Kacheln | `custom-icons.css` | `.cbd-header-icon .cbd-custom-icon` | 32/28/24px |
| Nummerierungs-Kacheln | `custom-icons.css` | `.cbd-container-number.cbd-number-as-icon` | 34px (≤480px: 28px) |
| … deren Überstand | `custom-icons.css` | `.cbd-outside-number.cbd-number-as-icon` | top/left −14px (≤480px: −10px) |
| Positionierte Icons (alt, **wirkungslos**) | `cbd-frontend-clean.css` | `.cbd-icon`, `.cbd-icon-inside` | 24px, Dashicons 18px — Erzeuger `render_features()` ist seit Langem auskommentiert, matcht nichts |
| Icon-Position, Container-Ecke (seit 3.1.89) | `cbd-frontend-clean.css` | `.cbd-header-icon.cbd-icon-positioned`, `.cbd-icon-at-top-left` u. a. | Grundabstand 10px je Ecke; Feinversatz über `--cbd-icon-dx`/`--cbd-icon-dy` — Details im Abschnitt „Icon-Position: Kopfzeile oder Container-Ecke" |

### Jede Bibliothek wird anders groß

`CBD_Block_Registration::render_icon()` (Zeile ~2005) erzeugt je nach Typ
anderes Markup, und die Größe kommt entsprechend woanders her:

| Typ | Markup | Größe kam ursprünglich von |
|---|---|---|
| `dashicons` | `<span class="dashicons …">` | CDB-Regel (24px) |
| `custom` | `<img class="cbd-custom-icon">` | CDB-Regel (32px); die `width/height="24"`-Attribute im HTML sind nur Layout-Shift-Hinweis, CSS gewinnt |
| `material` | `<span class="material-icons">` | **Vendor-CSS** `material-icons.css:19` (24px) |
| `fontawesome` | `<i class="fa-solid fa-…">` | **geerbte** `font-size` — keine CDB-Regel |
| `lucide` | `<i class="lucide lucide-…">` | `lucide.css:13` = `font-size: inherit` |
| `emoji` | `<span class="cbd-emoji-icon" style="…">` | **Inline-Style** in `render_icon()` (`1.2em`) |

Konsequenz: Eine Skalierung, die nur die CDB-Regeln anfasst, vergrößert
Dashicons und Kacheln — Font Awesome, Lucide, Material und Emoji blieben
gleich. Deshalb gibt es in `cbd-frontend-clean.css` jetzt für jede Bibliothek
eine eigene Regel im Kopfzeilen-Kontext. Die erbenden Bibliotheken (FA,
Lucide) werden **relativ** skaliert (`calc(1em * var(--cbd-icon-scale))`),
nicht auf einen festen px-Wert gesetzt — sonst wäre es keine
10-%-Vergrößerung, sondern eine Neufestlegung.

Emoji ist der Sonderfall: Inline-Styles schlagen externes CSS. Der `calc()`
steht deshalb in `render_icon()` selbst, mit Fallback `var(--cbd-icon-scale, 1)`.

### Nicht mitskaliert

- `.cbd-header-icon`s Grundlinien-Ausrichtung zum Titel — kein Größenwert.
  Bis 3.1.88 ein festes `transform: translateY(-6px)`; seit 3.1.89 rechnet
  `transform: translate(var(--cbd-icon-dx, 0px), calc(-6px + var(--cbd-icon-dy, 0px)))`
  zusätzlich den Feinversatz der Icon-Position ein (Abschnitt „Icon-Position:
  Kopfzeile oder Container-Ecke"). Bei stark abweichenden Prozentwerten kann
  die Ausrichtung zum Titel leicht verrutschen.
- Icon-Picker im Admin (`.cbd-icon-item .cbd-custom-icon-preview`, 32px) und
  Board-Modus-Werkzeugleiste (`board-mode.css`, 16–22px): Admin-UI.
- Gutenberg-Editor: `block-editor.css` ist eine eigene Datei; die
  Frontend-Skalierung erreicht ihn nicht.

## Plastischer Look von PDF-Button und PDF-Werkzeugleiste (v3.1.80)

Beide übernehmen die Optik der Icon-Kacheln (Verlauf 135°, radialer Glanz oben
links, Innenkante oben dunkel / unten hell, Schlagschatten). **Die Rezeptur und
die vollständige Fundstellen-Liste stehen in `Theme/CLAUDE.md`, Abschnitt
„Plastischer Look"** — dort liegt auch die Kopfleiste, die denselben Look hat.

Besonderheit hier: `assets/js/floating-pdf-button.js` stylt **inline per
jQuery**, nicht über eine CSS-Datei. Die Farbstufen werden als
`color-mix()`-Strings gebaut (`plasticDark`, `plasticShadow`,
`plasticBackground()`), damit die Customizer-Farbe durchschlägt.

**Falle beim Hover:** Der frühere Hover setzte `background` auf eine einzelne
Farbe. Bei einem Verlaufshintergrund löscht das die Verlaufsschichten und der
Knopf wird beim Überfahren flach — deshalb tauscht der Hover jetzt den ganzen
Verlauf aus statt nur die Farbe.

**Geometrie des FAB ist mit dem Theme abgestimmt (seit v3.1.117):** Unter 992px
zeigt das Theme seinen Navigationsknopf (`.sidebar-toggle-btn`) als schwebende
Kachel unten **links**, der PDF-Knopf sitzt unten **rechts**. Vorher standen die
beiden auf unterschiedlicher Höhe (30px hier gegen 20px bzw. 15px dort) und
hatten unterschiedliche Form (Kachel gegen Pille); das Paar wirkte auf dem Handy
unabsichtlich schief. Jetzt teilen sie vier Werte:

| Wert | |
|---|---|
| Größe | 52px × 52px |
| Eckenradius | 12px |
| Abstand unten | 20px |
| Abstand zum seitlichen Rand | 20px |

**Diese vier Werte stehen doppelt** — hier in `floating-pdf-button.js` und im
Theme in `style.css` im Block `@media (max-width: 992px)`. Wer einen ändert, muss
die andere Stelle nachziehen; an beiden Stellen steht ein Kommentar mit demselben
Hinweis. Eine gemeinsame CSS-Variable geht nicht: hier wird per jQuery `.css()`
**inline** gestylt, und Theme und Plugin sind getrennt versionierte Pakete — das
Plugin kann ohne dieses Theme laufen. Genau deshalb ist die Abstimmung eine
reine Absprache, kein technischer Zwang: läuft das Plugin unter einem anderen
Theme, sieht der PDF-Knopf trotzdem unverändert aus.

Der FAB hat dabei feste `width`/`height` statt `padding` + `minWidth` bekommen.
Vorher ergab sich seine Breite aus `minWidth: 60px` gegen den Textinhalt und die
Höhe aus 2×15px `padding` plus Zeilenhöhe — rund 60×46px, also weder quadratisch
noch von außen vorhersagbar. Ohne feste Maße lässt sich „gleich groß wie der
Navigationsknopf“ nicht zusichern.

Die weiße `.cbd-pdf-go`-Schaltfläche in der Werkzeugleiste bleibt bewusst flach:
sie ist ein Umkehr-Knopf auf farbigem Grund und würde mit dem orangen
Kachel-Look in der Leiste verschwinden.

## Icon-Wert: kanonisches Parsen (Fix v3.1.78)

`CBD_Icon_Library::parse_stored_value()` ist die **einzige** Stelle, die das
Speicherformat des Icon-Werts interpretiert. `CBD_Block_Registration::parse_icon_value()`
und die Admin-Vorschau delegieren dorthin.

**Der Bug, der dahintersteckt:** `cbd_parse_features_from_post()` speicherte den
Wert mit `sanitize_text_field()` — aber ohne `wp_unslash()`. WordPress versieht
`$_POST` mit Slashes, in der DB landete also `{\"type\":\"custom\",…}`.
`json_decode` scheiterte, der Code fiel auf den Legacy-Zweig zurück und baute
daraus einen Dashicon-Klassennamen: `<span class="dashicons dashicons-{\"type\"…">`
— ein leeres Span. Betroffen war **jede** Bibliothek außer Dashicons (die haben
keine Anführungszeichen), also Font Awesome, Material, Lucide und die eigenen
Kacheln.

Zwei Konsequenzen, beide behoben:

1. Speichern läuft jetzt über `cbd_sanitize_icon_value()` — `wp_unslash()`,
   Typ-Whitelist, kanonisches Neukodieren
2. `parse_stored_value()` repariert **Altbestände** beim Lesen: schlägt
   `json_decode` fehl, folgt ein zweiter Versuch mit `stripslashes()`. Bereits
   gespeicherte Designs rendern dadurch wieder korrekt, ohne neu gespeichert
   werden zu müssen.

Nebenwirkung des Bugs war außerdem, dass `get_required_icon_libraries()` den Typ
`custom` nie sah und `custom-icons.css` deshalb nicht eingebunden wurde.

Test: `php tools/test-icon-value.php` (Rundlauf Picker → `$_POST` mit Slashes →
Speichern → Lesen → Rendern, plus Reparatur von Altbeständen).

## Designs exportieren / importieren (v3.1.78, Markdown seit v3.1.79)

Container Designer → **Export / Import**. `CBD_Design_Transfer`
(`includes/class-cbd-design-transfer.php`) + View in `admin/design-transfer.php`.

Ersetzt die in v3.1.50 abgeschaltete Seite `admin/import-export.php` (die
Datei liegt noch im Repo, ist aber nirgends verlinkt). Bewusst **nur ein**
Eingabeweg: eine hochgeladene Datei. Kein URL-Abruf (SSRF), kein ZIP —
genau die Gründe, warum die alte Seite entfernt wurde.

**Zweistufig:** Datei prüfen → Vorschau mit Konfliktliste → Import ausführen.
Ein Import kann bestehende Designs überschreiben, deshalb wird vorher gezeigt,
was passiert.

**Konfliktbehandlung** bei gleichem Slug: überspringen (Default), überschreiben
oder als Kopie mit neuem Slug anlegen.

Exportiert werden in beiden Formaten `name, title, description, config, styles,
features, status, is_default` — **ohne** `id` und Zeitstempel, damit nichts
kollidiert.

### Markdown (Standard)

Ein `##`-Abschnitt je Design, Werte als flache Punkt-Pfade:

```markdown
## Info-Box

- **Slug:** `info-box`
- **Status:** aktiv
- **Standard:** nein

Hinweiskasten für Merksätze.

### Stile

- `background.color`: #f5ede9
- `border.width`: 2

### Funktionen

- `icon.enabled`: true
- `icon.value`: {"type":"custom","value":"kategorien/hinweise"}
```

Regeln (`to_markdown()` / `parse_markdown()`):

- `###`-Überschriften werden über Schlüsselwörter zugeordnet
  (`konfig|config` → config, `stil|style` → styles, `funktion|feature` →
  features); unbekannte Abschnitte werden übergangen.
- **Stammdaten erkennt der Parser an der Fettschrift** (`- **Slug:** …`).
  Alles andere im Kopfbereich ist Beschreibung — dadurch überlebt eine
  Beschreibung, die selbst mit `- ` beginnt. Führende `#` in der Beschreibung
  werden beim Schreiben als `\#` maskiert, sonst zerschnitte die Zeile beim
  Wiedereinlesen den Abschnitt.
- **Der Wert ist der ganze Zeilenrest**, auch mit Doppelpunkten — sonst
  überlebte `icon.value: {"type":"custom",…}` den Rundlauf nicht.
- **Schreiben und Lesen können nicht auseinanderlaufen:** `md_write_value()`
  schreibt roh und setzt genau dann Anführungszeichen, wenn
  `md_read_value()` daraus nicht exakt denselben Text machen würde. Die Regel
  steht also nur einmal im Code.
- Typen: `true`/`false` (auch `ja`/`nein`) → bool, reine Zahlen → int/float,
  Rest → Text; `"true"` erzwingt Text. **Wichtig:** bool muss echt bool
  bleiben — der String `"false"` wäre in PHP truthy und würde ein
  abgeschaltetes Feature einschalten.
- **Bewusste Typänderung:** Zahlen, die in der DB als String liegen (aus
  `$_POST` kommt alles als String), stehen unquotiert in der Datei und kommen
  als echte Zahl zurück. `padding.top: "20"` wäre in einer lesbaren Datei nur
  Lärm; für die CSS-Erzeugung sind `"20"` und `20` dasselbe. Der Rückweg
  prüft trotzdem auf Exaktheit (`(string) $zahl === $text`), damit `"0.10"`
  Text bleibt; `filter_var` statt `(int)`, weil der Cast einer zu großen
  Ziffernfolge ab PHP 8.1 warnt.
- Schlüsselsegmente dürfen nur `[A-Za-z0-9_-]` enthalten. Zeilen, die das
  verletzen, werden **verworfen statt bereinigt** — sonst stünde unter einem
  Namen ein Wert, den niemand geschrieben hat. `unflatten()` bereinigt
  zusätzlich je Segment (Traversal-Schutz).

### JSON (weiterhin unterstützt)

`{"format":"cbd-designs","formatVersion":1,"designs":[…]}`, unverändert seit
3.1.78. `config`/`styles`/`features` liegen als echte Objekte statt als
JSON-in-JSON in der Datei.

**Die Formatweiche stellt der Inhalt, nicht die Endung** (`parse_file()`):
beginnt die Datei mit `{`, wird sie als JSON gelesen, sonst als Markdown.
Beide Wege münden in dieselbe Normalisierung (`normalize_designs()`) — die
Eingangsprüfung ist für beide Formate identisch, es gibt keinen zweiten,
schwächeren Weg in die Datenbank.

### Sonstiges

**Der Slug entscheidet.** Seiten referenzieren ihr Design über `name`. Import
unter abweichendem Slug lässt bestehende Container ungestylt — die Seite weist
darauf hin.

**`is_default` wird exportiert, aber nie geschrieben.** Pro Installation darf
es nur ein Standard-Design geben (`CBD_Ajax_Handler` setzt beim Wechsel alle
anderen auf 0); welches das ist, entscheidet die Zielinstallation. Die Angabe
in der Datei ist reine Information.

Nach dem Import werden Style- und Blocklisten-Cache geleert
(`CBD_Block_Registration::clear_blocks_cache()`), sonst greifen neue Designs
erst nach Ablauf der Transients.

Test: `php tools/test-design-transfer.php` (beide Formate: Ablehnung
ungültiger Dateien, Slug-Normalisierung inkl. Traversal, doppelte Slugs,
Markup-Entschärfung, Verwerfen unbekannter Felder, Rundläufe Export→Import
und JSON→Markdown, heikle Werte, Zahlentypen).

## Klassen-Durchlass für gesperrte Seiten (seit 3.1.87)

Das Theme kann Seiten sperren („nur für Lehrpersonen", Meta
`_simple_clean_nur_lehrpersonen`; siehe `Theme/CLAUDE.md`). Für nicht
angemeldete Besucher verschwinden sie überall und liefern beim Aufruf eine
Hinweisseite mit HTTP 403.

`includes/class-cbd-classroom-gate.php` öffnet diese Sperre in **einem** Fall:
gültige Klassensitzung **und** die Seite enthält Container, die für diese
Klasse als „behandelt" markiert sind. Gedacht für Lösungsseiten, deren Blöcke
die Lehrperson im Unterricht nach und nach freigibt.

### Die Naht zum Theme

```php
apply_filters('simple_clean_lehrerseite_freigeben', false, $post_id)
```

**Standardwert `false`.** `CBD_Classroom_Gate::seite_freigeben()` ist die
einzige Stelle, die ihn öffnet. Fehlt das Plugin, ist es abgeschaltet oder
greift der Filter nicht, bleibt die Seite gesperrt — ein Fehler in der Naht
zeigt zu wenig, nie zu viel.

Umgekehrt: Fehlt das Theme, gibt es keine Sperre. Alle Zugriffe auf
Theme-Funktionen laufen deshalb über `function_exists()`.

Das ist nach dem Menü-Slug `page-manager` die **zweite** Stelle, an der Theme
und Plugin zusammenwirken — anders als dort hängt hier Vertraulichkeit daran.

### Die Sitzung: der Transient entscheidet, nicht die URL

`CBD_Classroom_Gate::sitzung()` liest `?classroom=` und `?token=` und lädt den
Transient `cbd_classroom_<token>`. **Stimmt die `class_id` im Transient nicht
mit `?classroom=` überein, gilt die Sitzung als ungültig.** Sonst ließe sich
mit einem gültigen Token einer beliebigen Klasse die Freigabe einer anderen
erschleichen.

### Serverseitige Reduktion — der enge Geltungsbereich

`inhalt_reduzieren()` hängt an `the_content` mit **Priorität 8** (`do_blocks`
liegt auf 9, der Inhalt ist dort noch Blockmarkup). Erlaubte Blöcke gehen
einzeln durch `render_block()`; **bewusst kein `serialize_blocks()`**, damit
der Whitespace-Unterschied zwischen JavaScript- und PHP-Serializer (Abschnitt
„Block-Serializer") keine Rolle spielt.

**Alle vier Bedingungen müssen erfüllt sein:**

1. Ausgabe des Hauptinhalts einer einzelnen Seite (`is_singular('page')`,
   `in_the_loop()`, `is_main_query()`)
2. Besucher ist **nicht** angemeldet
3. die Seite ist gesperrt
4. es liegt eine gültige Klassensitzung vor

Fehlt eine davon, geht der Inhalt **unverändert** durch. **Eine Aufweichung
hier wäre der schwerste denkbare Fehler dieser Erweiterung** — sie ließe
Inhalte auf ganz normalen Seiten im laufenden Betrieb verschwinden. Auf nicht
gesperrten Seiten bleibt der Klassenmodus deshalb wie bisher rein
clientseitig; die Lehrperson behält dort ihre Vorschau.

### `block_erlaubt()`: Standard ist Ablehnung

Was kein Container-Block mit freigegebener `stableId` ist, entfällt — auch
freistehende Absätze und Überschriften. Auf einer Lösungsseite ist alles
Lösung, solange nichts anderes gesagt wurde.

**Der Rückfall auf `data-stable-id` im gespeicherten HTML ist Pflicht.**
Ältere Container tragen die Kennung nur dort, nicht in den Attributen —
dasselbe löst `CBD_Block_Registration::render_block()` (ab Zeile ~899). Ohne
den Rückfall verschwänden korrekt markierte Altbestände stillschweigend.

### Geteilte Helfer — nicht duplizieren

In `CBD_Classroom`:

| Methode | Zweck |
|---|---|
| `zerlege_container_id()` | **einzige** Deutung des Formats `<stableId>:pN` (mehrseitige Tafelbilder) |
| `basis_container_id()` | nur der Teil vor dem Suffix |
| `behandelte_container($class_id, $page_id)` | Basis-Bezeichner aller behandelten Container, jeder genau einmal |

`tools/test-classroom-gate.php` enthält eine Prüfung, die anschlägt, sobald die
Suffix-Regel ein zweites Mal im Code auftaucht. Beim Bauen hat sie genau das
gemeldet — der erste Anlauf ließ für den Seitenindex einen zweiten regulären
Ausdruck stehen.

### Der Browser-Filter kennt den Zustand

`cbdClassroomPageData.reduziert` (aus `CBD_Classroom::enqueue_frontend_assets()`)
sagt `classroom-page-filter.js`, dass der Server bereits gefiltert hat. Der
Filter unterdrückt dann seine Warnung „markierte Blöcke nicht gefunden" — auf
einer reduzierten Seite ist alles Vorhandene freigegeben, und freigegebene
Container **anderer** Seiten fehlen naturgemäß.

### Prüfharnisch

`php tools/test-classroom-gate.php` — 38 Prüfungen ohne WordPress
(nachgezählt am 2026-09-20; hier stand „37", Befund `B10` aus `AP-3.rev`).

**Beim Prüfen mit `curl` daran denken:** Die REST-Schnittstelle verlangt zur
Cookie-Anmeldung zusätzlich `X-WP-Nonce`; ohne den gilt die Anfrage als anonym.

## Klassenmodus: Klappbare Inhaltsverzeichnisse (Phase 1 von `PLAN-Inhaltsverzeichnisse.md`, seit 2026-08-26)

Zwei Ansichten zeigen im Klassenmodus dieselbe Seitenhierarchie: die
**Login-Seitenliste** nach dem Klasseneinstieg (`[cbd_classroom]`-Shortcode,
`renderClassroomContent()` in `assets/js/classroom-frontend.js`) und die
**Klassen-Seitenleiste**, die beim Navigieren innerhalb der Klasse den
Theme-Sidebar-Inhalt ersetzt (`injectClassroomSidebar()` in
`assets/js/classroom-page-filter.js`). Dieses Vorhaben hat beide Ansichten im
Darkmode lesbar gemacht (zuvor literale dunkle Textfarben ohne
Darkmode-Anpassung in `assets/css/classroom-frontend.css`, AP-1.1), die
Login-Liste von einer optisch eingerückten Flachliste auf eine echte,
verschachtelte Baumstruktur mit Klapp-Buttons umgebaut (AP-1.2, adaptiert vom
bereits vorhandenen Verfahren in `injectClassroomSidebar()`) und für beide
Ansichten den Klappzustand dauerhaft gespeichert (AP-1.3a/AP-1.3b).

### Der `localStorage`-Vertrag: `cbd_classroom_toc_collapsed`

Analog zum bereits dokumentierten Filter `simple_clean_lehrerseite_freigeben`
(Abschnitt „Klassen-Durchlass für gesperrte Seiten" oben) ist dieser
Schlüssel eine feste, dokumentierte Schnittstelle — hier nicht zwischen
Plugin und Theme, sondern zwischen den beiden genannten JavaScript-Dateien
desselben Plugins:

| Eigenschaft | Festlegung |
|---|---|
| Schlüssel | `localStorage['cbd_classroom_toc_collapsed']` |
| Wert | JSON-Array von WordPress-Seiten-IDs **als Strings** (z. B. `["338","391"]`) — die vom Nutzer explizit **zugeklappten** Knoten |
| Fehlt der Schlüssel, ist er leer oder ungültiges JSON | alles gilt als aufgeklappt (Standardzustand, keine Verhaltensänderung gegenüber dem Stand vor diesem Vorhaben) |
| Gespeichert wird die Ausnahme, nicht die Regel | zugeklappte statt aufgeklappte Knoten — sonst wäre jede künftig neu in den Baum aufgenommene Seite standardmäßig zugeklappt |
| Geteilt zwischen | `assets/js/classroom-frontend.js` (`renderClassroomContent()`) und `assets/js/classroom-page-filter.js` (`injectClassroomSidebar()`) |
| Zugriffsfunktionen | `cbdKlassenverzeichnisGeleseneCollapsedIds()` (liest, `try/catch` um `JSON.parse`, Rückgabe immer ein Array) und `cbdKlassenverzeichnisSchreibeCollapsedIds(idsArray)` (schreibt, `try/catch` um `localStorage.setItem`) — **je eine eigene, wortgleiche Kopie** in der IIFE jeder der beiden Dateien, kein gemeinsames Modul (das Plugin hat keinen Build-Prozess für JavaScript) |
| Laufen beide Dateien je gleichzeitig auf derselben Seite? | Nein — die Login-Seite (Klasseneinstieg per Shortcode) und normale Seiten innerhalb einer laufenden Klassensitzung (`?classroom=&token=`) sind unterschiedliche Seiten; die Namensgleichheit der beiden privaten Hilfsfunktionen ist deshalb unproblematisch |

Damit bleibt ein zugeklapptes Kapitel über `location.reload()`/erneuten Login
und über eine Navigation innerhalb der Klasse hinweg zugeklappt, und ein in
der einen Ansicht zugeklapptes Kapitel erscheint auch in der anderen
zugeklappt — beide Richtungen sind live gegeneinander geprüft
(AP-1.rev-Integrationstest).

**Das ID-Feld heißt `page.page_id`, nicht `page.id`.** Die AJAX-Antwort
`cbd_student_get_data` liefert die Seiten-ID unter `page.page_id`; ein
Zugriff auf das nicht existierende `page.id` hätte an jedem Knoten
`data-page-id="undefined"` erzeugt und mehrere Kapitel einen gemeinsamen
Klappzustand teilen lassen (Fund aus AP-1.3b, live am echten
Netzwerk-Response verifiziert).

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review AP-1.rev (`PLAN-Inhaltsverzeichnisse.md`,
Abschnitt 7 — kein kritischer oder mittlerer Befund, fünf geringe, kein
Korrektur-AP nötig):

1. **`classroom-frontend.css:24`** — `.cbd-classroom-wrapper h2` ist ein
   toter Selektor: Der reale Wrapper der Shortcode-Ausgabe heißt
   `.cbd-classroom-container` (`class-cbd-classroom.php:1125`), nicht
   `.cbd-classroom-wrapper`. Die Überschrift „Klassen-Zugang" bleibt trotzdem
   korrekt darkmode-fähig, weil sie `color` von `body` erbt
   (`Theme/style.css`, `color: var(--color-text-primary, #333)`). Kein
   sichtbares Symptom, gefunden in AP-1.1.
2. **`classroom-page-filter.js`** — `String(page.page_id)` ist ungeschützt
   gegen ein fehlendes Feld; fehlte es, entstünde `data-page-id="undefined"`
   und mehrere Kapitel teilten sich einen Klappzustand. Aktuell nie
   ausgelöst, da das Feld in der echten AJAX-Antwort immer vorhanden ist.
3. **`classroom-page-filter.js`, Toggle-Vergabe** — ein zugeklappt startender
   Knoten bekommt beim Aufbau kein explizites `aria-expanded="false"` (bleibt
   `null`, statt es zu setzen); die Login-Liste (`classroom-frontend.js`)
   macht das korrekt vor. Kein funktionaler Fehler, nur eine
   Konsistenzlücke zwischen beiden Ansichten.
4. **`classroom-frontend.css`, `.cbd-classroom-page-row:hover`** —
   verwendet `rgba(76,175,80,.15)` hartcodiert statt über eine CSS-Variable;
   formal kein Verstoß gegen die Hex-Wert-Konvention (kein Hex-Code), aus
   Bestandscode übernommen.
5. **`classroom-frontend.css`** — zwei sich widersprechende
   `.cbd-classroom-children { margin-left }`-Regeln stehen in der Datei; die
   spätere gewinnt, kein sichtbarer Fehler.

Details je Befund und die vollständigen Übergabenotizen der Phase-1-APs:
`PLAN-Inhaltsverzeichnisse.md`, Abschnitt 7. Datei-Referenzen:
`reference_file_map.md`, Zeilen zu `classroom-frontend.css` und zu
`classroom-frontend.js`/`classroom-page-filter.js`.

## Klassenmodus-Anmeldebaum: Theme-Akzentfarbe statt Grün (Phase 1 von `PLAN-Fragenwand.md`, seit 2026-08-28)

Die Randlinien der Kapitelkarten und Gruppenköpfe im Klassenmodus-Anmeldebaum
(`[cbd_classroom]`-Shortcode, `render_classroom_shortcode()` in
`class-cbd-classroom.php`) waren bislang hartcodiert grün (`#4caf50` und
Abstufungen). Seit diesem Vorhaben definiert `class-cbd-classroom.php` die
neue private Methode `classroom_accent_inline_css()`, die
`get_theme_mod('color_ui_surface', '#e24614')` liest und den Wert als
CSS-Custom-Property `--cbd-classroom-accent` per
`wp_add_inline_style('cbd-classroom-frontend', ...)` an allen drei
bestehenden `wp_enqueue_style('cbd-classroom-frontend', ...)`-Stellen setzt
(einmal in `render_classroom_shortcode()`, zweimal in
`enqueue_frontend_assets()`) — dasselbe Muster, das im Projekt bereits an
anderer Stelle etabliert ist (`Plugins/Eigene WP Blocks/CLAUDE.md`,
Abschnitt „Buttons mit Theme-Farben", Muster A). In `classroom-frontend.css`
sind genau sieben Randlinien-Fundstellen
(`.cbd-classroom-parent-title`, `.cbd-classroom-parent-header`,
`.cbd-classroom-page-item.cbd-level-0` bis `-5`,
`.cbd-classroom-page-item:hover` — nur die `border-color`-Zeile, nicht
`box-shadow`) von hartcodierten Grünwerten auf
`var(--cbd-classroom-accent, #e24614)` umgestellt. Details: `PLAN-Fragenwand.md`,
AP-1.1/AP-1.rev.

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review AP-1.rev (`PLAN-Fragenwand.md`, Abschnitt 7 —
kein kritischer oder mittlerer Befund, sechs geringe, kein Korrektur-AP
nötig):

1. **`classroom-frontend.css:874-881`** — der Kommentar über der Sektion
   „LOGIN-LISTE: KLAPPBARE BAUMSTRUKTUR" behauptet weiterhin fälschlich,
   `--cbd-classroom-accent` sei „bewusst nirgends definiert". Das war bis
   AP-1.1 korrekt, seither ist die Variable real gesetzt (siehe oben) — der
   Kommentar ist noch nicht nachgezogen. Reine Kommentarpflege, kein
   Funktionsrisiko.
2. **`classroom-frontend.css:946`** (`.cbd-classroom-page-row:hover`) — der
   Fallback bleibt `var(--cbd-classroom-accent, #4caf50)` statt `#e24614`;
   laut Plan zulässig, da der Fallback nur greift, wenn das Inline-Style aus
   Schritt 1 einmal fehlt.
3. Auf einer `[cbd_classroom]`-Seite wird die Inline-Style-Zeile durch zwei
   parallel laufende Enqueue-Zweige doppelt ausgegeben (zwei identische
   `<style>`-Anweisungen statt einer) — kosmetisch, kein Fehlverhalten.
4. `classroom_accent_inline_css()` sichert den Customizer-Farbwert mit
   `esc_attr()` statt `sanitize_hex_color()` ab. Entspricht dem im Projekt
   bereits dokumentierten Muster A (siehe oben); unkritisch, da der Wert aus
   dem eigenen Customizer stammt, nicht aus Nutzereingabe.
5. **`classroom-frontend.css:663`** (`.cbd-classroom-page-title`) und
   **`:686`** (`.cbd-drawing-overlay`) tragen weiterhin grüne Rahmenregeln
   (`#4caf50`) — waren nie Teil des AP-1.1-Scopes (siehe Nicht-Ziele in
   `PLAN-Fragenwand.md`, Abschnitt 2), offener Punkt für ein künftiges AP.
6. `CBD_VERSION` bleibt unverändert (`3.1.106`) — ein Versions-Bump für
   Cache-Busting der geänderten CSS-Datei ist noch nicht erfolgt; sollte
   spätestens beim finalen Plugin-ZIP-Bau berücksichtigt werden (siehe
   `PLAN-Fragenwand.md`, AP-3.doc/AP-4.doc).

Details und die vollständige Übergabenotiz: `PLAN-Fragenwand.md`, Abschnitt
7, AP-1.1/AP-1.rev. Datei-Referenz: `reference_file_map.md`, Zeile zu
`classroom-frontend.css`.

## Fragenwand: Datenschicht (Phase 2 von `PLAN-Fragenwand.md`, seit 2026-08-28)

Lehrpersonen sollen im Klassenmodus klassenweit offene Fragen sammeln und
nach und nach abhaken können („Fragenwand" — ein Post-it-Brett je Klasse,
ohne Bezug zu einzelnen Seiten oder Containern). Phase 2 des Vorhabens legt
ausschließlich die **Datenschicht** (Tabelle, Lehrer-AJAX, Schüler-REST) —
noch ohne Editor-Verweis und Frontend-Modal, die kommen in Phase 3/4
desselben Plans.

### Tabelle `wp_cbd_notes`

Neue, eigenständige Tabelle (Konstante `CBD_TABLE_NOTES`, definiert in
`container-block-designer.php` direkt nach `CBD_TABLE_DRAWINGS`), strukturell
an `wp_cbd_drawings` angelehnt, aber **ohne** `page_id`/`container_id`-Bezug —
die Fragenwand ist klassenweit, nicht seitenbezogen. Bewusst **keine** eigene
Reihenfolge-Spalte: Es gibt genau eine Wand je Klasse, sortiert wird rein per
Abfrage.

| Spalte | Typ | Bedeutung |
|---|---|---|
| `id` | int, AUTO_INCREMENT | Primärschlüssel |
| `class_id` | int | Klasse (`wp_cbd_classes.id`), indiziert |
| `teacher_id` | bigint unsigned | Ersteller der Notiz |
| `text` | text | Notiztext, max. 5000 Zeichen (serverseitig erzwungen, AP-2.fix1) |
| `ist_erledigt` | tinyint(1) | 0 = offen, 1 = abgehakt |
| `created_at` | datetime | `CURRENT_TIMESTAMP` (MySQL-eigene Zeit) |
| `updated_at` | datetime | `ON UPDATE CURRENT_TIMESTAMP`, beim Ändern zusätzlich explizit über `current_time('mysql')` (WordPress-Zeitzone) gesetzt — siehe Einschränkung 2 unten |

`CBD_Schema_Manager::DB_VERSION` wurde für diese Tabelle bewusst **nicht**
erhöht: `create_tables()` läuft nur bei Aktivierung/Reparatur, ein reiner
Versions-Bump hätte die Tabelle auf bereits aktualisierten Installationen
nicht automatisch nachgezogen.

**Genau diese Annahme hat sich als zu optimistisch erwiesen — siehe den
Abschnitt „Datenbank reparieren" weiter unten.** Auf einer Produktivseite
fehlte `wp_cbd_notes` nach dem Update vollständig, und weder das Reaktivieren
des Plugins noch das vorhandene Reparatur-Werkzeug half.

### Zugriffsschicht: `CBD_Fragenwand` (`includes/class-cbd-fragenwand.php`)

Singleton nach demselben Muster wie `CBD_Classroom` (Instanzierung am
Dateiende). Zwei vollständig getrennte Lesewege für dieselbe Tabelle:

| Weg | Wer | Wie | Methode |
|---|---|---|---|
| AJAX | angemeldete Lehrperson, `cbd_edit_blocks` | fünf `wp_ajax_cbd_fragenwand_*`-Actions, **kein** `nopriv`-Gegenstück | `ajax_fragenwand_get_notes()` u. a. |
| REST | Schüler in laufender Klassensitzung | `GET cbd/v1/fragenwand`, `permission_callback` `'__return_true'` | `rest_get_notes_for_student()` |

**Beide Lesewege sortieren identisch:** `ORDER BY ist_erledigt ASC,
created_at ASC, id ASC` (offene zuerst, älteste zuerst; `id` als Tiebreaker
gegen zwei in derselben Sekunde angelegte Notizen). Wer die Sortierung an
einer Stelle ändert, muss die andere mitziehen — sonst sähen Lehrperson und
Klasse dieselbe Wand in unterschiedlicher Reihenfolge.

#### Die fünf Lehrer-AJAX-Actions

| Action | Zweck |
|---|---|
| `cbd_fragenwand_get_notes` | alle Notizen einer Klasse lesen |
| `cbd_fragenwand_add_note` | neue Notiz anlegen |
| `cbd_fragenwand_toggle_note` | abhaken/zurücksetzen (Umschalter) |
| `cbd_fragenwand_edit_note` | Text ändern |
| `cbd_fragenwand_delete_note` | löschen |

Guard-Kette in **jeder** der fünf Methoden, in dieser Reihenfolge (Vorbild
`CBD_Classroom::ajax_save_drawing()`): `check_ajax_referer('cbd_classroom_nonce',
'nonce')` → `current_user_can('cbd_edit_blocks')` → Parametervalidierung →
Zugriffsprüfung auf die Klasse → Datenbankoperation. Nonce und Capability
sind in `guard_lehrperson()` gebündelt.

`can_access_class()` ist eine bewusste, wortgleiche Kopie der gleichnamigen
`private`-Methode aus `CBD_Classroom` (Prüfung: Besitzer über
`CBD_TABLE_CLASSES`/`teacher_id`, sonst Abonnent über Usermeta
`cbd_subscribed_classes`) — die produktiv genutzte Bestandsklasse bleibt
dafür unverändert (dieselbe Art bewusster kleiner Duplikation wie bei der
dreifachen `stableId`-Extraktion, siehe dort).

#### Sicherheitskern: `class_id` kommt bei Einzelnotizen NIE aus dem Request

Für die drei Operationen auf einer einzelnen Notiz (abhaken, bearbeiten,
löschen) ermittelt `require_note_access(int $note_id)` die zugehörige
`class_id` **ausschließlich aus der Datenbankzeile der Notiz**, niemals aus
`$_POST['class_id']`. Ein manipulierter `class_id`-Parameter kann die
Berechtigungsprüfung also nicht gegen eine eigene Klasse laufen lassen,
während `note_id` zu einer fremden Klasse gehört (Confused-Deputy-Schutz).
Live gegengeprüft in AP-2.2 und unabhängig erneut in AP-2.rev (eigens
angelegte Fremdklasse, gefälschter `class_id`-Parameter auf eine fremde
Notiz — abgewiesen, Notiz unverändert).

**Schreib-Rückgabewerte und Textlänge (AP-2.fix1, behobener Bug — kein
offener Befund):** AP-2.rev fand live reproduzierbar, dass `add_note()` und
die drei Einzelnotiz-Operationen die Rückgabewerte von
`$wpdb->insert()`/`$wpdb->query()`/`$wpdb->delete()` nicht prüften — eine
100.000-Zeichen-Notiz ließ den Insert unter `STRICT_TRANS_TABLES`
fehlschlagen, der Endpunkt meldete trotzdem `{"success":true,"data":{"id":0}}`
(eine „Phantom-Notiz", die auf einer späteren Phase-3-Oberfläche als
gespeichert erschienen wäre, ohne in der Datenbank zu existieren). Behoben:
`add_note()`/`edit_note()` lehnen Text über 5000 Zeichen (`mb_strlen()`) mit
einer klaren Fehlermeldung ab, und alle vier schreibenden Methoden prüfen
ihren `$wpdb`-Rückgabewert auf `false` und melden dann `success: false`
statt einer unbedingten Erfolgsmeldung.

### Schüler-Lesezugriff: `GET cbd/v1/fragenwand`

Vorbild ist `CBD_Block_Content_API` (`cbd/v1/block-html`): eine öffentlich
erreichbare Route mit `permission_callback => '__return_true'`, deren
gesamte Autorisierung im Callback steckt, plus eine einzige, zeichengleiche
Ablehnung für jeden Fehlschlag.

**Die Kette, in dieser Reihenfolge — jeder Fehlschlag endet sofort in
derselben Ablehnung:**

1. `nocache_headers()` — immer und als Erstes, ohne Bedingung.
2. `CBD_Classroom_Gate` und dessen Methode `sitzung()` müssen existieren.
3. `CBD_Classroom_Gate::sitzung()` liefert eine gültige Sitzung. Die Methode
   ist **parameterlos** und liest `?classroom=`/`?token=` selbst aus
   `$_GET`; Rückgabe ist `array('class_id' => int, 'class_name' => string)`
   oder **`null`** (nicht `false`) bei fehlender/ungültiger Sitzung.
4. `class_id` aus der Sitzung ist `> 0`.

Erfolgsantwort: `{"notes":[{"id":…, "text":…, "ist_erledigt":…}, …]}` — **nur
diese drei Felder** je Notiz (Minimalprinzip, kein `class_id`/`teacher_id`/
Zeitstempel). Jeder Fehlschlag: HTTP 404,
`{"code":"cbd_fragenwand_not_available","message":"Die Fragenwand ist nicht
verfügbar."}` — zeichengleich für jede Ursache (Klasse existiert nicht,
Sitzung abgelaufen, Token gefälscht, `?classroom=` passt nicht zum Token).
Unterschiedliche Antworten wären ein Werkzeug, um durch Durchprobieren
Klassen-IDs oder Tokens zu erraten.

**Anders als bei `cbd/v1/block-html` gibt es hier keine zweite,
objektbezogene Freigabeprüfung:** Für die Fragenwand existiert kein
Äquivalent zu einem „freigegebenen Container" — es gibt genau eine Wand je
Klasse, und jede ihrer Notizen ist für deren Schüler bestimmt.

Bewusst **ohne** `args`-Deklaration an der Route: Eine Typangabe
(`'type' => 'integer'`) hätte bei `?classroom=abc` eine abweichende
HTTP-400-Antwort (`rest_invalid_param`) erzeugt — genau die Unterscheidbarkeit,
die die einheitliche 404 verhindern soll.

### Ansatzpunkt für künftige Erweiterungen

Eine spätere Erweiterung um **mehrere Fragenwände je Klasse** (explizit ein
Nicht-Ziel dieses Vorhabens, siehe `PLAN-Fragenwand.md`, Abschnitt 2) müsste
`wp_cbd_notes` um eine Wand-Kennung erweitern und beide Lesewege
(`ajax_fragenwand_get_notes()`, `rest_get_notes_for_student()`) sowie die
Zugriffsprüfung `require_note_access()` entsprechend anpassen — aktuell
identifiziert `class_id` allein die gesamte Wand.

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review AP-2.rev (`PLAN-Fragenwand.md`, Abschnitt 7 —
ein Befund Schweregrad mittel, sofort als AP-2.fix1 behoben, siehe oben;
drei geringe Befunde, kein weiterer Korrektur-AP nötig):

1. **`CREATE TABLE IF NOT EXISTS` in `class-schema-manager.php`** unterläuft
   das Namensregex, mit dem `dbDelta()` eigentlich Existenz und
   Spaltenänderungen erkennt. Bestandsmuster **aller vier**
   Klassenmodus-Tabellen (`cbd_classes`, `cbd_class_pages`, `cbd_drawings`,
   seit AP-2.1 auch `cbd_notes`) — nicht spezifisch für die neue Tabelle,
   nicht in diesem Vorhaben entstanden.
2. **Gemischte Zeitbasis:** `created_at` kommt aus MySQLs eigenem
   `CURRENT_TIMESTAMP`, `updated_at` wird beim Ändern zusätzlich explizit
   über `current_time('mysql')` (WordPress-Zeitzoneneinstellung) gesetzt.
   Auf den meisten Installationen sind beide Uhren deckungsgleich, können
   aber bei einer von UTC abweichenden WordPress-Zeitzone und einem
   MySQL-Server in einer anderen Zeitzone driften.
3. **`CBD_Fragenwand` registriert seine Hooks im Konstruktor unbedingt**,
   während `CBD_Classroom` sie hinter `is_enabled()` legt (dem
   Klassenmodus-Schalter). Bewusste Folgeentscheidung, kein Fehler — die
   Fragenwand-Endpunkte existieren also auch bei abgeschaltetem
   Klassenmodus. Sollte die Fragenwand künftig an denselben Schalter
   gekoppelt werden, wäre das ein eigenes, separates AP.

Details je Befund und die vollständigen Übergabenotizen der Phase-2-APs:
`PLAN-Fragenwand.md`, Abschnitt 7 (AP-2.1 bis AP-2.fix1). Datei-Referenz:
`reference_file_map.md`, Zeilen zu `class-cbd-fragenwand.php`,
`container-block-designer.php` und `class-schema-manager.php`.

### Editor-Verweis, Modal, Klassenauswahl (Phase 3, seit 2026-08-28)

Phase 3 desselben Vorhabens macht die Datenschicht oben bedienbar: ein
Inline-Textformat im Editor, ein Frontend-Modal mit Lehrer-Klassenauswahl
und Verwaltungscontrols, sowie eine Schüler-Leseansicht.

**Editor-Seite (AP-3.1):** `assets/js/fragenwand-format.js` registriert das
Inline-Textformat **`cbd/fragenwand-verweis`** (`registerFormatType`,
`tagName: 'a'`, Klasse `cbd-fragenwand-verweis`). Anders als beim Vorbild
`cbd/block-reference-inline` gibt es **kein Ziel auszuwählen** — nur eine
Fragenwand je Klasse —, deshalb wendet der Werkzeugleisten-Knopf
(`RichTextToolbarButton`) das Format direkt an bzw. entfernt es, ganz ohne
Auswahl-Dialog. Gespeichert wird ausschließlich
`<a class="cbd-fragenwand-verweis" href="#">Text</a>`, **kein**
`data-target-*`-Attribut — es gibt nichts Zielabhängiges zu speichern, also
auch keinen serverseitigen Auffrisch-Filter analog
`CBD_Inline_Reference::inhalt_auffrischen()`. Registriert und eingereiht von
`CBD_Fragenwand::register_editor_format()` auf `enqueue_block_editor_assets`.

**Frontend-Seite (AP-3.2/AP-3.3):** `assets/js/fragenwand-frontend.js` fängt
per delegiertem Klick-Listener auf `document` jeden Klick auf ein Element
mit der Klasse **`cbd-fragenwand-verweis`** ab — unabhängig davon, ob es aus
dem Inline-Format im `post_content` stammt oder (ab Phase 4) aus dem
Theme-Inhaltsverzeichnis. `window.CBDFragenwand` öffnet dazu ein
Overlay-Modal; für eine Lehrperson zeigt `lehrerFlow()` zuerst eine
Klassenauswahl (eigene, neue Funktion `zeigeKlassenauswahl()` nach dem
optischen Vorbild von `showClassSelector()` in `board-mode.js`, aber ohne
dessen Option „Persönlich (lokal)" und **ohne** diese Datei zu ändern oder
aufzurufen), danach die verwaltbare Fragenwand der gewählten Klasse
(anlegen/abhaken/bearbeiten/löschen über die vier Lehrer-AJAX-Actions aus
Phase 2). Für einen Schüler in laufender Klassensitzung öffnet derselbe
Klick direkt die reine Leseansicht über `GET cbd/v1/fragenwand`.

**Rollen-Erkennung, vom Container-Block-Gate entkoppelt (AP-3.fix1):** In
AP-3.2/AP-3.3 erkannte `fragenwand-frontend.js` eine Lehrperson noch an
`window.cbdClassroomData` — dieses Objekt gibt
`CBD_Block_Registration::enqueue_block_assets()` aber **nur auf Seiten mit
mindestens einem Container-Block** aus (`frontend_has_container_block()`).
Eine Seite mit ausschließlich einem Fragenwand-Verweis (oder, ab Phase 4,
dem bloßen Inhaltsverzeichnis-Eintrag) hat oft keinen Container-Block —
eine eingeloggte Lehrperson fiel dort fälschlich in den Schülerpfad. Seit
AP-3.fix1 hat `CBD_Fragenwand` eine **eigene, unabhängige** Lehrer-Erkennung:
`enqueue_frontend_assets()` ergänzt `cbdFragenwandFrontend` für angemeldete
Nutzer mit `cbd_edit_blocks` um drei zusätzliche Schlüssel —
**`classes`** (aus `CBD_Classroom::get_teacher_classes()`, aufgerufen hinter
`class_exists('CBD_Classroom')` **vor** `method_exists()`, damit
`CBD_Fragenwand` unabhängig von `CBD_Classroom` bleibt und ein fehlendes
`CBD_Classroom` nur ein leeres Array statt eines Fatal Errors ergibt),
**`ajaxUrl`** und **`nonce`** (`cbd_classroom_nonce`, zeichengleich mit
`class-cbd-block-registration.php`). Die bloße Existenz von
`cbdFragenwandFrontend.classes` gilt als Lehrer-Signal, auch bei leerer
Liste — eine Lehrperson ohne Klassen ist immer noch eine Lehrperson.
`window.cbdClassroomData` bleibt dabei unverändert (Tafelmodus und
„Behandelt"-Button hängen weiter daran) und dient in
`fragenwand-frontend.js` nur noch als Rückfall.
`class-cbd-block-registration.php` und `board-mode.js` blieben über die
gesamte Phase 3 unverändert (per `git diff`/Blob-Hash-Vergleich bestätigt).

**Editor-iFrame-Styling, eine Besonderheit (AP-3.4):** Der Block-Editor
rendert seit WordPress 5.9 in einem eigenen `<iframe>` (`editor-canvas`).
Ein gewöhnliches `wp_enqueue_style()` in `register_editor_format()` (für
die minimale Editor-Kennzeichnung `assets/css/fragenwand-editor.css` —
gepunktete Unterstreichung auf `a.cbd-fragenwand-verweis`, sonst wäre der
Verweis im Editor nicht von normalem Text zu unterscheiden) **erreicht
dieses iFrame nicht**. Der Fix ist eine zweite, neue Methode
`inject_editor_style_into_iframe(array $settings): array` am Filter
`block_editor_settings_all` — der offizielle WordPress-Weg, um
`$settings['styles']` direkt mit Dateiinhalt zu füllen und so Editor-CSS
tatsächlich ins iFrame zu bekommen. Das Frontend-CSS
(`assets/css/fragenwand.css`, Post-it-Optik, Ausgrauen erledigter Notizen,
Klassenauswahl-Dialog) wird davon unabhängig ganz gewöhnlich über
`enqueue_frontend_assets()` eingereiht — dort reicht der normale Weg, weil
das Frontend kein iFrame ist.

#### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review AP-3.rev (`PLAN-Fragenwand.md`, Abschnitt 7 —
kein kritischer Befund, ein Befund Schweregrad mittel [Prozesspunkt, siehe
unten], sieben geringe, kein Korrektur-AP nötig):

1. **`reference_file_map.md`** fehlten Zeilen für `fragenwand.css`/
   `fragenwand-editor.css`, und die Zeile zu `class-cbd-fragenwand.php` war
   nur auf dem Stand von AP-3.fix1 — mit AP-3.doc nachgezogen (dieser
   Abschnitt und die genannte Datei sind das Ergebnis).
2. `CBD_VERSION` blieb bis zum AP-3.doc-ZIP-Bau bei `3.1.106` — der
   Cache-Busting-Versions-Bump für die neuen/geänderten Frontend-Assets
   erfolgte planmäßig erst beim finalen Plugin-ZIP-Bau, nicht bei jedem
   einzelnen AP.
3. `inject_editor_style_into_iframe(array $settings): array` nutzt einen
   strikten Typhint auf einem WordPress-Filter-Callback — funktioniert,
   aber unüblich für dieses Projekt.
4. Der Klassenauswahl-Dialog (`zeigeKlassenauswahl()`) hat **keine**
   Fokusfalle/Fokusrückgabe wie das Hauptmodal (`window.CBDFragenwand.open()`)
   — Tab kann den Dialog verlassen, der Fokus kehrt beim Schließen nicht
   gezielt zum Auslöser zurück.
5. Die Lehrer-Oberfläche (`TEXTE_VORGABE` in `fragenwand-frontend.js`, ab
   „klassenwahlTitel") ist **nicht** übersetzbar — anders als die
   Schüler-/Fehlertexte, die über `enqueue_frontend_assets()`/`wp_localize_script()`
   und `__()` laufen.
6. **Kein Duplikatswächter** für die Klassenzeichenkette
   `cbd-fragenwand-verweis`, die inzwischen an vier wirksamen Stellen steht
   (`fragenwand-format.js`, `fragenwand-frontend.js`, `fragenwand.css`,
   `fragenwand-editor.css`). Phase 3 hat außerdem keinen eigenen
   `tools/test-*`-Prüfharnisch (im Projekt kein Pflichtbestandteil, siehe
   `PLAN-Fragenwand.md`, Abschnitt 3).
7. **Prozessual (der einzige Befund mit Schweregrad mittel):** Ein separat
   vom Nutzer angestoßener, inhaltlich unrelated Bugfix (Commit `ad066df`,
   „Block-Verweis-Knopf im Überlaufmenü…") wurde direkt auf dem
   Branch `phase-3-editor-verweis` committet. Er behebt in
   `blocks/block-reference/format.js` denselben `isDisabled`-Fehler, den
   `fragenwand-format.js` von Anfang an vermieden hatte (siehe Abschnitt
   „Blockreferenz als Textformat und hierarchische Zielauswahl" weiter
   unten für die inhaltliche Beschreibung dieses Fixes) — der Commit ist
   **kein Teil des Fragenwand-Vorhabens**, bleibt aber laut
   Orchestrator-Entscheidung auf dem Branch und wird beim Merge nach `main`
   ausdrücklich als solcher vermerkt mitgenommen. Zusätzlich enthielt das
   Theme-Repository zu diesem Zeitpunkt bereits AP-4.1, obwohl Phase 3 noch
   nicht formal abgenommen war — unkritisch, da AP-4.1 keine Abhängigkeit
   zu Phase 3 hat.

Details je Befund und die vollständigen Übergabenotizen der Phase-3-APs:
`PLAN-Fragenwand.md`, Abschnitt 7 (AP-3.1 bis AP-3.rev). Datei-Referenz:
`reference_file_map.md`, Zeilen zu `class-cbd-fragenwand.php`,
`fragenwand-format.js`, `fragenwand-frontend.js`, `fragenwand.css` und
`fragenwand-editor.css`.

### Phase 4: Inhaltsverzeichnis-Integration

Letzte Phase des Vorhabens (AP-4.1 im Theme-Repository, AP-4.2/AP-4.fix1
hier): Im Klassenmodus erscheint zusätzlich ganz oben im
Theme-Inhaltsverzeichnis (`fos/inhaltsverzeichnis`) ein anklickbarer
Fragenwand-Einstieg, ohne dass das Theme irgendetwas über Klassenmodus oder
Fragenwand wissen muss.

#### Fünfte Naht zum Theme: Inhaltsverzeichnis-Eintrag

Nach dem Menü-Slug `page-manager` (Abschnitt „Seiten aus Markdown erzeugen"
im Wurzel-`CLAUDE.md`), dem Filter `simple_clean_lehrerseite_freigeben`
(Abschnitt „Klassen-Durchlass für gesperrte Seiten"), dem LaTeX-Renderer
`window.cbdRenderLatex` und der Seitenbaum-Route (Abschnitt „Vierte Naht
zwischen den Komponenten") ist dieser Filter die **fünfte** Stelle, an der
Theme und Plugin über eine Schnittstelle zusammenwirken — und die **erste**
seit `simple_clean_lehrerseite_freigeben` mit derselben Richtung: Das Theme
definiert und ruft den Filter, das Plugin hängt sich optional ein. Bei den
übrigen drei Nähten (Klassen-Durchlass, Modal-Sichtbarkeitsprüfung,
Seitenbaum-Route) ist es umgekehrt — dort ruft das Plugin aktiv eine
Theme-Funktion auf.

**Der Filter:** `Theme/includes/page-index.php`,
`simple_clean_render_page_index()` — direkt nach `$inhalt = '';` und vor dem
Suchfeld-Block —
```php
$zusatz_eintraege = apply_filters('simple_clean_page_index_zusatzeintraege', '');
if (is_string($zusatz_eintraege) && '' !== $zusatz_eintraege) {
    $inhalt .= $zusatz_eintraege;
}
```
**Standardwert `''`.** Ohne eingehängten Filter (Plugin fehlt/deaktiviert,
oder ein anderes Theme ist aktiv) bleibt der Wert unverändert leer — das
Inhaltsverzeichnis rendert byteidentisch zum Zustand vor diesem Vorhaben,
kein Fatal Error, keine PHP-Warnung. Die `is_string()`-Prüfung fängt auch
einen fehlerhaft eingehängten Filter ab, der versehentlich etwas anderes als
einen String zurückgibt.

**Der Einhänger:** `CBD_Fragenwand::page_index_eintrag()` in
`includes/class-cbd-fragenwand.php`, registriert im Konstruktor
(`add_filter('simple_clean_page_index_zusatzeintraege', array($this,
'page_index_eintrag'))`). Erkennung bewusst NUR über den URL-Parameter
`?classroom=` — dieselbe schwache, rein clientseitig gedachte
Plausibilitätsprüfung wie in `CBD_Classroom::enqueue_frontend_assets()`: Ein
positiver Treffer entscheidet nur, ob der Button überhaupt gerendert wird,
NICHT, ob der Zugriff erlaubt ist — die eigentliche Autorisierung passiert
unverändert beim Klick, über denselben REST-Endpunkt `cbd/v1/fragenwand`
(AP-2.3), der die Sitzung serverseitig gegen den Transient
`cbd_classroom_<token>` prüft. Ein gefälschter `?classroom=`-Wert ohne
gültiges Token zeigt also höchstens einen Button, der beim Klick die
einheitliche Ablehnung „Keine aktive Klassensitzung." liefert — kein
Sicherheitsrisiko, nur ein optischer Fehlalarm.

**KEIN `function_exists()`-Guard nötig, um den Filter einzuhängen** — anders
als bei den drei Theme-Funktionsaufrufen (dort böte ein fehlendes Theme
keine Funktion zum Aufrufen), bietet hier das Plugin selbst den Filter an,
den es einhängt; `add_filter()` ist immer sicher, auch ohne den
zugehörigen `apply_filters()`-Aufruf im Theme.

**Markup:** `<button type="button" class="cbd-fragenwand-verweis
page-index__fragenwand-link">Fragenwand öffnen</button>`, umschlossen von
`<div class="page-index__zusatz page-index__zusatz--fragenwand">`.
`<button>` statt `<a>` (anders als der Fließtext-Verweis aus AP-3.1), weil
dieser Eintrag kein sinnvolles Sprungziel ohne JavaScript hat — die
Klick-Delegation aus AP-3.2 (`e.target.closest('.cbd-fragenwand-verweis')`)
fängt Klicks auf diese Klasse unabhängig vom Tag-Namen ab, es entsteht also
keine zweite Trigger-Erkennung. Ein Klick öffnet dieselbe Fragenwand
(gleiche Klasse, gleiche Daten) wie ein Fließtext-Verweis auf derselben
Seite. **AP-4.fix1** entfernte ein ursprünglich mitgeplantes, für `<button>`
ungültiges `href="#"`-Attribut (Planfehler, kein Umsetzungsfehler) und
ergänzte in `assets/css/fragenwand.css` (Abschnitt
„INHALTSVERZEICHNIS-EINTRAG") die zuvor fehlende Gestaltung: Hintergrund
`var(--color-ui-surface, #e24614)`, Text `var(--color-text-on-accent,
#ffffff)`, `cursor: pointer`, abgerundete Ecken, Hover
`var(--color-ui-surface-dark, #c93d12)`, `:focus-visible`-Kontur — vorher
war der Button ein grauer Browser-Standard-Knopf, im Dunkelmodus ein heller
Fremdkörper (AP-4.rev, Befund Schweregrad mittel).

#### Bekannte, bewusst akzeptierte Einschränkungen (Phase 4)

Aus dem unabhängigen Review AP-4.rev (`PLAN-Fragenwand.md`, Abschnitt 7 —
kein kritischer Befund, ein Befund Schweregrad mittel [oben bereits als
AP-4.fix1 behoben], vier geringe, kein weiteres Korrektur-AP nötig):

1. `$vorhandenes . $markup` in `page_index_eintrag()` ohne Typprüfung des
   vorherigen Filterwerts — theoretisch, solange dieses Plugin der einzige
   Konsument des Filters ist.
2. Vorbestehend, außerhalb dieses Vorhabens: Klassensitzungs-Tokens werden
   wegen der DB-Kollation `utf8mb4_unicode_520_ci` case- und
   whitespace-insensitiv abgeglichen (betrifft `cbd/v1/block-html`
   identisch, kein Fragenwand-spezifischer Befund).
3. Kein eigener `tools/test-*`-Prüfharnisch für Phase 4 (im Projekt kein
   Pflichtbestandteil, siehe `PLAN-Fragenwand.md`, Abschnitt 3).
4. Der Cross-Component-Test (deaktiviertes CDB-Designer-Plugin) und der
   End-to-End-Durchlauf über alle vier Phasen bestätigten zusätzlich, dass
   der in AP-1.1/AP-1.rev offen gelassene Dunkelmodus-Sichttest des
   Klassenmodus-Anmeldebaums nachträglich bestanden ist — keine offene
   Prüflücke mehr aus Phase 1.

Der Cross-Component-Test selbst (deaktiviertes Plugin → Inhaltsverzeichnis
byteidentisch, kein Fatal Error, `cbd/v1/fragenwand` liefert
`rest_no_route`) sowie die abschließende Sicherheits-Stichprobe (15
REST-Varianten, Confused-Deputy-Test) sind der eigentliche Nachweis, dass
alle fünf Nähte des Gesamtprojekts unabhängig voneinander ausfallsicher
sind. Details und die vollständigen Übergabenotizen:
`PLAN-Fragenwand.md`, Abschnitt 7 (AP-4.1 bis AP-4.fix1). Datei-Referenz:
`reference_file_map.md`, Zeile zu `class-cbd-fragenwand.php` und
`fragenwand.css`.

#### Hotfix: derselbe Knopf in den zwei JS-gebauten Klassenlisten (2026-08-29)

Der Eintrag oben hängt am Theme-Block `fos/inhaltsverzeichnis`. **Im
Klassenmodus sehen Schüler diesen Block an zwei zentralen Stellen gar
nicht** — beide Listen entstehen im Browser, nicht im PHP-Renderer, und der
Filter `simple_clean_page_index_zusatzeintraege` läuft dort nie:

1. die Seitenliste nach dem Login auf der `[cbd_classroom]`-Seite
   (`renderClassroomContent()` in `assets/js/classroom-frontend.js`)
2. die Klassen-Seitenleiste beim Navigieren innerhalb der Sitzung
   (`injectClassroomSidebar()` in `assets/js/classroom-page-filter.js`)

Beide setzen jetzt selbst denselben Knopf ganz oben in ihre Liste
(`<button type="button" class="cbd-fragenwand-verweis
page-index__fragenwand-link">`, umschlossen von `div.cbd-classroom-fragenwand
.page-index__zusatz.page-index__zusatz--fragenwand`). **Keine zweite
Klick-Logik:** Der delegierte Listener in `fragenwand-frontend.js` hängt an
`document` und fängt jedes Element mit dieser Klasse ab, egal wer es erzeugt
hat. Die Gestaltungsklassen sind absichtlich dieselben wie beim
PHP-Eintrag — es gibt genau einen Satz Regeln dafür
(`assets/css/fragenwand.css`, Abschnitt „INHALTSVERZEICHNIS-EINTRAG").

**Der eine echte Unterschied — `data-classroom`/`data-token`:** Auf der
`[cbd_classroom]`-Seite läuft die Anmeldung rein per AJAX, ohne Seitenwechsel.
Die Adresszeile trägt danach **kein** `?classroom=&token=`; Klassen-ID und
Token liegen nur in `ClassroomFrontend.classId`/`.token` (und im
`localStorage` unter `cbd_classroom_class_id`/`cbd_classroom_token`). Der
bisherige Schülerweg von `fragenwand-frontend.js` reichte
`window.location.search` weiter und hätte dort eine Anfrage ohne
Sitzungsangaben geschickt — Ergebnis wäre „Keine aktive Klassensitzung."
trotz gültiger Sitzung gewesen. Deshalb schreibt `classroom-frontend.js` die
beiden Werte als Datenattribute auf den Knopf, und `baueAbrufUrl(trigger)`
liest über den neuen Helfer `sitzungAusTrigger()` **zuerst** dieses Paar;
fehlt eines von beiden, gilt unverändert `window.location.search`
(abwärtskompatibel — jeder bestehende Verweis verhält sich wie zuvor).

`injectClassroomSidebar()` setzt die Attribute **bewusst nicht**: Diese Datei
läuft ausschließlich auf Seiten mit `?classroom=&token=` in der Adresse
(`init()` steigt ohne beide Parameter aus), also greift dort der Regelweg —
und die Frage, welche Parameter eine Sitzung ausmachen, bleibt an genau einer
Stelle beantwortet (`CBD_Classroom_Gate::sitzung()`).

**Kein Sicherheitsunterschied:** Datenattribut wie URL-Parameter sind beides
clientseitige Behauptungen. Die Sitzung prüft unverändert der Server gegen den
Transient `cbd_classroom_<token>`; ein erfundenes Attributpaar endet in
derselben einheitlichen 404 wie ein erfundener URL-Parameter.

### Schüler dürfen Fragen stellen — pro Klasse einstellbar (seit 3.1.113)

Bis dahin war die Fragenwand für Schüler eine reine Leseansicht. Jetzt kann
eine Lehrperson **je Klasse einzeln** freigeben, dass Schüler selbst Fragen
darauf legen. Bewusst **kein globaler Schalter**: Ob eine Klasse so etwas
verträgt, entscheidet die Lehrperson, die sie unterrichtet.

**Nur Hinzufügen ist neu.** Abhaken, Bearbeiten und Löschen bleiben
ausschließlich Lehrersache — auch für Fragen, die von Schülern kamen. Ein
Schüler kann seine eigene Frage nachträglich weder ändern noch zurücknehmen,
und das ist keine fehlende Funktion, sondern die direkte Folge der
Anonymität: Es wird nirgends gespeichert, wer gefragt hat, es gibt also kein
Merkmal, an dem sich „meine" Frage wiederfinden ließe.

#### Zwei neue Spalten — und warum `dbDelta()` sie NICHT nachzieht

| Spalte | Tabelle | Bedeutung |
|---|---|---|
| `schueler_fragen_erlaubt` | `wp_cbd_classes` | `tinyint(1)`, Vorgabe 0 — der Schalter je Klasse |
| `ist_schueler_frage` | `wp_cbd_notes` | `tinyint(1)`, Vorgabe 0 — reines **Herkunfts**-Flag, KEINE Identität |

Beide Tabellen existieren auf bestehenden Installationen längst. Es lag nahe,
die Spalten einfach in die `CREATE TABLE`-Strings von
`CBD_Schema_Manager::create_tables()` zu schreiben und darauf zu bauen, dass
`dbDelta()` sie per `ALTER TABLE` nachträgt. **Das tut es nicht** — und der
Grund ist genau die in AP-2.rev als Einschränkung 1 vermerkte Altlast:

`create_tables()` benutzt für alle fünf Tabellen `CREATE TABLE IF NOT EXISTS`.
`dbDelta()` liest den Tabellennamen für seine Vergleichslogik per regulärem
Ausdruck aus dem SQL — und hält bei dieser Schreibweise **das Wort `IF` für
den Tabellennamen**. Es sucht dann eine Tabelle namens `IF`, findet keine,
hält die Anweisung für eine Neuanlage und vergleicht überhaupt keine Spalten.
Die Tabelle existiert ja bereits (`IF NOT EXISTS` greift), also geschieht
schlicht gar nichts: kein `ALTER TABLE`, kein Fehler, keine Warnung.

**Live gemessen** (Testserver, MariaDB): Derselbe String mit den neuen Spalten

```
mit    „IF NOT EXISTS":  array('IF' => 'Created table IF')      → Spalten fehlen weiterhin
ohne   „IF NOT EXISTS":  array('…cbd_notes.ist_schueler_frage'
                               => 'Added column …')             → Spalte ist da
```

**Die `CREATE TABLE`-Strings wurden trotzdem NICHT umgestellt.** Das Muster
ist Bestand aller fünf Tabellen; ein Umstellen hinge an dbDeltas Diff-Logik
für gewachsene Produktivtabellen, mit dem Risiko ungewollter
`ALTER TABLE`-Anweisungen auf Tabellen, die seit Jahren laufen. Stattdessen
gibt es einen engen, prüfbaren Weg, der nur anfasst, was nachweislich fehlt:

| Neu in `class-schema-manager.php` | Zweck |
|---|---|
| `get_required_columns()` | Die **eine** Liste nachgereichter Spalten (Tabelle → Spalte → Definition). Quelle für Reparatur *und* Anzeige — nicht zweimal gepflegt |
| `ensure_columns()` | `SHOW COLUMNS … LIKE` je Spalte, sonst `ALTER TABLE … ADD COLUMN`. Idempotent; fehlende Tabellen werden übersprungen (dafür ist `create_tables()` zuständig). Aufgerufen am Ende von `create_tables()` |
| `get_missing_columns()` | Nur für die Anzeige, ändert nichts |

Die Spalten stehen **zusätzlich** in den `CREATE TABLE`-Strings — dort greifen
sie bei Neuinstallationen sofort, wo dbDelta die Tabelle wirklich neu anlegt.

**Beide Wege sind live geprüft:**
1. **Automatisch:** neuer Zweig `version_compare($from_version, '3.1.113', '<')`
   in `run_updates()` (`container-block-designer.php`) → `ensure_columns()`.
   Läuft über `check_version_update()` beim ersten Seitenaufruf nach dem
   Update. Getestet mit gelöschten Spalten und zurückgesetzter
   `cbd_plugin_version` — beide Spalten waren danach da.
2. **Von Hand:** *Container Designer → Datenbank reparieren* ruft
   `ensure_columns()` **nach** `create_tables()` und meldet je Spalte, ob sie
   ergänzt wurde. Die Statusanzeige führt fehlende Spalten jetzt als eigene
   Kategorie neben den fehlenden Tabellen — vorher sah eine vorhandene
   Tabelle mit fehlender Spalte dort vollständig grün aus.

**Regel für künftige Spalten** (Ergänzung zur Tabellen-Regel weiter unten):
Eine neue Spalte an einer **bereits ausgerollten** Tabelle gehört an drei
Stellen — in den `CREATE TABLE`-String (für Neuinstallationen), in
`get_required_columns()` (für Bestandsinstallationen) und in einen
`run_updates()`-Zweig mit der Zielversion. Ein reines Erhöhen von `DB_VERSION`
genügt nicht, und `dbDelta()` allein genügt erst recht nicht.

#### Der Schreibweg: POST auf dieselbe Route

`register_rest_route()` bekommt für `cbd/v1/fragenwand` jetzt ein **Array aus
zwei Endpunkt-Definitionen** (GET und POST) statt einer einzelnen — eine
zweite Route wäre eine zweite Adresse für dieselbe Sache, und
`baueAbrufUrl()` im Frontend müsste zwei Basen kennen statt einer.

Der POST-Callback `rest_add_note_from_student()` prüft in dieser Reihenfolge:

1. `nocache_headers()`, immer und als Erstes.
2. Gültige Klassensitzung über `CBD_Classroom_Gate::sitzung()`. Jeder
   Fehlschlag endet in **derselben einheitlichen 404** wie beim Lesen
   (`cbd_fragenwand_not_available`).
3. Text: leer oder über 5000 Zeichen → **HTTP 400** mit sprechender Meldung.
4. `schueler_fragen_erlaubt` der Sitzungs-Klasse → sonst **HTTP 403**
   („Für diese Klasse ist das Stellen von Fragen nicht aktiviert.").
5. `insert()` mit `teacher_id = 0` und `ist_schueler_frage = 1`,
   Rückgabewert geprüft (Muster aus AP-2.fix1).

**Warum Schritt 3 und 4 sprechen dürfen, Schritt 2 aber nicht:** Wer bis
dahin gekommen ist, hat bereits eine gültige Sitzung *dieser* Klasse — „Text
fehlt" oder „nicht aktiviert" verrät ihm nichts, was er nicht ohnehin wüsste.
Die einheitliche 404 aus AP-2.3 soll das Durchprobieren fremder Klassen-IDs
und Tokens verhindern; diese beiden Meldungen helfen dabei nicht.

**Bewusst OHNE `args`-Deklaration**, aus demselben Grund wie beim GET: Eine
Pflichtangabe an `text` erzeugte `rest_missing_callback_param` (HTTP 400),
**bevor** der Callback die Sitzung geprüft hat — am Antwortunterschied ließe
sich dann ablesen, dass die Route überhaupt etwas annimmt.

**Die Falle, die dabei fast zugeschnappt wäre — kein `wp_unslash()` im
REST-Weg.** `ajax_fragenwand_add_note()` ein paar Zeilen weiter oben *muss*
`wp_unslash()` aufrufen: Es liest roh aus `$_POST`, das WordPress vorher
maskiert. `WP_REST_Request` liefert dagegen bereits entmaskierte Werte
(`WP_REST_Server::serve_request()` ruft selbst
`set_body_params(wp_unslash($_POST))` auf, und ein JSON-Rumpf wird ohnehin nie
maskiert). Ein zweites `wp_unslash()` hätte **echte Backslashes aus dem
Fragetext gefressen** — aus `C:\Pfad` wäre `C:Pfad` geworden. Live
gegengeprüft: Der eingereichte Text kommt mit Backslash und Apostroph
unversehrt in der Datenbank an.

#### Kennzeichnung: nicht nur Farbe

Jede Notiz mit `ist_schueler_frage` bekommt in `baueNotiz()` die Klasse
`cbd-fragenwand-notiz--schueler` **und** eine kleine Beschriftung
„Schülerfrage" (`__herkunft`). Weil `baueNotiz()` von **beiden** Renderpfaden
benutzt wird (Lehrer-Verwaltung und Schüler-Leseansicht), erscheint die
Kennzeichnung ohne Zutun in beiden.

**Warum eine Beschriftung zusätzlich zur Farbe** — zwei unabhängige Gründe:

1. **Die Akzentfarbe ist frei einstellbar.** Wurzel-`CLAUDE.md`, Abschnitt
   „Color Scheme": `--color-ui-surface` kommt aus dem Customizer. Auf der
   Testinstallation stand dort **`#2196f3`, ein kräftiges Blau** statt des
   dokumentierten Orange — jeder feste Blau-/Lilaton liegt dann nahe an den
   Bedienelementen, also genau an dem, wovon die Herkunft sich abheben soll.
   Kein fester Farbwert kann das für alle Installationen lösen.
2. **Farbe allein trägt eine Information nicht** (WCAG 1.4.1). Wer Farben
   schlecht unterscheidet, sähe sonst gar keinen Unterschied.

Der Farbwert selbst ist die **einzige bewusste Ausnahme** von der Hausregel
„nur Theme-Variablen" in `assets/css/fragenwand.css` und bringt den
**einzigen eigenen `[data-theme="dark"]`-Block** dieser Datei mit:
`--cbd-fragenwand-schueler` = `#5b6bbf` hell / `#9aa8e8` dunkel. Das Projekt
hat keine passende Variable — `--color-ui-surface` ist die Farbe
interaktiver Flächen (genau die Verwechslung, die zu vermeiden ist),
`--color-success`/`--color-danger` tragen eine Wertung, die hier falsch wäre
(eine Schülerfrage ist weder gut noch schlecht), und `--color-text-muted`
wäre von `--color-border` kaum zu unterscheiden.

**`--schueler` und `--erledigt` wirken gleichzeitig.** Eine Schülerfrage kann
abgehakt sein. Kein Selektor fasst dieselbe Eigenschaft zweimal an:
`--erledigt` regelt `opacity` und Textfarbe, `--schueler` den linken Rahmen —
die Reihenfolge im Stylesheet entscheidet also nichts. Live in Hell- und
Dunkelmodus gegengeprüft, mit beiden Klassen am selben `<li>`.

#### Das Eingabefeld im Schülermodus

`setzeListe()` hängt unter die Liste entweder `baueNeuBereich()` (Lehrer,
seit AP-3.3) **oder** `baueSchuelerNeuBereich()` — nie beides. Die
Schüler-Fassung ist bewusst eine eigene Funktion: anderer Absendeweg (REST
statt admin-ajax, ohne Nonce, ohne `class_id`), anderer Text, und darunter
ein Hinweis, den die Lehrer-Fassung nicht braucht („erscheint anonym …
ändern oder zurücknehmen kannst du sie danach nicht mehr").

`sendeSchuelerFrage()` baut die Adresse über **`baueAbrufUrl(schuelerAusloeser)`**
— derselbe Helfer wie beim Lesen. Dadurch funktioniert sowohl der reguläre
`?classroom=&token=`-Weg als auch der Datenattribut-Weg aus dem Hotfix
„Fragenwand in Klassenlisten", ohne dass die Frage „welche Parameter machen
eine Sitzung aus" ein zweites Mal beantwortet würde.

**`schuelerFragenErlaubt` ist keine Berechtigung**, nur eine Anzeigefrage: Der
Lese-Endpunkt liefert das Feld einmal je Antwort, das Frontend blendet daran
sein Eingabefeld ein oder aus. Ein Browser, der es ignoriert und trotzdem
sendet, wird in Schritt 4 der Kette oben abgewiesen — live gegengeprüft.

#### Verwaltung

`admin/classroom.php` hat eine neue Zeile „Fragenwand" mit der Checkbox
`#cbd-class-schueler-fragen`. `classroom-admin.js` schickt den Wert in
`saveClass()` **immer** als `'1'`/`'0'` mit — eine abgehakte Checkbox sendet
von sich aus gar nichts, das Ausschalten käme sonst nie beim Server an.
`ajax_save_class()` normalisiert auf 0/1 und speichert beim Anlegen wie beim
Ändern; `ajax_get_classes()` liefert das Flag als echten Boolean zurück
(`$wpdb` gibt alles als String, und `"0"` wäre in JavaScript wahr).

### Schwebender Fragenwand-Knopf (#7061, seit 3.1.135)

Vierter Einstieg neben Fließtext-Verweis, Inhaltsverzeichnis-Eintrag und
den Knöpfen in den zwei JS-Listen: `button#cbd-fragenwand-fab` rechts
unten, **im Klassenmodus für Schüler und Lehrpersonen**. Keine eigene
Klicklogik – Klasse `cbd-fragenwand-verweis`, delegierter Listener wie
oben. Details im Abschnitt „Klassenmodus: Rückweg zur Zugangsseite und
schwebender Fragenwand-Knopf" weiter unten.

## Klassenmodus: Rückweg zur Zugangsseite und schwebender Fragenwand-Knopf (#7061, `PLAN-Rueckmeldungen-Klassenmodus-und-Tafel-Lasso.md`, Phase 2, 2026-09-29)

**Anlass:** Fehlermeldung #7061 (Lehrperson): Im Klassenmodus war die
Seitenliste der Klasse nur beim Einstieg zu sehen; zurück kam man nur über
„Verlassen" und erneutes Betreten. Gewünscht: Klick auf die Klasse oben in
der Seitenleiste führt zur Übersicht, dazu ein Fragenwand-Knopf über dem
PDF-Knopf.

### Adresse der Zugangsseite: `CBD_Classroom::zugangsseite_url()`

Die Seite mit `[cbd_classroom]` (produktiv ID 3779, `/klassen-zugang/`)
kennt das JavaScript auf Inhaltsseiten nicht. Der Server gibt sie als
`cbdClassroomPageData.zugangUrl` mit (`enqueue_frontend_assets()`, Zweig
für normale Klassenseiten).

| Baustein | Aufgabe |
|---|---|
| Option `cbd_classroom_seite_id` (Konstante `OPTION_ZUGANGSSEITE`, nicht autoloaded) | gemerkte Seiten-ID |
| `merke_zugangsseite()` an `save_post_page` (Priorität 20) | setzt die Option, sobald eine veröffentlichte Seite den Shortcode trägt; löscht sie, wenn genau diese Seite ihn oder den Status `publish` verliert (auch Papierkorb) |
| `zugangsseite_url()` | gemerkte ID prüfen (`ist_zugangsseite()`: veröffentlicht + `has_shortcode()`), sonst EINE prepared `LIKE '%[cbd_classroom%'`-Suche, Treffer mit `has_shortcode()` nachprüfen (schließt `[cbd_classroom_…]` aus), merken. Ohne Treffer `''` – **nichts wird geschrieben** |

Fehlt die Zugangsseite, bleibt der Klassenname reiner Text (Rückfall).

### Rückweg: Klassenname als Link (`classroom-page-filter.js`)

`baueZugangLink()` hängt `?classroom=<id>&token=<token>` an `zugangUrl`.
Link in der Kopfleiste (`a.cbd-classroom-nav-name.cbd-classroom-zugang-link`,
in `injectClassroomNavBar()`) und in der Seitenleisten-Überschrift
(`.sidebar-section-title > a.cbd-classroom-zugang-link`, in
`injectClassroomSidebar()` – entsteht bei jeder Live-Aktualisierung neu,
kein zusätzlicher Handler). `interceptLinks()` lässt die Adresse durch, weil
sie `classroom` schon trägt. CSS: `classroom-frontend.css` direkt nach
`.cbd-classroom-nav-name` (Farbe wie bisheriger Text, Unterstreichung bei
Hover/Fokus).

### Sitzungsübernahme auf der Zugangsseite (`classroom-frontend.js`)

`init()` ruft zuerst `uebernimmSitzungAusAdresse()`: Tragen die Parameter
eine plausible Sitzung (`classroom` = positive Ganzzahl, `token` =
`[A-Za-z0-9]+`), werden beide übernommen, im `localStorage` abgelegt
(`cbd_classroom_class_id`, `cbd_classroom_token`) und per
`history.replaceState` aus der Adresse entfernt (andere Parameter und Hash
bleiben); dann `loadClassroomData()`. Sonst `checkExistingAuth()` wie
bisher. Die Adresse hat **Vorrang** vor dem `localStorage` – so funktioniert
der Rückweg auch, wenn dort eine andere Klasse liegt.

### „Verlassen" meldet wirklich ab

Der Knopf „✕ Verlassen" in der Klassen-Kopfleiste löschte
`cbd_classroom_token` und `cbd_classroom_id` – die Zugangsseite speichert die
Klasse aber unter **`cbd_classroom_class_id`** (`storeClassId()`). Folge:
Nach „Verlassen" meldete die Zugangsseite die alte Klasse automatisch wieder
an (Lehrpersonen per `autoLogin(classId, '')`, Schüler über gespeicherte
Zugangsdaten). Seit 3.1.135 werden alle drei Schlüssel gelöscht.

### Schwebender Fragenwand-Knopf

`#cbd-fragenwand-fab`, Text „Fragen", `aria-label`/`title` „Fragenwand
öffnen".

| Seite | Erzeugt von | Besonderheit |
|---|---|---|
| Inhaltsseite im Klassenmodus | `injectFragenwandFab()` in `classroom-page-filter.js`, einmalig aus `einmaligAufbauen()` | ohne Datenattribute (Sitzung steht in der Adresse) |
| Zugangsseite nach dem Einstieg | `zeigeFragenwandFab()` in `classroom-frontend.js`, aus `renderClassroomContent()` | mit `data-classroom`/`data-token` (Adresse ist parameterlos); höchstens ein Knopf, bei erneutem Rendern nur Attribute nachgezogen; `clearAuth()` entfernt ihn |

**Position:** `cbdFragenwandFabPositionieren(knopf)` – wortgleiche Kopie in
beiden Dateien (kein JS-Build) – setzt `.cbd-fragenwand-fab--ueber-pdf`
(`bottom: 84px` = 20 + 52 + 12), wenn `#cbd-pdf-export-fab` existiert; sonst
`bottom: 20px`. Weil der PDF-Knopf bei `$(document).ready` entsteht, wartet
ein `MutationObserver` (nur direkte Kinder von `body`, max. 10 s) auf ihn.

**Gestaltung:** `fragenwand.css`, Abschnitt „SCHWEBENDER KNOPF" – Geometrie
**gekoppelt an `floating-pdf-button.js`** (52×52, Radius 12, 20 px), gleicher
plastischer Look (`background-image`, nie `background`), `z-index: 999998`
(unter PDF-Knopf 999999 und Fragenwand-Dialogen 1000000). Ausgeblendet
während der Tafelmodus offen ist (`body:has(.cbd-board-overlay)`) und im
Druck.

### Bekannte, bewusst akzeptierte Einschränkungen (Review AP-2.rev)

1. Lehrperson mit **abgelaufenem** Token in der Adresse und ohne
   gespeicherte Zugangsdaten landet im Anmeldeformular, statt per
   `autoLogin(classId,'')` wieder angemeldet zu werden (Randfall; der
   bestehende Fehlerpfad von `loadClassroomData()` kennt `isUserLoggedIn`
   nicht).
2. Ein manipulierter Rückweg-Link kann die im Browser gespeicherte Sitzung
   überschreiben oder – bei ungültigem Token – löschen. Der Server prüft
   jedes Token unverändert gegen den Transient.
3. `cbd_classroom_seite_id` ist nicht autoloaded (+1 Abfrage je
   Klassenseite); gibt es gar keine Zugangsseite, läuft die `LIKE`-Suche bei
   jedem Klassenseitenaufruf (kein Negativ-Cache). Kandidat: kurzes
   Transient für „keine Zugangsseite".
4. `body:has()` fehlt in Firefox < 121 / Safari < 15.4 – harmlos, das
   Tafel-Overlay (z-index 999999) überdeckt den Knopf ohnehin.
5. Vorbestehend: `.cbd-classroom-nav-name` nutzt `color:
   var(--color-background)` und wird im Dunkelmodus dunkel auf Orange
   (Kandidat: `--color-text-on-accent`).

**Testumgebung:** Auf `fos.localhost:8080` blockiert eine
Content-Security-Policy aus der übergeordneten `.htaccess` alle
Inline-Skripte, also auch alle `wp_localize_script`-Daten. Getestet wurde,
indem die `-js-extra`-Blöcke per `fetch` + `JSON.parse` in `window`
übernommen und die Skripte neu eingehängt wurden (kein `eval`, das die CSP
ebenfalls sperrt).

## Klassenverwaltung im Frontend: `[cbd_lehrer_klassen]` (seit 3.1.115)

Lehrpersonen verwalten ihre Klassen bisher ausschließlich über
`admin/classroom.php` im wp-admin. Der neue Shortcode legt dieselbe
Verwaltung auf eine ganz gewöhnliche WordPress-Seite — nach demselben Muster,
nach dem `[cbd_classroom]` schon länger die Schüler-Seite trägt: Ein Admin legt
eine Seite an und schreibt den Shortcode hinein.

| | |
|---|---|
| Shortcode | `[cbd_lehrer_klassen]` (Konstante `CBD_Classroom::SHORTCODE_LEHRER_KLASSEN`) |
| Render-Methode | `CBD_Classroom::render_lehrer_klassen_shortcode()` |
| Assets | `CBD_Classroom::enqueue_lehrer_klassen_assets()` auf `wp_enqueue_scripts` |
| Neue Dateien | `assets/css/lehrer-klassen.css`, `assets/js/lehrer-klassen.js` |
| Endpunkte | unverändert `cbd_get_classes`, `cbd_save_class`, `cbd_delete_class`, `cbd_toggle_class_subscription` |

### Vier Zustände, in dieser Reihenfolge

1. **Klassen-System abgeschaltet** → Hinweis „Das Klassen-System ist derzeit
   deaktiviert." (wortgleich mit `admin/classroom.php`)
2. **nicht angemeldet** → Anmelde-Bereich
3. **angemeldet ohne `cbd_edit_blocks`** → „Keine Berechtigung."
4. **angemeldet mit `cbd_edit_blocks`** → die Verwaltungsoberfläche

**Diese Kette entscheidet nur über die Anzeige.** Die Absicherung liegt
unverändert in den AJAX-Handlern: Nonce `cbd_classroom_nonce`, Capability
`cbd_edit_blocks`, und beim Ändern zusätzlich `WHERE id = %d AND teacher_id =
%d`. Es entsteht **keine neue Sicherheitsfläche** — dieselben Endpunkte, nur
über eine andere Seite erreicht. Der Diff dieses Vorhabens ist rein additiv
(426 Zeilen, keine gelöschte); `ajax_save_class()`, `ajax_get_classes()`,
`ajax_delete_class()`, `ajax_toggle_class_subscription()`,
`render_classroom_shortcode()`, `enqueue_frontend_assets()`,
`can_access_class()` und `get_teacher_classes()` sind byteidentisch geblieben
(per Hash-Vergleich gegen `HEAD` geprüft).

**Der Shortcode wird bewusst VOR der `is_enabled()`-Weiche im Konstruktor
registriert** — anders als `[cbd_classroom]`. Er steht auf einer
veröffentlichten Seite; wäre er nur bei eingeschaltetem Klassen-System
registriert, erschiene nach dem Abschalten der rohe Text
`[cbd_lehrer_klassen]` im Seiteninhalt. Der Enqueue-Zweig prüft `is_enabled()`
selbst und lädt dann nichts.

### Anmeldung: Link auf `wp_login_url()`, kein eingebettetes `wp_login_form()`

`wp_login_url($ziel)` läuft durch den Filter **`login_url`**;
`wp_login_form()` nicht — dessen `action` steht fest auf
`site_url('wp-login.php', 'login_post')`. Auf Installationen, die die
Anmeldeseite verschieben oder umbenennen (Sicherheits-Plugins), zeigte ein
eingebettetes Formular also ins Leere. Dazu kommt, dass
Zwei-Faktor-Abfragen, Fehlermeldungen bei falschem Passwort, „Passwort
vergessen" und die Test-Cookie-Prüfung ohnehin auf der kanonischen
Anmeldeseite stattfinden. `redirect_to` bringt den Nutzer danach zurück.

Das Rückkehrziel baut `lehrer_klassen_seiten_url()`: bevorzugt
`get_permalink()`, ersatzweise `home_url($_SERVER['REQUEST_URI'])`. **Der Host
kommt dabei nie aus `$_SERVER['HTTP_HOST']`** (vom Aufrufer frei setzbar),
sondern aus `home_url()` — nur der Pfad stammt aus der Anfrage.

### `classroom-admin.js` wird unverändert mitgeladen

Die Frontend-Seite reiht **dieselbe Datei** ein wie der Adminbereich, ohne eine
Zeile daran zu ändern. Eine zweite, schlanke Fassung hätte rund 500 Zeilen
Logik verdoppelt (Seitenzuordnung mit automatischen Unterseiten, Abonnieren,
Bearbeiten, Löschen) — im Projekt gilt dafür durchgehend die Regel, dass zwei
Fassungen früher oder später auseinanderlaufen.

Die Datei macht drei Annahmen über das Markup, die das Frontend-Markup deshalb
zeichengleich mitbringt:

1. **Der Wrapper trägt `cbd-classroom-admin`** — daran erkennt der
   `$(document).ready()`-Zweig am Dateiende, dass er starten soll.
2. **Im Wrapper steht ein `<h1>`** — `showNotice()` hängt seine Meldung mit
   `$('.cbd-classroom-admin h1').after()` dahinter. Ohne `<h1>` verschwände
   jede Rückmeldung („gespeichert", „gelöscht") stillschweigend.
3. **Alle Element-IDs** des Formulars und der Tabelle sind dieselben wie in
   `admin/classroom.php`. Wer dort eine ID ändert, muss hier mitziehen.

Die verbleibenden WP-Admin-Klassennamen im Markup (`button`, `notice`,
`wp-list-table`, `form-table`, `spinner`, `description`, `regular-text`) haben
im Frontend keine Gestaltung — die liefert `assets/css/lehrer-klassen.css`
nach. Deshalb existiert diese Datei überhaupt: Sie ist nicht bloß eine
Frontend-Kopie von `classroom-admin.css`, sondern zusätzlich der Ersatz für
das, was wp-admin sonst beisteuert.

**Bekannte Grenze:** `[cbd_lehrer_klassen]` und `[cbd_classroom]` dürfen
**nicht auf derselben Seite** stehen — beide benutzen die Element-ID
`cbd-class-password` (hier das Klassenpasswort im Verwaltungsformular, dort das
Passwortfeld des Schüler-Logins). Zwei getrennte Seiten, wie vorgesehen, sind
unproblematisch.

### Die Seitenliste steht NICHT im Seiteninhalt

`admin/classroom.php` schreibt die rund 280 `<option>`-Elemente der
Seitenzuordnung direkt ins Markup. Im Frontend geht das nicht: Der
Shortcode-Rückgabewert läuft durch `the_content`, und dort hängt die
**Glossar-Autoverlinkung des Themes** (`Theme/functions.php`,
`simple_clean_glossar_auto_link_content_optimized`, Priorität 10000). Sie
zerlegt den Inhalt in Textstücke und wendet auf jedes ein aus Glossarbegriffen
gebautes Muster an — 280 Seitentitel sind 280 zusätzliche Textstücke.

`lehrer_klassen_seitendaten()` liefert die Liste deshalb als Array, das
`wp_localize_script()` als `window.cbdLehrerKlassen.seiten` in den Footer
schreibt — an `the_content` vorbei. `assets/js/lehrer-klassen.js` baut daraus
die `<option>`-Elemente, **bevor** `classroom-admin.js` startet (Reihenfolge
über die Skript-Abhängigkeit `cbd-classroom-admin` → `cbd-lehrer-klassen`
gesichert); dessen `init()` klont `.cbd-page-selector` als Vorlage und braucht
die Optionen also bereits. Der Titel wird über `textContent` gesetzt und kann
damit gar kein Markup einschleusen.

Dieselbe Methode spart außerdem die **zwei Abfragen je Seite**, die
`admin/classroom.php` an dieser Stelle braucht (`get_pages(['child_of' => …])`
und `get_post_ancestors()`); Elternschaft und Tiefe entstehen einmal aus der
bereits geladenen Liste. Bewusst hingenommener Unterschied: Liegt eine
veröffentlichte Seite unter einem **Entwurf**, fehlt deren Elternkette in der
Liste und die Seite rückt eine Stufe weniger ein — rein optisch.

### Nebenbefund am Theme: nie gescannte Seiten verlieren ihren Text

Beim Live-Test fiel eine **vorbestehende, nicht von diesem Vorhaben
verursachte** Schwäche der Glossar-Autoverlinkung auf. Der Filter arbeitet mit
einer je Seite gespeicherten Kandidatenliste (`_glossar_term_candidates`,
Marker `_glossar_scan_version`, geschrieben von
`simple_clean_update_glossar_candidates()` auf `save_post`). Fehlt der Marker,
greift ein Rückfall über **alle** Glossarbegriffe.

Auf der Testinstallation (1155 Begriffe) ist das daraus gebaute Muster rund
800 kB groß. `preg_replace_callback()` bricht damit mit
„Compilation failed: regular expression is too large" ab und liefert `null` —
**der betroffene Textteil verschwindet ersatzlos**. Gemessen: HTTP 500 nach
30 Sekunden, jede Beschriftung der Seite leer.

Der Marker fehlt genau dann, wenn eine Seite **programmatisch ohne
angemeldeten Benutzer** angelegt wurde: `simple_clean_update_glossar_candidates()`
steigt bei `!current_user_can('edit_post', $post_id)` aus. Eine im wp-admin
angelegte oder gespeicherte Seite ist davon nicht betroffen. Nach einem
einmaligen Scan lud dieselbe Seite in 0,6 s vollständig.

**Behoben im Theme** (nicht Teil dieses Vorhabens, aber am selben Fund
motiviert): Der Rückfall über ALLE Begriffe wurde durch einen sofortigen,
persistierten Nachhol-Scan ersetzt, und `preg_replace_callback()` verliert
bei einem PCRE-Fehler keinen Text mehr. Details:
`Theme/CLAUDE.md`, Abschnitt „Glossar-System".

### Gestaltung

`assets/css/lehrer-klassen.css` folgt den Hausregeln: ausschließlich
`var(--x, #fallback)`, Dunkelmodus über `[data-theme="dark"]`, kein
`@media (prefers-color-scheme: dark)`. Eigene Variablen gibt es nur für
Zustandsfarben (`--cbd-lk-ok-*`, `--cbd-lk-warn-*`, `--cbd-lk-abo-*`,
`--cbd-lk-eigen-bg`, `--cbd-lk-loeschen`) — dieselbe bewusste Ausnahme mit
derselben Begründung wie `--cbd-fragenwand-schueler` in `fragenwand.css`:
`--color-ui-surface` ist die Farbe interaktiver Flächen und trüge hier die
falsche Bedeutung.

Drei Stellen, die beim Bauen live nachgebessert werden mussten:

1. **`min-width: 0` auf `.cbd-page-selector select`** — ohne das wächst ein
   `<select>` nie unter die Breite seiner längsten Option; die Zeile ragte auf
   schmalen Anzeigen aus dem Kasten und schnitt den Entfernen-Knopf ab.
2. **`.cbd-page-tags` bekommt `max-height` + eigenen Bildlauf** — eine Klasse
   kann siebzig Seiten tragen, die Zeile wuchs sonst über mehrere
   Bildschirmhöhen.
3. **Die Klassenliste stapelt auf schmalen Anzeigen NICHT.** Der erste Anlauf
   setzte `tr`/`td` auf `display: block`; gemessen wurde dabei eine Zeilenhöhe
   von rund 600 px, weil das Theme eigene Regeln für Tabellenzellen mitbringt,
   die auf einer als Block gerenderten Zelle unerwartet greifen. Seither bleibt
   es eine echte Tabelle mit `overflow-x: auto` am umgebenden Abschnitt —
   vorhersehbar und von keiner fremden Regel abhängig.

### Einrichtung durch den Website-Betrieb

WordPress-Admin → **Seiten → Erstellen** → Titel z. B. „Klassenverwaltung" →
einen Shortcode-Block einfügen und `[cbd_lehrer_klassen]` hineinschreiben →
veröffentlichen. Fertig; die Seite darf ruhig im Menü stehen, denn ohne
`cbd_edit_blocks` sieht niemand mehr als eine Anmeldeaufforderung bzw. „Keine
Berechtigung.". Die Adminseite unter *Container Designer → Klassen* bleibt
unverändert bestehen.

## Datenbank reparieren: warum das Werkzeug fehlende Tabellen übersah (Hotfix 3.1.111)

**Anlass:** Auf einer Produktivseite meldete
`CBD_Fragenwand::ajax_fragenwand_add_note()` „Speichern fehlgeschlagen." Der
`$wpdb->insert()` scheiterte, weil `wp_cbd_notes` dort gar nicht existierte
(`Table '…cbd_notes' doesn't exist`). Weder ein Deaktivieren/Reaktivieren des
Plugins noch das vorhandene Reparatur-Werkzeug half. Lokal auf dem Testserver
vollständig nachgestellt.

### Drei Ursachen, die zusammenwirkten

1. **`handle_database_repair()` kannte nur `wp_cbd_blocks`.**
   Container Designer → *Datenbank reparieren* prüfte und reparierte
   ausschließlich diese eine Tabelle (fehlende Spalten, Standardwerte) und rief
   `CBD_Schema_Manager::create_tables()` **nie** auf. Alle übrigen Tabellen des
   Plugins — `cbd_classes`, `cbd_class_pages`, `cbd_drawings` und seit dem
   Vorhaben „Fragenwand" `cbd_notes` — entstehen aber ausschließlich dort.
2. **Die Schaltfläche „Alle Migrationen durchführen" wurde gar nicht
   gerendert.** In `admin/settings.php` entschied `$needs_migration` über die
   Spalte `is_default`, über die **drei** Klassen-Tabellen und über
   `cbd_db_version < 3.0.0`. Auf der betroffenen Installation traf nichts
   davon zu — obwohl `cbd_notes` fehlte. Der einzige Weg, der
   `create_tables()` erreicht hätte, war damit unsichtbar.
3. **`register_activation_hook()` greift in diesem Plugin nie.** Er wird in
   `ContainerBlockDesigner::init_hooks()` gesetzt, und die Hauptklasse wird
   erst auf **`plugins_loaded`** instanziiert (Dateiende von
   `container-block-designer.php`). `activate_plugin()` bindet die Plugindatei
   aber erst **nach** diesem Hook ein — der Callback ist zum Zeitpunkt von
   `do_action("activate_{$plugin}")` also nirgends registriert.
   **Live gemessen:** `has_action('activate_container-block-designer/…')` ist
   vor *und* nach `activate_plugin()` `false`, `cbd_plugin_activated` wird nie
   gesetzt, und die Tabelle entsteht nicht. Das erklärt, warum auch das
   Reaktivieren nichts brachte — und, allgemeiner, warum `activate()` samt
   `create_default_blocks()`, `create_upload_directory()` und
   `create_block_editor_role()` in Wahrheit nie läuft.

**Punkt 3 ist bewusst NICHT durch ein Verschieben des
`register_activation_hook()` behoben worden.** Würde `activate()` wieder
laufen, liefe auch `create_default_blocks()` — und das legt auf jeder
Installation ohne die Blöcke `basic-container`, `card-container` und
`hero-section` (also auf jeder mit eigenen Designs, wie der betroffenen) drei
fremde Container-Designs an. Für einen Hotfix eine zu große Nebenwirkung; ein
eigenes AP wäre nötig, das `activate()` vorher idempotent macht.

### Was der Hotfix stattdessen tut

| Stelle | Änderung |
|---|---|
| `includes/class-cbd-admin.php`, `handle_database_repair()` | ruft nach der Blocktabellen-Reparatur `CBD_Schema_Manager::create_tables()` auf und meldet je Tabelle, ob sie neu angelegt wurde. Zwei neue private Statics — `get_plugin_tables()` (alle fünf Tabellen aus den Plugin-Konstanten) und `table_exists()` (`SHOW TABLES LIKE` über `$wpdb->prepare()`) |
| `includes/class-cbd-admin.php`, `render_database_repair_page()` | zeigt den Status **aller** Plugin-Tabellen und listet fehlende unter „Probleme erkannt"; POST-Zweig zusätzlich hinter `current_user_can('manage_options')` |
| `admin/settings.php` | `cbd_notes` steht jetzt in `$classroom_tables` und in `$tables_check`. Damit wird `$needs_migration` wahr, sobald die Tabelle fehlt, und die Schaltfläche erscheint wieder |
| `container-block-designer.php`, `run_updates()` | neuer Zweig `version_compare($from_version, '3.1.111', '<')` → `create_tables()`. Das ist der **automatische** Weg: `check_version_update()` läuft beim ersten Seitenaufruf nach dem Update |

**Der Reparaturlauf lässt `cbd_db_version` nicht mehr auf `2.9.0` stehen.**
Die Rückstellung auf `2.9.0` bleibt — sie ist der Auslöser, der
`run_migrations()` alle (idempotenten) Migrationen erneut durchlaufen lässt —,
aber das direkt danach aufgerufene `create_tables()` setzt die Version wieder
auf `CBD_Schema_Manager::DB_VERSION`. Bis 3.1.110 blieb sie auf `2.9.0`
zurückgesetzt; das ist in älteren Notizen (u. a.
`docs/archiv/PLAN-Seitenimport.md`) noch so beschrieben.

**Regel für künftige Tabellen:** Eine neue Tabelle gehört an **drei** Stellen
eingetragen — `CBD_Schema_Manager::create_tables()`, `CBD_Admin::get_plugin_tables()`
und `$classroom_tables` in `admin/settings.php` — plus ein `run_updates()`-Zweig
mit der Zielversion, damit bestehende Installationen sie ohne Handgriff
bekommen. Ein reines Erhöhen von `DB_VERSION` genügt nicht: `run_migrations()`
legt keine Tabellen an.

### Anleitung für den Website-Betrieb

WordPress-Admin → **Container Designer → Datenbank reparieren** → Schaltfläche
**„🔧 Datenbank jetzt reparieren"**. Die Seite listet darüber alle
Plugin-Tabellen mit ✅/❌; nach der Reparatur muss `cbd_notes` grün sein.

## Aktionsleiste: Sichtbarkeit, Verschachtelung, Behandelt-Dialog

Die Leiste oben rechts im Container (`.cbd-action-buttons`) erscheint per
`:hover`, `:focus-within` oder `.cbd-selected` und blendet sich seit 3.1.94
von selbst wieder aus (`cbd-actions-verborgen`, gesetzt in
`assets/js/interactivity-store.js` **und** `interactivity-fallback.js` — je
Installation läuft nur eines der beiden). Anlass war das haftende `:hover` auf
Tablets. Plan: `docs/archiv/PLAN-Aktionsleiste-Autoausblenden.md`.

**Verzögerung: 2000 ms seit 3.1.117** (vorher 1000 ms). Eine Sekunde war beim
Zielen auf einen Knopf zu knapp, vor allem auf dem Handy. Der Wert steht als
`CBD_AKTIONSLEISTE_VERZOEGERUNG` **doppelt** — in `interactivity-store.js` und
in `interactivity-fallback.js`. Je Installation läuft nur eines der beiden
Skripte, ein Auseinanderlaufen der Werte fällt also nicht durch einen Test auf,
sondern nur auf der jeweils anderen Hälfte der Installationen. Wer den Wert
ändert, muss beide Stellen anfassen; die Kommentare dort sagen dasselbe.
Der Prosa-Kommentar in `cbd-frontend-clean.css` nennt die Dauer ebenfalls und
will mitgezogen werden — er steuert nichts, das Ausblenden hängt allein am
Zeitgeber im JavaScript.

**Das gerenderte Markup trägt `.cbd-container` zweimal je Block** — einmal am
interaktiven Wurzelelement (`#cbd-container-N`, darin
`.cbd-container-block > .cbd-action-buttons`) und einmal am Blockinhalt
(`.cbd-container-content > .wp-block-…cbd-container`). Wer nur den Editor-Code
liest, vermutet das nicht. Zusammen mit dem Nachfahren-Selektor der
Einblend-Regel führte das bei **verschachtelten** Containern dazu, dass zwei
Leisten gleichzeitig erschienen: `:hover` gilt für alle Vorfahren, der äußere
Container war also immer mitbetroffen. Seit 3.1.95 hängen zwei zusätzliche
Regeln in `cbd-frontend-clean.css` an der Eigentümer-Kette
`.cbd-container > .cbd-container-block > .cbd-action-buttons` und stehen in
`@media (hover: hover)` — **der Touch-Block weiter oben hält die Leiste auf
Tablets bewusst dauerhaft sichtbar und wäre sonst geschlagen worden.**

**Der Tastaturfokus hängt an `:not(:focus-within)`, nicht an der
Spezifität.** Im Code stand lange die Behauptung, eine Ausblend-Regel ohne
`:focus-within` könne die Einblend-Regel „nie schlagen". Das ist falsch herum
gerechnet: 0-4-0 gegen 0-3-0, die Ausblend-Regel gewinnt. Getragen hat den
Schutz allein das JavaScript (`focusin` entfernt die Klasse). Wer die Regel
umbaut, muss `:not(:focus-within)` mitnehmen.

### Behandelt-Dialog: Knopf und Gestaltung liefen auseinander

Der Knopf „Als behandelt markieren" (Button 6 in
`class-cbd-block-registration.php`) wird gerendert, sobald das Klassensystem
eingeschaltet ist und eine angemeldete Lehrperson mit `cbd_edit_blocks` die
Seite sieht — **unabhängig vom Tafelmodus.** Der Dialog dazu entsteht in
`showClassSelectorDialog()` (`interactivity-store.js`) und hängt sich an
`document.body`.

Seine Gestaltung stand aber ausschließlich in `assets/css/board-mode.css`, und
die lädt `CBD_Style_Loader::enqueue_feature_styles()` nur, wenn das Block-Design
auf **dieser** Seite das Feature `boardMode` trägt. Überall sonst erschien der
Dialog ohne `position: fixed`, ohne Überdeckung und ohne `z-index` — als
Textblock am Seitenende. Seit 3.1.96 stehen die `.cbd-behandelt-*`-Regeln in
`cbd-frontend-clean.css`, die immer geladen wird.

**Muster, das sich wiederholt:** Ein Bedienelement wird unbedingt gerendert,
seine CSS-Datei aber bedingt geladen. Wer einen Knopf in die Aktionsleiste
hängt, prüft, in welcher Datei seine Regeln stehen und wann die geladen wird.

## LaTeX-Formeln: Renderpfad und Wiederholrendern (seit 3.1.88)

Formeln laufen durch zwei Filter, aber registriert wird beides an **einer**
Stelle: dem Konstruktor von `CBD_LaTeX_Parser`
(`includes/class-latex-parser.php`).

| Filter | Priorität | Sieht |
|---|---|---|
| `render_block` | 5 | jeden einzelnen Block samt Blockname — läuft **vor** `do_blocks()` (Kern-Priorität 9) |
| `the_content` | 11 | den fertigen Beitragsinhalt — läuft **nach** `do_blocks()`, `wpautop()` und `wptexturize()` (Kern-Priorität 9/10) |

### Priorität 11 ist ein Sicherheitsnetz, kein zweiter gleichwertiger Weg

WordPress schickt auch Freiform-Inhalt (klassischer Editor, kein Blockmarkup —
`blockName === null`) durch `render_block`. Der Filter auf Priorität 5 sieht
also praktisch **jeden** Inhalt und erledigt die Arbeit in aller Regel
vollständig, bevor `the_content` überhaupt läuft. Der Filter auf Priorität 11
greift damit fast nie produktiv — er fängt nur den schmalen Rest ab, den
Priorität 5 aus gutem Grund ausgelassen hat (siehe nächster Abschnitt).

**Der Doppelparse-Schutz ist seitenweit, nicht je Formel.** `parse_latex()`
prüft einmal, ob der übergebene Text bereits `cbd-latex-formula` enthält
(`:306`), und gibt ihn dann unverändert zurück — für den **ganzen** Text, nicht
nur für die eine Formel, die den Treffer ausgelöst hat. Auf `render_block`
(Priorität 5) betrifft das jeweils nur den einen Block. Auf `the_content`
(Priorität 11) ist der übergebene Text der **gesamte** Beitragsinhalt: Hat
irgendein Block auf der Seite bereits eine Formel über `render_block`
gerendert, enthält der Gesamttext `cbd-latex-formula`, und der komplette
`the_content`-Durchlauf entfällt — auch für Formeln in Blöcken, die auf
Priorität 5 übersprungen wurden. Das ist Absicht, siehe nächster Abschnitt.

### LaTeX im „Individuellen HTML"-Block: bewusst nicht immer gesetzt

Seit AP-1.fix2 überspringt `parse_latex_in_blocks()` die Blocktypen in
`CBD_LaTeX_Parser::KEIN_LATEX_BLOCK` (`core/html`, `core/code`,
`core/preformatted`, `core/freeform`) vollständig — dort sind `\(` und `\[`
gewöhnliche Zeichen, die in JavaScript-Regexen wie `/\(([^)]+)\)/g`
alltäglich vorkommen. Ohne diese Ausnahme hätte der Parser seit den in
AP-1.1 ergänzten Delimitern `\(…\)`/`\[…\]` jedes Skript in einem
„Individuelles HTML"-Block beim Rendern still zerstört.

Der `the_content`-Filter (Priorität 11) holt Formeln in einem solchen Block
**normalerweise** nach — er kennt keine Blocktypen, nur den fertigen Text.
**Außer** wenn auf derselben Seite bereits eine andere Formel über
`render_block` gerendert wurde: Dann greift der oben beschriebene
seitenweite Doppelparse-Schutz, und der komplette `the_content`-Durchlauf
entfällt, die Formel im HTML-Block bleibt Rohtext. Das ist ein bewusster
Tausch: **heile Skripte wiegen schwerer** als eine in jedem Fall gerenderte
Formel innerhalb eines HTML-Blocks. Eine zweite Schutzebene fängt den Fall
ab, dass ein `<script>`, `<pre>` oder `<code>` **nicht** in einem eigenen
HTML-Block steht, sondern mitten in einem gewöhnlichen Absatz oder in einem
Container-Block: `mask_protected_regions()` nimmt diese Bereiche vor allen
Delimiter-Mustern per Platzhalter aus dem Text, `restore_placeholders()`
tauscht sie am Ende zurück — **dieselbe** Platzhalter-Mechanik, die auch für
`$$…$$` und die übrigen Display-Formeln verwendet wird (kein zweiter,
separater Mechanismus).

### `normalize_formula_text()`: Die Reihenfolge ist zwingend

Weil `the_content` erst nach `wpautop()`/`wptexturize()` läuft, hat WordPress
den Formeltext zu diesem Zeitpunkt bereits angefasst — weiche Zeilenumbrüche
wurden zu `<br />`, gerade Anführungszeichen zu typografischen Entities. Drei
Schritte in **dieser** Reihenfolge machen das rückgängig:

1. `<br />` entfernen (wpautop)
2. die wptexturize-Ersetzungstabelle zurückdrehen (`&#8217;` → `'` usw.)
3. `html_entity_decode()` (alle übrigen Entities, u. a. `&amp;` → `&`, `&eacute;` → `é`)

**Vertauscht man Schritt 2 und 3, bricht die Ableitungsschreibweise:**
`html_entity_decode()` zuerst würde aus `&#8217;` bereits ein echtes
Anführungszeichen machen (`f’(x)`, U+2019) — die anschließende Tabelle sucht
aber nach der Entity-Schreibweise `&#8217;` und findet sie nicht mehr. KaTeX
bekäme also `f’(x)` mit dem typografischen Zeichen statt der Ableitung
`f'(x)`. Schritt 1 muss ebenfalls vor Schritt 3 laufen: Ein maskiertes
`&lt;br /&gt;` (jemand will das Tag als Text zeigen) würde durch ein vorab
ausgeführtes `html_entity_decode()` zu einem echten `<br />`, das dann fälschlich
von Schritt 1 entfernt würde.

### Formeln im Blocktitel: die Falle war das $-Zählen

Der Blocktitel steht im Attribut `blockTitle` und wird in
`class-cbd-block-registration.php` als `esc_html($block_title)` in ein
`<h3 class="cbd-block-title">` geschrieben. **Dort gehört kein LaTeX-Aufruf
hinein** — `CBD_LaTeX_Parser` hängt auf `render_block` (Priorität 5) und sieht
die fertige Ausgabe der Methode, das `<h3>` eingeschlossen. Titelformeln
rendert er also von selbst.

**Warum sie es zeitweise trotzdem nicht taten:** Bis 2026-08-21 stand in
`parse_latex_in_blocks()` eine Prüfung auf eine **ungerade Zahl von `$`** im
Block. Traf sie zu, gab die Methode den Block unverändert zurück, setzte eine
rote Warnbox darüber und hinterlegte jedes `$` rot. Eine Formel im Titel plus
ein einzelnes `$` im Text — „Das kostet 65$" — ergibt eine ungerade Bilanz.
Ergebnis: **weder Titel noch Inhalt gerendert**, dazu eine Fehlermeldung für
einen Text, an dem nichts falsch war. Das war die Ursache; sie ist mit der
Prüfung entfallen.

**Zwei Sackgassen, damit sie niemand erneut betritt:**

1. **Den Titel hier selbst vorrendern** (kurzlebig in 3.1.97/98, am selben Tag
   wieder entfernt). Die vorgerenderten `<span class="cbd-latex-formula">`
   ließen den damaligen Doppelparse-Schutz anschlagen; der Parser gab den
   ganzen Block unverändert heraus, und der **Inhalt** desselben Blocks blieb
   unformatiert. Gemessen: **8 Formeln ohne, 4 mit** dem Vorrendern.
   Der Doppelparse-Schutz ist inzwischen umgebaut (siehe nächster Absatz),
   aber überflüssig bleibt das Vorrendern: Der Parser sieht den Titel ohnehin.

### Doppelparse-Schutz: maskieren statt abbrechen (seit 2026-08-21)

`parse_latex()` begann früher mit einem Rundum-Abbruch: Fand sich irgendwo
`cbd-latex-formula`, kam der ganze Inhalt unverändert zurück. **Das ging bei
verschachtelten Blöcken schief.** `render_block` feuert für den **inneren**
Block zuerst. Enthält dessen Inhalt eine Formel, sieht der äußere Container
beim eigenen Durchlauf schon fertige Spans — und gibt auf, bevor er seinen
**eigenen Blocktitel** ansieht. Formeln im Titel blieben dann Text, aber
**nur** bei Containern, deren Inhalt ebenfalls eine Formel enthielt; ein
Container mit formelfreiem Inhalt war unauffällig. Genau das machte den Fehler
so schwer zu greifen.

Jetzt maskiert `mask_protected_regions()` fertige Formeln wie
`<script>`/`<pre>`/`<code>`: Sie laufen unverändert durch, alles daneben wird
trotzdem geparst. Das Muster ist zeichengenau auf die Ausgabe von
`build_inline_formula()` und `build_display_formula()` zugeschnitten — beide
erzeugen dieselbe zweistufige Form mit **leerem** inneren `<span>` (KaTeX füllt
es erst im Browser), weshalb es keine Verschachtelungsmehrdeutigkeit gibt.
**Wer dieses Markup ändert, muss das Muster mitziehen.**
2. **Auf eine gerade Zahl von `$` prüfen.** Ein Dollarzeichen im Fließtext ist
   normal, und die Anzahl sagt nichts über einen Fehler. Siehe die ausführliche
   Notiz an der Stelle, an der die Prüfung stand.

### Die Leerzeichenregel für `$…$` (seit 2026-08-21)

Was eine Formel ist, entscheidet allein das Inline-Muster in `parse_latex()`:

```
/\$(?!\s)([^\$]{1,500}?)(?<!\s)\$/s
```

Die beiden Umschauen sind der ganze Trick: **direkt hinter dem öffnenden und
direkt vor dem schließenden `$` darf kein Leerraum stehen.**

| Eingabe | Ergebnis |
|---|---|
| `$E=mc^2$` | Formel |
| `$Testformel $` | keine Formel — Leerzeichen vor dem Schluss-`$` |
| `$ Testformel$` | keine Formel |
| `Das kostet 65$` | keine Formel |
| `Zwischen 5$ und 10$ liegen` | keine Formel — das erste `$` hat Luft dahinter |

Vorher griff das Muster zwischen zwei **beliebigen** `$` und zog
„65$ und dann 30$" zu einer Formel „ und dann 30" zusammen. Genau dagegen war
die $-Zählung als Notbremse gedacht — sie richtete mehr Schaden an, als sie
verhinderte. Die Leerzeichenregel löst das Problem an der Wurzel, ist dieselbe,
die TeX anwendet, und für Schreibende leicht zu merken: **Formel ohne Luft an
den Rändern.**

`$$…$$` bleibt bewusst unberührt — dort sind Leerzeichen innen üblich, und
`$$` kommt im Fließtext nicht vor.

**Ob eine erkannte Formel dann richtig aussieht, entscheidet die
Sichtprüfung.** Der Parser urteilt darüber nicht; jede Heuristik in dieser
Richtung hat bisher Fließtext getroffen. Prüfungen dazu:
`tools/test-latex-parser.php`, Abschnitt „Leerzeichenregel".

### kses zerstört Blocktitel nicht — die Falle liegt woanders

Es hielt sich in diesem Projekt zeitweise die Annahme, `wp_kses_post()`
zerstöre LaTeX in Blocktiteln, sobald eine Rolle ohne `unfiltered_html`
speichert. **Das ist widerlegt** (Messung am 2026-08-21 mit dem Konto
`blockredakteur`, Belege in `docs/archiv/PLAN-Blocktrenner-vor-kses-schuetzen.md`,
Abschnitt 10). Zwei Kernmechanismen schützen den Trenner:

| Mechanismus | Was er tut |
|---|---|
| `serialize_block_attributes()` | ersetzt beim Serialisieren `\` durch `\u005c`, dazu `--`, `<`, `>`, `&` und `\"`. Im Trenner steht damit kein Zeichen, an dem kses sich stören könnte. Der Editor tut im Browser dasselbe |
| `pre_kses` → `wp_pre_kses_block_attributes()` → `filter_block_content()` | filtert Blockattribute blockweise und serialisiert danach neu, statt den Trenner als HTML-Kommentar zu behandeln |

Sichtbare Nebenwirkung des zweiten Mechanismus: Ein `&` im Titel steht danach
als `&amp;` im Attribut. **Das ist kein Schaden** — `esc_html()` kodiert nicht
doppelt (`_wp_specialchars(…, $double_encode = false)`), der Leser sieht ein
`&`, und wiederholtes Speichern verschlimmert nichts (über drei Durchläufe
gemessen).

**Woran die alte Fehlmessung lag:** Sie baute den Block-Trenner im Prüfskript
selbst zusammen und schrieb den Backslash roh ins JSON — solches Markup
entsteht nie im Editor. Das Schadensmuster verriet es: `\frac` → `rac` und
`\beta` → `eta` ist das Verschwinden von `\f` und `\b`, also von
**Escape-Folgen einer Zeichenkette im Prüfskript**. kses entfernt keine
Zeichenpaare dieser Art. **Wer Blockmarkup misst, erzeugt es über
`serialize_blocks()`** — sonst misst er sein eigenes Skript.

### `window.cbdRenderLatex(root)` — die Zusage an andere Skripte

`assets/js/latex-renderer.js` stellt eine öffentliche Funktion bereit, gegen
die auch andere Plugins programmieren dürfen:

| Eigenschaft | Festlegung |
|---|---|
| Aufruf | `window.cbdRenderLatex(root)` |
| Parameter `root` | `Element` oder `Document`. Optional, Vorgabe `document`. |
| Wirkung | Rendert alle `.cbd-latex-formula` innerhalb von `root`, die **kein** Attribut `data-cbd-latex-rendered="1"` tragen (bereits fehlgeschlagene tragen `data-cbd-latex-failed="1"` und werden nicht erneut versucht). Nach erfolgreichem Rendern wird `data-cbd-latex-rendered="1"` gesetzt. |
| Rückgabe | `Promise<number>` — Anzahl **neu** gerenderter Formeln. Löst erst auf, **nachdem** `document.fonts.ready` erfüllt ist, damit der Aufrufer danach zuverlässig Höhen messen kann. |
| KaTeX fehlt | Liefert `Promise.resolve(0)`, wirft **nicht**. |
| Verfügbarkeit | Existiert, sobald `latex-renderer.js` geladen ist (an KaTeX gekoppelt eingebunden). Aufrufer aus anderen Plugins müssen `typeof window.cbdRenderLatex === 'function'` prüfen — das CDB-Plugin kann abgeschaltet sein. |

Intern ruft `renderAllFormulas()` (Fallback bei `DOMContentLoaded`), ein
sofort beim Laden der Datei gestarteter `MutationObserver` (reagiert nur auf
**hinzugefügte** Knoten) und ein entprellter `resize`-Listener (150 ms)
dieselbe Funktion auf. Grund für den `resize`-Listener: Das Accordion in
„Eigene WP Blocks" feuert beim Aufklappen ein `resize`-Ereignis als
generisches „bitte neu vermessen"-Signal — damit greift der Fall auch dann,
wenn ein Aufrufer die Funktion nicht direkt nutzt.

### Warum Display-Formeln ein `<span>` sind, kein `<div>`

`render_display_formula()` gibt `<span class="cbd-latex-formula
cbd-latex-display">` aus, nie ein `<div>`. Grund: Ein `<div>` innerhalb eines
`<p>` zwingt den HTML-Parser des Browsers, den Absatz aufzuspalten — dabei
entstehen nackte Textknoten neben dem Absatz. Blöcke, die ihren Inhalt anhand
von `children` umsortieren (nicht `childNodes`), verlieren diese Textknoten
komplett; sie bleiben sichtbar außerhalb jeder Struktur stehen. Genau das
passierte im Accordion-Block, bevor AP-1.2 `buildRows()` auf `childNodes`
umgestellt hat. Die Blockdarstellung (zentriert, eigene Zeile) liefert
`display: block` in `latex-formulas.css` (`.cbd-latex-formula.cbd-latex-display`)
— das greift für ein `<span>` genauso wie für ein `<div>`, ohne dessen
Nebenwirkung auf den Absatz.

### Dritte Stelle, an der die beiden Plugins zusammenwirken

Neben dem Accordion-Import (Abschnitt „Content-Importer") und der
Klassen-Freigabe (Abschnitt „Klassen-Durchlass für gesperrte Seiten") ist
`window.cbdRenderLatex` die **dritte** Stelle, an der CDB-Designer und
„Eigene WP Blocks" über eine Schnittstelle zusammenwirken. Anders als bei der
Klassen-Freigabe ist diese Naht **einseitig optional**: `blocks/accordion/view.js`
prüft vor jedem Aufruf `typeof window.cbdRenderLatex === 'function'` und
verhält sich ohne die Funktion wie zuvor — das CDB-Plugin kann fehlen oder
abgeschaltet sein, ohne dass das Accordion bricht. Näheres zur
Accordion-Seite dieser Naht steht in `Plugins/Eigene WP Blocks/CLAUDE.md`.

### Offener Punkt: `stableId`-Extraktion existiert dreifach

Die Extraktion der `stableId` aus einem Eintrag von `parse_blocks()` bzw. aus
gespeichertem Markup steht an **drei** Stellen in **drei** unterschiedlichen
Fassungen:

| Datei | Methode | Technik |
|---|---|---|
| `includes/class-cbd-block-registration.php` | `render_block()` (Rückfall-Zweig, `:902`) | regulärer Ausdruck `/data-stable-id="([^"]+)"/` |
| `includes/class-cbd-classroom-gate.php` | `block_erlaubt()` (`:281`) | derselbe reguläre Ausdruck, ein zweites Mal geschrieben |
| `includes/class-cbd-blocks-rest-api.php` | `extract_stable_id()` (`:210-212`) | `WP_HTML_Tag_Processor` |

**Es gibt dafür keinen Duplikatswächter.** Der Prüfharnisch
`tools/test-classroom-gate.php` weist zwar nach, dass die Suffix-Regel `:pN`
(für mehrseitige Tafelbilder, `<stableId>:pN`) nur **einmal** im Code steht —
aber diese Zusicherung liest ausschließlich `class-cbd-classroom.php` und
prüft nur die Suffix-Regel, nicht die `data-stable-id`-Extraktion selbst und
nicht die beiden anderen Dateien. Driften die drei Fassungen auseinander
(z. B. weil eine künftige Änderung nur an einer Stelle nachgezogen wird),
bemerkt das kein Test. Vorschlag für ein künftiges AP: die Extraktion einmal
zentral ablegen (etwa als statische Methode auf `CBD_Classroom_Gate` oder in
einer eigenen Hilfsklasse) und die beiden anderen Stellen darauf umstellen.

### Prüfharnisch

`php tools/test-latex-parser.php` — 113 Prüfungen ohne WordPress (Stand nach
AP-1.fix2; ursprünglich 78, TDD-Runde für die Code-Block-Ausnahme und die
Entity-Auflösung kam mit 35 neuen Fällen dazu). Geprüft werden die
Filterprioritäten, alle fünf Delimiter, `<span>` statt `<div>`, der
Doppelparse-Schutz, das Lade-Gate `should_load_katex()`, die Folgen der
`the_content`-Priorität 11 (Spuren von `wpautop`/`wptexturize` in der Formel)
sowie — seit AP-1.fix2 — die Code-Block-Ausnahme und die
Entity-Auflösung.

## Icon-Position: Kopfzeile oder Container-Ecke (seit 3.1.89)

Die Position des Block-Icons ist wieder einstellbar: die bisherige Kopfzeile
neben dem Titel, oder eine der vier Container-Ecken mit Feinversatz in
Pixeln. Datenschicht (Grenzen, Bereinigung, CSS-Erzeugung) in
`includes/functions.php`; Rendering im Frontend in
`class-cbd-block-registration.php`/`cbd-frontend-clean.css`; Einstellung
samt Live-Vorschau in beiden Admin-Formularen (`admin/new-block.php`,
`admin/edit-block.php`).

### Die fünf Positionswerte und das Speicherformat

| Wert | Bedeutung |
|---|---|
| `header` | **Standard.** Icon bleibt Teil der Kopfzeile neben dem Titel — heutiges Aussehen |
| `container-top-left` | Container, oben links |
| `container-top-right` | Container, oben rechts |
| `container-bottom-left` | Container, unten links |
| `container-bottom-right` | Container, unten rechts |

Gespeichert wird **flach** im `features`-JSON, drei zusätzliche Schlüssel
unter `icon`:

| Schlüssel | Typ | Vorgabe |
|---|---|---|
| `icon.position` | string, einer der fünf Werte oben | `header` |
| `icon.offsetX` | int, geklemmt auf −200…200 | `0` |
| `icon.offsetY` | int, geklemmt auf −200…200 | `0` |

Flach, nicht als `icon.position.x` verschachtelt — aus demselben Grund wie
sonst im `features`-JSON: `CBD_Design_Transfer` serialisiert Designs nach
Markdown über flache Punkt-Pfade und begrenzt in `sanitize_json_field()` die
Verschachtelungstiefe (Abschnitt „Designs exportieren / importieren"); eine
zusätzliche Ebene könnte am Export scheitern.

### Die sechs Funktionen

Alle in `includes/functions.php`, nach dem Muster des Icon-Größen-Reglers
(Abschnitt „Icon-Größen: wo sie stehen") in `if (!function_exists(…))`
gewickelt:

```php
cbd_icon_position_defaults(): array
// ['positions' => [5 Werte], 'default' => 'header',
//  'offset_min' => -200, 'offset_max' => 200, 'offset_default' => 0]

cbd_sanitize_icon_position($raw): string
// wp_unslash(), trim, Kleinschreibung; alles außerhalb der Whitelist -> 'header'

cbd_sanitize_icon_offset($raw): int
// wp_unslash(); deutsches Komma -> Punkt; nicht numerisch -> 0; runden;
// auf [-200, 200] klemmen

cbd_get_icon_position_class(string $position): string
// 'header' -> ''; sonst 'cbd-icon-positioned cbd-icon-at-<ecke>'

cbd_get_icon_position_style(int $offset_x, int $offset_y): string
// beide 0 -> ''; sonst '--cbd-icon-dx:<x>px;--cbd-icon-dy:<y>px;' (nie Komma)

cbd_icon_position_preview(string $position, int $offset_x, int $offset_y): array
// lesbare Beschriftung => Text, für die Admin-Vorschau
```

`cbd_sanitize_icon_position()` und `cbd_sanitize_icon_offset()` werden
**zweimal** aufgerufen: einmal beim Speichern in
`cbd_parse_features_from_post()`, ein zweites Mal beim Rendern in
`class-cbd-block-registration.php`. Werte aus einem JSON-Feld der Datenbank
gelten grundsätzlich nicht als vertrauenswürdig — auch nicht die eigenen.

### Warum der Standardwert `header` heißt und die vier Altwerte darauf zurückfallen

Es gab bislang **keine** funktionierende Icon-Positionierung. Das
Eingabefeld war vor Längerem aus beiden Admin-Formularen entfernt worden; an
seiner Stelle stand nur ein Hinweistext („Das Icon wird automatisch in der
linken oberen Ecke … angezeigt."). `cbd_parse_features_from_post()` schrieb
den Wert trotzdem bei **jedem** Speichern ungeprüft auf `'top-left'` zurück —
die einzige lesende Stelle zielte zudem auf einen CSS-Selektor, der im
Markup nie vorkam. In **jedem** bestehenden Design steht deshalb heute
`"position":"top-left"` — ein Wert, den nie jemand bewusst gewählt hat, weil
das Feld dafür gar nicht zur Verfügung stand.

Würde `top-left` künftig „linke obere Container-Ecke" bedeuten, verlöre
jeder vorhandene Block sein Icon aus der Kopfzeile, ohne dass jemand das
Design angefasst hätte. Deshalb heißt der neue Standardwert `header`
(= heutiges Aussehen), die vier neuen Eck-Werte tragen zur Unterscheidung
das Präfix `container-`, und `cbd_sanitize_icon_position()` lässt **alles**
außerhalb der Fünferliste — insbesondere die Altwerte `top-left`,
`top-right`, `bottom-left`, `bottom-right`, dazu leere und bösartige
Eingaben — auf `header` zurückfallen.

Bei `position = header`, `offsetX = 0`, `offsetY = 0` — dem Zustand
**jedes** Bestandsdesigns — liefern `cbd_get_icon_position_class()` und
`cbd_get_icon_position_style()` beide einen leeren String. Es entsteht damit
weder eine zusätzliche CSS-Klasse noch ein `style`-Attribut am
Icon-`<span>`: Das gerenderte Markup bleibt in diesem Fall **zeichengleich**
mit dem Stand vor dieser Erweiterung.

### Warum kein serverseitiges `transform` gesetzt wird

`.cbd-header-icon` trägt in `cbd-frontend-clean.css` bereits ein
`transform: translateY(…)` zur Grundlinien-Ausrichtung am Titel — mit **je
eigenem Wert pro Breakpoint**: −6px Desktop, −4px ≤768px, −3px ≤480px. Ein
serverseitig gesetztes `transform`-Attribut hätte alle drei Regeln
überschrieben und das Icon auf Tablet und Handy verrutschen lassen.

Transportiert wird der Feinversatz deshalb über zwei CSS-Variablen —
`--cbd-icon-dx` und `--cbd-icon-dy`, als Inline-Style am Icon-`<span>` von
`cbd_get_icon_position_style()` erzeugt —, und jede der drei
Breakpoint-Regeln rechnet sie in ihren eigenen Basiswert ein, z. B. Desktop:

```css
transform: translate(var(--cbd-icon-dx, 0px), calc(-6px + var(--cbd-icon-dy, 0px)));
```

Ändert sich einer der drei Basiswerte künftig, müssen **alle drei Stellen**
(Desktop, ≤768px, ≤480px) mitgezogen werden. Im Eckmodus (`container-*`)
entfällt die Grundlinien-Ausrichtung zum Titel, die man erhalten müsste —
dort besteht das `transform` nur aus dem Versatz:
`translate(var(--cbd-icon-dx, 0px), var(--cbd-icon-dy, 0px))`. Bezugsrahmen
für die absolute Positionierung ist `.cbd-container-block` (der nächste
positionierte Vorfahr im Markup), nicht der äußere, unsichtbare
`.cbd-container`-Wrapper — die neuen CSS-Regeln stehen zwar unter dem
Selektor-Präfix `.cbd-container …`, das bestimmt aber nur die Spezifität,
nicht den Positionierungskontext.

### Bekannte, unbehobene Kollision mit der Aktionsleiste

`.cbd-action-buttons` (Klappen/Kopieren/Screenshot/PDF/Tafel/Behandelt) sitzt
mit `position: absolute !important; top: 10px !important; right: 10px
!important; z-index: 9999 !important` im selben Positionierungsrahmen wie
ein Icon in `container-top-right` — dessen Grundabstand ebenfalls
`top: 10px; right: 10px` beträgt, allerdings mit `z-index: 3`. Ein Icon in
dieser Ecke ohne Feinversatz wird beim Überfahren des Containers von der
dann eingeblendeten Knopfleiste verdeckt. **Bewusst nicht behoben** in
diesem Vorhaben — Abhilfe ist ein Feinversatz über `offsetX`/`offsetY`, der
das Icon aus dem Bereich der Knopfleiste herausschiebt.

### Fundstellen-Karte „Icon-Größen: wo sie stehen" ergänzt

Die Tabelle „Lebende Dateien (Frontend)" im gleichnamigen Abschnitt führt
jetzt zusätzlich die beiden Positionierungs-Selektoren
`.cbd-header-icon.cbd-icon-positioned` und `.cbd-icon-at-<ecke>` — beide in
`cbd-frontend-clean.css`, mit 10px Grundabstand je Ecke. Nicht zu
verwechseln mit den älteren `.cbd-icon`/`.cbd-icon-inside` in derselben
Datei: Deren Erzeuger `render_features()` ist seit Langem auskommentiert,
sie matchen nichts.

### Prüfharnisch

`php tools/test-icon-position.php` — 57 Prüfungen ohne WordPress, per TDD
entstanden (roter Commit vor dem grünen). Geprüft werden alle fünf
Positionswerte, der Rückfall der vier Altwerte auf `header`,
Groß-/Kleinschreibung und umgebender Whitespace, bösartige Eingaben, die
Pixel-Klemmung auf −200…200 inklusive deutschem Dezimalkomma (`12,5` → `13`),
ein Rundlauf mit vorab addierten Slashes wie aus `$_POST`, das Fehlen jedes
Kommas in `cbd_get_icon_position_style()`, sowie die Integration in
`cbd_parse_features_from_post()` (fehlende Felder → `header`/`0`/`0`,
Altwert `top-left` aus `$_POST` → `header`).

## Block-Referenz als Modul (seit 3.1.89)

Der Block „Block-Referenz" (`cbd/block-reference`) öffnet seinen Zielblock
standardmäßig in einem Overlay auf derselben Seite, statt zur Zielseite zu
springen. Editorfähigkeit und der Sprung selbst existierten bereits vorher;
dieser Abschnitt beschreibt den neu hinzugekommenen Modal-Modus.

### Das Attribut `displayMode`

`block.json` kennt seit diesem Stand ein neuntes Attribut:

| Attribut | Typ | Vorgabe | Werte |
|---|---|---|---|
| `displayMode` | string | `modal` | `modal`, `link` |

`link` entspricht dem ursprünglichen Verhalten (Sprung zum Zielblock bzw.
Navigation zur Zielseite). `modal` öffnet das Overlay. In **beiden** Modi
gibt `render.php` ein `<a href="…">` mit der vollständigen Ziel-URL aus,
**nie** ein `<button>`: Ohne JavaScript bleibt der Verweis ein gewöhnlicher
Link, das Modal entsteht erst durch `preventDefault()` in `view.js`
(fortschreitende Verbesserung).

### Rückwärtskompatibilitätsfolge

Bestehende, vor dieser Erweiterung gespeicherte Block-Referenz-Blöcke
enthalten `displayMode` nicht in ihrem gespeicherten Markup — das Attribut
gab es noch nicht. WordPress füllt fehlende Attribute beim Rendern aus dem
Vorgabewert der Blockdefinition auf
(`WP_Block_Type::prepare_attributes_for_render()`); für jeden dieser
Altbestände liest der Renderer deshalb `displayMode === 'modal'`.
**Bestehende Verweise öffnen künftig ein Overlay, statt zum Ziel zu
springen** — eine Verhaltensänderung ganz ohne Datenmigration. Das
gespeicherte Markup bleibt gültig, `href` unverändert; ohne JavaScript (oder
wenn das Skript nicht lädt) verhält sich der Verweis weiterhin wie ein
gewöhnlicher Link zur Zielstelle. Wer den Sprung ausdrücklich beibehalten
will, stellt im Editor „Verhalten beim Klick" auf „Zum Block springen".

### Die zwei Wege zum Inhalt

1. **DOM-Klon**, wenn der Zielblock auf **derselben** Seite liegt
   (`data-same-page="true"` am Verweis). Kein Netzverkehr, keine
   Autorisierung nötig — der Block liegt schon im DOM.
2. **Nachladen** über den Endpunkt unten, sonst.

**Verschärfung gegenüber der ursprünglichen Planung:** Der DOM-Pfad wird
ausschließlich über `data-same-page` entschieden, nicht durch eine bloße
Suche nach `[data-stable-id="…"]` auf der Seite. Grund: `CBD_Block_Organizer`
vergibt beim Kopieren eines Blocks (`copy_block()`) die `stableId` **nicht**
neu — dieselbe Kennung kann also auf zwei Seiten liegen. Ein ungeprüfter
DOM-Treffer könnte still der falsche Block sein (der auf der eigenen Seite
liegende Zwilling statt des tatsächlichen Ziels). Mit `data-same-page` als
Bedingung entscheidet stattdessen `render.php` serverseitig anhand der
`post_id`, ob Referenz und Ziel dieselbe Seite teilen — dort ist die Antwort
eindeutig.

Im DOM-Klon werden **alle** `id`-Attribute umbenannt (Präfix je Öffnung
eindeutig), nicht gelöscht — samt aller Verweise darauf (`aria-controls`,
`aria-labelledby`, `aria-describedby`, `aria-owns`, `aria-flowto`,
`aria-details`, `aria-errormessage`, `for`, `headers`, `list`, `form`,
`href="#…"`). Löschen hätte interne Bezüge im Modal (z. B. eines
verschachtelten Accordions) zerstört; ohne Umbenennung existierte jede ID
zweimal auf der Seite, und Sprungmarken oder `aria-controls` im **Original**
träfen je nach Fundreihenfolge plötzlich den Klon.

### Der Endpunkt `cbd/v1/block-html`

```
GET /wp-json/cbd/v1/block-html?post_id=<int>&stable_id=<string>[&classroom=<int>&token=<string>]
```

| Parameter | Pflicht | Zweck |
|---|---|---|
| `post_id` | ja | Seite, auf der der Block liegt. **Die Rechteprüfung hängt an diesem Wert**, nicht an `stable_id` — dieselbe Kennung kann nach `copy_block()` auf zwei Seiten liegen |
| `stable_id` | ja | Bezeichner des gesuchten Container-Blocks |
| `classroom` | nein | Klassen-ID einer laufenden Klassensitzung |
| `token` | nein | Token der Klassensitzung |

**Erfolg, HTTP 200:**
```json
{"html": "<div class=\"cbd-container\">…</div>", "title": "Titel des Blocks"}
```
`title` kommt aus den Blockattributen (`blockTitle`, sonst `title`), **nie**
aus dem Seitentitel oder dem Permalink.

**Jeder Fehlschlag, HTTP 404, immer zeichengleich:**
```json
{"code":"cbd_block_not_available","message":"Der Block ist nicht verfügbar."}
```
Dieselbe Antwort für: Seite existiert nicht, ist kein `publish`, ist
passwortgeschützt, ist gesperrt, Klassensitzung fehlt oder ist ungültig,
Block ist für die Klasse nicht freigegeben, Block existiert nicht,
`stable_id` gehört zu keinem Container-Block. **Absichtlich so knapp:**
Unterschiedliche Antworten ließen sich durch Durchprobieren von IDs zum
Kartieren der gesperrten Lösungsseiten nutzen — genau diesen Fehler hat das
Theme in `simple_clean_lehrerseite_kanonisch()` bereits einmal behoben.

Implementiert in `includes/class-cbd-block-content-api.php`
(`CBD_Block_Content_API`), **einer eigenen Klasse** neben
`class-cbd-blocks-rest-api.php`: Dort gilt „nur Redakteure"
(`current_user_can('edit_posts')`), hier „jeder, aber nur was er sehen darf"
— Schülerinnen und Schüler melden sich nie an, sie kommen über das
Klassenpasswort. Zwei derart gegensätzliche Sicherheitsmodelle in einer
Datei laden dazu ein, dass irgendwann eine Route den falschen
`permission_callback` bekommt. Der `permission_callback` dieser Route ist
deshalb `'__return_true'` — **die gesamte Autorisierung steckt im
Callback.**

#### Die Autorisierungskette, in dieser Reihenfolge

Jeder Fehlschlag endet sofort in der einheitlichen 404-Ablehnung von oben:

1. `nocache_headers()` — **immer und als Erstes**, ohne Bedingung. Dieselbe
   URL liefert für Lehrperson, Klassensitzung und anonymen Besucher
   unterschiedliche Inhalte; ein Cache dürfte sie nie verwechseln.
2. Die geteilten Helfer müssen existieren
   (`CBD_Classroom_Gate::block_erlaubt()`,
   `CBD_Classroom::basis_container_id()`) — sonst sofortige Ablehnung statt
   eines Fatal Errors.
3. `post_id` und `stable_id` müssen skalare, positive bzw. nicht-leere Werte
   sein.
4. Der Beitrag muss existieren, vom Typ `page` oder `post` sein und den
   Status `publish` tragen.
5. `post_password_required()` darf nicht zutreffen.
6. **Sichtbarkeit:** `simple_clean_seite_sichtbar($post_id)` —
   Theme-Funktion, hinter `function_exists()`. Sie ist die
   **Gesamtentscheidung** (deckt Lehrperson, Sperre samt Vererbung auf den
   Unterbaum und den Freigabe-Filter ab); ausdrücklich **nicht**
   `simple_clean_seite_nur_lehrpersonen()`, die kennt den Klassen-Durchlass
   nicht.
7. Ist die Seite zusätzlich gesperrt (`simple_clean_seite_nur_lehrpersonen()`
   ohne Lehrperson), muss eine gültige Klassensitzung vorliegen
   (`CBD_Classroom_Gate::sitzung()`, liest `classroom`/`token` aus denselben
   Query-Parametern) **und** der angefragte Block muss für diese Klasse
   freigegeben sein (`CBD_Classroom::behandelte_container()`). Standard ist
   Ablehnung: Was nicht in der Freigabeliste steht, gibt es für die Klasse
   nicht.
8. Der Block wird gesucht (rekursiv über `innerBlocks`) und muss zum
   Namensraum `container-block-designer/` gehören — die Suche übernimmt
   `CBD_Classroom_Gate::block_erlaubt()` (siehe unten), die
   Namensraumprüfung erfolgt **zusätzlich** noch einmal im Endpunkt selbst.
9. Gerendert wird mit `render_block($block)` bei temporär gesetztem
   `$GLOBALS['post']` (der vorherige Wert wird in jedem Fall
   wiederhergestellt) — **nicht** `do_blocks()` auf den ganzen Beitrag
   (rendert zu viel) und **nicht** `serialize_blocks()` mit eigener Ausgabe
   (der dokumentierte Whitespace-Unterschied zwischen JavaScript- und
   PHP-Serializer, Abschnitt „Block-Serializer"). Ein `Throwable` beim
   Rendern führt ebenfalls zur Ablehnung.

**Keine vierte Fassung der `stableId`-Extraktion:** Die Blocksuche ruft
`CBD_Classroom_Gate::block_erlaubt()` auf (Attribut `stableId`, sonst
Rückfall auf `data-stable-id` im gespeicherten Markup) statt eine eigene
Regel zu schreiben. Eine eigene Fassung wäre nach
`class-cbd-block-registration.php`, `class-cbd-classroom-gate.php` und
`class-cbd-blocks-rest-api.php` bereits die vierte Kopie (siehe Abschnitt
„Offener Punkt: `stableId`-Extraktion existiert dreifach" weiter oben — die
Zahl der Fassungen bleibt durch diesen Endpunkt unverändert bei drei).

### Die REST-Basis kommt aus `rest_url()`, nie aus dem JavaScript

`class-cbd-block-reference.php::localize_view_script()` übergibt dem
Frontend-Script die vollständige URL über
`esc_url_raw(rest_url('cbd/v1/block-html'))`, zusammen mit einem Nonce für
angemeldete Nutzer. `view.js` setzt daraus **nie selbst** einen Pfad
zusammen: Auf Installationen ohne hübsche Permalinks liefert `/wp-json/…`
einen Apache-404, dort funktioniert nur `?rest_route=/cbd/v1/block-html`.
Welche Form gilt, weiß ausschließlich `rest_url()` auf dem Server. **Der
Nonce ist keine Autorisierung** — er sorgt nur dafür, dass ein angemeldeter
Nutzer bei einem REST-Aufruf als angemeldet erkannt wird (ohne ihn gilt eine
Cookie-Anfrage als anonym). Die gesamte Rechteprüfung leistet ausschließlich
`CBD_Block_Content_API`.

### Das Modal ist eine Leseansicht

Die WordPress-Interactivity-API hydriert nur Markup, das beim Laden der
Seite bereits dastand — nachträglich eingefügtes, ob geklont oder
nachgeladen, bekommt keine Hydrierung. `view.js` entfernt deshalb aus dem
Modalinhalt die Aktionsleiste `.cbd-action-buttons` (Klappen, Kopieren,
Screenshot, PDF, Tafelmodus, Behandelt) vollständig, statt sie nur
unsichtbar zu machen: Jeder dieser Knöpfe hängt an
`data-wp-on--click`-Direktiven, die im Modal wirkungslos blieben — ein
sichtbarer, aber toter Knopf ist schlechter als keiner, und ein Screenreader
kündigte ihn trotzdem als bedienbar an. Eingeklappte Container werden
zusätzlich aufgeklappt, weil der entfernte Umschalter sie nicht mehr öffnen
könnte. Verweise **innerhalb** des Modals werden auf `displayMode = 'link'`
zurückgestuft — ein Modal im Modal ist damit ausgeschlossen.

Nach dem Einsetzen des Inhalts prüft `view.js`
`typeof window.cbdRenderLatex === 'function'` (Abschnitt „LaTeX-Formeln:
Renderpfad und Wiederholrendern") und rendert Formeln im Modalinhalt nach.
Geklonte Formeln tragen bereits `data-cbd-latex-rendered="1"` und werden
übersprungen; nachgeladene brauchen den Aufruf.

### Vierte Naht zwischen den Komponenten

Nach dem Menü-Slug `page-manager` (Abschnitt „Seiten aus Markdown erzeugen"
im Wurzel-`CLAUDE.md`), dem Filter `simple_clean_lehrerseite_freigeben`
(Abschnitt „Klassen-Durchlass für gesperrte Seiten") und dem LaTeX-Renderer
`window.cbdRenderLatex` (Abschnitt „LaTeX-Formeln: Renderpfad und
Wiederholrendern") ist dieser Endpunkt die **vierte** Stelle, an der Theme
und Plugins über eine Schnittstelle zusammenwirken — und die zweite (neben
der Klassen-Freigabe), an der das Plugin aktiv eine Theme-Funktion aufruft,
statt umgekehrt einen Filter zu bedienen. Fehlt das Theme, greift
`function_exists()`: Es gibt dann schlicht keine Sperre, Schritt 6 lehnt nie
ab — der Endpunkt stirbt aber auch nicht an einem unbekannten
Funktionsaufruf.

### Prüfharnisch

`php tools/test-block-content-api.php` — 84 Prüfungen ohne WordPress.
Geprüft werden: Fund über das Attribut `stableId` und über den
`data-stable-id`-Rückfall, Rekursion in `innerBlocks`, unbekannte
`stable_id` → Ablehnung, fremder Namensraum (z. B. `core/paragraph`) →
Ablehnung, die Theme-Funktion liefert `false` → Ablehnung, die
Theme-Funktion ist **nicht** definiert → kein Fatal Error, Ablehnung und
Nichtexistenz sind zeichengleich, keine Antwort nennt Seitentitel oder
Permalink, eine Ausnahme beim Rendern führt zu 404 statt eines Fatal Errors,
und der globale `$post` wird in jedem Fall wiederhergestellt.

### Klassenmodus-Linkabfang und Blockverweis (#7109)

Rückmeldung #7109 (Edge/Windows, Klassenmodus): Ein Blockverweis im
Modal-Modus blitzte kurz auf und navigierte dann doch zur Seite. Ursache:
`interceptLinks()` in `assets/js/classroom-page-filter.js` hängt im
Klassenmodus an jeden internen Link `classroom` und `token` und navigiert
dorthin – auch, wenn `blocks/block-reference/view.js` den Klick schon für
das Modal übernommen hatte. Beide Handler hängen an `document`; ihre
Reihenfolge ist nicht garantiert (jQuery registriert EINEN nativen
Dispatcher beim ersten `.on('click')` an `document`; bindet irgendein
früheres Skript dort einen Klick, läuft der jQuery-Zweig vor `view.js`).
Deshalb gibt es zwei voneinander unabhängige Sicherungen am Anfang des
Handlers:

1. `e.isDefaultPrevented()` – deckt die Reihenfolge „`view.js` zuerst" ab.
2. **Selektor-Ausschluss** – deckt „jQuery zuerst" ab, ohne selbst
   `preventDefault()` zu setzen, sodass `view.js` danach das Modal öffnet.

**Ausschlussliste** (der Handler kehrt ohne Eingriff zurück):
`e.isDefaultPrevented()`; kein einfacher Linksklick (`which > 1`,
`button > 0`) oder Modifikatortaste (Meta/Strg/Shift/Alt) – Strg/Mittelklick
öffnet so einen neuen Tab mit der Originaladresse; `target="_blank"`;
`a.cbd-block-reference-link[data-display-mode="modal"]`,
`a.cbd-block-reference-inline[data-display-mode="modal"]` und
`.cbd-fragenwand-verweis`. Der Selektor schließt NUR den Modal-Modus aus:
Ein Blockverweis im Link-Modus bleibt abgefangen und bekommt
`classroom`/`token`. Der Inline-Verweis setzt `data-display-mode` nur mit dem
Wert `modal`. `.cbd-fragenwand-verweis` gibt es sowohl als `<button>` als auch
(Textformat) als `<a class="cbd-fragenwand-verweis" href="#">`; der Ausschluss
greift bei beiden, beim `<a>` wäre der `#`-href ohnehin übersprungen worden.
Duplikatswächter: Der Klassenname `cbd-block-reference-inline` kommt in
`classroom-page-filter.js` nur in diesem Selektor vor;
`tools/test-inline-reference.php` Gruppe 11 prüft nur die vier benannten
Dateien und schlägt nicht an.

**Fehler-Modal mit Link.** Kann das Modal den Block nicht laden, zeigt
`zeigeFehler()` in `view.js` unter dem Text „Dieser Block ist nicht
verfügbar." einen Link „Seite öffnen"
(`.cbd-block-reference-modal__seite-oeffnen`, Text aus
`texte.seiteOeffnen`, serverseitig in `class-cbd-block-reference.php`). Die
Adresse kommt aus `seiteOeffnenHref()`: nur über das `URL`-Objekt, nur
http/https, `classroom`/`token` aus `location.search` nur im Klassenmodus und
nur bei gleichem Origin; aufgebaut mit `setAttribute`/`textContent`, nie mit
`innerHTML`. **Keine automatische Weiterleitung.** Bei `data-same-page="true"`
entfällt der Link (der Block ist auf der eigenen Seite nicht auffindbar, ein
Link auf dieselbe Seite wäre sinnlos).

**Kodierung von `cbd-ref`.** `render.php` und
`class-cbd-inline-reference.php` setzen den Wert mit `rawurlencode()` in die
Adresse (`add_query_arg()` kodiert neue Werte nicht; `esc_url` lässt `%2B`
stehen). Altbestands-IDs wie `cbd-1.78752232945E+12-…` enthalten ein `+`, das
sonst zu einem Leerzeichen wird. `ausAdresse(name, ohnePlusUmwandlung)` in
`view.js` liefert wahlweise den Rohwert, und `handleQueryNavigation()`
probiert beide Fassungen – so bleiben auch gecachte Seiten mit rohem `+`
gültig.

**Ganzzahlige IDs.** `CBD_Block_Serializer::erzeuge_stable_id()` formatiert die
Zeit mit `sprintf('%.0f', round(microtime(true) * 1000))`; bei niedriger
PHP-`precision` auf dem Server entstand sonst E-Notation. `(int)` wäre auf
32-bit-PHP zu klein. Bestehende IDs in der Datenbank werden NICHT migriert.

**Bekannte Einschränkungen (Review-Befunde, bewusst nicht behoben):**
- `view.js` (`seiteOeffnenHref()`, Rückfälle bei fehlender `URL`-API und im
  `catch`) gibt den Roh-`href` zurück, gefiltert wird nur `javascript:`.
  Praktisch ungefährlich (der `href` stammt aus `esc_url`); defensiver wäre
  `return ''`.
- Blockverweis im Link-Modus auf DERSELBEN Seite sowie auf `link`
  zurückgestufte Modal-Verweise: Läuft der jQuery-Zweig zuerst, lädt
  `interceptLinks()` die Seite mit Parametern neu, statt im Dokument zu
  springen (das `preventDefault()` aus `springeOderFolge()` kommt zu spät).
  Vorbestehendes Verhalten, keine Regression dieses Vorhabens.

**Prüfung.** `php tools/test-block-reference-ids.php` (6 Prüfungen, Argument:
optionaler Plugin-Ordner für den Rot-Nachweis gegen einen alten Stand) und
`tools/test-klassenmodus-linkabfang.html` (Handtestseite, nicht im ZIP; mit
`&jqfirst=1` bindet sie VOR `view.js` einen leeren jQuery-Klickhandler und
erzwingt damit die Reihenfolge „jQuery zuerst"). Der erste Testnachweis über
`jQuery.event.trigger(…, onlyHandlers)` war wertlos – er bubbelt nicht, der an
`document` delegierte Handler lief gar nicht; maßgeblich sind echte Klicks.

## Blockreferenz als Textformat und hierarchische Zielauswahl (seit 3.1.93)

Ergänzt den Abschnitt „Block-Referenz als Modul" oben um zwei Erweiterungen aus
dem Vorhaben `docs/PLAN-Inline-Blockreferenz.md`: Ein Verweis auf einen
Container-Block lässt sich jetzt auch **mitten im Text** setzen (Textformat,
kein eigener Block), und die Zielauswahl filtert an **beiden** Stellen —
Seitenleiste des Blocks und im neuen Dialog — nach der Seitenhierarchie statt
einer flachen, alphabetischen Liste. Beide Erweiterungen benutzen das
bestehende Modal aus `blocks/block-reference/view.js` unverändert mit.

### Die fünf Verträge (Kurzfassung)

| Vertrag | Gegenstand |
|---|---|
| **A** | `GET cbd/v1/blocks` bekommt drei zusätzliche Felder je Eintrag (`postParent`, `menuOrder`, `postType`); die acht bestehenden bleiben, die Antwort bleibt eine nackte Liste |
| **B** | neue Route `GET cbd/v1/seitenbaum` → `{knoten, kinder, wurzeln}`, alle veröffentlichten Seiten (keine Beiträge), rohes `$wpdb`, Breitensuche ab Wurzel 0 |
| **C** | `window.cbdBlockAuswahl` — der eine gemeinsame Auswahlbaustein für Seitenleiste und Dialog |
| **D** | gespeichertes Markup des Inline-Verweises: `<a class="cbd-block-reference-inline">` mit genau fünf Attributen |
| **E** | `CBD_Inline_Reference::inhalt_auffrischen()` auf `the_content`, Priorität 12 — frischt drei Attribute serverseitig auf |

Vollständiger Wortlaut mit Beispieldaten: `docs/PLAN-Inline-Blockreferenz.md`,
Abschnitt 7, „Die fünf Verträge".

#### Vertrag B in der Praxis: Baum ohne teure Abfragen

Der Baum wird mit fünf Spalten (`ID`, `post_parent`, `post_title`,
`menu_order`, `post_type`) geladen, **kein** `post_content`, und per
Breitensuche ab Wurzel `0` aufgebaut (Vorbild
`Theme/includes/page-index.php:206-229`) — das liefert `tiefe` ohne erneutes
Auflösen der Elternkette, lässt verwaiste Knoten samt Unterbaum herausfallen
und macht Zyklen unerreichbar. Eine Tiefenbegrenzung von 20 ist ein Schutz
gegen verstümmelte Daten, keine fachliche Aussage (gemessene Tiefe des
Projekts: 3–4 Ebenen). `knoten` und `kinder` werden **erst in
`get_seitenbaum()`**, nicht in der reinen Aufbaufunktion `baue_seitenbaum()`,
per `(object)` gecastet — ein PHP-Array mit den Schlüsseln `0..n-1` würde
sonst als JSON-**Liste** ausgegeben und vom Client stillschweigend verworfen
(AP-3.fix3, Befund S1); ein Cast in `baue_seitenbaum()` hätte dagegen rund 60
Bestandsprüfungen zerstört, die mit Array-Syntax auf das Ergebnis zugreifen.

**Seit dem Vorhaben „Seitenimporter-Kaskaden-Zielauswahl" (2026-08-25) kennt
die Route zusätzlich den optionalen Query-Parameter `entwuerfe`** (Wert
`'1'` schließt Seiten mit `post_status = 'draft'` zusätzlich zu `publish`
ein). Ohne den Parameter — oder mit jedem anderen Wert als `'1'` — bleibt
das Verhalten exakt wie zuvor: eine rein additive Opt-in-Erweiterung, die
Rückwärtskompatibilität zu `assets/js/block-auswahl.js`
(`window.cbdBlockAuswahl`), das dieselbe Route weiterhin ohne diesen
Parameter aufruft, bleibt zwingend gewahrt. Der Innerhalb-einer-Anfrage-Cache
`self::$seitenbaum_cache` ist seither **parameterabhängig**: ein
assoziatives Array mit den Schlüsseln `'ohne_entwuerfe'`/`'mit_entwuerfe'`
statt eines einzelnen `WP_REST_Response|null`-Slots — ein zweiter Aufruf mit
anderem Parameterwert innerhalb derselben Anfrage bekäme sonst das falsch
gecachte Ergebnis des ersten Aufrufs zurück. `seitenbaum_cache_vergessen()`
leert beide Schlüssel gemeinsam (`self::$seitenbaum_cache = array();`).
Konsumiert wird der Parameter aktuell vom Seitenimporter
(`assets/js/page-importer.js`, `GET cbd/v1/seitenbaum?entwuerfe=1`, siehe
Abschnitt „Seitenimport" oben, Unterabschnitt „Elternseite gilt für den
ganzen Lauf").

Das Feld `gesperrt` kommt aus einer **dreistufigen** Kette, jede Stufe hinter
`function_exists()`: zuerst `simple_clean_gesperrte_seiten_mit_unterbaum()`
(eine memoisierte Theme-Funktion, die **alle** gesperrten Seiten samt
Unterbaum in höchstens zwei Abfragen liefert), sonst
`simple_clean_seite_nur_lehrpersonen()` je Seite (Rückfall für ein älteres
Theme, in Wirklichkeit O(n) Abfragen über `get_post_ancestors()`), sonst
durchgehend `false`. Der Rückfall wurde nötig, weil die ursprüngliche Fassung
(AP-3.1) die zweite Stufe für den Regelfall hielt: Auf einer Installation mit
258 Seiten und mindestens einer gesperrten Seite entstehen dort bis zu
mehrere hundert Einzelabfragen, weil die rohe `$wpdb`-Abfrage den
WordPress-Post-Cache nicht füllt (AP-3.fix1). Gemessen in der Wirklichkeit:
**≤ 4 Abfragen** bei 260 Seiten über die bevorzugte Stufe, **1** beim ersten
Editor-Aufruf und **0** beim zweiten (Memoisierung in
`window.cbdBlockAuswahl`) — die neue Route ist damit **nicht teurer** als das
bestehende `cbd/v1/blocks` (gemessen: 0,285–0,377 s gegen 0,291–0,362 s).

#### Vertrag C: die eine Auswahl für beide Stellen

`assets/js/block-auswahl.js` lädt Vertrag A und B **parallel und
memoisiert** — mehrere Aufrufer teilen dasselbe Promise, ein Fehler ergibt
leere Datensätze statt einer Ablehnung. `wp.element` wird beim Laden der
Datei nicht berührt, nur innerhalb der Komponente `HierarchieAuswahl` — nur
so lässt sich die reine Logik ohne WordPress testen. Die Kaskade wächst
dynamisch (ein Auswahlfeld je Ebene, das nächste erscheint erst nach einer
Wahl) statt fester vier Felder oder eines Aufklapp-Baums — bei der gemessenen
Tiefe von 3–4 Ebenen wäre beides unpassend. Suchfeld und Kaskade teilen
**einen** Zustand: Ein Suchtreffer stellt die Auswahlfelder auf den Pfad des
Treffers. Gesperrte Zielseiten werden **gekennzeichnet, nicht ausgeblendet**
— ein Verweis auf eine Lehrpersonen-Seite ist von einer anderen
Lehrpersonen-Seite aus legitim.

**Bekannte, bewusst akzeptierte Grenze:** `ladeDaten()` hat keine Möglichkeit,
die Memoisierung zu verwerfen. Legt eine Redakteurin in einem zweiten Tab
einen Container-Block an, bleibt die Liste in der laufenden Editor-Sitzung
veraltet, bis die Seite neu geladen wird; scheitert der erste Abruf, bleibt
die Auswahl die ganze Sitzung leer. Eine achte Eigenschaft am Vertrag hätte
dessen AK1 verletzt („keine weiteren öffentlichen Namen"), deshalb bewusst
nicht ergänzt. Der Nutzer hat beide Fälle bei der Abnahme (AP-4.3)
ausdrücklich als hinnehmbar beurteilt.

**AP-3.fix4:** Ein gelöschter Zielblock zeigte in der Blockstufe eine
Ersatzoption „(gespeichertes Ziel)" — deren Anklicken das gespeicherte Ziel
gelöscht hätte (`melde(null)`, obwohl Vertrag C `null` nur „beim Abwählen"
vorsieht). Seit dem Fix erscheint diese Option nur noch, wenn der Eintrag
tatsächlich noch in `bloecke` existiert, aber außerhalb des aktuell
sichtbaren Pfads liegt.

### Warum `href`, `data-same-page` und `aria-haspopup` serverseitig gesetzt werden

Ein Textformat friert seine Attribute beim Bearbeiten ein; `render.php` (der
Block) rechnet dagegen bei jedem Aufruf neu. `CBD_Inline_Reference::inhalt_auffrischen()`
macht für das Textformat dasselbe, auf `the_content`, Priorität 12:

- **`href`** wird aus `get_permalink()` neu gebildet. Frisch berechnet
  übersteht der Verweis eine Slug-Änderung der Zielseite; ein beim Bearbeiten
  eingefrorener Wert würde verrotten. Liefert `get_permalink()` nichts,
  bleibt der gespeicherte Wert stehen (fortschreitende Verbesserung ist
  besser als ein leerer Link).
- **`data-same-page`** entscheidet, ob das Modal per DOM-Klon (keine Anfrage)
  oder per Nachladen befüllt wird. `CBD_Block_Organizer::copy_block()`
  vergibt beim Kopieren eines Blocks die `stableId` **nicht** neu — dieselbe
  Kennung kann also auf zwei Seiten liegen. Nur zum Renderzeitpunkt lässt
  sich zuverlässig sagen, auf welcher Seite der Verweis gerade **ausgegeben**
  wird; ein beim Speichern festgehaltener Wert zeigte nach dem Kopieren eines
  Absatzes auf den falschen Zwilling.
- **`aria-haspopup="dialog"`** steht nicht in der ARIA-Whitelist von
  `wp_kses_post()`. Bei der Abnahme **gemessen** (AP-4.3): Ein
  Block-Redakteur ohne `unfiltered_html` verliert das Attribut beim
  Speichern, wenn es dort stünde. Serverseitig gesetzt ist es immer da,
  unabhängig von der Rolle, die den Verweis zuletzt gespeichert hat.

Zum Vergleich, aus Abschnitt 10a dieses Plans korrigiert: Ein **camelCase**-Name
wie `data-targetStableId` würde von `wp_kses_post()` nicht entfernt, sondern
nur **kleingeschrieben** — deshalb sind alle Attributnamen in Vertrag D von
Anfang an durchgehend klein mit Bindestrichen geschrieben, nicht weil sie
sonst verloren gingen, sondern damit sie nicht unter einem anderen Namen
ankommen als dem gespeicherten.

### Warum `tagName: 'a'`, nicht `span`

Die Glossar-Autoverlinkung des Themes (`the_content`, Priorität 10000)
überspringt bestehende `<a>`-Elemente korrekt. Bei einem `<span>` würde sie
ein `<a class="glossar-term">` **hinein**setzen — Klick (Modal) und Tooltip
(Glossar) konkurrierten dann um denselben Text, und ohne JavaScript wäre der
Verweis gar kein Link. Ein `<a>` schützt den markierten Text also vor der
eigenen Glossar-Funktion des Projekts.

### Warum eine eigene CSS-Klasse (`cbd-block-reference-inline`)

Die Klasse des Blocks, `cbd-block-reference-link`, trägt `display: block`
samt Karten-Layout und einen `transform` beim Überfahren (`style.css:9-14`)
— mitten in einem Absatz zerrisse das den Textfluss. `registerFormatType`
kann pro Format nur eine Klasse setzen; ein unterscheidendes Attribut
zusätzlich zur Blockklasse wäre ein Umweg gewesen, kein Ersatz für eine
eigene Klasse. Der Inline-Verweis sieht deshalb wie ein gewöhnlicher Link aus
(`display: inline`, Unterstreichung) und trägt nur einen kleinen
`::after`-Pfeil (`\2197`, als `inline-block`, sonst zieht der Vorfahre seine
Unterstreichung nicht über das Symbol).

### Warum das View-Script aus dem Inhaltsfilter eingebunden wird

`block.json` deklariert `viewScript`, aber WordPress reiht ein `viewScript`
nur ein, wenn der **Block** auf der Seite steht. Eine Seite mit
ausschließlich Inline-Verweisen enthält den Block „Block-Referenz" nirgends
— ein solches Skript würde also nie geladen. `inhalt_auffrischen()` weiß
dagegen bereits, dass mindestens ein Verweis bearbeitet wurde, und reiht
`view.js` von dort aus ein, statt eine zweite Inhalts-Prüfung auf
`wp_enqueue_scripts` zu betreiben (die eine Fallunterscheidung nach
`is_singular()` bräuchte und Auszüge, Widgets und Archive verfehlte). Das
trägt **nur**, weil `view.js` mit `$in_footer = true` registriert ist und
`the_content` vor `wp_footer` läuft — im Code als Kommentar festgehalten,
damit eine künftige Umstellung auf `$in_footer = false` den Inline-Verweis
nicht stillschweigend lähmt. Läuft der Filter in einem Auszug oder Archiv,
wird `view.js` ebenfalls eingereiht, obwohl der Verweis dort abgeschnitten
sein kann — gemessen als harmlos (ein Footer-Script kostet dort nichts
Sichtbares).

### Der Link-Wächter prüft den Bereich, nicht `getActiveFormat()`

**Die wichtigste Warnung dieses Abschnitts.** `format.js` verhindert
verschachtelte `<a>`, indem es prüft, ob auf der Markierung bereits ein
`core/link` liegt. Die naheliegende Prüfung, `getActiveFormat(wert,
'core/link')`, schlägt dafür **nicht** aus: Sie liefert nur dann etwas, wenn
das Format die **ganze** Markierung überspannt. Liegt ein Link nur
**innerhalb** der Markierung (z. B. ein ganzer Satz mit einer verlinkten
Quellenangabe) oder überlappt er nur einen Rand, ist der Rückgabewert
`undefined`, der Dialog öffnet sich, und `applyFormat()` legt den
Inline-Verweis außen um den bestehenden Link.

Gemessen mit den echten WordPress-7.0.4-Bündeln (`rich-text.js`,
`escape-html.js`): Fall „Link innerhalb der Markierung" und „Markierung
überlappt den Linkrand" erzeugten je **ein** verschachteltes `<a>`, bestätigt
durch `WP_HTML_Processor::normalize()` als ungültiges HTML (Roundtrip
scheitert). Wer den Format-Editor öffnet, sieht danach „Block enthält
unerwarteten oder ungültigen Inhalt" — und weil der Schaden im bereits
**gespeicherten** `post_content` liegt, ist es der **einzige Fehler dieses
gesamten Vorhabens, der sich nicht durch ein Plugin-Update reparieren
lässt.** Betroffene Absätze müssten von Hand korrigiert werden.

Der Fix (`linkImBereich()`) prüft stattdessen **jedes Zeichen** der
Markierung auf ein `core/link`-Format:

```js
function linkImBereich(wert) {
    if (!wert || !wert.formats) { return false; }
    var von = bereich.start, bis = bereich.end;
    for (var i = von; i < bis; i++) {
        var f = wert.formats[i];
        if (!f) { continue; }
        for (var j = 0; j < f.length; j++) {
            if (f[j] && LINK_FORMAT === f[j].type) { return true; }
        }
    }
    return false;
}
```

Wer diese Bereichsprüfung zurück auf `getActiveFormat()` umbaut, öffnet die
Lücke wieder. Zwei gleichartige Inline-Verweise im selben Bereich erzeugen
weiterhin **keine** Verschachtelung (`applyFormat()` filtert den eigenen Typ
vorher heraus), und ein Cursor **innerhalb** eines bestehenden
Inline-Verweises kann ihn weiterhin über die Werkzeugleiste entfernen
(`removeFormat()` weitet eine zusammengefallene Auswahl auf den ganzen
zusammenhängenden Lauf aus).

### Die Klassenzeichenkette `cbd-block-reference-inline` steht an vier Stellen

`CBD_Inline_Reference::KLASSE`, `format.js` (als wirksamer Wert **und** in
zwei Docblocks), `view.js` (Klick-Selektor) und `style.css` (fünf
Selektoren). `tools/test-inline-reference.php`, Gruppe 11, hält sie zusammen
— geprüft wird dabei der **wirksame Ausdruck** (`var KLASSE = '<wert>';` in
`format.js`, der vollständige Klick-Selektor in `view.js`, `.` + `KLASSE` in
`style.css`), nicht das bloße Vorkommen der Zeichenkette. Das ist keine
Selbstverständlichkeit: Die erste Fassung des Wächters prüfte nur mit
`strpos()`, ob die Zeichenkette **irgendwo** in der Datei steht — das blieb
grün, selbst wenn nur der wirksame Wert mutiert wurde, weil die beiden
Docblock-Kommentare weiterhin trafen (AP-4.fix2, Befund B2), und `style.css`
war anfangs von **keinem** Wächter erfasst (Befund B3). Dass Gruppe 11 heute
wirklich anschlägt, ist selbst per Mutation geprüft (eine Kopie im Speicher
wird verändert, nie die Datei auf der Platte) — die Prüfung ihres eigenen
Anschlagens ist Teil des Bestands, keine einmalige Anekdote.

### Die Grenzen des Formats

Die Schaltfläche neben dem Link-Knopf erscheint nicht in jedem Block. Gegen
den Gutenberg-Quelltext von WordPress 7.0.4 geprüft (AP-4.2): sichtbar in
`core/paragraph`, `core/heading`, `core/list-item`, in Tabellenzellen und in
der geteilten `Caption`-Komponente (gilt damit auch für Bild- und
Medien-Unterschriften). **Nicht** sichtbar in `core/button` und rund
fünfzehn weiteren Blöcken — Ursache ist `withoutInteractiveFormatting` bzw.
ein eingeschränktes `allowedFormats`-Array; `withoutInteractiveFormatting`
filtert jedes Format heraus, dessen `tagName` in `interactiveContentTags`
steht, und `a` gehört dazu. Das ist eine Eigenschaft von Gutenberg selbst,
kein Befund dieses Vorhabens.

### Randnotiz: `isDisabled` zusätzlich zu `disabled` am Werkzeugleisten-Knopf

`RichTextToolbarButton` in `format.js` setzte ursprünglich nur `disabled`,
nicht `isDisabled`. Ein Format ohne eigenen `name`-Prop landet im
Werkzeugleisten-Überlaufmenü „Mehr" unter `DropdownMenu` — diese Komponente
rendert die Fills nicht selbst, sondern reicht deren Props nur als
`controls` weiter, und liest dabei `isDisabled`, nicht `disabled`. Ohne den
zweiten Prop blieb der Menüeintrag dort bei leerer Markierung anklickbar,
obwohl der Knopf in der normalen Werkzeugleiste korrekt deaktiviert
erschien. Behoben (Commit `ad066df`, „Block-Verweis-Knopf im Überlaufmenü
‚Mehr' bleibt nicht deaktiviert"): `disabled: leer && !istAktiv,
isDisabled: leer && !istAktiv`. Gefunden beim Bau des unabhängigen Formats
`cbd/fragenwand-verweis` (`PLAN-Fragenwand.md`, AP-3.1), das denselben
Fehler zunächst reproduzierte, dort aber von Anfang an mit beiden Props
vermieden wurde — der Fix hier ist ein separater, vom Nutzer angestoßener
Bugfix am Bestandscode dieses Formats, kein Teil des Fragenwand-Vorhabens.

### Prüfharnische

| Datei | Prüfungen | Schwerpunkt |
|---|---|---|
| `tools/test-seitenbaum.php` | **97** | Vertrag A + B: Baumaufbau, Sortierung, Tiefe, Zyklen, verwaiste Knoten, Beiträge außerhalb des Baums, JSON-Objektform, `gesperrt`-Kette, Abfragenzahl |
| `tools/test-block-auswahl.js` | **140** | Vertrag C: die sieben öffentlichen Namen und kein achter, Memoisierung, Kaskade mit Beschneidung, Zielverlust-Schutz (AP-3.fix4), reine Logik ohne `wp.element` beim Laden |
| `tools/test-inline-reference.php` | **181** (177 im „Doppel"-Betrieb gegen ein schmales `WP_HTML_Tag_Processor`-Double, 4 sichtbare Skips dort) | Vertrag D + E: Zeichengleichheit ohne Verweis, überlange Ziffernfolgen ohne PHP-Warnung, führende Nullen, Duplikatswächter Gruppe 11 |

### Öffentliche `window.cbd*`-Schnittstellen

`window.cbdBlockAuswahl` ist die **fünfte** öffentliche `window.cbd*`-Schnittstelle
des Plugins — und die **erste, die für den Editor gilt**. Die anderen vier
sind Frontend:

| Name | Datei | Geltungsbereich | Kurzbeschreibung |
|---|---|---|---|
| `cbdRenderLatex(root)` | `assets/js/latex-renderer.js` | Frontend | rendert `.cbd-latex-formula` in `root` nach, `Promise<number>` |
| `cbdPDFExportServerSide(elemente, modus)` | `assets/js/interactivity-store.js` | Frontend | serverseitiger Einzelblock-PDF-Export (u. a. Apple-Weiche) |
| `cbdPrepareFormulasForPDF(element)` | `assets/js/latex-renderer.js` | Frontend | bereitet gerenderte Formeln für den PDF-Export vor |
| `cbdRefreshDynamicStyles()` | `includes/class-cbd-style-loader.php` (Inline-Skript der Live-Vorschau) | Frontend/Live-Vorschau | erzeugt das dynamische Block-CSS neu, wenn sich die Blockzahl ändert |
| `cbdBlockAuswahl` | `assets/js/block-auswahl.js` | **Editor** | hierarchische Zielauswahl (Vertrag C), sieben Namen, s. o. |

## Screenshot auf Apple-Geräten (seit 3.1.89)

Auf iOS, iPadOS und macOS-Safari wird der Screenshot-Knopf eines
Container-Blocks zum **Einzelblock-PDF-Knopf**. Grund: Der Screenshot-Weg
(`html2canvas` + `navigator.clipboard.write()`/Web-Share) ist auf diesen
Geräten strukturell unzuverlässig — Safari verlangt den Aufruf von
`clipboard.write()` innerhalb derselben Nutzer-Aktivierung, die durch das
vorgelagerte `await html2canvas(...)` verloren geht, iOS begrenzt zusätzlich
die nutzbare Canvas-Fläche, und `<a download>` mit Data-URL wird von
iOS-Safari ignoriert. Diese Ursachen liegen außerhalb der Kontrolle des
Plugins und werden **nicht** repariert, sondern umgangen.

Umgangen wird über den bereits vorhandenen serverseitigen
Einzelblock-PDF-Export (`window.cbdPDFExportServerSide([...], 'visual')`,
`assets/js/interactivity-store.js`, sonst identisch zum regulären
PDF-Knopf): Er kommt für reine DOM-Blöcke ohne `html2canvas` aus und trifft
damit keine der genannten iOS-Klippen. Nutzer verlieren dadurch keine
Funktion — sie bekommen dieselbe Datei über einen anderen Weg.

### Erkennung: `istAppleGeraet()`

In `assets/js/interactivity-store.js` (und identisch nachgezogen in
`assets/js/interactivity-fallback.js`), einmal pro Seitenaufruf berechnet:

```js
function istAppleGeraet() {
	// iOS/iPadOS
	const isIOSDevice = /iPad|iPhone|iPod/.test(ua) ||
		(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	if (isIOSDevice) { return true; }

	// macOS-Safari
	return vendor.indexOf('Apple') !== -1 &&
		ua.indexOf('Safari') !== -1 &&
		ua.indexOf('Chrome') === -1 && ua.indexOf('Chromium') === -1 &&
		ua.indexOf('Edg') === -1 && ua.indexOf('OPR') === -1;
}
```

Auf Apple-Geräten schaltet `callbacks.onInit` jeden vorhandenen
`.cbd-screenshot`-Knopf beim Initialisieren optisch um (Dashicon
`dashicons-camera` → `dashicons-pdf`, `title`/`aria-label` → „Diesen Block
als PDF speichern", Attribut `data-cbd-apple-pdf="1"`), und
`actions.createScreenshot` leitet **vor jeder Berührung von `html2canvas`**
auf den PDF-Export um. Fehlt `window.cbdPDFExportServerSide` (z. B. weil das
Skript aus irgendeinem Grund nicht geladen wurde), versteckt der Code den
Knopf per `display: none !important` und gibt einmalig `console.warn` aus —
ein Knopf ohne Funktion gilt als schlechter als gar kein Knopf.

**Die Erkennung schließt macOS-Safari ein — anders als die ältere Erkennung
in `assets/js/pdf-server-side.js`:**

```js
/iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
```

Dieses Muster (unverändert weiter in Gebrauch für den Canvas-Flächendeckel
in `createScreenshot()`) erkennt iOS und iPadOS, aber **keinen** Mac ohne
Touchscreen — ein Nutzer auf echtem macOS-Safari fiele durch dieses Raster.
`istAppleGeraet()` ergänzt deshalb die zweite, unabhängige Bedingung über
`navigator.vendor`/`navigator.userAgent`. Beide Erkennungen bestehen bewusst
nebeneinander: `pdf-server-side.js` betrifft ausschließlich die
Canvas-Flächenbegrenzung von `html2canvas` (dort ist macOS-Safari
irrelevant, weil `html2canvas` dort ohnehin funktioniert), `istAppleGeraet()`
entscheidet über die Knopf-Umschaltung insgesamt.

### Warum die Umschaltung clientseitig geschieht

Der Knopf selbst wird serverseitig erzeugt
(`class-cbd-block-registration.php`, gebunden an das Feature-Flag
`screenshot`) — **diese Datei bleibt in diesem Vorhaben unverändert.** Eine
Apple-Erkennung im gerenderten HTML hätte die Seitenausgabe vom User-Agent
abhängig gemacht und damit jeden Full-Page-Cache vergiftet: Ein und dieselbe
zwischengespeicherte Seite müsste dann für iPhone- und Windows-Besucher
unterschiedlich aussehen, was ein HTML-Cache nicht abbilden kann. Das
Plugin führt an anderer Stelle bereits eigene Cache-Logik
(`class-cbd-block-registration.php`); ein zweiter, User-Agent-abhängiger
Cache-Sonderfall dort wäre eine vermeidbare Fehlerquelle.

Der Knopf folgt weiterhin ausschließlich seinem Feature-Flag: Ist
„Screenshot" für ein Design abgeschaltet, existiert gar kein Knopf — weder
Screenshot- noch PDF-Symbol. Das entspricht der Projektentscheidung „Buttons
folgen Feature-Flags" (`docs/VERBESSERUNGSPLAN.md`, AP12).

## Darkmode (Phase 2 von `PLAN-Darkmode-Umschaltung.md`, abgeschlossen 2026-08-24)

Der Umschalt-Mechanismus selbst gehört dem Theme, nicht diesem Plugin:
Ein einziges Attribut `data-theme="dark"` auf `<html>`, gesetzt per
Toggle-Button und FOUC-Vermeidungsscript in `Theme/header.php`, rein
nutzergesteuert (**kein** `matchMedia`/`prefers-color-scheme`-Bezug).
Details, Persistenz (`localStorage`) und die zugehörigen CSS-Variablen:
`Theme/CLAUDE.md`, Abschnitt „Darkmode".

Phase 2 dieses Vorhabens hat die bis dahin noch systemabhängigen
`@media (prefers-color-scheme: dark)`-Blöcke im Frontend-Code dieses
Plugins auf den expliziten Toggle umgestellt:

| Datei | Umstellung |
|---|---|
| `assets/css/cbd-frontend-clean.css` | `@media (prefers-color-scheme: dark)` für `.cbd-container-block` → `[data-theme="dark"] .cbd-container-block`. Der Live-Test deckte dabei drei Kaskade-Bugs auf (Inline-Style ohne `!important`, eine aktive `transition` mit Vorrang selbst vor `!important`, eine Variablen-Kollision bei `--color-sidebar-border`) — Details in `reference_file_map.md` bei dieser Datei |
| `assets/css/latex-formulas.css` | `@media (prefers-color-scheme: dark)` für `.cbd-latex-fallback`/`.cbd-latex-error` → je eine eigene `[data-theme="dark"] …`-Regel. Dieselbe Variablen-Kollision wie oben, gefunden und behoben bei `.cbd-latex-fallback` |
| `assets/js/floating-pdf-button.js` | keine Selektor-Umstellung (Datei stylt inline, kein `@media`), aber ein bei der Sichtprüfung gefundener Kontrastfehler behoben: weiße Text-/Icon-Farbe auf der orangen Plastikfläche kam aus `--color-background` (im Darkmode dunkel) statt aus `--color-text-on-accent` (in beiden Modi `#ffffff`) |

`assets/css/frontend-consolidated.css` enthält weiterhin einen
`@media (prefers-color-scheme: dark)`-Block und wurde **bewusst nicht**
umgestellt: Der zugehörige Style-Handle wird laut AP-2.1 ausschließlich
über `enqueue_editor_styles()` am rein backendseitigen Hook
`enqueue_block_editor_assets` registriert und im öffentlichen Frontend
nie ausgeliefert (empirisch bestätigt, 0 Treffer im Seitenquelltext einer
echten Frontend-Seite) — Admin-/Editor-Oberflächen sind laut Plan
ausdrücklich außerhalb des Scopes.

**Pflicht-Konvention für neuen CSS-Code in diesem Plugin:** Neue CSS-Regeln,
die sich je nach Farbmodus unterscheiden sollen, verwenden
`[data-theme="dark"] .selektor` statt `@media (prefers-color-scheme: dark)`
– Letzteres ist für das Frontend dieses Projekts nicht mehr zulässig. Neuer
CSS-Code generell verwendet ausschließlich `var(--x, #fallback)`, nie
hartcodierte Hex-Werte.

**Behoben durch `docs/PLAN-PDF-Export-und-Tafelmodus-Fixes.md`
(abgeschlossen 2026-08-25):** Der hier vormals als offen geführte
Nebenbefund zu `.cbd-board-confirm-cancel:hover` ist korrigiert — siehe
den eigenen Abschnitt „Tafelmodus im Darkmode" weiter unten für den
vollständigen, seither darkmode-fähigen Zustand von `board-mode.css`/
`board-mode.js`.

### Tafelmodus im Darkmode (`docs/PLAN-PDF-Export-und-Tafelmodus-Fixes.md`,
abgeschlossen 2026-08-25)

`board-mode.css` war beim ursprünglichen Umbau auf den manuellen
Darkmode-Umschalter (oben) bewusst ausgenommen und blieb bis zu diesem
Vorhaben durchgehend hell. Seither passen sich Kopfzeile, Inhalt,
Werkzeugleiste (inkl. aller Buttons, Seiten-/Zoom-Anzeigen, Undo,
Werkzeugauswahl) und der — aktuell ungenutzte — Farbauswahl-Dialog über
`[data-theme="dark"] .selektor`-Regeln an; keine `@media
(prefers-color-scheme: dark)`-Blöcke ergänzt. `.cbd-board-header` ist
bewusst **fest** `#333333`/`#ffffff` in beiden Modi (kein `var()`-Bezug,
siehe Kommentar im CSS) — die ursprünglich verwendeten Variablen
`--color-text-primary`/`--color-background` kehren sich im Darkmode um und
hätten die Kopfleiste fälschlich hell gemacht.

**Automatische Invertierung der Zeichenfläche:** Eine „Eigene Notiz" ist
eine Rastergrafik (`<canvas>`-Ebenen). Im Darkmode invertiert die
Zeichenfläche automatisch per CSS-Filter (`.cbd-board-inverted` auf
`.cbd-board-canvas-container`, gesetzt von
`board-mode.js::updateDarkModeInversion()`; der Filter selbst steht in
`board-mode.css` und ist seit Entscheidung F13 **`invert(1)
hue-rotate(180deg)`**, bis 3.1.147 reines `invert(1)`, siehe unten) —
**aber nur**, wenn die Tafel auf der weißen Standardfarbe steht
(`this.boardColor === '#ffffff'`). Eine bewusst gewählte Grün- oder
Schwarz-Tafel bleibt unangetastet.

**Farbtonerhaltend seit F13 (Vorhaben `Plan_Archiv/PLAN-Blocktext-Formatierung.md`,
Phase 1, AP-1.4, 2026-10-29):** Der Filter ist `invert(1)
hue-rotate(180deg)`. Hell und Dunkel bleiben vertauscht (Schwarz wird
Weiß, die weiße Tafel schwarz), aber der **Farbton bleibt erhalten**: ein
roter Strich (`#ff0000`) erscheint rötlich (gemessen ≈ `rgb(255,148,147)`),
ein blauer (`#0000ff`) bläulich (≈ `rgb(215,215,255)`). Rechnerisch
ergäben sich (255,146,146) bzw. (218,218,255). Dunkle Farben erscheinen
weiterhin **hell** (Dunkelrot als helles Rosa) — nur der Farbton bleibt,
nicht die Helligkeit. Das gilt für alle Striche und Texte, ohne dass
`zeichneModell()` etwas davon wüsste. Die gespeicherten Farben und das PNG
(und damit die Schüleransicht, Klassenpuls, PDF) sind nicht betroffen:
reiner Anzeigefilter.

**Frühere Fassung (2026-08-25, bis 3.1.147):** reines `invert(1)` ohne
Farbton-Erhalt (Rot→Cyan, Blau→Gelb). Diese Nebenwirkung hatte der Nutzer
damals nach Rückfrage bewusst akzeptiert; der Betreiber hat sie am
2026-10-29 mit F13 abgelöst. Geblieben ist: Der Filter wirkt auf **alle**
Ebenen des Wrappers gemeinsam — Hintergrund, Gitter **und** Zeichnung, nicht
nur die eigentlich riskanten Schwarz-/Weiß-Töne. Die Stiftfarbpalette
(`.cbd-board-preset-colors`) sitzt strukturell außerhalb von
`.cbd-board-canvas-container` (in der Werkzeugleiste) und wird deshalb
selbst **nie** gefiltert: Sie zeigt weiterhin die echte, gewählte Farbe,
während ein damit gezeichneter Strich auf der Tafel hell erscheint —
Palette-Vorschau und tatsächliches Zeichenergebnis laufen bei farbigen
Stiften (nicht bei Schwarz/Weiß) in der **Helligkeit** auseinander, nicht
mehr im Farbton. Bei der damaligen Rückfrage wurden zwei Alternativen
erwogen (nur Hintergrund/Gitter invertieren — bricht dann aber den
eigentlichen Schwarz-auf-Schwarz-Kernfall, den dieses Feature lösen soll;
Farbpalette im Darkmode auf Schwarz/Weiß einschränken) und verworfen.

**Auswahlebene, Umkehrfilter und seine Grenze:** Die Auswahlebene im
Container (`.cbd-board-canvas-auswahl`, Lassolinie, Rahmen, Drehanzeige)
wendet die Umkehrung an: `hue-rotate(180deg) invert(1)` (CSS reiht Filter
von links nach rechts aneinander, die Umkehrung steht deshalb in
gespiegelter Reihenfolge). Nachgerechnet ist diese Reihenfolge rechnerisch
**nicht** zwingend — `hue-rotate` hält die Grauachse fest und vertauscht
mit `invert(1)`, beide Reihenfolgen liefern dasselbe; die gespiegelte Form
ist die, die man beim Lesen sofort als Umkehrung erkennt. **Beide Regeln
müssen als Paar gepflegt werden.** Die Netto-Identität beider Filter gilt
aber nur **ohne Klemmen**: Jede Filterfunktion klemmt ihr Ergebnis auf
0 bis 1, `hue-rotate` liefert bei gesättigten Farben Werte außerhalb davon,
und die Umkehrung macht das nicht rückgängig. Die Akzentfarbe der Auswahl
erscheint im Darkmode bei weißer Tafel deshalb **leicht entsättigt**:
`#e24614` (226, 70, 20) wird zu etwa (211, 81, 31) (gerechnet, nicht
gemessen), `#2196f3` bleibt exakt (Review-Befund B6, Kommentar im CSS seit
AP-1.fix1). Orange bleibt also Orange, nur etwas blasser.

**Theme-Bilder bleiben ohne Farbton-Erhalt:** Der Darkmode des Themes
invertiert Inhaltsbilder weiter nur mit `invert(1)` (anderes Repo,
`Theme/CLAUDE.md`, Punkt G4, unverändert). Die dortige Begründung, das
sei „bewusst konsistent mit dem … Tafelbild-Feature", stimmt seit F13 nicht
mehr: Die Tafel erhält den Farbton, Theme-Bilder nicht. Bewusst nicht
nachgezogen (Scope; vermerkt in `Website/DOKUMENTATION.md`).

**„Text auf die Tafel" liest den Block im Hellmodus (seit 3.1.148,
`_imHellmodus`):** Der linke Blockbereich der Tafel zeigt im Darkmode die
Farben des Darkmodes (Glossarbegriffe `#f0b090`, helle Grundfarbe).
Übernommen wird aber die Formatierung, wie sie im Hellmodus aussähe
(`#71230a`) – sonst hinge die gespeicherte Farbe vom Modus der Lehrperson ab.
Dazu entfernt `_imHellmodus()` das Attribut `data-theme` für die Dauer des
synchronen Lesens (mit Übergangssperre, die auch unter einer CSP ohne
`'unsafe-inline'` wirkt) und setzt es danach wieder. Die Tafelfarben
selbst (Inversion `cbd-board-inverted`, Filter) bleiben dabei unberührt.
Mechanismus, die zwei Fallen (Übergänge, Beobachter auf `<html>`) und das
CSP-Verhalten stehen im Abschnitt „Formatierter Text: das Feld `teile`",
Unterabschnitt „Blockbereich im Darkmode lesen".

**„Text bearbeiten" im Darkmode (seit 3.1.149):** Das Fenster liest nichts
aus dem Theme, sondern die gespeicherten Farben des Elements – `_imHellmodus`
ist dort nicht nötig. Das Feld zeigt wie die Vorschau die Tafelfarben (bei
weißer Tafel weiß/schwarz mit `#71230a` für Glossarbegriffe, auch wenn die
Seite dunkel ist), die Tafel selbst erscheint invertiert mit erhaltenem
Farbton (F13). In AP-3.3 im Darkmode belegt: „Übernehmen" speichert
`#71230a` und `#ff0000` unverändert.

**Bekannte, nicht behobene Einschränkung:** Der Darkmode-Toggle des Themes
(`Theme/header.php`) setzt `data-theme` ohne Seiten-Reload. Die reinen
CSS-Regeln oben reagieren dadurch live, die JS-gesteuerte
Invertierungsklasse aber nicht — wird der Toggle bei bereits offenem
Tafelmodus geklickt, greift die Notiz-Invertierung erst beim nächsten
Öffnen des Tafelmodus oder Farbwechsel. Bewusst nicht behoben, um den
Scope nicht zu sprengen (ein zusätzlicher Event-Listener auf den Toggle
wäre nötig).

## Text-Werkzeug im Tafelmodus (`PLAN-Tafelmodus-Text-und-Notizen-Restore.md`,
Phase 1, abgeschlossen 2026-09-10)

Ein fünftes Zeichenwerkzeug neben Stift/Textmarker/beiden Radierern:
`data-tool="text"` in der Tafel-Werkzeugleiste. Klick auf die
Zeichenfläche bei aktivem Werkzeug öffnet ein `<textarea
class="cbd-board-text-input">` an der Klickposition; bestätigter Text
wird als regulärer Eintrag in `this.strokes` abgelegt (`{tool:'text',
text, color, width, points:[{x,y}]}`) und über `redrawAllStrokes()`
gezeichnet.

**Warum kein neuer Datentyp in der Speicherkette nötig war:** Die Tafel
wird beim Speichern ohnehin vollständig zu einem PNG gerastert
(`toDataURL()`, sowohl für `localStorage` als auch für den Server). Ein
Text-Eintrag ist deshalb nur ein weiterer Eintrag im bereits vorhandenen
Undo-/Redraw-Mechanismus — `saveToServer()`, `loadFromServer()`,
`saveToCache()`, `loadFromCache()`, `close()` und `undo()` mussten
**nicht** angefasst werden.

**Rendering:** `redrawAllStrokes()` (`assets/js/board-mode.js`) zeichnet
in drei Durchläufen: Pass 1 Textmarkierer (unten), Pass 2 normale
Striche (Mitte, schließt seit diesem Vorhaben `tool === 'text'`
zusätzlich zu `'highlighter'` aus), neuer **Pass 3** zeichnet alle
Text-Einträge zuoberst per `ctx.fillText()`. Schriftgröße durchgängig
`Math.round(16 + lineWidth * 4)`px sans-serif, `textBaseline: 'top'`,
Zeilenabstand `fontSizePx * 1.2` bei mehrzeiligem Text (`\n`-getrennt).
Text liegt dadurch konstruktionsbedingt immer auf der obersten Ebene —
er lässt sich nicht durch einen späteren Stift-/Textmarker-Strich
übermalen (bekannte, akzeptierte Einschränkung, siehe unten).

**CSS:** `.cbd-board-text-input` in `assets/css/board-mode.css`
(Abschnitt „TEXT-EINGABE"), ausschließlich `var(--x, #fallback)`,
Dunkelmodus-Pendant unter `[data-theme="dark"]` direkt nach der
bestehenden `.cbd-board-canvas-container.cbd-board-inverted`-Regel.
Bewusste Abweichung vom ursprünglichen Plan-Text: Hintergrund im
Dunkelmodus nutzt `var(--color-background-light, #1e1e1e)` statt
`var(--color-background, #121212)` — hebt das Eingabefeld sichtbar vom
Seitengrund ab, Kontrast gemessen 13,61:1.

### Kritischer Befund aus dem unabhängigen Review, behoben (AP-1.fix1/fix2)

Die ursprüngliche Umsetzung (AP-1.1/AP-1.2) wurde ausschließlich mit
synthetisch per `element.dispatchEvent(new PointerEvent(...))` erzeugten
Klicks getestet. **Diese haben keine Standardaktion** — und genau darin
lag die Lücke: Bei einer **echten** Zeigereingabe verarbeitete der
Browser nach dem `pointerdown` weiterhin seine eigene Standardaktion
(Fokuswechsel Richtung Canvas), entzog dem gerade geöffneten Eingabefeld
dadurch **innerhalb von rund 1,5 ms** wieder den Fokus, dessen
`blur`-Handler committete einen leeren Text und entfernte das Feld —
**der Nutzer konnte nichts eintippen.** Das unabhängige Review (AP-1.rev)
fand das über eine Ende-zu-Ende-Messung mit ausschließlich echten
`computer`-Tool-Eingaben und verifizierte die Ursache zusätzlich über
einen diagnostischen, nicht persistierten `preventDefault()`-Test.

**Behoben durch `e.preventDefault()`** im `text`-Zweig von
`onPointerDown()`, unmittelbar vor dem Aufruf von `openTextInput()` —
verhindert die fokusraubende Standardaktion des Browsers, ohne andere
Werkzeuge zu berühren (der Aufruf steht ausschließlich in diesem einen
Zweig).

**Eng verwandter, zweiter Befund derselben Funktion:** Ein zweiter Klick
auf die Zeichenfläche bei bereits offenem Eingabefeld ließ
`existing.parentNode.removeChild(existing)` in `openTextInput()` auf
einen bereits durch das eigene, synchron ausgelöste `blur`-Ereignis
entfernten Knoten laufen (`NotFoundError: … Perhaps it was moved in a
'blur' event handler?`) — wurde erst durch den ersten Fix sichtbar (vorher
blieb ein Feld nie lange genug offen für einen zweiten Klick). Behoben
durch `try/catch` um diesen `removeChild`-Aufruf; der Endzustand (kein
offenes altes Feld mehr) ist in beiden Fällen identisch.

**Dritter Befund, andere Funktion:** `eraseStrokeAtPoint()` prüfte für
Text-Einträge nur den Abstand zum gespeicherten Anker-Punkt (linke obere
Ecke der ersten Zeile) — der Strich-Radierer traf ein `text`-Element
deshalb nur in einem ~19-px-Radius um diese Ecke, nicht über dem
tatsächlich sichtbaren Textkörper. Behoben durch einen Rechtecktest
speziell für `stroke.tool === 'text'`: Breite über
`this.drawingCtx.measureText()` je Zeile (Maximum bei mehrzeiligem Text),
Höhe über Zeilenzahl × `fontSizePx * 1.2`, mit `eraserRadius` als
Toleranzrand auf allen vier Seiten. Die bestehende Punkt-Abstands-Prüfung
für `pen`/`highlighter` blieb unverändert.

**Beide Korrektur-APs wurden anschließend von einem zweiten, unabhängigen
Agenten mit ausschließlich echten Eingaben erneut bestätigt** — inklusive
eines Selbsttests des verwendeten Fehler-Sammlers (ein absichtlich
provoziertes `removeChild` wurde erkannt, die gemeldete Null-Fehlerquote
für den echten Testfall ist damit aussagekräftig) und einer expliziten
Negativ-Gegenprobe für den Radierer-Fix (ein Klick 168 px neben dem
Textkörper löscht nichts).

**Methodische Lehre, projektübergreifend relevant:** Synthetisch
dispatchte `PointerEvent`s sind für fokusabhängiges Verhalten **kein**
gültiger Nachweis — sie haben keine Standardaktion und können deshalb
genau die Fehlerklasse verdecken, die B1 hier zwei Arbeitspakete lang
unentdeckt ließ. Ein Bedienelement, das Fokus verwaltet (Eingabefelder,
Dialoge), sollte mindestens einmal vollständig mit echten Eingaben
(Browser-`computer`-Werkzeug: echter Klick, echtes Tippen, echte
Tastendrücke) durchgespielt werden, bevor ein AP als getestet gilt.

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review (AP-1.rev) bzw. dessen Kurz-Bestätigung, alle
geringfügig, kein Korrekturbedarf:

1. Das Eingabefeld wird nicht in den sichtbaren Bereich geklemmt — ein
   Klick nahe dem rechten/unteren Rand lässt es teilweise aus dem Fenster
   ragen (`position: fixed`, kein Scrollbalken, aber die letzten Zeichen
   sind beim Tippen nicht sichtbar).
2. Kein Zeilenumbruch: überlanger Text wird am Zeichenflächenrand
   abgeschnitten und ist nach dem Speichern (Rasterung) unwiederbringlich
   verloren. Kein Absturz.
3. Text liegt konstruktionsbedingt immer auf der obersten Ebene (Pass 3)
   und lässt sich nicht durch Stift/Textmarker übermalen oder
   durchstreichen.
4. Die Textgröße hat keinen eigenen gespeicherten Wert — `lineWidth` wird
   beim Werkzeugwechsel wieder zur Stiftbreite; innerhalb einer
   ununterbrochenen Nutzung des Text-Werkzeugs wirkt der Breitenregler
   aber sofort auf die Schriftgröße. **Nachträglich ändern lässt sich die
   Größe seit 3.1.144** über Lasso + „A−"/„A+" (Abschnitt „Textgröße der
   Auswahl ändern").
5. Kein eigener Mauszeiger (`cursor: text`) für das Werkzeug.
6. `eraseStrokeAtPoint()` setzt `this.drawingCtx.font` für die
   Trefferflächen-Messung eines Textes, ohne den vorherigen Wert danach
   wiederherzustellen — heute folgenlos, da Pass 3 in
   `redrawAllStrokes()` `font` vor jedem Text ohnehin selbst setzt.
7. Zwei vorbestehende, nicht durch dieses Vorhaben verursachte
   Eigenschaften der Tafel treffen Text genauso wie Stift-Striche: Der
   Punkt-Radierer wirkt nur bis zum nächsten `redrawAllStrokes()` (legt
   keinen `strokes`-Eintrag an), und nach Speichern/Neuöffnen liegt jeder
   Inhalt im `baseImageObj` — Undo und Strich-Radierer greifen dann nicht
   mehr, nur „Zeichnung löschen" (alles) entfernt ihn noch.

## Kein Kontextmenü im Tafelmodus (#7063, `PLAN-Rueckmeldungen-Klassenmodus-und-Tafel-Lasso.md`, Phase 1, 2026-09-29)

**Anlass:** Fehlermeldung #7063 aus dem Unterricht (Edge 153, Windows,
Klassenmodus): Langes Halten mit Finger oder Stift auf der Tafelfläche
öffnete das Browser-Kontextmenü (Kopieren …) und riss beim Schreiben ab.
`touch-action: none` am Canvas verhindert das **nicht** – das
`contextmenu`-Ereignis kommt trotzdem.

**Mechanismus (`assets/js/board-mode.js`):** `bindEvents()` legt
`boundHandlers.contextMenu` an und hängt ihn an das **Overlay**
(`.cbd-board-overlay`), nicht nur an den Canvas – sonst käme das Menü
weiter über Werkzeugleiste und Blockinhalt-Hälfte. `onContextMenu(e)` ruft
`preventDefault()`, außer das Ziel liegt in
`input, textarea, select, [contenteditable]`. `unbindEvents()` entfernt den
Listener; `destroy()` ruft es auf, bevor `this.overlay` auf `null` fällt.
Ein zweiter Listener kann nicht entstehen: `open()` bricht bei vorhandenem
Overlay ab, jedes Öffnen erzeugt ein neues Overlay.

**CSS (`assets/css/board-mode.css`):** `.cbd-board-overlay` mit
`user-select: none` und `-webkit-touch-callout: none` (Eingabefelder im
Overlay bekommen `user-select: text` zurück); `.cbd-board-canvas` mit
`-webkit-user-drag: none`. `-webkit-touch-callout` wirkt nur unter iOS –
unter Edge/Windows trägt allein der JS-Listener.

**Warum das Textfeld des Text-Werkzeugs sein Menü behält:**
`openTextInput()` hängt `textarea.cbd-board-text-input` an
`document.body`, also **außerhalb** des Overlays – der Listener erreicht es
nie. Ebenso liegen Klassen-Selektor und Lösch-Bestätigung am `body`.
**Wer eines davon ins Overlay verschiebt**, ist durch die Ausnahmeliste
trotzdem abgesichert, sollte aber Markierbarkeit von Dialogtext prüfen
(`user-select: none` erbt sich).

**Bekannte, bewusst offene Punkte (Review AP-1.rev, alle gering):**
1. `[contenteditable]` trifft auch `contenteditable="false"` – derzeit ohne
   Auswirkung, kein solches Element im Overlay.
2. Ein **Rechtsklick** auf die Zeichenfläche setzt einen Punkt-Strich, weil
   `onPointerDown` die Maustaste nicht prüft (vorbestehend, fällt ohne Menü
   stärker auf). **Erledigt seit 3.1.137 (#7149, Regel 5 der
   Zeigerverwaltung, siehe unten).**
3. Auf echtem Touch-/Stiftgerät ist die Wirkung bei Planabschluss der
   Phase noch nicht geprüft (nur Maus + synthetische Ereignisse auf der
   Testinstallation). **Stand 3.1.137:** weiter nur synthetisch geprüft;
   die Abnahme am iPad mit Apple Pencil (Safari und Edge) liegt beim
   Betreiber, Checkliste in `PLAN-Rueckmeldungen-Blockverweis-iPad-Tafel-Darkmode-Formeln.md`,
   AP-2.doc. Bis zur Rückmeldung gilt das Verhalten am Gerät als
   unbestätigt.

### Schreiben auf Tablets: Zeigerverwaltung, Stift-Vorrang, iOS-Gesten (#7149)

Rückmeldung #7149 (iPad, iPadOS 18, Edge iOS = WebKit): Mit aufliegender
Hand brachen Pencil-Striche ab, der Handballen mischte sich ein, Markierung/
Lupe/Zoom schlugen auf die Seite durch, der PDF-Knopf lag über bzw. unter
der Tafel und das Zeichnen wurde mit vielen Strichen zäh. Umgesetzt im
Vorhaben `PLAN-Rueckmeldungen-Blockverweis-iPad-Tafel-Darkmode-Formeln.md`,
Phase 2 (nur `assets/js/board-mode.js` und `assets/css/board-mode.css`,
kein PHP). **Alles Folgende muss beim Umbau der Tafel (Elementmodell/Lasso,
`PLAN-Rueckmeldungen-Klassenmodus-und-Tafel-Lasso.md`, AP-4.3 ff.) erhalten
bleiben.**

**Zeigerverwaltung (Kommentarblock „Zeigerverwaltung (#7149) - bitte nicht
vereinfachen" über `onPointerDown`).** Sechs Regeln:
1. Genau EIN zeichnender Zeiger: `this.drawingPointerId` (+
   `drawingPointerType`). `onPointerMove`/`onPointerUp` wirken nur für
   diese ID; alle anderen Zeiger beeinflussen den Strich nicht.
   `activePointers` ist nur noch Buchführung und entscheidet nichts.
2. **Stift-Vorrang (Entscheidung E5, ohne Schalter):** Sobald in der Sitzung
   einmal `pointerType === 'pen'` auftrat (`stiftGesehen`), startet `touch`
   weder Strich noch Radierer noch Textfeld – nur noch Zwei-Finger-Zoom.
   Gilt je Öffnen der Tafel (Reset in `_openOverlay` UND `destroy`). Ohne
   Stift zeichnet ein Finger wie früher (Smartboards). Restrisiko R3: meldet
   ein Smartboard Touch fälschlich als `pen`, zeichnen Finger dort nach dem
   ersten Kontakt nicht mehr – Abhilfe wäre ein Schalter in der Toolbar
   (Fix-AP, nur bei entsprechender Rückmeldung).
3. Ein Stift übernimmt einen laufenden FINGER-Strich (Ballen setzte vor dem
   ersten Stiftkontakt auf); der Finger-Teilstrich wird verworfen
   (`_strichVerwerfen()`), nicht gespeichert.
4. Pinch/Zoom nur aus Touch-Zeigern (`_pinchPointers`); Stift-IDs kommen
   nie hinein. Er startet nicht, solange Stift oder Maus zeichnen. Zeichnet
   ein Finger und kommt ein zweiter dazu, wird der Finger-Strich verworfen
   und der Zoom gestartet (wie früher).
5. Nur `e.button === 0` startet etwas: Rechts-/Mittelklick zeichnen keinen
   Punkt mehr (erledigt Befund G3 bzw. Schritt 10 von AP-4.3 des
   Vorgängerplans). **Bewusste Folge (Review G8):** Auch ein Stift mit
   gedrückter Seitentaste bzw. das Radierende von Surface-/Windows-Stiften
   (`button` 2 bzw. 5) zeichnet nicht mehr; früher zeichneten diese mit dem
   aktiven Werkzeug. Der Apple Pencil liefert `button 0` und ist nicht
   betroffen.
6. `pointerleave` beendet einen Strich nicht, solange der Canvas die
   Zeiger-Erfassung (`setPointerCapture`) für diesen Zeiger hält (der Aufruf
   steckt in `try/catch`, weil er bei synthetischen Zeigern wirft). Ohne
   Erfassung wie bisher. `pointercancel` übernimmt den Strich (nicht
   verwerfen).

**iOS-Gestensperre (E6/E7).** `_openOverlay` setzt die Klasse
`cbd-board-offen` an `<html>` und hebt eine bestehende Markierung auf
(`getSelection().removeAllRanges()`, in `try`); `destroy()` entfernt sie –
einziger Abbaupfad. CSS (`board-mode.css`, Abschnitt „iOS-GESTENSPERRE"):
`user-select:none`, `-webkit-touch-callout:none`, `overscroll-behavior:none`
an `html`/`body`; Overlay `touch-action:none`; Bedienelemente
`touch-action:manipulation`; Inhaltshälfte `.cbd-board-content`
`touch-action:pan-y` (Scrollen bleibt); Eingabefelder und
`.cbd-board-text-input` bekommen `user-select:text` zurück. Warum an
`html`/`body`: WebKit ignoriert `user-select` am Overlay allein teilweise.
JS (`bindEvents`, alle in `boundHandlers`, Entfernen in `unbindEvents()`):
`touchstart`/`touchmove` am `.cbd-board-canvas-area` mit `{passive:false}`
und `preventDefault()`, `selectstart` am `document` und `dblclick` am
Overlay; Ausnahme jeweils über `_istEingabefeld()`
(`input, textarea, select, [contenteditable="true"], [contenteditable=""]`,
Textknoten → Elternelement). `dblclick`-`preventDefault` ist praktisch
wirkungslos (Review G4); die Sperre leisten `selectstart` und CSS.

**Ausgeblendete schwebende Knöpfe.** `html.cbd-board-offen` blendet
`#cbd-pdf-export-fab`, `.cbd-notes-manager-button` und `.sidebar-toggle-btn`
(Navigationsknopf des Themes; der Selektor steht nur im Plugin-CSS) mit
`display:none !important` aus. Der Fragenwand-Knopf hat seine eigene Regel
(`body:has(.cbd-board-overlay)` in `fragenwand.css`). Bewusst NICHT
ausgeblendet: `.cbd-toast`, `.cbd-live-hinweis`, `.fos-meldung-fenster`.
**Neuer schwebender Seitenknopf → hier eintragen**, sonst liegt er über
oder unter der Tafel und ist markierbar.

**Stapelordnung (Review G10).** Overlay-z-index ist `1000000`; Glossar-
Tooltip/-Sidebar und `.cbd-board-confirm-overlay` (Lösch-Bestätigung,
Klassen-Selektor) liegen auf `1000001`. `1000000` haben auch das
Blockverweis-Modal (`blocks/block-reference/style.css`), der
Behandelt-Dialog (`cbd-frontend-clean.css`) und die Fragenwand-Overlays
(`fragenwand.css`). Diese gewinnen über der Tafel **nur durch die
DOM-Reihenfolge**: Sie werden erst beim Öffnen/Klick an das Ende von
`body` gehängt. **Wer solche Elemente künftig vorab ins DOM legt, muss
über 1000000 gehen**, sonst liegen sie unter der Tafel.

**Inkrementelles Zeichnen (E8).** `onPointerMove` zeichnet nur das neue
Stück (`_segmentZeichnen(stroke, von, punkte)`), nicht mehr alles
(`redrawAllStrokes()` war O(Striche×Punkte) je Ereignis: ~27 ms bei 500
Strichen, jetzt ~0,7 ms). Punkte kommen über `_punkteAusEreignis()` inkl.
`getCoalescedEvents()` (Feature-Erkennung; die Liste enthält das Ereignis
selbst als letzten Eintrag); der Strich-Radierer prüft wie bisher nur den
letzten Punkt. `_segmentZeichnen` setzt alle Linienparameter je Aufruf neu
und überlebt damit ein `resizeAllCanvases()` mitten im Strich. In
`onPointerUp` läuft EINMAL `redrawAllStrokes()` – das Endbild ist
pixelgleich zum bisherigen (gemessen 0 Pixel Abweichung; Zwischenstand
0,31 % wegen Kantenglättung an den Segmentgelenken).
**Entscheidung Textmarker:** Er wird ebenfalls inkrementell gezeichnet,
mit `globalCompositeOperation='destination-over'` (unter alles bereits
Gezeichnete), nicht `lighten` obenauf – sonst überdeckte der deckende
helle Marker beim Ziehen die Stiftstriche darunter (im Neuzeichnen liegt
er UNTER den Stiftstrichen). Einzige Abweichung bis zum Abheben: über
einem anderen Textmarker liegt der neue darunter statt per `lighten`
gemischt. Eigene Ebene oder O(n)-Neuzeichnen waren die Alternativen.
**Zeichenreihenfolge in `redrawAllStrokes()` (#7152, Hotfix 3.1.138) –
bitte nicht umstellen:** Textmarker (Pass 1, `lighten` untereinander)
→ Basisbild `baseImageObj` (`source-over`) → Stift (Pass 2) → Text
(Pass 3). Vorher lag das Basisbild (PNG einer wieder geöffneten Tafel
bzw. zurückgeholten Seite) UNTER dem Marker; der deckende, helle Marker
ersetzte per `lighten` jede dunklere Stelle und löschte so die alte
Schrift beim nächsten Neuzeichnen (`pointerup`). Das Basisbild-PNG hat
transparenten Grund (Tafelfarbe liegt auf eigener Ebene), der Marker
scheint also überall durch, wo das Bild leer ist, und liegt unter dessen
Schrift – bei heller wie dunkler Tafel. Das inkrementelle
`destination-over` hat den Marker schon immer unter das Basisbild gelegt;
Zwischenstand und Endbild stimmen jetzt überein. Ohne Basisbild ist der
Ablauf Zeile für Zeile der alte. **Hinweis für AP-4.3 (Elementmodell):**
Die Reihenfolge lautet Textmarker → Bild-Elemente → Striche → Texte, NICHT
Bild-Elemente zuerst – sonst kehrt #7152 zurück. **Bekannte Folge (G2):**
Ein im Basisbild bereits eingebrannter (deckender) alter Textmarker liegt
jetzt ÜBER einem neuen Marker an derselben Stelle statt per `lighten`
gemischt (gemessen gelb alt über grün neu → 255,255,201); die Schrift
bleibt in jedem Fall sichtbar. Das Problem verschwindet für neue Tafeln,
sobald Marker Elemente sind (Phase 4, AP-4.3). Der Punkt-Radierer
(#7152 Teil 2: Gelöschtes kehrt zurück) ist bewusst unberührt und wird in
Phase 4 vektoriell gelöst.

**Niedrige Bildschirmhöhe (AP-2.4).** `@media (max-height: 500px)` in
`board-mode.css` (Abschnitt „NIEDRIGE BILDSCHIRMHÖHE", nach dem
`max-width:768px`-Block): Kopfzeile 32 px, Toolbar einzeilig
(`nowrap`, `overflow-x:auto`, `touch-action:pan-x`), Knöpfe mind. 32 px.
Bei 1141×253: Zeichenfläche 130 → 175 px; 1366×768 und 820×1180
unverändert. `visualViewport` `resize` ruft gedrosselt (100 ms)
`resizeAllCanvases()`, falls sich die Containergröße geändert hat
(`boundHandlers.viewportResize`, Timer in `unbindEvents()` gelöscht; laut
Review G5 neben dem `ResizeObserver` redundant, aber leckfrei).
**Grenze:** iOS Safari verkleinert bei eingeblendeter Tastatur den
Layout-Viewport nicht (nur den visuellen); das `position:fixed`-Overlay
kann dann unter die Tastatur reichen. Mitführen der Overlay-Höhe an
`visualViewport.height` ist nicht umgesetzt (Kandidat Fix-AP, falls die
Abnahme es zeigt). Smartphone quer (`max-width:768px` UND
`max-height:500px`) behält die Zeilenaufteilung des Mobil-Blocks.

**Prüfwerkzeuge (nicht im ZIP – `create-plugin-zip.js` hat eine
Positivliste ohne `tools/`).**
- `tools/test-board-zeiger.html` mit `tools/test-board-zeiger.js`
  (Testlogik) und `tools/test-board-zeiger-zaehler.js` (Listener-Zähler,
  vor `board-mode.js` geladen). Extern, weil die CSP der Testinstallation
  Inline-Skripte blockiert. Spielt per synthetischen `PointerEvent`s die
  Szenarien A–E, Stift-Vorrang je Öffnen, Rechts-/Mittelklick, Gestensperre,
  FABs, Listener-Lebenszyklus (3× Öffnen/Schließen: 0 Rest-Listener) und
  die Zeitmessung samt Pixelvergleich ab (seit #7152 **50 eigene Prüfungen**,
  seit Phase 4 insgesamt **105**, s. Abschnitt „Tafel-Elemente: Elementmodell
  v1“; von den 50 sind 10 zur Zeichenreihenfolge Textmarker/Basisbild; 4 davon asynchron über
  die echten Ladewege `loadFromCache` und `addPage`+`goToPage`). Das Ergebnis
  in `window.__zusammenfassung` steht deshalb erst NACH Abschluss der
  asynchronen Prüfungen (`window.__laufen()` liefert ein Promise).
  **Viewport VOR dem Laden fixieren (~1366×768):** ein Größenwechsel während
  des Laufs streckt das Basisbild (grüne Tafel rot), und die Prüfung
  „AP-2.3: Stift – Zwischenstand ≤ 1 %" hängt von der Fenstergröße ab (im
  schmalen Bereich rot, auch mit 3.1.137). Die Prüfung „ohne Basisbild
  pixelgleich zu 3.1.137" nutzt Toleranz 8 je Kanal, weil Chromium den
  Canvas nach mehreren `getImageData`-Rücklesungen von GPU- auf
  Software-Rasterung umstellt (nicht wegen `fillText` an sich); nach
  Aufwärmen sind neues Verfahren und Kopie von 3.1.137 bei Toleranz 0
  exakt 0 Pixel verschieden – die Toleranz verdeckt nichts. Aufruf:
  `http://fos.localhost:8080/wp-content/plugins/container-block-designer/tools/test-board-zeiger.html`
  (Dateien dorthin kopieren). Ergebnis in `window.__zusammenfassung` und
  `window.__ergebnisse`. **Cache-Falle:** nach dem Kopieren von
  `board-mode.js` einen Abfrage-Parameter an die Testseite hängen bzw.
  `fetch(…, {cache:'reload'})`, sonst läuft die alte Fassung. Die
  Zeitmessung braucht je Ereignis einen erzwungenen Rasterabgleich (1-px-
  `getImageData`); ohne ihn misst `performance.now()` nur das Aufzeichnen
  und die alte Fassung wäre „grün".
- `tools/test-board-layout.js`: auf der Testseite (oder jeder Seite mit
  `CBDBoardMode`) `await window.__tafelLayout()` liefert Boxen von
  Kopfzeile, Split, Inhalt, Zeichenfläche, Toolbar und Knöpfen. Zum
  Vergleich vorher/nachher bei 1366×768, 820×1180 und 1141×253.
- Grenzen: Synthetische Zeiger haben keine echte Erfassung
  (`pointerleave` mit Capture nicht prüfbar); echtes Finger-Scrollen unter
  `pan-y`, Lupe/Callout unter iOS und Tastaturverhalten sind am Agenten
  nicht prüfbar (Browser-Pane liefert nur Mausereignisse) – Betreiber-
  Abnahme am iPad.

**Bekannte Einschränkungen (Review AP-2.rev, alle gering):**
1. `img.onload` in `loadFromCache()`/`goToPage()` greift nach `destroy()`
   auf `drawingCtx === null` zu (TypeError in der Konsole, wenn die Tafel
   vor dem Laden des Hintergrundbilds geschlossen wird; vorbestehend).
2. _Erledigt in Phase 4 (3.1.139):_ Der Punkt-Radierer ist seit dem
   Elementmodell vektoriell und die Radierung bleibt (Abschnitt „Tafel-
   Elemente: Elementmodell v1“). Früher radierte er nur Pixel, und das
   nächste `redrawAllStrokes()` holte radierte Stellen zurück.
3. Das O(n)-Neuzeichnen beim `pointerdown` (einmal je Strich) blieb
   (G7): Bei vielen Strichen kostet jeder Strichbeginn ~27 ms (Desktop),
   auf älteren iPads mehr; der Strichanfang erscheint verzögert, Punkte
   gehen wegen der coalesced Events nicht verloren.
4. Fehlerpfad (G3): Wirft `_openOverlay` zwischen dem Setzen der Klasse und
   `bindEvents()`, bleiben Klasse und `overflow:hidden` stehen (wie früher
   schon für `overflow`).
5. Nur am Gerät prüfbar, deshalb in der Abnahme-Checkliste: Handballen mit
   zwei Kontaktpunkten zwischen zwei Strichen kann im Stift-Modus Zoom
   auslösen (G1); Tastatur/Fokus des Text-Werkzeugs bei Pencil-Tipp (G2);
   Scroll-Verkettung am Ende der Inhaltshälfte, ggf. eine Zeile
   `overscroll-behavior: contain` an `.cbd-board-content` (G6); Schieberegler
   in der wischbaren Leiste bei niedriger Höhe (G9).

**Testumgebungs-Falle:** Die lokale Testinstallation
(`fos.localhost:8080`) sendet eine strenge Content-Security-Policy
(`script-src 'self'`), die alle Inline-Skripte blockiert – u. a. die
Import-Map für `@wordpress/interactivity`. Der Knopf „Tafel-Modus" öffnet
dort deshalb gar nicht. Getestet wurde über den direkten Aufruf
`CBDBoardMode.open(containerId, html, '#ffffff', options)` – derselbe
Aufruf wie in `interactivity-fallback.js`.

## Tafel-Elemente: Elementmodell v1 (#7152, `PLAN-Rueckmeldungen-Klassenmodus-und-Tafel-Lasso.md`, Phase 4, 2026-10-12, Plugin 3.1.139)

Die Tafel (`board-mode.js`) hält Gezeichnetes nicht mehr als Pixel plus
`strokes[]`, sondern als **Liste von Elementen** (Striche, Textmarker-Striche,
Texte, Bild-Elemente). Eine wieder geöffnete Tafel ist deshalb Element für
Element bearbeitbar; der Punkt-Radierer ist vektoriell. Das Lasso (Phase 5)
baut auf diesem Modell auf.

### Das Format (Version 1)

Verbindlich im Plan, Abschnitt 4 „Elementmodell v1": `{"v":1,"breite":…,
"hoehe":…,"elemente":[…]}`. Elementtypen `strich` (`werkzeug` `pen` oder
`highlighter`, `farbe`, `breite`, `punkte [[x,y],…]`), `text` (`text`, `x`,
`y`, `farbe`, `breite` = Stiftbreite; Schrift `Math.round(16 + breite*4)` px,
Zeilenhöhe 1,2, `textBaseline 'top'`) und `bild` (`daten` = PNG-data-URL, `x`,
`y`, `b`, `h`). Koordinaten in CSS-Pixeln der Zeichenfläche, auf zwei
Nachkommastellen gerundet; IDs `e<Zahl>`. Unbekannte Felder fallen beim Prüfen
weg, ein ungültiges Element verwirft nur sich selbst (Ausnahme: ein
ungültiges optionales Feld `teile` verwirft nur dieses Feld, das Element
bleibt).

**Seit 3.1.143: optionales Feld `winkel`** bei `text` und `bild` (Lasso-Drehen,
Abschnitt „Drehen und Duplizieren" unten): Grad, Drehung um die linke obere
Ecke (x, y), positiv = im Uhrzeigersinn (Bildschirmsinn, wie `ctx.rotate()`),
normiert auf (-180, 180], auf 2 Stellen gerundet. 0 wird nie geschrieben —
unverdrehte Elemente sind byte-gleich zu vorher. `winkel` vorhanden, aber
keine Zahl (auch `null`) → Element ungültig (Browser `pruefeElement()` UND
Server `CBD_Classroom::elemente_winkel()`, gleiche Regel). Striche haben kein
`winkel`, ihre Punkte werden gedreht. Das Format bleibt `v:1`: **Rückweg auf
3.1.142** lässt `winkel` beim Prüfen still fallen — gedrehte Texte/Bilder
stünden in der Elementliste dann waagrecht, das PNG (maßgeblich, E7) zeigt sie
aber weiter gedreht, bis dort neu gespeichert wird.

**Ausgeliefert mit Plugin 3.1.149 (Phasen 1 bis 3 von
`Plan_Archiv/PLAN-Blocktext-Formatierung.md`, 2026-10-29): optionales Feld
`teile`** am Text-Element — fett, kursiv und
eigene Farbe für Abschnitte des Texts. Format und Prüfregel stehen im
eigenen Abschnitt „Formatierter Text: das Feld `teile`" unten. Phase 1
lieferte Datenhaltung und Darstellung auf der Tafel, Phase 2 den ersten
Erzeuger: „Text auf die Tafel" übernimmt fett, kursiv und Farbe aus dem
Block und lässt sie im Bearbeitungsfeld der Vorschau ändern. Phase 3 den
zweiten: „Text bearbeiten" für einen einzelnen gewählten Text (Knopf in der
Auswahlleiste, `textErsetzen()`, Fenster `cbd-board-text-bearbeiten`; eigener
Abschnitt „Text bearbeiten" unten).

**Das PNG bleibt die maßgebliche Darstellung (E7).** Schüleransicht,
Live-Aktualisierung (Klassenpuls), Blockanzeige und PDF-Export lesen
ausschließlich das PNG (`drawing_data` bzw. `localStorage['cbd-board-<id>']`)
und wissen nichts von Elementen. Bei jedem Speichern entsteht das PNG aus den
Elementen neu; die Elementliste ist eine ZUSÄTZLICHE Bearbeitungsquelle. Im
Abschnitt „PDF-Export: Tafelbilder und eigene Notizen" gilt weiter: der Export
liest nur das PNG, nie `-elemente`/`elemente_data`.

### Module und Dateien

- `assets/js/board-elemente.js` – reines, DOM-freies Modul
  `window.CBDBoardElemente` (Prüfen, Umwandeln, Rahmen, Lasso-Test, Verschieben,
  Radieren, Skalieren, Serialisieren, `abdruck`/`verpacke`/`entpacke`; seit
  Phase 1 des Vorhabens „Formatierter Text" außerdem das Feld `teile` mit
  `schrift`, `zeilenTeile`, `teileZusammenlegen`). Lädt vor `board-mode.js`
  (`class-cbd-style-loader.php`). **Kein Zugriff auf Dokument,
  `localStorage` oder Canvas – auch nicht in Kommentaren**, der Harnisch
  prüft den Quelltext darauf.
- `assets/js/board-mode.js` – Zustand `this.modell`, `this.undoStapel`,
  `zeichneModell()` (Alias `redrawAllStrokes()`), Speichern/Laden, die eine
  Messfunktion `_textMass()` (siehe „Formatierter Text: das Feld `teile`");
  seit Phase 2 des Vorhabens „Formatierter Text" auch Leser, Bearbeitungsfeld
  und Einfügen von „Text auf die Tafel" (`_blocktextLesen`, `_textFeldBauen`,
  `_textFeldLesen`, `_blocktextMitTeilen`, `_imHellmodus`); seit Phase 3
  „Text bearbeiten" (`_einGewaehlterText`, `auswahlTextBearbeiten`,
  `_textBearbeitenSchliessen`, `_textFeldMarkeAmEnde`, `textErsetzen` samt
  `_textErsetzenInhalt`, `_textErsetzenKuerzen`, `_textErsetzenUmbrechen`)
  und der zweistufige Leistenplatz in `_blocktextVerteilen` /
  `_auswahlLeisteHoeheText(mitEinText)`.
- `assets/js/board-blocktext.js` – reines, DOM-freies Modul
  `window.CBDBoardBlocktext` (Absätze, Umbruch, Verteilung, Farben; seit
  Phase 2 acht Funktionen, Absätze auch mit `teile`, siehe „Blocktext auf die
  Tafel", Unterabschnitt „Modul `board-blocktext.js`").
- `includes/class-cbd-classroom.php` – `pruefe_elemente_json()` (mit
  `elemente_winkel()` und `elemente_teile()`), `elemente_huelle()`,
  `elemente_aus_huelle()`, `ajax_save_drawing()`, `ajax_load_drawing()`.
- `assets/css/board-mode.css` – seit F13 auch die beiden Darkmode-Filter der
  Tafel (Abschnitt „Tafelmodus im Darkmode"); seit Phase 2 das Bearbeitungsfeld
  `.cbd-board-blocktext-feld` und die Formatleiste
  `.cbd-board-blocktext-format` (Abschnitt „BLOCKTEXT AUF DIE TAFEL"); seit
  Phase 3 die Sichtbarkeit des Knopfs „Text bearbeiten"
  (`.cbd-board-auswahl-nur-ein-text` / `--ein-text`, 12 Zeilen; das Fenster
  selbst nutzt die vorhandenen Regeln).
- `assets/js/personal-notes-manager.js` – Export/Import/Löschen/Zählung.

### Speicherorte

| Weg | Wo | Was |
|---|---|---|
| Klassen-Tafel (Server) | Spalte `{prefix}cbd_drawings.elemente_data` (`longtext NULL`) | Hülle (s. u.); nur von `ajax_save_drawing()` geschrieben, nur von `ajax_load_drawing()` gelesen (Lehrer: Nonce + `cbd_edit_blocks` + `can_access_class()`). Alle anderen Abfragen der Tabelle nennen ihre Spalten ausdrücklich – Schüler- und PDF-Pfade bekommen **nie** Elemente. |
| Eigene Notizen (lokal) | `localStorage['<PNG-Schlüssel>-elemente']`, also `cbd-board-<id>-elemente` bzw. `cbd-board-<id>:pN-elemente` | Hülle; Begleitschlüssel wie `-bgcolor`/`-classid`. |
| Mehrseitig, im Speicher | `pageCache[i] = {png, modell}` | Eigene Kopie der Liste je Seite, Undo-Stapel je Seite leer. |

**Speicherhülle (AP-4.fix2):** Gespeichert wird `{"png":"<Abdruck des PNG>",
"modell":<Modell v1>}`. Server: `md5(drawing_data)`; lokal:
`CBDBoardElemente.abdruck()` = `<Länge>-<FNV-1a 32 Bit, 8 Hex>` (synchron,
ES5 ohne `Math.imul`; `crypto.subtle` ist asynchron und auf `http://` nicht
verfügbar; ~50 ms für ein 3-MB-PNG). **Zweck:** Eine ältere Plugin-Version
(Rollback auf 3.1.138) schreibt nur das PNG und lässt die Liste stehen. Nach
erneutem Einspielen passt der Abdruck nicht mehr zum PNG → die Liste gilt als
veraltet, das aktuelle PNG wird als Bild-Element geladen (E10), das nächste
Speichern legt eine frische Hülle an. Werte ohne Hülle (Phase-4-Testbestände)
und kaputte Hüllen gelten genauso als ungültig. Der Server schickt dem
Browser nur das nackte Modell (Prüfung von Kopf und Ende per `strncmp`, ohne
die Liste zu dekodieren). md5/FNV sind „gleich oder geändert", keine
Fälschungssicherung.

### Alte Tafeln: ein Bild-Element (E10)

PNG ohne passende Elementliste wird beim Laden EIN Element `bild` (0/0, volle
Fläche). Es ist als Ganzes verschieb-/löschbar (Phase 5); der **Punkt-Radierer
radiert in seinem Bitmap** (Offscreen-Canvas in Quellauflösung,
`destination-out`, beim Abheben neues Element mit `toDataURL`), der
**Strich-Radierer ignoriert Bild-Elemente** (er löschte sonst mit einer
Berührung die ganze alte Tafel). Zeichenreihenfolge in `zeichneModell()`
(**bitte nicht umstellen, #7152**): Textmarker → Bild-Elemente → Stift → Text.

### Radierer, Undo, Streckung

- **Punkt-Radierer (E11) ist vektoriell:** `radiereKreis` schneidet aus
  Strichen die Teile im Radierkreis heraus (Segment-Kreis-Schnitt) und teilt
  den Strich in mehrere Striche; Radius `r + breite/2`, Zwischenpunkte im
  Abstand `r/2`; Texte, deren Rahmen den Mittelpunkt enthält, werden
  gelöscht. Behebt den Altfehler „Punkt-Radierung kehrt nach Rückgängig oder
  Strich-Radieren zurück".
- **Strich-Radierer misst zum Linienzug** (`_abstandZumLinienzug`), nicht nur
  zu den Stützpunkten – sonst sind lange Segmente in der Mitte nicht
  treffbar.
- **Undo als Momentaufnahme (E12):** `merkeZustand()` legt vor jeder
  verändernden Geste eine flache Kopie der Elementliste auf einen Stapel
  (`UNDO_MAX` 50; Elemente selbst werden nie verändert). Strich/Textmarker
  werden beim ÜBERNEHMEN in `onPointerUp` gemerkt, Radiergesten erst beim
  ersten Treffer (`_merkeEinmal`).
- **Streckung (E13):** Beim Laden werden Elemente auf die aktuelle
  Zeichenfläche gestreckt (x mit `cssWidth/breite`, y mit
  `cssHeight/hoehe`; Strichbreite und Schrift mit dem Mittel beider
  Faktoren). Gespeichert wird mit den AKTUELLEN `cssWidth/cssHeight` – wer in
  einem schmalen Fenster speichert, rundet die ganze Tafel auf diese Größe.

### Größen und Grenzen (Betrieb!)

- **Serverseitig:** `CBD_Classroom::ELEMENTE_MAX_BYTES` = 8 000 000 (Größe
  nach `wp_unslash`) und `ELEMENTE_MAX_PUNKTE` = 100 000 (vorab geschätzt mit
  `substr_count($text, '[')`, billig, vor `json_decode`). Darüber:
  `pruefe_elemente_json()` liefert `false` → es wird NUR das PNG gespeichert,
  `elemente_data` bleibt/wird NULL, die Antwort trägt `elemente_verworfen:
  true`, der Client zeigt „Nur als Bild gespeichert". Das PNG hat immer
  Vorrang (E7): Scheitert das Schreiben aus IRGENDEINEM Grund (z. B.
  `max_allowed_packet`) mit Liste, wird einmal mit `elemente_data = NULL`
  wiederholt (nicht weglassen, sonst bliebe eine ältere Liste neben dem neuen
  PNG stehen).
- **Speicherbedarf (F1):** Die Prüfung brauchte ursprünglich ~33 MB je MB
  Strich-JSON; sie arbeitet jetzt Element für Element (Spitze an der
  100 000-Punkte-Grenze ~26 MB, darüber ~4 MB). Gemessen auf der
  Testinstallation (echte `admin-ajax.php`, 128M festgehalten): vorher 4 MB
  Strich-JSON → Fatal und PNG verloren, nachher bis 7,8 MB ≤ 38 MB Spitze.
  **`memory_limit` der Testinstallation ist effektiv 256M:** UpdraftPlus
  hebt es beim Laden von `admin-ajax.php` auf `WP_MAX_MEMORY_LIMIT` an. Auf
  der Produktion im KAS nachsehen, ob das gleich ist; die Grenzen sind für
  128M ausgelegt.
- **Client (nur Server-Weg):** `board-mode.js` hat dieselbe Konstante
  `ELEMENTE_MAX_PUNKTE` (Helfer `klammerZahl()`); darüber wird `''` gesendet
  (spart Upload und Serverlast). Der Harnisch prüft, dass JS- und
  PHP-Konstante gleich sind – nur gemeinsam ändern. Lokal begrenzt die Quota,
  keine Punktgrenze.
- **Lokal (F3, E9):** Der `localStorage` hat ~5 MB je Herkunft, geteilt mit
  der ganzen Website. Ein wieder geöffnetes altes PNG steckt als
  Bild-Element ein zweites Mal in `-elemente` (bis zu doppelter Bedarf).
  `saveToCache()` schreibt das PNG über `_pngLokalSchreiben()`: scheitert
  `setItem`, werden zuerst die `-elemente`-Schlüssel ANDERER Notizen/Seiten
  entfernt (entbehrlich, das PNG ist maßgeblich), dann ggf. die eigene alte
  Liste, jeweils mit erneutem Versuch. PNGs anderer Notizen werden nie
  angetastet. Scheitert alles, bleibt der alte Stand unverändert und die
  Statusanzeige meldet **„Nicht gespeichert – Speicher voll"**. Scheitert nur
  der Elementschlüssel: PNG bleibt, Status „Nur als Bild gespeichert". **Die
  Meldung ist beim Speichern über `close()` praktisch unsichtbar** (das Overlay
  verschwindet nach 200 ms); sichtbar ist sie beim Seitenwechsel innerhalb der
  Tafel. Ein dauerhafter Hinweis (Toast) wäre ein eigenes Folge-AP.

### Spalte `elemente_data`: Anlage und Selbstheilung (R5)

Dreifach abgesichert, weil dbDelta bei diesem Projekt keine Spalten
nachträgt: (1) `CBD_Schema_Manager::get_required_columns()` +
`ensure_columns()`; (2) `run_updates()` in `container-block-designer.php`
ruft `ensure_columns()` für `from_version < '3.1.139'` – bewusst 3.1.139 (=
die Phase-4-Version, weil 3.1.138 der Hotfix #7152 ist; eine zu HOHE Schwelle
schadet nicht, eine zu niedrige ließe die Spalte fehlen; AP-4.doc hat sie
gegen die ZIP-Version geprüft); (3) `ajax_save_drawing()` heilt eine fehlende
Spalte selbst (erkennt „Unknown column 'elemente_data'" in `$wpdb->last_error`,
ruft `ensure_columns()` einmal und wiederholt; gelingt das nicht: nur PNG +
`elemente_verworfen`). „Container Designer → Datenbank reparieren" meldet die
Spalte ebenfalls. **Selbstheilung am echten MariaDB belegt (AP-4.doc):** Spalte
gedroppt, Option `cbd_plugin_version` auf 3.1.139 gelassen, als Lehrperson
gespeichert → Spalte wieder da, Antwort ohne `elemente_verworfen`.

### Export, Import, Zählung (`personal-notes-manager.js`, `board-mode.js`)

Der Präfixfilter `cbd-board-` erfasst `-elemente` automatisch (Export enthält
ihn, „Alle löschen" löscht ihn). **Gezählt** („N Notizen") werden nur Notizen:
ohne `-elemente`, `-bgcolor`, `-classid` und `cbd-board-pagecount-`
(`istNotizSchluessel()` bzw. `istTafelSchluessel()`, gleiche Regel in beiden
Dateien). Importiert eine ältere Exportdatei eine Notiz OHNE `-elemente`,
wird ein lokal vorhandener `-elemente`-Schlüssel derselben Notiz entfernt –
sonst überdeckte die alte Liste das importierte PNG. Die Hülle wird beim
Export/Import als undurchsichtiger Wert mitgenommen.

### Rollback (präzisiert nach AP-4.fix2)

Rückweg = altes Plugin-ZIP (3.1.138) einspielen. Die Spalte `elemente_data`
und lokale `-elemente`-Schlüssel dürfen stehen bleiben; **ein Rückbau ist
nicht nötig und auch keine SQL-Anweisung.** Die alte Version schreibt nur das
PNG; wird Phase 4 später erneut eingespielt, erkennt der Abdruck die
veralteten Listen, das neuere PNG gilt (als Bild-Element), Zeichnungen aus der
Zwischenzeit gehen nicht verloren. Ein Byte für Byte unverändert wieder
gespeichertes PNG behält seine Liste (sie passt ja). Verloren ginge nur die
Einzelbearbeitbarkeit der in der Zwischenzeit gezeichneten Striche – sie sind
dann Teil des Bild-Elements.

**Rückweg bei optionalen Feldern (`winkel`, `teile`):** Eine ältere Version
lässt ein ihr unbekanntes optionales Feld beim Prüfen still fallen; das
Element bleibt. Beim Rückweg auf 3.1.147 verliert ein formatierter Text
deshalb beim Laden (Browser) bzw. beim nächsten Speichern (Server) nur die
Formatierung (`teile`), der `text` bleibt vollständig (F1). Der Rückweg auf
3.1.148 (ohne „Text bearbeiten") verliert gar nichts: Mit „Text bearbeiten"
geänderte Texte sind gewöhnliche Text-Elemente mit `teile`, die 3.1.148 kennt.
Einzelheiten im Abschnitt „Formatierter Text: das Feld `teile`".

### Prüfharnische (nicht im ZIP – `tools/` fehlt in der Positivliste)

| Aufruf | Prüft | Stand |
|---|---|---|
| `node tools/test-board-elemente-js.js` | Modul `board-elemente.js` ohne Browser | **363 Prüfungen**, seit Ende Phase 1 des Vorhabens „Formatierter Text" unverändert, auch in Phase 2 und 3 (266 bis 3.1.147, davon seit 3.1.143 Gruppe 11 Drehen/Kopieren/`winkel`, seit 3.1.144 Gruppe 12 Textgröße; dazu 97 aus Gruppe 13 „teile") |
| `php tools/test-board-elemente.php` | Serverseite (Stubs, ohne WordPress): Prüfung, Grenzen, Speicherspitze, Hülle, Selbstheilung, Rückfall, `winkel` (G), Textgröße (H), `teile` (I) | **239 Prüfungen**, seit Ende Phase 1 unverändert, auch in Phase 2 und 3 (Phase 3 ändert keine PHP-Datei; 130 in A–H bis 3.1.147, dazu 109 aus Abschnitt I „teile", dieselbe Fallliste wie die JS-Gruppe 13) |
| `node tools/test-notizen-manager-js.js` | `personal-notes-manager.js` (Mini-DOM im `vm`) | 34 Prüfungen |
| `node tools/test-board-blocktext-js.js` | Modul `board-blocktext.js` ohne Browser (Blocktext auf die Tafel, seit 2026-10-28): Formelumwandlung inkl. Bestandslauf über `tools/fixtures/blocktext/formeln.json`, Absätze, Umbruch, Verteilung, Farbe; seit Phase 2 des Vorhabens „Formatierter Text" auch Absätze mit `teile` (`umbrechenTeile`, `verteile` mit Objekten, `lesbareLauffarbe`, Surrogatpaare) | **346 Prüfungen**, Stand Ende Phase 2, in Phase 3 unverändert (242 bis 3.1.147, davon seit AP-2.fix1 Gruppe 10 `flaecheUnter`; dazu 104 aus den Gruppen 11–14; Gruppe 3 prüft seitdem genau acht statt sechs Funktionen) |
| `tools/test-board-zeiger.html` im Browser | `board-mode.js` mit synthetischen PointerEvents | **334 Prüfungen**, Stand Ende Phase 3 des Vorhabens „Formatierter Text" (296 bis Ende Phase 2; dazu 38 neue in `test-board-format.js`: 12 aus AP-3.1 (Knopf „Text bearbeiten", `textErsetzen`), 14 aus AP-3.2 (Fenster; eine davon asynchron über `window.__zusatzTestsAsync`), 6 aus AP-3.fix1 (Leistenplatz, Obergrenze) und 6 aus AP-3.fix2 (Umbruchregel F12a, Teilgrenzen im Surrogatpaar); die HTML-Seite selbst blieb unverändert, `test-board-format.js` hat damit 52 Prüfungen). Die 296 setzen sich so zusammen: 232 bis Ende Phase 1; dazu 64 neue in `test-board-blocktext.js`: 19 Formatierung lesen (AP-2.1), 13 formatiert einfügen (AP-2.3), 17 Bearbeitungsfeld (AP-2.4), 7 Darkmode lesen (AP-2.fix1), 8 Robustheit des Felds (AP-2.fix2). Die 232 setzen sich so zusammen: 218 bis 3.1.147 und 14 aus `test-board-format.js`, 13 aus AP-1.3 und eine aus AP-1.fix1; die Datei lädt nach `test-board-textgroesse.js` und vor `test-board-blocktext.js`. Die 218 setzen sich so zusammen: 160 bis 3.1.145, davon 12 aus `test-board-drehen.js` und 5 aus `test-board-textgroesse.js`; dazu 58 aus `test-board-blocktext.js`, davon 4 seit dem Folge-AP G9; Aufteilung bis 3.1.142: 50 eigene seit #7152 + `test-board-modell.js` 23 + `test-board-speichern.js` 32 + `test-board-lasso.js` 34 + `test-board-standard.js` 4). Muss über den Webserver laufen (Fixtures per `fetch`), Wartezeit eher 15–20 s |
| `php tools/check-php74.php` | PHP-7.4-Kompatibilität | muss OK sein |

Prüfseite: Viewport VOR dem Laden auf ~1366×768, nach dem Laden 15–20 s
warten und `window.__zusammenfassung` direkt lesen. **`window.__laufen()`
NICHT aufrufen** – es startet die Prüfungen ein zweites Mal im selben
Dokument und liefert verfälschte Zahlen (Befund AP-4.doc).
Cache-Falle: nach dem Kopieren geänderter Skripte `fetch(…, {cache:'reload'})`.
**Drei seltene Ausreißer im ausgeblendeten Browser-Bereich (Fernsteuerung),
alle Zeitüberschreitungen – nicht vom Code:**
1. „AP-5.1: ESC ohne Auswahl schließt die Tafel wie bisher" meldet
   gelegentlich eine Zeitüberschreitung von 2000 ms, mit dem Folgefehler
   „AP-5.2: Zwischenstand folgt dem Ziehen … getBoundingClientRect von null"
   (dann zwei Prüfungen weniger als die Sollzahl; in AP-1.fix1 einmal in vier
   Läufen, beim Neuladen mit neuem Abfrageparameter nicht wiederholt).
2. „AP-4.fix1: Server – mehr als 100 000 Punkte: keine Liste senden, ‚Nur als
   Bild gespeichert‘" (`tools/test-board-speichern.js`) wartet 2000 ms auf den
   Status und sieht dann `""`. Trat seit AP-2.3 vereinzelt auf (zwei von neun
   Läufen, einmal in AP-2.fix1), auch bei unverändertem `board-mode.js`; die
   Prüfung baut ein Modell mit über 100 000 Punkten, das den Zeitgeber knapp
   macht. Beim Neuladen jeweils grün.
3. „AP-4.4: Server – elemente_verworfen → ‚Nur als Bild gespeichert‘"
   (ebenfalls `tools/test-board-speichern.js`) meldet `Status ""` statt des
   Hinweises – dieselbe Zeitüberschreitung wie bei Punkt 2. Erstmals im
   Basislauf von AP-3.1 vor jeder Änderung, in AP-3.3 zweimal hintereinander
   beim Neuladen der Prüfseite (der dritte Lauf war grün). Beim Neuladen
   grün.
Die drei Prüfungen haben nichts mit Text zu tun; vermutete Ursache ist
Zeitempfindlichkeit im ausgeblendeten Bereich. **Bei einem einzelnen
Ausreißer neu laden (neuer Abfrageparameter), nicht den Code verdächtigen** –
tritt er wiederholt auf, untersuchen.
Die Mutationsprobe des Moduls (Kopie per Umgebungsvariable
`CBD_ELEMENTE_DATEI`) hat alle wesentlichen Mutationen erkannt.

### Bekannte, bewusst offene Punkte (Review AP-4.rev)

1. **G2 Textkürzung:** JS kürzt Texte nach UTF-16-Einheiten, PHP nach
   Codepoints; ein bei 5000 halbiertes Surrogatpaar (Emoji an der Grenze)
   lässt `json_decode` scheitern → ganze Liste `elemente_verworfen`, PNG
   bleibt. Nur bei Texten über 5000 Zeichen. Seit dem Feld `teile` kommt
   hinzu, dass der Server bei Emoji-Texten über 5000 Einheiten `teile`
   behält, der Browser sie beim Laden verwirft (Review AP-1.rev, B2; Abschnitt
   „Formatierter Text: das Feld `teile`", „Bekannte Einschränkungen").
2. **G3 (vorbestehend, nicht Phase 4):** `removeFromCache()` nutzt immer
   `'cbd-board-' + containerId` ohne Seitensuffix und ohne `stableContainerId`
   – „Zeichnung löschen" auf Seite N trifft den Schlüssel von Seite 0.
   Folge-AP außerhalb dieses Plans.
3. **G5(b):** `saveToServer()` bricht bei `isSaving` still ab (vorbestehend);
   schnelles Blättern oder `close()` direkt nach einem Seitenwechsel kann das
   Speichern der verlassenen Seite überspringen. Folge-AP (Warteschlange
   statt Verwerfen).
4. **fix1(a):** `ajax_save_drawing()` meldet seit jeher Erfolg, auch wenn das
   Schreiben des PNG selbst scheitert (Rückgabe wird am Ende nicht geprüft).
5. Texte mit vielen `[` zählen bei der Punkt-Grenze mit (überzählt nur;
   schlimmstenfalls „Nur als Bild gespeichert").
6. Bild-Element, dessen Bild beim Speichern noch nicht geladen ist, fehlt im
   PNG (Altverhalten); Rundung auf die Fläche beim Speichern ist gewollt.
7. Nur mit synthetischen Ereignissen und Maus geprüft – **Abnahme am echten
   Stift-/Touchgerät (Smartboard, iPad) steht aus.**

### Betreiber-Hinweise vor dem Live-Upload (Plugin 3.1.139)

1. **Datenbanksicherung im KAS** (mindestens `<prefix>cbd_drawings`); die
   Änderung ist additiv und nullbar (R11).
2. **ZIP der laufenden Version aufbewahren** (`container-block-designer-v3.1.138.zip`).
3. **`memory_limit` und `max_allowed_packet` der Produktion** im KAS nachsehen
   und notieren (die Grenzen oben sind für 128M ausgelegt; die Testinstallation
   läuft durch UpdraftPlus mit 256M).
4. Nach dem Upload **eine beliebige Seite aufrufen** (legt die Spalte an über
   `run_updates()`), dann Kurzabnahme am echten Gerät: Klassen-Tafel zeichnen,
   schließen, neu laden, einzelnen Strich radieren; eine alte Tafel öffnen →
   als Ganzes da, Punkt-Radierer radiert hinein.
5. Die Hotfix-Version 3.1.138 (Textmarker) ist in diesem ZIP enthalten.

### Lasso-Werkzeug (Phase 5, 2026-10-12, Plugin 3.1.140)

Ein eigenes Werkzeug in der Tafel-Leiste (`data-tool="lasso"`, Dashicon
`dashicons-image-crop`, Titel „Auswählen (Lasso)") wählt Elemente per
Freihand-Umrandung aus; die Auswahl lässt sich verschieben und löschen.
Funktioniert in neuen UND wieder geöffneten Tafeln, weil es nur auf dem
Elementmodell oben arbeitet. Speicherung ohne eigenen Weg: über
`saveDrawing()` → `saveToServer()`/`saveToCache()` (PNG + Hülle, Phase 4).

**Auswahlregel (E14, `CBDBoardElemente.waehleImLasso()`):** Ein Strich ist
gewählt, wenn ≥ 50 % seiner Punkte im Lasso-Polygon liegen; Text und Bild,
wenn der Mittelpunkt ihres Rahmens im Polygon liegt. Ein altes Tafelbild
(EIN Bild-Element) wird also durch Umranden seiner Mitte gewählt. Antippen
(weniger als drei Punkte) wählt nichts.

**Auswahl-Ebene:** vierte Canvas `canvas.cbd-board-canvas-auswahl` über der
Zeichenebene (`z-index:4`, `pointer-events:none`), gleiche
Pixeldichte-Logik. Lassolinie und Auswahlrahmen (Vereinigung der Rahmen
+ 8 px, gestrichelt `[6,4]`, `--color-ui-surface`, Rückfall `#e24614`)
landen nur dort – **nie im PNG**, das aus `drawingCanvas` entsteht.
`zeichneModell()` fasst die Auswahl-Ebene nicht an. Darkmode: Bei weißer
Tafel filtert der Container mit `invert(1) hue-rotate(180deg)` (F13,
farbtonerhaltend); die Auswahl-Ebene wendet die Umkehrung
`hue-rotate(180deg) invert(1)` an, damit Rahmen/Linie orange bleiben
(leicht entsättigt: `#e24614` erscheint als ≈ (211, 81, 31), Klemmen der
Filterfunktionen) — Einzelheiten im Abschnitt „Tafelmodus im Darkmode".

**Auswahlleiste** `div.cbd-board-auswahl-leiste` mit „Drehen“, „Duplizieren“,
(seit 3.1.149, nur bei genau einem gewählten Text) „Text bearbeiten“, der
Textgröße „A−/A+“, „Löschen“ und „Auswahl aufheben“ (Reihenfolge im
Abschnitt „Textgröße der Auswahl ändern"; „Text bearbeiten“ im Abschnitt
„Text bearbeiten"): letztes Kind des **Overlays**, nicht der Zeichenfläche (dort
schluckte die touchstart-Sperre #7149 Fingerklicks, und sie würde
mitgezoomt). Liegt über dem Rahmen, sonst darunter, sonst oben in der
Fläche; ausgeblendet während Lasso und Ziehen.

**Bedienung:**
- Aufsetzen **innerhalb** des Auswahlrahmens zieht die Auswahl, außerhalb
  beginnt ein neues Lasso.
- Ziehen: `_ziehenBeginnen()` merkt einmal den Zustand (ein Undo-Schritt)
  und eine Momentaufnahme `_ziehen.basis`; jeder Frame baut die Liste aus
  `basis` + Gesamtverschiebung neu (`requestAnimationFrame`, 50-ms-Zeitgeber
  als Rückfall für verborgene Fenster) – keine kumulierte Rundung. 0 px →
  Undo-Eintrag wieder vom Stapel. Zweiter Finger/Pinch oder Stift
  übernimmt → Ziehen verworfen (Elemente zurück, kein Undo-Rest).
  `pointercancel` übernimmt die erreichte Lage (sichtbar, per Strg+Z
  umkehrbar).
- **Asynchrones Einfügen während des Ziehens (AP-5.fix1):** Geladene
  Elemente (Server-Ladeantwort `_elementeUebernehmen()`, Bild-Rückfall
  `bildElementHinzufuegen()`) laufen ausschließlich über
  `_geladeneVornEinfuegen()`. Der Helfer fügt in Liste, alle Undo-Stände
  UND `_ziehen.basis` ein, immer als neue Arrays (`concat`, nie `unshift` –
  `basis` und `modell.elemente` sind vor dem ersten Frame dasselbe Array).
  **Wer einen neuen asynchronen Einfügeweg baut, muss ihn darüber führen**,
  sonst wirft der nächste Ziehframe das Geladene hinaus und das nächste
  Speichern überschreibt die Tafel ohne es.
- Löschen: Knopf oder `Entf`/Rücktaste – nicht, wenn Ziel oder
  `document.activeElement` ein Eingabefeld ist (Textfeld des
  Text-Werkzeugs, Regler). Ein Undo-Schritt.
- **ESC:** mit Auswahl oder laufendem Lasso nur Auswahl aufheben, ohne
  Auswahl schließt ESC die Tafel wie bisher.
- Auswahl aufgehoben auch durch: neues Lasso, Werkzeugwechsel, Strg+Z
  (immer), Seitenwechsel, „Zeichnung löschen“, Schließen. Läuft dabei ein
  Ziehen, gilt die erreichte Lage. Beim Schließen setzt `destroy()` ein
  aktives Lasso auf den Stift zurück. **Seit 3.1.149 schließt
  `auswahlAufheben()` zusätzlich ein offenes Fenster „Text bearbeiten“
  ohne Änderung** (`_textBearbeitenFenster`; Einzelheiten im Abschnitt „Text
  bearbeiten").
- Lasso und Ziehen liegen in `onPointerDown` **nach** Pinch,
  Stift-Vorrang, Handballen-Erkennung und `button === 0`; die
  Kontextmenü-Sperre (Phase 1) greift auch beim Lasso-Halten und auf der
  Leiste.

**Nutzerhinweise (Review AP-5.rev G3–G5):**
1. Ist ein flächenfüllendes altes Tafelbild gewählt, deckt sein Rahmen die
   ganze Fläche – jedes Aufsetzen zieht. Für ein neues Lasso zuerst ESC
   bzw. „Auswahl aufheben“.
2. Elemente dürfen über den Rand geschoben werden (kein Einrasten). Ein
   ganz hinausgeschobenes und danach abgewähltes Element ist per Lasso
   nicht mehr erreichbar – nur per Strg+Z oder „Zeichnung löschen“. Es wird
   aber **nicht** still gelöscht, sondern bleibt in der gespeicherten
   Elementliste (das PNG zeigt nur den sichtbaren Teil).
3. Stift-Vorrang (#7149): Hat in der Sitzung einmal ein Stift aufgesetzt,
   können Finger weder umranden noch ziehen (Handballen-Schutz); die Knöpfe
   der Leisten bleiben per Finger bedienbar.

**Nicht-Ziele (bewusst nicht eingebaut):** Skalieren (von Strichen und
Bildern) und Umfärben der Auswahl; kein Hover-Cursor über der Auswahl (nur
`move` während des Ziehens). Drehen und Kopieren gibt es seit 3.1.143, die
Textgröße gewählter Texte seit 3.1.144 (nächste Abschnitte).

**Prüfungen:** `tools/test-board-lasso.js` (34 Prüfungen, in der Prüfseite
nach `test-board-speichern.js` geladen). Die Prüfung „`zeichneModell()`
verändert die Auswahl-Ebene nicht“ zählt seit AP-5.fix1 schreibende Aufrufe
und vergleicht Pixel mit ±1 Toleranz (vorher flatterte sie wegen der
GPU-Rücklesung). **Abnahme am echten Stift-/Touchgerät steht aus** – Finger
und Stift sind nur synthetisch geprüft, Maus und Tastatur echt.

### Drehen und Duplizieren der Auswahl (Rückmeldung 2026-10-27, Plugin 3.1.143)

Zwei neue Knöpfe in der Auswahlleiste vor „Löschen": **„Drehen"**
(`dashicons-image-rotate`, `data-aktion="drehen"`) und **„Duplizieren"**
(`dashicons-admin-page`, `data-aktion="duplizieren"`, auch **Strg+D**).

**Drehen wie in CAD-Programmen**, `this._drehen.phase` in `board-mode.js`:
1. `'drehpunkt'` — Knopf „Drehen" (`auswahlDrehenStarten()`); die Leiste zeigt
   nur noch den Hinweis „Drehpunkt antippen" und „Abbrechen" (Klasse
   `cbd-board-auswahl-leiste--drehen`). Aufsetzen setzt den Drehpunkt; solange
   der Zeiger aufliegt, folgt er ihm. Abheben → Phase 2.
2. `'bezug'` — Hinweis „Bezugspunkt antippen und ziehen". Aufsetzen setzt den
   Bezugspunkt: EIN `merkeZustand()`, Momentaufnahme `basis`.
3. `'drehen'` — Ziehen dreht die Auswahl um den Winkel zwischen den Strahlen
   Drehpunkt→Bezugspunkt und Drehpunkt→Zeiger
   (`CBDBoardElemente.drehwinkel()`), live aus `basis` + Gesamtwinkel
   (`CBDBoardElemente.drehe()`, je Frame gebündelt über den gemeinsamen Helfer
   `_frameVormerken()` – derselbe wie beim Verschieben). Abheben übernimmt und
   **beendet den Drehmodus**; die Auswahl bleibt (gedreht).

Überall auf der Fläche, nicht nur im Auswahlrahmen. Winkel in ganzen Grad;
**±3° an Vielfachen von 45° rastet er ein** (0°, 45°, 90° …), mit
**Umschalttaste 15°-Schritte** (`_drehwinkelRasten()`). 0° → Undo-Eintrag
wieder weg. Anzeige nur auf der Auswahl-Ebene (`_drehenZeichnen()`):
Drehpunkt (Kreis mit Kreuz), Bezugsstrahl gestrichelt, Strahl im
eingerasteten Winkel, Bogen, Gradzahl mit ↻ (im) bzw. ↺ (gegen den
Uhrzeigersinn). Leiste während Drehpunkt-Ziehen und Drehen ausgeblendet.

**Abbruch und Sonderfälle:** ESC bzw. „Abbrechen" nimmt eine laufende
Drehung zurück (kein Undo-Rest) und beendet nur den Drehmodus – erst das
nächste ESC hebt die Auswahl auf, erst danach schließt ESC die Tafel.
Zweiter Finger/Pinch oder Stift übernimmt (`_strichVerwerfen()`) → Drehung
zurück, **Drehpunkt bleibt** (`'bezug'`). Werkzeugwechsel, Strg+Z,
Seitenwechsel, Schließen, Löschen und Duplizieren beenden den Modus und
übernehmen eine laufende Drehung (wie beim Verschieben). Asynchron geladene
Elemente pflegt `_geladeneVornEinfuegen()` auch in `_drehen.basis`.

**Wie gedreht wird (`board-elemente.js`):** Striche: jeder Punkt um den
Drehpunkt. Text und Bild: die linke obere Ecke wird gedreht und `winkel`
wächst um denselben Wert (`teile` eines Texts bleiben unverändert); `zeichneModell()` zeichnet sie mit
`translate(x, y)` + `rotate(winkel)`. Beides zusammen ist exakt die Drehung um
den Drehpunkt, mehrfaches Drehen setzt sich ohne Fehler zusammen (4 × 90° →
Ausgangslage ohne `winkel`). `rahmen()` liefert für gedrehte Texte/Bilder das
umschließende achsparallele Rechteck (Auswahlrahmen, Lasso-Mittelpunkt,
Radierer). **Punkt-Radierer auf gedrehten Bildern:** `_bildLokal()` rechnet
den Radierpunkt in Bildkoordinaten zurück, `_bildRadieren()` erwartet seither
Bildkoordinaten; `_radierGesteAbschliessen()` behält `winkel`. Strich-Radierer
auf gedrehtem Text prüft das umschließende Rechteck (etwas großzügiger).
`skaliere()` (Streckung E13) behält `winkel` – bei ungleichen Faktoren x/y
eine Näherung.

**Duplizieren (`auswahlDuplizieren()`, `CBDBoardElemente.kopiere()`):**
Kopien 20 px nach rechts unten, neue IDs (`neueId()`), ans **Ende** der Liste
(also obenauf in ihrer Zeichenebene), Originale bleiben dieselben Objekte.
Danach sind die **Kopien** gewählt und lassen sich sofort ziehen. EIN
Undo-Schritt. Strg+D nicht aus Eingabefeldern (`_istEingabefeld()`), dann
`preventDefault` (kein Lesezeichen-Dialog).

**Prüfungen:** `tools/test-board-drehen.js` (11 Prüfungen in der Prüfseite,
nach `test-board-standard.js` geladen), Gruppe 11 in
`tools/test-board-elemente-js.js` (41), Gruppe G in
`tools/test-board-elemente.php` (15). Zusätzlich mit echter Maus auf der
Testinstallation durchgespielt (Striche, „Drehen", Drehpunkt, Ziehen,
„Duplizieren", Raster). **Abnahme am Smartboard/iPad steht aus.**

### Skalieren der Auswahl über Eck-Anfasser (2026-11-18, Plugin 3.1.151)

Der Auswahlrahmen trägt an seinen vier Ecken **Anfasser** (weiß gefüllte
Quadrate, nur Auswahl-Ebene, nicht im Drehmodus). Aufsetzen auf einem
Anfasser und Ziehen skaliert die Auswahl **gleichmäßig** (Seitenverhältnis
bleibt) um die **gegenüberliegende Ecke** des Vereinigungsrahmens;
**Strichbreite und Schrift wachsen mit**. Während des Ziehens steht die
Prozentzahl über dem Rahmen.

- **Modul:** `CBDBoardElemente.skaliereUm(modell, ids, cx, cy, faktor)` –
  Striche: Punkte und `breite`; Text: Ecke und Schrift (`breite` wie in
  `skaliere()`, untere Grenze 0,1 → ein Text wird nicht kleiner als rund
  16 px); Bild: Ecke, `b`, `h`; `winkel` bleibt. Kein neues Feld, Format
  bleibt `v:1`.
- **Geste:** eine Spielart des Verschiebens – dasselbe `this._ziehen` mit
  zusätzlichem Feld `skala {cx, cy, vx, vy, f}`. Undo-Schritt,
  Momentaufnahme `basis`, Frame-Bündelung, Verwerfen bei Pinch/Stift,
  Übernehmen beim Aufheben der Auswahl und `_geladeneVornEinfuegen()` gelten
  dadurch unverändert. Faktor = Projektion des Zeigers auf die Strecke
  Festpunkt → Startpunkt, 5 % bis 2000 %; Faktor 1 → Undo-Schritt wieder weg.
- **Treffer:** `_skalierGriff(x, y)` hat in `onPointerDown` Vorrang vor
  `_imAuswahlRahmen()`. Fangweite `SKALIER_FANG` (10 px) um die Ecke des
  *gezeichneten* (in die Fläche geklemmten) Rahmens
  (`_auswahlRahmenSichtbar()`); innerhalb des Rahmens höchstens ein Viertel
  seiner Breite/Höhe, damit eine kleine Auswahl verschiebbar bleibt.
- **Folge für die Bedienung:** Ein neues Lasso, das näher als 10 px an einer
  Ecke einer bestehenden Auswahl beginnt, greift den Anfasser.
- **Leiste:** steht um `SKALIER_FANG` höher über dem Rahmen
  (`_auswahlLeisteAusrichten`), `_blocktextVerteilen` rechnet denselben
  Zuschlag ein.

**Prüfungen:** `tools/test-board-elemente-js.js` Gruppe 14 (16 Prüfungen,
gesamt 379) und `tools/test-board-skalieren.js` (4 Prüfungen, in der
Prüfseite nach `test-board-drehen.js` geladen; Prüfseite gesamt 342).

### Text-Werkzeug: Umbruch am Rand, auch rückwirkend (2026-11-18, Plugin 3.1.152)

Das Text-Werkzeug legte jede Eingabe als **eine** Zeile ab (das Eingabefeld
bricht nur in seiner eigenen Anzeige um); langer Text lief rechts aus der
Tafel. Alles in `board-mode.js`, Abschnitt „Umbruch am Rand für getippten und
geladenen Text":

- **Beim Eingeben** (`openTextInput()` → `_neuenTextEinpassen()`): Zeilen
  über dem rechten Rand des **sichtbaren Ausschnitts** werden auf
  Rand − 20 px umbrochen; die Zeilenwechsel stehen danach im Text. Bleiben
  rechts vom Klickpunkt weniger als 8 × Schrift-px (bzw. die Textbreite),
  rückt der Text entsprechend nach links. Eigene Zeilenwechsel bleiben.
- **Rückwirkend beim Laden** (`_elementeLesen()` →
  `_geladeneTexteUmbrechen()`, nach `skaliere()`): unverdrehte Texte, die
  über den rechten Rand der **Zeichenfläche** ragen, werden auf
  Flächenbreite − 20 px umbrochen. Lage bleibt; Texte, die näher als
  8 × Schrift-px am Rand beginnen, und gedrehte Texte bleiben unverändert.
  Kein Undo-Schritt; gespeichert wird mit dem nächsten Speichern (Schließen
  der Tafel). **Folge:** Auch ein Text, der erst durch A+, Skalieren oder
  Verschieben über den Rand geraten ist, wird beim nächsten Öffnen
  umbrochen. Tafeln, die nur als Bild vorliegen, lassen sich nicht
  nachträglich umbrechen.
- **Kern:** `_zeilenUmbrechen(inhalt, x, px, rand, bisher)` – herausgelöst
  aus `_textErsetzenUmbrechen()` (Regel F12a gilt dort unverändert, R1 nur
  mit `bisher`). Formatierung (`teile`) bleibt erhalten.

**Prüfungen:** `tools/test-board-textumbruch.js` (4 Prüfungen, nach
`test-board-skalieren.js` geladen; Prüfseite gesamt 346).

### Textgröße der Auswahl ändern (Rückmeldung 2026-10-27, Plugin 3.1.144)

Sind Texte im Lasso gewählt, zeigt die Auswahlleiste zwischen
„Duplizieren" und „Löschen" die Gruppe **„A−" · Größe · „A+"**
(`span.cbd-board-auswahl-textgruppe`, Knöpfe `data-aktion="text-kleiner"` /
`"text-groesser"`, Anzeige `.cbd-board-auswahl-textgroesse`). Sichtbar nur
bei Klasse `cbd-board-auswahl-leiste--text` (gesetzt in
`_auswahlLeisteAusrichten()`), nie im Drehmodus. Gemischte Größen stehen als
Spanne da („20–28 px"). **Reihenfolge der Leiste seit 3.1.149:** Drehen ·
Duplizieren · (bei genau einem Text) Text bearbeiten · A− Größe A+ · Löschen ·
Auswahl aufheben.

**Rechnung (`CBDBoardElemente`, DOM-frei):** Die Schrift folgt weiter aus
`breite` (`schriftPx()` = `Math.round(16 + breite * 4)`) — es gibt **kein
neues Feld**, das Format bleibt v1, ein Rückweg auf 3.1.143 verliert nichts.
`naechsteSchrift(px, richtung)` rechnet mal bzw. durch **1,2**, ganzzahlig,
mindestens 1 px Änderung, Grenzen **18–200 px** (`TEXT_PX_MIN`/`TEXT_PX_MAX`;
18 px = `breite` 0,5, weil `breite` > 0 sein muss). `textGroesse(modell, ids,
richtung)` setzt `breite = (px − 16) / 4` — ein Vielfaches von 0,25, das
`serialisiere()` (2 Stellen) und der Server exakt behalten (Gruppe H in
`test-board-elemente.php`). Jeder Text wächst mit seiner **eigenen** Schrift,
die Verhältnisse bleiben also, bis einer an eine Grenze stößt. Linke obere
Ecke, `winkel` und (seit Phase 1 des Vorhabens „Formatierter Text") `teile`
bleiben; Striche, Bilder und nicht gewählte Texte bleiben
dieselben Objekte. Eine Schrift jenseits der Grenze (z. B. nach der
Streckung E13) bleibt in dieser Richtung, wie sie ist.

**Bedienung (`auswahlTextGroesse(richtung)` in `board-mode.js`):** EIN
Undo-Schritt **je Klick** (wie in Office-Programmen), Auswahl bleibt. An der
Grenze ist der Knopf gesperrt (`disabled`: „A+", wenn der kleinste gewählte
Text schon 200 px hat; „A−", wenn der größte schon 18 px hat), und es
entsteht kein Undo-Eintrag. Ein laufendes Ziehen bzw. Drehen wird vorher
übernommen. Keine Tastenkürzel — Strg+Plus/Minus gehört dem Browser-Zoom.

**Die Leiste bricht jetzt um, statt überzulaufen.** Mit der Gruppe ist sie
rund 570 px breit; bei 1024 px Fensterbreite hat die Zeichenhälfte nur
512 px, und „Auswahl aufheben" ragte über den Rand (bei iPad hoch schon
vorher). `_auswahlLeisteAusrichten()` setzt deshalb `max-width` auf die
Breite der Zeichenfläche (− 8 px, mindestens 160 px), `board-mode.css` gibt
der Leiste `flex-wrap: wrap`. Die Höhe wird danach gemessen, die Lage über
dem Rahmen stimmt also auch zweizeilig. Gemessen bei 1024 × 768 und
820 × 1180: Leiste innerhalb der Zeichenfläche, zwei Zeilen. **Mit dem Knopf
„Text bearbeiten" (seit 3.1.149) ist die Leiste bei genau einem gewählten Text
rund 679 px breit:** bei 1366×768 (Zeichenfläche 683 px, Höchstbreite 675 px)
ist sie dann **zweizeilig** (gemessen 75–76 statt 39–40 px), bei zwei oder
mehr Texten bleibt sie einzeilig; bei 375×812 ist sie in beiden Fällen
zweizeilig und liegt ganz in der Zeichenfläche (4–371 px bei 375 px
Breite). Die Messung für „Text auf die Tafel" berücksichtigt beide Zustände
(Abschnitt „Blocktext auf die Tafel", „Platz für die Auswahlleiste").

**Prüfungen:** `tools/test-board-textgroesse.js` (5 Prüfungen in der
Prüfseite, nach `test-board-drehen.js` geladen), Gruppe 12 in
`tools/test-board-elemente-js.js` (34), Gruppe H in
`tools/test-board-elemente.php` (3). Mit echtem Mausklick auf „A+" auf der
Testinstallation geprüft (28 → 34 px). **Abnahme am Smartboard/iPad steht
aus.**

### Text bearbeiten (Plan `Plan_Archiv/PLAN-Blocktext-Formatierung.md`, Phase 3, abgeschlossen 2026-10-29, Plugin 3.1.149)

Ist **genau ein Text** mit dem Lasso gewählt, zeigt die Auswahlleiste den
Knopf **„Text bearbeiten"** (Entscheidung F11, Betreiber 2026-10-29). Der Text
öffnet sich im selben formatiert bearbeitbaren Feld wie die Vorschau von „Text
auf die Tafel" (Abschnitt „Formatierter Text: das Feld `teile`",
Unterabschnitt „Das Bearbeitungsfeld"); „Übernehmen" ersetzt ihn **unter
derselben ID** an Ort und Stelle – Lage, Größe, Drehung und Grundfarbe bleiben,
ein Undo-Schritt, die Auswahl bleibt. Das ist der zweite Erzeuger von `teile`;
auch ein mit dem Text-Werkzeug geschriebener Text (ohne `teile`) lässt sich
hier nachträglich formatieren. Alles steht in `assets/js/board-mode.js`, das
Gerüst (Modell, Prüfung, Zeichnen) ist unverändert.

#### Der Knopf

- Markup: `button.cbd-board-auswahl-knopf.cbd-board-auswahl-nur-ein-text
  [data-aktion="text-bearbeiten"]` (`title="Text bearbeiten"`,
  `dashicons-edit`) **direkt nach „Duplizieren"**. Klick-Weiche in
  `bindEvents()`: `aktion === 'text-bearbeiten'` → `auswahlTextBearbeiten()`.
- **Sichtbarkeit:** `_einGewaehlterText()` liefert das Text-Element, wenn
  genau EINE ID gewählt ist und sie ein Text ist, sonst `null`.
  `_auswahlLeisteAusrichten()` setzt die Klasse
  `cbd-board-auswahl-leiste--ein-text` bei `!_drehen && _einGewaehlterText()
  !== null`. `board-mode.css`: der Knopf ist `display: none` und nur bei
  `.cbd-board-auswahl-leiste--ein-text:not(.cbd-board-auswahl-leiste--drehen)`
  `inline-flex` – im Drehmodus ist er doppelt gesperrt. **Nicht sichtbar** bei
  zwei oder mehr Texten, einem Strich, Text + Strich, im Drehmodus und nach
  Strg+Z (hebt die Auswahl immer auf); nach „Abbrechen" des Drehmodus ist er
  wieder da.
- Die Leiste mit Knopf ist bei 1366×768 zweizeilig (Abschnitt „Textgröße der
  Auswahl ändern"); für den Platz bei „Text auf die Tafel" siehe „Platz für
  die Auswahlleiste" im Abschnitt „Blocktext auf die Tafel".

#### Das Fenster: `auswahlTextBearbeiten()`

Braucht ein offenes Overlay und genau EINEN gewählten Text (sonst `false`, nichts
passiert); ein laufendes Ziehen oder Drehen wird vorher übernommen.

- **Aufbau:** `_blocktextFensterBauen('cbd-board-text-bearbeiten', 'Text
  bearbeiten', 'Ändere den Text. Markiere Wörter, um sie fett, kursiv oder
  farbig zu machen.', …)` mit `_textFeldBauen([{text, teile}], {modus:
  'bearbeiten', grundfarbe: <Farbe des Elements>, hintergrund: <Tafelfarbe>})`
  samt Formatleiste. Das Fenster hat die Klassen `cbd-board-text-bearbeiten`
  und `cbd-board-blocktext-overlay`, das Feld `.cbd-board-blocktext-feld
  [data-modus="bearbeiten"]` (ein `div`, Enter = Zeilenwechsel als `\n`-Zeichen
  im `pre-wrap`-Feld). Das Feld steht im DOM **vor** der Leiste (erstes Ziel
  der Tab-Falle), `board-mode.css` stellt die Leiste per `order` darüber – wie
  in der Vorschau. Knöpfe: „Abbrechen" (`.cbd-board-confirm-cancel`) und
  „Übernehmen" (`.cbd-board-blocktext-einfuegen.cbd-board-text-uebernehmen`;
  die erste Klasse gibt die Optik des Hauptknopfs). Die Tastatur im Fenster
  wirkt nicht auf die Tafel (gleiche Regeln wie bei den anderen Fenstern,
  Abschnitt „Blocktext auf die Tafel", „Die Fenster").
- **Fokus beim Öffnen:** ins Feld, die Schreibmarke **am Ende des Texts**
  (`_textFeldMarkeAmEnde(feld)`: hinter das letzte Zeichen des letzten
  Textknotens, vor einen abschließenden `<br>`; eingeklappte Range, `scrollTop
  = scrollHeight`) – Weitertippen hängt an. Die Vorschau von „Text auf die
  Tafel" setzt sie dagegen an den Anfang. **Die Marke am Ende erbt die
  Formatierung des letzten Teils** (Browser-Standard): endet der Text auf ein
  fettes Wort, ist Weitergetipptes fett.
- **Ausgangszustand:** Nach dem Öffnen liest das Fenster das Feld einmal
  zurück und merkt `JSON.stringify(_textFeldLesen(feld))` als `anfang`.
- **„Übernehmen"** (Doppelklick-Sperre `erledigt`; der zweite Klick träfe
  sonst das abgelöste Feld): liest `_textFeldLesen(feld)` – solange das Feld
  noch im Dokument hängt –, vergleicht mit `anfang`, prüft, dass
  `_einGewaehlterText()` noch dieselbe ID liefert, schließt das Fenster
  (`_blocktextFensterSchliessen(false)`), ruft **nur bei „geändert UND Ziel
  noch gewählt"** `textErsetzen(id, absaetze)` und danach
  `_blocktextKlickschutz()` (400 ms, wie bei „Auf die Tafel"). Ohne den
  Ausgangsvergleich fasste das Lesen doppelte Leerzeichen zusammen und trimmte
  am Rand (Regel F10): „Übernehmen" ohne eigenen Eingriff hätte einen Text-
  Werkzeug-Text verändert und einen überflüssigen Undo-Schritt angelegt.
  **Der Fokus liegt danach auf `body`**, nicht auf einem Knopf und nicht auf
  der Zeichenfläche: Sie ist nicht fokussierbar (kein `tabindex`), die
  Tastatur der Tafel hängt am `document`; ein `tabindex` samt `outline: none`
  wäre ein Markup-/CSS-Eingriff ohne Nutzen (Barrierefreiheit: ein Halt
  weniger, siehe „Bekannte Einschränkungen (Phase 3)").
- **„Abbrechen" und Escape** → `_textBearbeitenSchliessen(true)`: Fenster zu,
  nichts geändert (kein Undo-Eintrag), die Tafel bleibt offen (Escape im
  Fenster hebt auch die Auswahl **nicht** auf), der Fokus kehrt auf „Text
  bearbeiten" in der Auswahlleiste zurück.
- **Schließen ohne Änderung bei jedem anderen Ereignis:** `close()`,
  `destroy()` und `_openOverlay()` räumen über `_blocktextFensterSchliessen`
  auf; `auswahlAufheben()` hat seit AP-3.2 einen **eigenen Zweig** `if
  (this._textBearbeitenFenster) this._blocktextFensterSchliessen(false)`
  (Feld `_textBearbeitenFenster` = Element des offenen Fensters, sonst `null`,
  in `_blocktextFensterSchliessen` zurückgesetzt). Damit schließt es auch bei
  Seitenwechsel (`_seiteLeeren()` → `auswahlAufheben()`), Werkzeugwechsel,
  Rückgängig, Escape an der Tafel und „Auswahl aufheben". `close()`,
  `destroy()` und `_openOverlay()` allein genügten **nicht** (Seitenwechsel und
  aufgehobene Auswahl ließen das Fenster offen, und „Übernehmen" hätte auf
  der neuen Seite ein Element mit gleicher ID getroffen – IDs gelten je
  Seite; deshalb zusätzlich die ID-/Auswahlprüfung). Andere Blocktext-Fenster
  (Vorschau, Rückfrage) bleiben von dem Zweig unberührt, weil
  `blocktextEinfuegen()` `auswahlAufheben()` mitten im Klick auf „Auf die
  Tafel" ruft. Über die Oberfläche sind Seitenwechsel und Schließen bei
  offenem Fenster nicht erreichbar (das Fenster ist modal); belegt
  programmatisch.

#### `textErsetzen(id, absaetze)` → `true` | `false`

`absaetze` ist ein **Array** wie von `_textFeldLesen()`: Objekte `{text,
teile?}` und/oder Zeichenketten (sonst `false`, nichts geändert). Die Absätze
werden mit `\n` zu EINEM Text verbunden (das `\n` ist ein Klartext-Teil,
`_textErsetzenInhalt`); Einträge ohne sichtbaren Text zählen nicht; eine
Zeichenkette im Array ist ein Absatz (keine Zerlegung an Leerzeilen, anders
als bei `blocktextEinfuegen`). Unbrauchbare `teile` (kein Array, ein Eintrag
ohne Zeichenketten-`t`, Verkettung ≠ `text`) → dieser Absatz als Klartext
(`textTeileBrauchbar`). Ein laufendes Ziehen/Drehen wird zuerst übernommen
(`_ziehenBeenden(true)`/`_drehenBeenden(true)`), danach wird das Element
gesucht; unbekannte ID oder kein `typ:'text'` → `false`.

- **Ersetzen:** neues Element über `_blocktextMitTeilen()` (Teilfarben durch
  `lesbareLauffarbe(farbe, boardColor)` (F7), `teileZusammenlegen`, die
  Absicherung gegen mehr als `MAX_TEILE` Teile bzw. falsche Verkettung →
  ohne `teile`), Schlüsselreihenfolge `id, typ, farbe, breite, text, x, y,
  teile, winkel`; `winkel` wird angehängt. Das Element steht an **derselben
  Stelle der Liste** (neue Liste per `slice`, andere Elemente bleiben
  dieselben Objekte), EIN `merkeZustand()`, danach `zeichneModell()` und
  `_auswahlZeichnen()`; `this.auswahl` bleibt unverändert. Strg+Z stellt das
  alte Objekt (dieselbe Referenz) wieder her und hebt die Auswahl auf (wie
  immer).
- **Gleicher Inhalt** (`text` und `teile` JSON-gleich) → `false` **ohne
  Undo-Eintrag**.
- **Leerer Inhalt** (`[]`, nur Leerraum, nichts übrig) → das Element wird
  entfernt (`entferne`), EIN Undo-Schritt, die ID fällt aus der Auswahl (bei
  genau einem gewählten Text: Auswahl leer, Leiste weg), `true`. Strg+Z holt
  dasselbe Objekt an derselben Stelle zurück.
- **Umbruchregel F12a** (`_textErsetzenUmbrechen`, s. u.) und **Kürzung auf
  5000 Einheiten** (`_textErsetzenKuerzen`, s. u.).

**Umbruchregel F12a (R1–R3), seit AP-3.fix2:** F12 hieß ursprünglich „jede
Zeile, die über Rand − 20 px ragt, wird umbrochen". Das Review AP-3.rev fand
(Befund B1, mittel), dass diese Regel auch **vollständig sichtbare** Texte im
20-px-Randstreifen umbrach und dabei Wörter trennte, selbst beim bloßen
Formatieren („pH" bei x 648 wurde zu `p`/`H`; ein einzeiliger Text bei Zoom 2
nach dem Fettsetzen eines Worts dreizeilig; ein 4499 Zeichen langer Text bei x
1150 zur 2-Zeichen-Spalte). Der Orchestrator hat sie deshalb präzisiert; der
Betreiber kann sie bei der Abnahme anders entscheiden, **die Regel steht nur
in dieser Methode** (Rückweg: ein einzelner Commit). Nur **unverdrehte**
Texte (gedrehte nie), jede Zeile (Abschnitt zwischen `\n`) für sich; Grenze =
`rand − 20 − el.x` mit `rand` = rechter Rand des **sichtbaren** Ausschnitts
(`_sichtbarerBereich()`, also Zoom und Verschiebung berücksichtigt), Schrift
`schriftPx(el.breite)`:

1. **R3 zuerst:** ist die Grenze **kleiner als `8 × Schrift-px`**, wird gar
   nicht umbrochen (`if (!(grenze >= 8 * px)) return inhalt`; das deckt auch
   Grenze ≤ 0 und `NaN` ab; genau 8 × px wird umbrochen). Sonst entstünde bei
   einem Element knapp am oder rechts vom Rand eine schmale Spalte mit
   zerteilten Wörtern.
2. **R1:** Eine Zeile, deren **Text** (ohne Formatierung) unverändert als Zeile
   im **bisherigen `el.text`** vorkommt, wird **nie** umbrochen – gleichgültig
   wo sie steht und wie sie formatiert ist. Bloßes Formatieren bricht also
   nichts um, auch keine Zeile, die schon vorher über den Rand ragte (z. B.
   nach A+).
3. **R2:** Eine geänderte oder neue Zeile wird nur umbrochen, wenn sie, in der
   Schrift des Elements und **je Teil fett/kursiv gemessen** (`_textMass()`,
   Modul-Helfer `textZeilenBreite(teile, px, mass)`), über den rechten Rand
   **selbst** ragt (`el.x + Breite > rand`). Eine Zeile, die im 20-px-Randstreifen
   endet, ist ganz sichtbar und bleibt. Dann wird mit `umbrechenTeile` auf die
   Grenze umbrochen; das Leerzeichen an der Umbruchstelle wird ein `\n`
   (Klartext-Teil), führende Leerzeichen einer umbrochenen Zeile entfallen
   (Regel von `umbrecheBereich`). Liefert `umbrechenTeile` nur eine Zeile,
   bleibt die Zeile **unverändert**, auch mit Leerzeichen am Ende.

Vorhandene `\n` bleiben immer. Der Text wird nie **neu** umbrochen (E8:
A−/A+ und Drehen brechen ebenfalls nicht um).

**Kürzung auf 5000 Einheiten (AP-3.fix1):** `_textErsetzenKuerzen(inhalt)`
kürzt `{text, teile}` auf höchstens `TEXT_MAX_EINHEITEN` = **5000 UTF-16-Einheiten**
(Modulkonstante; `board-elemente.js` gibt `MAX_TEXT` nicht heraus, ein
Export wäre eine Änderung außerhalb des Plans – die beiden Stellen tragen
einen Kommentar zueinander). Endet der Schnitt hinter einem hohen Surrogat,
entfällt es: **nie mitten in einem Paar**. Die `teile` werden mit
`textTeileAusschnitt(teile, 0, ende)` passend zugeschnitten, sodass das
Element `pruefeModell` unverändert besteht. Ohne die Kürzung kürzte
`pruefeModell` einen über „Text bearbeiten" verlängerten Text beim nächsten
Laden selbst, die Verkettung der `teile` passte nicht mehr, und die ganze
Formatierung ginge verloren. Aufgerufen **zweimal**: auf das Ergebnis von
`_textErsetzenInhalt` (begrenzt die Arbeit des Umbruchs, auch vor der Prüfung
„leer") und auf das des Umbruchs (der fügt in überlange Wörter Zeilenwechsel
ein: 5003 Zeichen ohne Leerzeichen wurden 5111 Einheiten). Bei gedrehten
Texten nur der erste Aufruf. Das Feld im Fenster hat **keine** Obergrenze;
gekürzt wird erst beim Übernehmen, ohne Hinweis.

**Teilgrenzen im Surrogatpaar, B2-Härtung (AP-3.fix2):** `textErsetzen` nahm
Teile an, deren Grenze mitten in einem Surrogatpaar liegt
(`[{t:'a\ud83d', f:1}, {t:'\ude00b'}]`); PHP-`json_decode` lehnt die einzelnen
Hälften ab, und die Klassen-Tafel würde nur als Bild gespeichert (gleiche
Familie wie Befund B1 aus AP-1.rev). Der Modul-Helfer
`textTeileOhneGeteiltePaare(teile)` rückt eine solche Grenze um **eine Einheit
nach hinten** (das tiefe Surrogat gehört zum Teil des hohen), ein dadurch leerer
Teil entfällt, Ketten und leere Teile dazwischen werden richtig behandelt, die
Verkettung bleibt `text`; ohne geteiltes Paar kommt dasselbe Array zurück.
Aufgerufen in `_textErsetzenInhalt()` direkt nach `textTeileBrauchbar()` – damit
schneiden Kürzen und Umbruch danach nur noch an Paargrenzen. Zusammengelegt
wird danach wie bisher in `_blocktextMitTeilen` (der Helfer ruft
`teileZusammenlegen` **nicht** selbst: es liefert bei reinem Klartext `[]`, und
`_textErsetzenInhalt` verlöre dann den Text des Absatzes in den Teilen). Nur in
`textErsetzen` behoben; über die Oberfläche praktisch nicht erreichbar
(`_textFeldLesen` ersetzt einzelne Surrogate durch U+FFFD).

**Prüfungen:** 38 in `tools/test-board-format.js` (Namen „AP-3.1: …", „AP-3.2:
…", „AP-3.fix1: …", „AP-3.fix2: (a) …"; 37 synchron, eine über
`window.__zusatzTestsAsync`), Prüfseite damit 334. Details im Abschnitt
„Formatierter Text: das Feld `teile`", Unterabschnitt „Prüfungen und Abnahme
(Phase 3)"; Einschränkungen und Betreiber-Abnahme ebenda.

### Blocktext auf die Tafel (Plan `Plan_Archiv/PLAN-Blocktext-auf-Tafel.md`, abgeschlossen 2026-10-29, Plugin 3.1.146; Folge-AP G9 in 3.1.147; Formatierung und Bearbeitungsfeld seit 3.1.148, Phase 2 von `Plan_Archiv/PLAN-Blocktext-Formatierung.md`; Leistenplatz zweistufig seit 3.1.149)

Wunsch der Schüler: den Text des geöffneten Blocks als Text-Elemente auf die
eigene Tafel kopieren. Phase 1 lieferte das DOM-freie Modul
`board-blocktext.js` und Testmaterial, Phase 2 die Funktion in der Tafel.
**Seit 3.1.148 übernimmt die Funktion auch fett, kursiv und Farbe** und zeigt
den Text in der Vorschau als formatiert bearbeitbares Feld; die technischen
Einzelheiten (Leser, Feld, Teilfarben, Darkmode) stehen im Abschnitt
„Formatierter Text: das Feld `teile`", Unterabschnitte der Phase 2. **Seit
3.1.149 verwendet auch „Text bearbeiten" dieses Feld** (Modus `bearbeiten`,
Fenster `cbd-board-text-bearbeiten`, Abschnitt „Text bearbeiten" vor diesem):
Fenster, Fenster-Bausteine (`_blocktextFensterBauen`, `_blocktextFensterKnopf`,
`_blocktextFensterSchliessen`, `_blocktextKlickschutz`) und die Tastaturregeln
aus „Die Fenster" gelten für beide.

#### Bedienung

Oben im linken Blockbereich klebt eine Leiste mit dem Knopf **„Text auf die
Tafel"** (`.cbd-board-blocktext-leiste` > `button.cbd-board-blocktext-knopf`,
Dashicon `clipboard`). Er öffnet die **Vorschau**: ein Fenster mit dem
sichtbaren Text des Blocks in einem **formatiert bearbeitbaren Feld**
(`div.cbd-board-blocktext-feld[contenteditable]`, bis 3.1.147 ein `textarea`)
samt Formatleiste darüber („Lösche, was du nicht brauchst. Jeder Absatz wird
ein eigener Textblock. Markiere Wörter, um sie fett, kursiv oder farbig zu
machen."). Das Feld zeigt den Text so, wie er auf die Tafel kommt:
Hintergrund = Tafelfarbe, Grundschrift = Einfügefarbe (der aktuelle Stift,
lesbar gemacht), fett, kursiv und farbige Wörter (Glossarbegriffe, Links, im
Editor gesetzte Farben) schon sichtbar. Die Formatleiste hat **F** (Fett),
**K** (Kursiv), die sechs Stiftfarben der Tafel und **Standard** (entfernt
die Farbe); sie wirkt auf die markierte Stelle. Hier wird gekürzt und
geändert – Markieren im Blockbereich selbst bleibt seit #7149 gesperrt.
**„Auf die Tafel"** setzt jeden Absatz (jedes `div` im Feld) als eigenes
Text-Element unter den vorhandenen Inhalt der aktuellen Seite; danach ist das
Lasso aktiv und alles Eingefügte ausgewählt (verschieben, A−/A+, drehen
sofort möglich). Passt nicht alles, fragt ein zweites Fenster: „N Textblöcke
passen nicht mehr auf diese Seite." → **„Weglassen"** oder **„Auf neuer Seite
einfügen"** (wiederholt sich, bis alles steht; der Rest behält seine
Formatierung). Ohne sichtbaren Text: Hinweis und nur „Schließen".

#### Lesen des Blockbereichs: `_blocktextLesen(wurzel, optionen)` (`board-mode.js`)

Tiefensuche über `childNodes`, liefert `[{art, text[, teile]}]` (`art`:
`titel`, `ueberschrift`, `absatz`, `liste`, `zeile`, `formel`; `teile` nur bei
formatierten Absätzen, Regel F6 und Optionen im Unterabschnitt „Formatierung
lesen"). `_blocktextAlsText()` verbindet die Texte von `.cbd-board-content` mit
Leerzeilen und wird seit AP-2.4 nur noch von Prüfungen genutzt; die Vorschau
liest über `_blocktextAbsaetze()` (`[{text, teile?}]`, im Darkmode über
`_imHellmodus`).

- **Nur Sichtbares** (Architektur E7): `hidden`, `aria-hidden="true"`,
  berechnet `display:none` oder `visibility:hidden` fallen samt Inhalt weg.
  Grund: Quiz-Blöcke verstecken Lösungen per `display:none` – sie dürfen nicht
  auf die Tafel. `opacity:0` zählt **nicht** (Einblend-Animation der
  Formeln). Von einem geschlossenen `<details>` nur `SUMMARY` (AP-2.fix1).
  Gemessen: Quiz-Seite 5304 liest 227 Zeichen, `textContent` des Bereichs
  hätte 3119 bis 20 000.
- **Übersprungen samt Inhalt:** Tags in `BLOCKTEXT_WEG_TAGS` (u. a. `SCRIPT`,
  `BUTTON`, `INPUT`, `SELECT`, `TEXTAREA`, `SVG`, `CANVAS`, `IMG`, `VIDEO`,
  `IFRAME`) und Klassen in `BLOCKTEXT_WEG_KLASSEN` (`cbd-action-buttons`,
  `cbd-class-drawing-section`, `cbd-drawing-overlay`, `cbd-drawing-toggle`,
  `cbd-board-blocktext-leiste`, `screen-reader-text`). **Ausnahme:** ein
  `BUTTON` in `H1`–`H6` – die Zeilentitel des Accordion-Blocks stehen in
  `h3 > button`.
- **Formeln:** `.cbd-latex-formula[data-latex]` → `latexZuText()`, ohne ins
  KaTeX-Innenleben zu steigen (`.katex-mathml` würde den Text doppeln);
  `.cbd-latex-display` wird ein eigener Absatz.
- **Absatzgrenzen** bei jedem Element, dessen berechnetes `display` nicht mit
  `inline` beginnt und nicht `contents` ist; `.cbd-block-title`, `H1`–`H6`,
  `LI`, `TR` sind immer eigene Absätze. `BR` → `\n`. Listen „• " bzw.
  „n. " (mit `start`); ein Absatz im Listenpunkt behält das Zeichen.
  **Tabellenzeile = ein Absatz**, Zellen mit „ | " verbunden; Blockelemente
  in einer Zelle trennen nur mit Leerzeichen. ASCII-Leerraum wird
  zusammengefasst (in `PRE` bleiben Zeilenwechsel), geschützte Leerzeichen
  bleiben.
- Braucht einen im Dokument hängenden Bereich (`getComputedStyle`).

#### Einfügen: `blocktextEinfuegen(eingabe)` / `blocktextAufNeueSeite(rest)`

- **Eingabe (seit 3.1.148):** eine Zeichenkette (Leerzeile trennt die Absätze,
  wie bisher) **oder ein Array** von Absätzen – Objekte `{text, teile?}`
  und/oder Zeichenketten (`_blocktextAbsaetzeAus()`). Einträge ohne sichtbaren
  Text zählen nicht, auch Nur-Leerraum-Objekte nicht; Zeichenketten im Array
  laufen wie die Zeichenketten-Eingabe durch `absaetzeAusText()`. Die
  Vorschau übergibt das Array aus `_textFeldLesen()`. Der Zeichenketten-Aufruf
  verhält sich byte-gleich wie vor 3.1.148 (kein `teile`, Rest nur
  Zeichenketten).
- **`_blocktextMitTeilen(el, teile)`:** Hat ein Block von `verteile()`
  `teile`, entsteht aus dem Element von `_elementAusStroke()` ein **neues**
  Objekt in der Schlüsselreihenfolge `id, typ, farbe, breite, text, x, y,
  teile`. Jede Teilfarbe geht durch `lesbareLauffarbe(farbe, boardColor)`
  (F7, idempotent); kann die Funktion eine Farbe nicht verarbeiten (z. B.
  `rgb()`, das aufs Farbmuster passt, aber kein `#rgb`/`#rrggbb` ist),
  entfällt die Farbe; danach `CBDBoardElemente.teileZusammenlegen`. **Absicherung
  (nicht im Plan, in AP-2.3 ergänzt):** Bleibt keine Formatierung, hat das
  Ergebnis mehr als `MAX_TEILE` Teile oder ergibt ihre Verkettung nicht den
  `text`, kommt das Element **ohne `teile`** (der Text bleibt vollständig).
  Sonst bestünde es die Modellprüfung nicht, und beim Speichern/Laden entfiele
  die Formatierung still; gezeichnet würde ohnehin schon unformatiert
  (`zeilenTeile`). Das Modul `board-blocktext.js` setzt `MAX_TEILE` nicht
  durch.
- `_sichtbarerBereich()`: Größe von `.cbd-board-canvas-area`, um
  `panX`/`panY`/`zoom` zurückgerechnet, auf die Zeichenfläche begrenzt.
- **Platzierung (E9):** `flaecheUnter(sichtbar, Rahmen aller Elemente, 20)` –
  unter allem, was im Ausschnitt steht, 20 px Rand; eigene Notizen werden
  nicht überdeckt. Inhalt ganz unterhalb des Ausschnitts zählt nicht
  (AP-2.fix1; bei Zoom > 1 hieß es sonst „kein Platz").
- **Platz für die Auswahlleiste (Folge-AP G9, 3.1.147):** Der Text beginnt
  mindestens `sichtbar.y + ⌈(Leistenhöhe + 12) / zoom⌉ + 8` tief – so passt
  die Lasso-Auswahlleiste über den Rahmen (8 px Rand, 6 px Abstand, 4 px zum
  Flächenrand, Regeln in `_auswahlLeisteAusrichten`). Vorher stand der Text
  bei 20 px; füllte er die Seite, fand die Leiste weder darüber noch darunter
  Platz und legte sich über die ersten Zeilen. Oben statt unten, weil A+ den
  Text nach unten wachsen lässt – die Leiste bleibt darüber. Die Höhe misst
  `_auswahlLeisteHoeheText(mitEinText)` unsichtbar in der Textansicht (mit
  A−/A+, Anzeige „200 px", Höchstbreite über `_auswahlLeisteMaxBreite()` wie
  beim Ausrichten) und stellt danach Stil, Klassen und Anzeige wieder her; auf
  schmalen Anzeigen ist die Leiste zweizeilig.
  **Zweistufig seit 3.1.149 (AP-3.fix1):** Wie hoch die Leiste ist, hängt
  davon ab, wie viele Blöcke danach gewählt sind. Bei **mehreren** fehlt der
  Knopf „Text bearbeiten" (Leiste ohne `--ein-text`: bei 1366×768 einzeilig,
  gemessen 39–40 px), bei **genau einem** ist er da (mit `--ein-text`: bei
  1366×768 zweizeilig, 75–76 px). `_auswahlLeisteHoeheText(mitEinText)` misst
  deshalb den gewünschten Zustand (`false` = ohne Knopf, `true` **und ohne
  Argument** = mit Knopf, wie seit AP-3.1; die Vorgabe `mitEinText !== false`
  hält die bestehenden Aufrufer und Prüfungen stabil), und
  `_blocktextVerteilen()` verteilt so:
  1. zuerst mit der Höhe **ohne** Knopf (`mitPlatzFuerLeiste(false)`);
  2. ergibt das **genau einen Block** (maßgeblich ist die Zahl der Blöcke,
     nicht der Absätze: passt nur der erste, lange Absatz zum Teil hin, ist
     auch genau ein Block gewählt), noch einmal mit der Höhe **mit** Knopf –
     nicht leer, gilt dieses Ergebnis;
  3. ist der zweite Versuch leer (der Text passt mit dem Platz für die
     zweizeilige Leiste nicht mehr hin), gilt der erste (Orchestrator-
     Entscheidung zu AP-3.fix1: auch dann überdeckt die zweizeilige Leiste
     den Text teilweise, die erste Variante verliert weniger Platz; betrifft
     nur Ausschnitthöhen von rund 102–137 px);
  4. ist auch der erste Versuch leer: **Rückfall** wie bisher ab 20 px (G9,
     „kein Platz für die Leiste").
  Gemessen auf Seite 876 bei 1366×768: mehrere Absätze (9) beginnen bei **y
  59–60** (Leiste einzeilig über dem Rahmen), **ein** Absatz bei **y 95–96**
  (Leiste zweizeilig über dem Rahmen); 375×812: ein und drei Absätze y 95;
  1141×253: ein Absatz y 95, drei Absätze zwei Blöcke y 59 plus Rest. (Die
  Messwerte schwanken um 1 px zwischen den Durchläufen, die Formel
  `⌈Höhe + 12⌉ + 8` gilt jeweils.) Preis des Platzes: eine bis zwei Zeilen
  weniger je Seite (ohne Platz begänne der Text bei 20 px). Bei genau einem
  Block läuft `verteile` zweimal und die Leistenhöhe wird zweimal gemessen,
  sonst einmal.
- **Schrift (E3):** `verteile(…, {startPx: 24, minPx: 18, maxZeichen: 5000})`
  über `_blocktextVerteilen()`; `breite = (px − 16) / 4`. Der Umbruch auf die
  sichtbare Breite steht als `\n` im Text (E8, kein neues Elementfeld) – A±
  bricht deshalb **nicht** neu um. Gemessen wird seit AP-2.3 nur noch über
  `_textMass()` **mit Stil**: ein fetter oder kursiver Teil misst in seiner
  Schrift (fett ist breiter), sonst stimmten Umbruch und Rahmen nicht. Ohne
  Zeichenebene schätzt das Modul.
- **Farbe (E10):** `lesbareFarbe(currentColor, boardColor)` – nach dem Öffnen
  ist der Stift Schwarz, auf grüner/schwarzer Tafel wird daraus Weiß.
  Darkmode mit weißer Tafel: gespeichert Schwarz, angezeigt hell (die
  Zeichenfläche wird invertiert, seit F13 farbtonerhaltend). **Teilfarben**
  (seit 3.1.148) macht `lesbareLauffarbe` lesbar, Beispiel grüne Tafel: das
  Glossar-Dunkelrot `#71230a` wird zu `#b18678` (Kontrast 3,31, Farbton
  bleibt rötlich).
- **Undo (E11):** EIN `merkeZustand()` je Seite, neue Liste per `concat`.
  Danach `auswahlAufheben()`, `setTool('lasso')`, Werkzeugknopf der Leiste
  nachgezogen (`setTool` selbst stellt ihn nicht um), `auswahl` = neue IDs.
- Laufendes Ziehen/Drehen wird vorher übernommen.
- Rückgabe `{eingefuegt, rest, keinPlatz[, px, ids]}`; `keinPlatz` ändert
  nichts. `blocktextAufNeueSeite(rest)`: `addPage()`, dann wie oben – aber
  nur, wenn auf einer **leeren** Seite im Ausschnitt etwas Platz hat (sonst
  `keinPlatz` ohne neue Seite, AP-2.fix1); leerer Rest legt keine Seite an.

#### Die Fenster: Tastatur, Klickschutz, Speichern

Muster von `showClearConfirm()` (`div.cbd-board-confirm-overlay` >
`div.cbd-board-confirm-dialog` am `body`, z-index 1000001), Bausteine
`_blocktextFensterBauen`, `_blocktextFensterKnopf`,
`_blocktextFensterSchliessen(rueckfokus)`; höchstens eines, Verweis
`this._blocktextFenster`, aufgeräumt in `close()`, `destroy()` und
`_openOverlay()`. **Drei Fenster nutzen die Bausteine:** die Vorschau von „Text
auf die Tafel", die Rückfrage „N Textblöcke passen nicht mehr" und seit
3.1.149 das Fenster **„Text bearbeiten"** (`div.cbd-board-confirm-overlay.
cbd-board-blocktext-overlay.cbd-board-text-bearbeiten`; zusätzlicher Verweis
`this._textBearbeitenFenster`, den `_blocktextFensterSchliessen` auf `null`
setzt und `auswahlAufheben()` auswertet). Für dieses dritte Fenster gelten
dieselben Regeln wie unten: `keydown` immer `stopPropagation()` (Esc, Strg+Z,
Entf, Rücktaste, Strg+D wirken nicht auf die Tafel), Tab-Falle mit dem Feld als
erstem und „Übernehmen" als letztem Ziel (Tab von „Übernehmen" → Feld,
Umschalt+Tab vom Feld → „Übernehmen"), Klickschutz nach „Übernehmen", Fokus
nach Escape/„Abbrechen" auf den Knopf „Text bearbeiten" der Auswahlleiste,
nach „Übernehmen" auf `body`. Einzelheiten im Abschnitt „Text bearbeiten".

- **`keydown` am Fenster ruft IMMER `stopPropagation()`.** Der Tafel-Handler
  `onKeyDown()` hängt am `document`: Escape schlösse sonst die ganze Tafel,
  Strg+Z machte auf der Tafel rückgängig, Entf/Rücktaste/Strg+D wirkten auf
  die Lasso-Auswahl. Escape schließt nur das Fenster. **Zweite Sicherung:**
  `onKeyDown()` steigt aus, solange ein Blocktext-Fenster offen ist (Fokus per
  Tab außerhalb). Tab kreist im Fenster; nach Abbrechen/Weglassen/Schließen/
  Escape kehrt der Fokus auf den Knopf zurück. Gehaltene Taste auf einem
  Knopf (`e.repeat`) wirkt nicht. **Seit 3.1.148 gilt das alles auch im
  Bearbeitungsfeld:** Esc, Strg+Z, Entf, Rücktaste, Tab und Strg+D wirken
  nicht auf die Tafel (Strg+Z macht dort das Rückgängig des Felds); die
  Tab-Falle zählt `[contenteditable="true"]` als Ziel mit, sonst läge das
  Feld außerhalb der Falle. Tab-Folge: Feld → Formatleiste (ein Halt, siehe
  „Das Bearbeitungsfeld") → „Abbrechen" → „Auf die Tafel".
- Kein Schließen per Klick neben das Fenster (gekürzter Text ginge verloren).
- **Klickschutz (AP-2.fix1):** 400 ms nach „Auf die Tafel"/„Auf neuer Seite
  einfügen" liegt `div.cbd-board-blocktext-schild` (durchsichtig,
  z-index 1000002) über allem. Ohne ihn traf der zweite Klick eines
  Doppelklicks den Knopf der sofort erscheinenden Folge-Rückfrage (zwei neue
  Seiten – Seiten lassen sich nicht löschen) oder die Zeichenfläche mit
  aktivem Lasso (Auswahl weg).
- **Speichern abwarten (AP-2.fix1):** Speichert die Klassen-Tafel noch
  (`isSaving`), wartet „Auf neuer Seite einfügen" („Wird gespeichert …", alle
  150 ms, höchstens 15 s). `saveToServer()` überspringt während der Sperre
  still – `addPage()` hätte sonst die gerade befüllte Seite nicht
  gespeichert.

#### Knopfleiste: sticky und px

Erstes Kind von `.cbd-board-content` (per `insertBefore`, der Inhalt wird
nicht neu geparst), **nicht** ein drittes Kind von `.cbd-board-split` – das
bräche die Handy- und Querformat-Regeln (E4). `position: sticky`, feste
13 px (der Regler „Textgröße" setzt am Bereich `em`), `background: inherit`
(Fläche des Bereichs, hell wie dunkel). **sticky rechnet ab der Innenkante:**
mit `top: 0` schien gescrollter Text im Innenabstand über der Leiste durch.
Deshalb steht neben jedem `padding` von `.cbd-board-content` (Grundregel,
`max-width: 768px`, `max-height: 500px`) die Variable
`--cbd-board-inhalt-rand-oben` (24/16/8 px); die Leiste nimmt sie als
negatives `top`/`margin-top` und als `padding` oben. **Wer das `padding`
ändert, muss die Variable mitziehen.** Fenster: höchstens Bildschirmhöhe,
das Bearbeitungsfeld schrumpft zuerst (bei 1141×253: rund 53 px, beide
Knöpfe sichtbar; dort macht `@media (max-height: 500px)` die Formatleiste
und das Fenster kompakter – ohne das lagen „Abbrechen"/„Auf die Tafel"
unterhalb des Fensters, bis 3.1.147 mit dem `textarea` 61 px).

#### Prüfungen und Abnahme

- Prüfseite `tools/test-board-zeiger.html`: **334 / 334** (Stand 3.1.149;
  296 bis 3.1.148, dazu 38 aus Phase 3 in `tools/test-board-format.js`:
  Aufschlüsselung in der Prüfharnisch-Tabelle bei „Tafel-Elemente:
  Elementmodell v1", Einzelheiten im Abschnitt „Formatierter Text: das Feld
  `teile`", Unterabschnitt „Prüfungen und Abnahme (Phase 3)").
  Von den 296 sind 122 aus `tools/test-board-blocktext.js`: 58 bis 3.1.147 (Leseregeln,
  die acht Testmaterial-Paare zeichengenau, Einfügen, Knopf und Fenster,
  Befunde des Reviews, vier G9-Prüfungen: Leiste frei nach langem Text, nach
  A+, bei Zoom 2; Rückfall bei sehr niedrigem Ausschnitt) und 64 aus
  Phase 2 des Vorhabens „Formatierter Text" (Aufschlüsselung in der
  Prüfharnisch-Tabelle bei „Tafel-Elemente: Elementmodell v1"; Einzelheiten
  im Abschnitt „Formatierter Text: das Feld `teile`", Unterabschnitt „Prüfungen
  und Abnahme (Phase 2)"). Drei der 58 älteren Prüfungen (`vorschauKlick`,
  `gekuerztEinfuegen`, `klickNebenFenster`) lesen und setzen das Feld seit
  AP-2.4 über die Helfer `feldText()`/`feldSetzen()` statt `textarea.value` –
  geplante Umstellung (F8), eigener Commit.
- G9 zusätzlich mit echten Klicks auf Seite 876 geprüft: 1366×768 (Seite
  voll, Rest auf neuer Seite, zweimal A+), 375×812 und 1141×253 (Leiste
  zweizeilig) – die Leiste lag jedes Mal über dem Text.
- `node tools/test-board-blocktext-js.js`: **346** (Gruppe 10:
  `flaecheUnter`; Gruppen 11–14: Absätze mit Teilen, Teilfarben,
  Surrogatpaare).
- Mit echten Klicks, Tasten, Maus und Doppelklicks auf den Seiten 876, 5652,
  2323 durchgespielt; Fenstergrößen 1366×768, 1024×768, 820×1180, 375×812,
  1141×253; grüne Tafel, Darkmode, Rest auf neuer Seite mit Seitenwechsel.
  Die Formatierung (Phase 2) wurde auf 876 und 325 mit echten Klicks und echtem
  Tippen geprüft, dazu eine **echte Klassen-Tafel** (Rundlauf bis in die
  Datenbank, siehe unten).
- **Offen:** Abnahme am Smartboard und iPad (Bildschirmtastatur im Feld,
  Antippen der Formatleiste, mit Stift weiterschreiben), in Safari und
  Firefox sowie das **echte Einfügen aus der Zwischenablage** (Liste im
  Unterabschnitt „Betreiber-Abnahme", jetzt für 3.1.149 samt „Text
  bearbeiten").

#### Bekannte Einschränkungen (Nicht-Ziele und Review AP-2.rev)

- Keine gesetzten Formeln, keine Bilder, keine Bedienelemente; Tabellen nur
  als Textzeilen; Accordion-Zeilen nur mit ihrem Titel (in der Tafel nicht
  aufklappbar); keine Hervorhebung von Überschriften.
- HTML-`<sub>`/`<sup>` verlieren die Stellung (`x<sup>2</sup>` → „x2", G7;
  2 Seiten). `<ol reversed>`, `<li value>` ignoriert; MathML ohne
  `data-latex` zerfällt; ein sichtbares Kind unter `visibility:hidden` geht
  verloren; per `height:0`/`clip`/Verschieben Verstecktes wird gelesen (G8,
  G6 – in keinem Container vorhanden).
- G9 (Auswahlleiste über den ersten eingefügten Zeilen) ist seit 3.1.147
  behoben, siehe „Platz für die Auswahlleiste" oben. Die allgemeine Regel in
  `_auswahlLeisteAusrichten` ist unverändert: Wählt man per Lasso eine
  Auswahl, die fast die ganze Höhe füllt, oder schiebt eingefügten Text an
  den oberen Rand, liegt die Leiste weiter oben in der Fläche über der
  Auswahl. Ebenso im Rückfall bei sehr niedrigem Ausschnitt.
- Laufzeit: normaler Text rund 0,8 s je Seite bei 100 000 Zeichen; ein Wort
  aus 100 000 Zeichen ohne Leerzeichen blockiert 2,4 s (G10).
- Klassen-Tafel: Schließen direkt nach „Auf neuer Seite einfügen" kann das
  Speichern der letzten Seite weiter überspringen – vorbestehend, siehe
  „Bekannte, bewusst offene Punkte", Punkt 3 (Warteschlange als Folge-AP).
- **Formatierung (seit 3.1.148, Review AP-2.rev, alle gering):** Glossarbegriffe
  im **Fließtext** sind nicht fett – `glossar-style.css` setzt nur Farbe und
  Unterstreichung, die berechnete Stärke ist 400; fett sind sie nur im fetten
  Umfeld (Blocktitel, `<strong>`), im Fließtext kommt nur die Farbe
  `#71230a` mit (Regel F6, so gewollt). Weitere Punkte (B4, B6, B7, B8,
  Doppelklick mit Leerzeichen) im Abschnitt „Formatierter Text: das Feld
  `teile`", Unterabschnitt „Bekannte Einschränkungen (Phase 2, …)".
- **„Text bearbeiten" (seit 3.1.149):** Einschränkungen (R3 beim Umbruch,
  Zusammenfassen doppelter Leerzeichen, Marke am Ende, Fokus nach
  „Übernehmen" und weitere) im Abschnitt „Formatierter Text: das Feld
  `teile`", Unterabschnitt „Bekannte Einschränkungen (Phase 3, …)".
- Testumgebung: Tafel aus der Konsole mit `{stableContainerId: …}` öffnen
  (sonst speichert sie unter der seitenabhängigen `cbd-container-N`).

#### Modul `board-blocktext.js`

`assets/js/board-blocktext.js`, IIFE, ES5, setzt `window.CBDBoardBlocktext`,
DOM-frei (Harnisch prüft auch Kommentare auf `document`, `localStorage`,
`getContext`, `querySelector`, `getComputedStyle` und auf Backticks).
Textbreiten misst der Aufrufer über `mass(text, px, stil)` (im Browser
`measureText` über `_textMass()`); `stil` ist `{f: 0|1, k: 0|1}` und wird nur
von Aufrufern mit Teilen gebraucht – Zeichenketten-Absätze messen weiter mit
zwei Argumenten, also in normaler Schrift (Messaufrufe wie vor Phase 2). Ein
**Absatz** ist eine Zeichenkette (Verhalten unverändert) oder ein Objekt
`{text, teile?}` (`teile` im Format des Elementmodells; unbrauchbare `teile`
gelten als Klartext). Seit Phase 2 des Vorhabens „Formatierter Text" **acht**
Funktionen (bis 3.1.147 sechs; Gruppe 3 des Harnischs prüft genau diese
acht):

| Funktion | Ergebnis | Regeln (kurz) |
|---|---|---|
| `latexZuText(latex, protokoll)` | lesbarer Unicode-Text | siehe unten; wirft nie, nie ein Backslash; unbekannte Befehle → `protokoll.unbekannt` |
| `absaetzeAusText(text)` | `[string]` | Trennung an Leerzeilen, einzelne `\n` bleiben, getrimmt |
| `umbrechen(text, maxBreite, px, mass)` | `[zeile]` | an Leerzeichen; harte `\n` bleiben; zu breites Wort zeichenweise **je Codepunkt** (Surrogatpaar nie getrennt, B1) |
| `umbrechenTeile(absatz, maxBreite, px, mass)` | `[{text, teile}]` | (neu) gleiche Wortgrenzen und Sonderfälle wie `umbrechen`, aber je Abschnitt gleichen Stils mit `mass(t, px, {f, k})` gemessen (fett ist breiter); das Leerzeichen an der Umbruchstelle entfällt; je Zeile zusammengelegte Teile, Klartextzeile `[{t: zeile}]`, leere Zeile `[]`; ein Teil über `\n` hinweg wird geteilt; Teilung ebenfalls nur an Codepunkt-Grenzen |
| `verteile(absaetze, flaeche, mass, optionen)` | `{px, bloecke:[{text,teile?,x,y,b,h}], rest}` | Schrift `startPx` 24 → `minPx` 18 in 1-px-Schritten, bis alles passt; Zeilenhöhe `1.2*px`, Absatzabstand `Math.round(0.6*px)`; sonst Auffüllen, Teilung an Zeilengrenze; Blöcke ≤ 5000 Zeichen (Teile direkt untereinander). **Mit Objekten:** `teile` nur bei Blöcken mit Formatierung (Verkettung aller `t` === `text`, das eingefügte `\n` gehört zum vorigen Teil, Breite = Summe der Teile), `rest` in Eingabeform (Objekt → `{text[, teile]}` ab der Teilungsstelle, Zeichenketten bleiben Zeichenketten); Zeichenketten, Objekte und gemischte Listen sind erlaubt, Objekte mit leerem `text` zählen nicht |
| `flaecheUnter(sichtbar, rahmenListe, rand)` | `{x,y,b,h}` | unter der Unterkante aller Rahmen, die den sichtbaren Bereich waagrecht schneiden und oberhalb seiner Unterkante beginnen (seit AP-2.fix1); `h` nie negativ |
| `lesbareFarbe(stift, tafel)` | `'#rrggbb'` | Stift, wenn Kontrast ≥ 3:1 (WCAG); sonst Weiß/Schwarz; ungültiger Stift = Schwarz, ungültige Tafel = Weiß |
| `lesbareLauffarbe(farbe, tafel)` | `'#rrggbb'` oder `null` | (neu, F7) Kontrast < 3 → die Farbe in 5-%-Schritten mit Weiß (dunkle Tafel) bzw. Schwarz (helle Tafel) mischen, bis Kontrast ≥ 3 – der Farbton bleibt erkennbar; „dunkel" heißt, Weiß hat zur Tafel mehr Kontrast als Schwarz; idempotent; nimmt nur `#rgb`/`#rrggbb` (sonst `null`, z. B. `rgb()` oder ein Name), ungültige Tafel gilt als Weiß |

`verteile`/`umbrechenTeile` setzen `MAX_TEILE` nicht durch; das tut der
Aufrufer (`_blocktextMitTeilen`, siehe „Einfügen"). Intern: `absatzNormieren`
(eine Stil-Nummer je UTF-16-Einheit, Farben nur nach dem Farbmuster wie in
`board-elemente.js`, ein Low-Surrogat erbt den Stil), der Umbruch arbeitet auf
Bereichen (`umbrecheBereich`, gleiche Regeln und Messaufrufe wie das frühere
`umbrecheZeile`), ein Zwischenspeicher der Teilbreiten je Umbruch (60
formatierte Absätze: 24 771 statt 81 251 Messaufrufe).

**Rest eines geteilten Absatzes (AP-1.fix1):** `rest[0]` ist der
**unveränderte restliche Quelltext** des Absatzes – ohne die weichen
Umbrüche der 18-px-Fläche, harte `\n` bleiben. Ursprünglich verlangte der
Plan die nicht platzierten Zeilen mit `\n` verbunden; das Review fand, dass
die Folgeseite (24 px, evtl. andere Breite) dann treppenartig umbricht und
ein echter Zeilenwechsel nicht mehr erkennbar ist. Ermittelt wird die
Teilungsstelle über die Zahl der Nicht-Leerraum-Zeichen der platzierten
Zeilen (`umbrechen` entfernt nur Leerraum).

**Formelumwandlung (`latexZuText`):** kleiner Zerleger (Befehl, Gruppe,
`^`/`_`, Zeichen) mit Tabellen.
- Hoch-/Tiefstellung über Unicode (`H_2O` → `H₂O`, `SO_4^{2-}` → `SO₄²⁻`,
  `v_{\text{max}}` → `vₘₐₓ`); nicht abbildbar: Gruppe als `^(…)`/`_(…)`,
  Einzelzeichen als `^q`. `°`, `‡`, `′`, `*` stehen ohne `^`
  (`25\,^\circ\text{C}` → `25 °C`, `\Delta G^‡` → `ΔG‡`).
- Brüche `a/b`; Klammern nur, wenn nötig – ohne Klammern bleiben Zahlen,
  ein Zeichen (auch mit Index: `x²`, `c°`), ein einzelner Textbefehl
  (`\frac{\mathrm{mol}}{\mathrm{L}}` → `mol/L`). Wurzeln `√x`, `³√x`.
- Leerzeichen: nach griechischen/Zeichen-Befehlen entfällt eins (`\Delta G`
  → `ΔG`); Relationen/Pfeile immer mit Leerzeichen (`A\rightarrow B` →
  `A → B`); `\cdot`, `\times`, `\pm` nur, wenn links eines steht;
  Funktionsnamen (`\ln K`) behalten es. Innenränder von Klammern entfallen.
- Beschriftete Pfeile `\xrightarrow[u]{o}` → `→(o, u)`, `\overset{X}{Y}` →
  `Y(X)`; `\ce{…}`: Ziffern nach Buchstabe/`)` tief, Ladungen hoch
  (`Fe3+` → `Fe³⁺`), Pfeile `->`, `<=>`, `<->`.
- Unbekannter Befehl → Name ohne Backslash, Argumente laufen weiter
  (`\foo{x}` → `foox`). Tiefenschutz `MAX_TIEFE` 100 (Gruppen und Befehle
  zusammen; darüber flach, ohne Rekursion); sonst `try/catch` mit Rückfall
  „Quelltext ohne Backslashes".
- Listen per `Array.isArray`, nicht `instanceof Array` – der Harnisch
  übergibt Arrays aus einem anderen `vm`-Kontext (erster grüner Versuch
  scheiterte daran).
- Trimmen per Schleife, nicht per `/\s+$/` (quadratisch bei langen
  Leerzeichenfolgen; die Eingabe sind frei geschriebene Formeln aus dem
  Seiteninhalt).

**Messwerte (Bestandslauf über alle Formeln der Website):** 2915 eindeutige
Formeln (5685 Vorkommen auf 246 Seiten): 0 Ausnahmen, 0 Ergebnisse mit
Backslash, **0 % unbekannte Befehle**, rund 15 ms in Node, 24 ms im Browser.
30 Stichproben: 27 lesbar, 3 vereinfacht, 0 falsch (Liste im Plan,
Übergabenotiz AP-1.2). Häufigste Befehle: `\mathrm` (1046 Formeln),
Backslash-Leerzeichen (705), `\text` (697), `\cdot` (334), `\frac` (320);
`\ce` nur in 3 Formeln.

**Testmaterial `tools/fixtures/blocktext/`** (README dort): acht Paare
`<name>.html` (sichtbarer Inhalt von `.cbd-board-content` echter Container,
versteckte Teile entfernt, abweichender Darstellungstyp als
`style="display:…"` konserviert, weil der Prüfseite das Website-CSS fehlt)
und `<name>.erwartet.txt` (Text für den Schüler). **Formeln als Platzhalter
`{{F:<data-latex>}}`**; ein Platzhalter endet am ersten `}}` mit
ausgeglichenen Klammern (`{{F:C_{40}}}` kommt vor). Vor dem Vergleich
`\r\n` → `\n` (Repo mit `core.autocrlf`). Dazu `formeln.json` (Bestand).
Formeln aus Blocktiteln stehen in `post_content` JSON-maskiert
(Backslash als `\`+`u005c`) – beim Erheben zurückgewandelt.

**Befunde der Bestandsaufnahme (Phase 1, in Phase 2 umgesetzt):** Accordion-Zeilen
lassen sich in der Tafel NICHT aufklappen (die Kopie trägt
`data-mb-accordion-init`, das Blockskript startet nicht neu) – kopierbar
sind nur die Zeilentitel, die in `h3 > button` stehen (deshalb: Knopf in
Überschrift zählt als Text). Quiz-Blöcke verstecken Lösungen per
`display:none`; Antwortknöpfe sind `<button>`. `opacity: 0` ist **kein**
Versteck-Merkmal (Einblend-Animation der Formeln). KaTeX gibt hier nur
`.katex-html` (`aria-hidden`) aus, kein `.katex-mathml`. `.screen-reader-text`
überspringen (Review-Befund G7).

**Bekannte, bewusst akzeptierte Einschränkungen (Review AP-1.rev, alle
gering):** Breite ≤ 0 schaltet den Umbruch ab, dann können Teilblöcke über
die Fläche ragen; Optionen ohne Grenzprüfung (G1). Akzent nur auf dem
letzten Zeichen (`OZ̅`), verschachteltes `\overset`/`\underset` unten vor
oben, `\ce`-Pfeilbeschriftung nicht als Chemie gesetzt, `flach()` verschluckt
ab 100 Ebenen das Zeichen nach einem Backslash (G5). `·` nach griechischem
Buchstaben ohne Leerzeichen (`ε·c · d`, G4). Zeichenweise Teilung trennt
kombinierende Zeichen (G6); Surrogatpaare trennt sie seit 3.1.148 nicht mehr
(Befund B1 des Vorhabens „Formatierter Text", Gruppe 14 des Harnischs). Harnisch-Lücken:
`teileNachZeichen`-Grenze ±1 und `MAX_TIEFE` werden von keiner Prüfung
festgenagelt (G3).

**Prüfungen:** `node tools/test-board-blocktext-js.js` – **346 Prüfungen**
(Gruppe 0 DOM-frei/ES5, 1/1b `latexZuText` inkl. 18 bösartiger Eingaben,
2 Bestandslauf, 3–8 Schnittstelle (seit Phase 2 des Vorhabens „Formatierter
Text" genau acht Funktionen) und AP-1.3-Funktionen, 9 Befunde des Reviews
Phase 1, 10 `flaecheUnter` nach Review Phase 2; Phase 2 des Vorhabens
„Formatierter Text": 11 `umbrechenTeile`, 12 `verteile` mit Absatz-Objekten
(12g: Verkettung === `text` über alle Blöcke und Rest-Objekte), 13
`lesbareLauffarbe`, 14 Surrogatpaare); Mutationsproben über
`CBD_BLOCKTEXT_DATEI` (22 von 22 Mutationen der Phase 2 erkannt).

### Formatierter Text: das Feld `teile` (Plan `Plan_Archiv/PLAN-Blocktext-Formatierung.md`, Phasen 1 bis 3, abgeschlossen 2026-10-29, Plugin 3.1.149)

Das Vorhaben „Formatierter Text auf der Tafel und ‚Text bearbeiten'": Beim
Übernehmen eines Blocktexts auf die Tafel bleiben **fett, kursiv und Farbe**
erhalten (Phase 2, Plugin 3.1.148), und ein einzelner Text lässt sich
nachträglich bearbeiten (Phase 3, Plugin 3.1.149). **Phase 1 legte das
Fundament:** Datenformat, Prüfung in Browser und Server, Zeichnen und Messen,
Darkmode – ohne ZIP, die Bedienung blieb unverändert. **Phase 2 machte die
Funktion sichtbar:** „Text auf die Tafel" liest die Formatierung des Blocks,
die Vorschau ist ein formatiert bearbeitbares Feld mit Formatleiste, der Rest
auf einer neuen Seite behält die Formatierung. **Phase 3 ergänzte „Text
bearbeiten":** der Knopf in der Auswahlleiste, `textErsetzen()` und das Fenster
im selben Feld (Beschreibung im eigenen Abschnitt „Text bearbeiten" weiter
oben; hier stehen nur Prüfungen, Einschränkungen und Abnahme der Phase 3). Die
Abschnitte bis „Rückweg auf 3.1.147" beschreiben das Fundament (Phase 1);
danach folgen die Unterabschnitte der Phase 2, die gemeinsame Liste der
bekannten Einschränkungen und die der Phase 3. **Stand: ausgeliefert mit
3.1.149.** Phase 1 bis 3 sind auf `main` (Merge der Phase 3: `5fe81af`,
Versionserhöhung: `315c12f`; Phase 2: `771e887` und `1ba03d8`); das ZIP
`dist/container-block-designer-3.1.149.zip` (49,1 MB, 51 486 844 Byte, 1008
Dateien, gebaut mit `npm run build`) enthält alle drei Phasen und ist geprüft
(Version in der Hauptdatei, die Dateien der Phasen 1 bis 3 byte-gleich zum
Repo, kein `tools/`, `--no-dev`-Autoloader ohne Fatal unter PHP 8.5 und 8.3).
Hochgeladen wird **3.1.149 direkt** (3.1.148 ist darin enthalten, kein
Zwischenschritt). Den Live-Upload macht der Betreiber; die Abnahme am echten
Gerät steht aus (Unterabschnitt „Betreiber-Abnahme").

#### Das Format (Entscheidungen F1–F5)

Text-Element: `{id, typ:'text', farbe, breite, text, x, y [, teile] [, winkel]}`
mit `teile: [{t, f?, k?, farbe?}]`:

- `t` – der Abschnitt, eine nicht leere Zeichenkette (darf `\n` enthalten),
- `f` – fehlt oder genau `1` (fett), `k` – fehlt oder genau `1` (kursiv),
- `farbe` – fehlt oder passt auf das Farbmuster (`#rgb`, `#rrggbb`,
  `rgb()`/`rgba()`); fehlt sie, gilt die Farbe des Elements.

**`text` bleibt immer vollständig erhalten (F1)** und ist die maßgebliche
Fassung; `teile` gliedert denselben Text nur. Deshalb bleibt das Format
`v: 1` (wie beim optionalen `winkel`), und ein Modell **ohne** `teile` wird
byte-gleich zu 3.1.147 geschrieben (belegt: 500 Zufallsmodelle, 9142
Vergleiche `main` ↔ Branch ohne Abweichung; im Harnisch Fall j).

**Prüfregel (F2/F3), in Browser und Server dieselbe:**

1. Die **Verkettung aller `t` ist genau der (auf 5000 Zeichen gekürzte)
   `text`.** Reiner Stringvergleich, kein Zählen von Zeichenpositionen –
   JavaScript zählt UTF-16-Einheiten, PHP Codepunkte; ein Stringvergleich ist
   in beiden Sprachen gleich. Ein gekürzter Text passt deshalb nicht mehr zu
   seinen Teilen und verliert nur die Formatierung.
2. Jeder Teil: `t` nicht leere Zeichenkette; `f`/`k` fehlen oder sind genau
   die Ganzzahl 1 (nicht `true`, `2`, `'1'`, `0`); `farbe` fehlt oder passt
   auf das Farbmuster; unbekannte Schlüssel entfallen. **„Fehlt" heißt:
   Schlüssel nicht vorhanden** (JS `=== undefined`, PHP `array_key_exists()`),
   ein vorhandenes `null` ist ungültig.
3. Höchstens `MAX_TEILE` = 1000 Teile, mindestens einer.
4. Mindestens ein Teil trägt `f`, `k` oder `farbe` – sonst ist es Klartext
   und das Feld entfällt („ohne Formatierung kein Feld").
5. Ein ungültiger Teil, eine falsche Verkettung, ein Nicht-Array oder eine
   leere Liste verwirft **nur das Feld `teile`**, nie das Element; es wird
   nie repariert.

**Dieselbe Regel steht an zwei Stellen – bei Änderung beide nachziehen:**
`pruefeTeile(teile, text)` in `assets/js/board-elemente.js` (intern, von
`pruefeElement()` gerufen, also von `pruefeModell`/`deserialisiere`) und
`CBD_Classroom::elemente_teile($teile, $text, $farb_muster)` in
`includes/class-cbd-classroom.php` (private, statisch, von
`pruefe_elemente_json()` gerufen; Konstante `ELEMENTE_MAX_TEILE` = 1000).
Beide tragen den Kommentar „Gleiche Regel wie …"; beide Harnische führen
dieselbe Fallliste (JS Gruppe 13, PHP Gruppe I). PHP prüft die Teilfarbe mit
dem Modifikator `D`, sonst ließe `$` einen angehängten Zeilenwechsel durch,
den JavaScript ohne m-Flag ablehnt. Der Server prüft gegen den schon auf 5000
Zeichen gekürzten Text und verkettet mit frühem Abbruch (Speicherspitze).

**Schlüsselreihenfolge:** Element `id, typ, farbe, breite, text, x, y, teile,
winkel`, Teil `t, f, k, farbe` – in Browser und Server gleich, damit die
Ausgabe byte-gleich bleibt. Der interne Helfer `mitTeile(el, teile)` hängt
`teile` an (nur bei nicht leerem Array, als Kopie nur mit `t`/`f`/`k`/`farbe`),
Aufruf immer `mitWinkel(mitTeile(…), winkel)`. **`board-elemente.js` baut
Elemente an mehreren Stellen Feld für Feld neu – jede Stelle, die ein
Text-Element neu baut, muss `teile` mitnehmen,** sonst verschwindet die
Formatierung still (z. B. nach A+): `pruefeElement()`, `versetzt()` (genutzt
von `verschiebe`, `kopiere`, `drehe`), `textGroesse()`, `skaliere()`,
`serialisiere()`. Wer eine neue Funktion schreibt, die Text-Elemente neu
baut, ergänzt sie dort und in Gruppe 13 des Harnischs.

**Neue öffentliche Funktionen von `CBDBoardElemente`:**

| Funktion | Ergebnis |
|---|---|
| `MAX_TEILE` | 1000 |
| `schrift(px, f, k)` | `'[italic ][bold ]<px>px sans-serif'` (Canvas-`font`; italic steht vor bold); `schrift(24, 1, 1)` → `'italic bold 24px sans-serif'` |
| `zeilenTeile(el)` | je Zeile (`\n`) eine Liste `[{t, f:0\|1, k:0\|1, farbe}]`; `farbe` aufgelöst (`teil.farbe` sonst `el.farbe`); Teile über einen Zeilenwechsel werden geteilt; leere Zeile → `[]`; ohne `teile` ein Teil je Zeile; **ungültige `teile` gelten wie fehlende** (gezeichnet wird genau, was Speichern und Laden übrig ließen); Zeilenzahl immer `text.split('\n').length`; Kosten O(Textlänge) je Aufruf |
| `teileZusammenlegen(teile)` | **nur fürs Erzeugen (F4, die Prüfung legt nie zusammen):** neues Array, leere/fehlende `t` entfallen, `f`/`k` wahr → 1 bzw. entfallen, ungültige `farbe` entfällt, benachbarte gleiche `(f, k, farbe)` werden verbunden, nur Klartext → `[]`; `MAX_TEILE` wird hier **nicht** durchgesetzt (Erzeuger bleiben unter 1000 Teilen, sonst verliert der Text beim Prüfen seine Formatierung) |

**Messsignatur:** `rahmen(el, ctxMass)` ruft die Messfunktion jetzt als
`ctxMass(text, px, {f: 0|1, k: 0|1})`; die Breite einer Zeile ist die Summe
ihrer Teile, jeder in seinem Stil gemessen (fett und kursiv sind breiter).
Ohne Messfunktion bleibt es bei 0,6 × px je Zeichen; leere Zeilen werden nicht
mehr gemessen (Breite 0, Ergebnis gleich wie vorher). Ältere Messfunktionen
mit zwei Parametern laufen weiter und messen fett/kursiv dann in normaler
Schrift.

#### Zeichnen und Messen in `board-mode.js` (AP-1.3, AP-1.fix1)

- **Eine Messfunktion: `_textMass()`.** Liefert `function(text, px, stil)`,
  setzt `this.drawingCtx.font = CBDBoardElemente.schrift(px, stil.f, stil.k)`
  und misst mit `measureText`; ohne Zeichenebene `null` (das Modul schätzt
  dann). `_rahmen(el)` (mit dem Zwischenspeicher `_rahmenCache`, der an der
  Objektidentität hängt – jede Änderung baut neue Objekte, das passt) und
  `_lassoAbschliessen()` messen **nur noch darüber**; alle übrigen
  Rahmen-Nutzer (Strich-Radierer, Punkt-Radierer, `_textInKreisNaehe`,
  Auswahlrahmen, Blocktext) gehen über `_rahmen`. `_textMass()` ist als
  eigene Eigenschaft ersetzbar (die Stellvertreter-Probe der Prüfseite tut
  das). Seit AP-2.3 misst auch `_blocktextVerteilen()` („Text auf die
  Tafel") nur noch darüber – mit Stil, sodass ein fetter oder kursiver Teil
  beim Umbruch und Verteilen in seiner Schrift gemessen wird; nur das
  laufende x in Pass 4 (nächster Punkt) misst weiter selbst, mit derselben
  Schrift.
- **`zeichneModell()`, Pass 4 (Text):** je Element `px = schriftPx(breite)`,
  `textBaseline 'top'`, Drehung wie bisher (`translate(x, y)` + `rotate`);
  je Zeile `i` aus `zeilenTeile(el)` je Teil `ctx.font = schrift(px, f, k)`,
  `ctx.fillStyle = teil.farbe`, ein `ctx.fillText(teil.t, zx, ty + i * px *
  1.2)`, danach rückt das laufende `zx` um die mit derselben Schrift
  gemessene Breite des Teils vor. **Gemessen wird nur, wenn in derselben
  Zeile noch ein Teil folgt** (`ti + 1 < zeilen[li].length`, Review-Befund B5):
  Ein Text ohne `teile` – jede bestehende Tafel – ist eine Zeile = ein Teil
  und misst beim Zeichnen gar nicht. Ohne die Bedingung kostete das
  zusätzliche `measureText` je Zeile und Bild bei 240 Zeilen 1,8 → 2,6–3,0 ms,
  im Ziehen und Drehen je Frame. **Wer in Pass 4 etwas ergänzt, muss die
  Bedingung beibehalten;** die Prüfung `zeichnenMisstNurFolgendeTeile` in
  `tools/test-board-format.js` schlägt sonst an (A Text ohne `teile`,
  drei Zeilen → 0 Aufrufe; B eine Zeile aus drei Teilen → 2; C ein Teil über
  den Zeilenwechsel → 2).
- **Ohne `teile` pixelgleich zu 3.1.147** (Prüfung gegen die alte
  Zeichenroutine, auch gedreht); einzige Abweichung: leere Zeilen rufen keinen
  `fillText('')` mehr auf (ohne Wirkung).
- **Alle Lasso-Aktionen behalten `teile`:** A−/A+, Verschieben (Maus), Drehen,
  Duplizieren (die Kopie mit neuer ID), Strg+Z (nach vier Rückgängig ist das
  Original dieselbe Referenz), lokales Speichern und Wiederöffnen (danach wird
  formatiert gezeichnet), Strich- und Punkt-Radierer (löschen ein formatiertes
  Element wie ein unformatiertes) – alles in `test-board-format.js`.
- **Leistung** (Richtwerte aus dem Review, im ausgeblendeten Browser-Bereich
  gemessen): 60 Absätze / 240 Zeilen 1,8 ms vor Phase 1; mit 20 Teilen je
  Absatz 7,6 ms, mit 100 Teilen je Absatz 24 ms; 5000 Zeichen in 1000 Teilen
  5,0 ms (`zeilenTeile` allein 0,22 ms). `zeichneModell()` prüft `teile`
  bei jedem Aufruf über `zeilenTeile` → `pruefeTeile` (O(Textlänge) je
  Element; Elemente ohne `teile` überspringen das) – im Ziehen/Drehen je Frame,
  bei sehr langen formatierten Texten im Auge behalten.
- **Falle für künftige Pixelprüfungen:** Chrome schaltet eine Zeichenfläche
  nach wiederholtem `getImageData` auf Software-Zeichnen um; die
  Kantenglättung der Schrift ändert sich dabei um bis zu 85 Stufen (fünf
  Durchläufe derselben Routine: der zweite weicht um 23 Bytes ab, der dritte
  bis fünfte um 2057, untereinander bit-gleich). Pixelvergleiche in
  `test-board-format.js` wiederholen das Paar deshalb bis zu fünfmal und
  bewerten das erste übereinstimmende.

#### Rückweg auf 3.1.147 (F1)

Eine ältere Version (3.1.147 oder früher) kennt `teile` nicht: Der Browser
(`pruefeElement()`) verwirft das Feld beim Laden, der Server
(`pruefe_elemente_json()`) beim nächsten Speichern – **der `text` bleibt
vollständig, nur die Formatierung entfällt.** Das PNG ist maßgeblich (E7) und
zeigt Fett und Farbe weiter, bis in der älteren Version neu gespeichert wird;
danach ist die Formatierung auch dort weg. Kein Datenbankschema ändert sich,
es ist weder ein Rückbau noch eine SQL-Anweisung nötig (wie beim Rückweg von
`winkel`). Wird danach 3.1.148 erneut eingespielt, ist die verlorene
Formatierung nicht wiederherstellbar (der Text bleibt erhalten). Phase 2 legt
kein weiteres Feld, keine Einstellung und keinen Schalter an: Der Rückweg ist
unverändert das ZIP der Vorversion (`container-block-designer-3.1.147.zip`);
die Vorschau von „Text auf die Tafel" ist dort wieder ein einfaches
Textfeld ohne Formatierung. **Phase 3 legt ebenfalls nichts Neues an** (kein
Feld, keine Einstellung, kein Schalter, keine PHP-Datei): Der Rückweg von
3.1.149 ist das ZIP `container-block-designer-3.1.148.zip` – dort fehlt nur
der Knopf „Text bearbeiten", alle Texte (auch die mit „Text bearbeiten"
geänderten) bleiben samt Formatierung; beim Rückweg auf 3.1.147 gilt der
Absatz oben.

#### Bekannte Einschränkungen (Review AP-1.rev, alle gering)

- **B2 – Kürzung nach UTF-16 statt Codepunkten:** JavaScript kürzt `text`
  auf 5000 UTF-16-Einheiten, PHP auf 5000 Codepunkte. Bei mehr als 5000
  Zeichen mit Emoji behält der Server `text` und `teile` (sie passen zu den
  ersten 5000 Codepunkten), der Browser kürzt beim Laden früher, die
  Verkettung passt nicht mehr und `teile` wird verworfen. Zusätzlich kann
  `substring` ein Surrogatpaar zerschneiden (Folge wie in „Bekannte, bewusst
  offene Punkte", Punkt 1). Erreichbar nur über das Text-Werkzeug (hat kein
  `maxlength`) mit über 5000 Zeichen. Kandidat für ein späteres AP:
  Kürzung nach Codepunkten bzw. eine Obergrenze im Text-Werkzeug.
- **B1 – Teilung mitten im Surrogatpaar (in Phase 2 umgesetzt, AP-2.2):**
  Teile, deren Grenze ein Surrogatpaar zerschneidet
  (`[{t:'a\ud83d',f:1},{t:'\ude00b'}]`), nimmt der Browser an; PHP-`json_decode`
  lehnt die einzelnen Hälften ab (`JSON_ERROR_UTF16`) und
  `pruefe_elemente_json()` liefert `false` – die **ganze Elementliste** der
  Klassen-Tafel entfiele, nur das PNG bliebe. Die Prüfung selbst lässt das
  weiter zu (reine Validierung, F4); die **Erzeuger** teilen deshalb nur an
  Codepunkt-Grenzen: `umbrechen` und `umbrechenTeile` (je Codepunkt),
  `teileNachZeichen` (rückt eine Grenze im Paar vor); die Prüfungen der
  Gruppe 14 des Harnischs halten das fest. Das gilt seit 3.1.148 auch für das
  bereits vorher vorhandene `umbrechen` (es zerschnitt Emoji im `text` schon
  seit 3.1.146 – in 144 von 1000 Zufallsfällen mit Emoji, jetzt 0). Wer
  einen weiteren Erzeuger schreibt, muss dieselbe Regel einhalten.
- **B3 – Unicode-Leerraum in `rgb()`:** JavaScript-`\s` erkennt ihn, PCRE
  ohne Modifikator `u` nicht; vorbestehend gleich bei der Farbe des Elements.
  Real nicht erreichbar, weil `getComputedStyle` und die Stiftfarben
  ASCII liefern.
- **B4 – nur bei handgebauten Eingaben:** `f`/`k` als JSON `1.0`/`1E0`
  (JavaScript liest die Zahl 1, PHP einen `float` und verwirft), `teile` als
  JSON-Objekt mit den Schlüsseln `"0"`, `"1"` … (PHP dekodiert es als Array
  und nimmt es, der Browser verwirft es mit `Array.isArray`). Kein echter
  Client erzeugt das; keine Maßnahme.
- **Erzeuger-Hinweis (B10, in Phase 2 umgesetzt, AP-2.1):** `getComputedStyle`
  kann für `color-mix()` `color(srgb …)` oder `oklab(…)` liefern, das nicht
  aufs Farbmuster passt; `teileZusammenlegen` lässt eine solche Farbe still
  entfallen. Der Leser des Blockbereichs normalisiert berechnete Farben
  deshalb mit `blocktextHexFarbe()` auf `#rrggbb` (Einzelheiten und die
  Formen, die er nicht kann, im Unterabschnitt „Formatierung lesen").
- **Darkmode:** Dunkle Teilfarben erscheinen im Darkmode bei weißer Tafel
  hell (Rot als Rosa, Blau als Hellblau), der Farbton bleibt (F13, Abschnitt
  „Tafelmodus im Darkmode"). `lesbareLauffarbe` rechnet gegen die
  gespeicherte Farbe und braucht keine Darkmode-Sonderbehandlung. Gelesen
  wird der Blockbereich im Darkmode mit den Stilen des Hellmodus
  (`_imHellmodus`), damit die gespeicherten Farben nicht vom Modus der
  Lehrperson abhängen.

#### Prüfungen und Abnahme (Phase 1)

- `node tools/test-board-elemente-js.js`: **363** (Gruppe 13 „teile": 97);
  `php tools/test-board-elemente.php`: **239** OK (Gruppen A–H 130,
  Gruppe I „teile": 109; unter PHP 8.5 und 8.3 mit der All-inkl-ini).
  Mutationsproben: 21 von 21 Mutationen der JS-Gruppe 13 erkannt, 19 von 21
  der PHP-Gruppe I (die zwei übrigen sind gleichwertig), 6 von 6 Mutationen
  an `board-mode.js` (AP-1.3) und zwei weitere für Pass 4 (AP-1.fix1), alle
  erkannt.
- Prüfseite `tools/test-board-zeiger.html`: **232 / 232** (218 + 14 aus
  `tools/test-board-format.js`: 13 aus AP-1.3, eine aus AP-1.fix1).
- Gleichheit JS ↔ PHP: Wegwerf-Vergleich (506 Fälle: 94 Grenzfälle, 400
  Zufallszerlegungen, 12 handgebaute JSON-Texte) über den Weg
  `JSON.stringify` → `addslashes` → echte `pruefe_elemente_json()` →
  `deserialisiere()`: 494 gleich, die 12 abweichenden sind B1–B4 oben.
  Integrationstest des Rundlaufs JS → Server → JS: alle Elemente
  inhaltsgleich, erneut serialisiert byte-gleich.
- Mit echter Maus auf der Testinstallation (Seite 876): formatiertes Element
  wird fett/kursiv/farbig gezeichnet, Lasso wählt es, Ziehen, A+ und
  Duplizieren behalten `teile`; Darkmode nach F13 (Rot rötlich, Blau
  bläulich, Lasso-Rahmen orange). **Abnahme am Smartboard/iPad steht aus.**

#### Formatierung lesen (Phase 2, Entscheidungen F6 und F10)

`_blocktextLesen(wurzel, optionen)` in `board-mode.js` liefert je Absatz
zusätzlich `teile` im Format des Elementmodells – **nur bei formatierten
Absätzen, sonst fehlt der Schlüssel** (Reihenfolge `art, text, teile`). Der
reine `text` ist exakt derselbe wie vor Phase 2: die acht Testmaterial-Paare
(`tools/fixtures/blocktext/*.html` gegen `_blocktextAlsText()`) und 200 000
Zufallszeichenfolgen gegen die frühere Regex-Kette ergaben 0 Abweichungen.

- **Regel F6:** fett = berechnete `font-weight` ≥ 600 (zur Sicherheit auch
  `bold`/`normal`); kursiv = berechneter `font-style` `italic` oder
  `oblique …`; Farbe = berechnete Textfarbe, die von der **Grundfarbe**
  abweicht. Das erfasst `<strong>`, `<em>`, Überschriften, Glossarbegriffe,
  Links und Editor-Farben mit einer Regel, unabhängig vom Markup. Grundfarbe =
  `optionen.grundfarbe`, sonst die berechnete Farbe des ersten
  `.cbd-container-content` in der Wurzel, sonst die der Wurzel (ein
  Block-Design mit eigener Textfarbe färbt also nicht jeden Teil). Ist die
  Grundfarbe selbst nicht lesbar (z. B. `oklab` am Container), gilt jede
  lesbare Farbe als abweichend – praktisch nicht erreichbar. Alpha 0 (durchsichtig)
  zählt nicht als Farbe, jedes Alpha > 0 wird als deckende Farbe übernommen
  (halb durchsichtiges Rot → Rot).
- **Farben → `#rrggbb` (B10, `blocktextHexFarbe(wert)`):** `#rgb`,
  `#rrggbb`, `rgb()`/`rgba()` (Komma- oder Leerzeichenform) und `color(srgb r
  g b [/ a])` (Anteile 0 bis 1; Chrome liefert das für `color-mix()`)
  werden zu `#rrggbb`; `oklab()`, `lab()`, `color(display-p3 …)`, Farbnamen
  und Werte außerhalb des Bereichs ergeben **keine** Teilfarbe (siehe B4 in
  den bekannten Einschränkungen).
- **Stil je Zeichen:** Der Leser führt neben dem Text eine gleich lange Liste
  der Stile (`{f, k, farbe}` je UTF-16-Einheit). Stil eines Textknotens =
  berechneter Stil seines Elternelements, Formeltext = Stil des
  Formel-Elements; Klartext sind Listenpräfix („• ", „n. "), „ | " zwischen
  Tabellenzellen, Leerzeichen an Blockgrenzen in einer Tabellenzeile und das
  `\n` aus `BR`. Ein `\n` aus `PRE` behält den Stil seines Textknotens. Die
  Leerraum-Bereinigung läuft **zeichenweise** über Text und Stile zugleich
  (`blocktextBereinigen`, bitte nicht auf die früheren regulären Ausdrücke
  umstellen): Von mehreren Leerzeichen behält **das erste** seinen Stil
  (`<p>a <strong> b </strong> c</p>` → `a ` normal, `b ` fett, `c` normal).
  Danach legt `CBDBoardElemente.teileZusammenlegen` die Teile zusammen.
- **Optionen** (dieselbe Funktion liest auch das Bearbeitungsfeld zurück,
  F10 – eine Regel für Block und Feld):

  | Option | Wirkung |
  |---|---|
  | `grundfarbe` | ersetzt die berechnete Grundfarbe (`#rrggbb` u. a., ungültig = nicht gesetzt); Teile in dieser Farbe tragen keine eigene |
  | `nbsp` | `true`: geschütztes Leerzeichen (U+00A0) wie ein Leerzeichen (zusammengefasst, am Rand entfernt, auch in `PRE`); ohne Option bleibt es erhalten. **Gesetzt wird sie derzeit von niemandem** – das Feld liest seit AP-2.fix2 mit `nbsp: false` |
  | `pre` | `true`: die Wurzel wird wie ein `PRE` gelesen, `\n` in Textknoten bleibt Zeilenwechsel. Nur `_textFeldLesen()` setzt sie: Im `pre-wrap`-Feld fügen Chrome/Safari einen Zeilenwechsel (Umschalt+Enter, `insertLineBreak`) als `\n`-**Zeichen** statt `<br>` ein; ohne die Option würde er beim Lesen zum Leerzeichen |

- **`_blocktextAbsaetze()`** → `[{text, teile?}]` für `.cbd-board-content`
  (ohne `art`, ohne offene Tafel `[]`); liest über `_imHellmodus` (eigener
  Unterabschnitt unten). Die Vorschau nutzt sie, `_blocktextAlsText()` nur
  noch die Prüfungen.
- **Gemessen** (Seite 876, Testinstallation): Block mit 9 Absätzen, 4 mit
  `teile`, im Hellmodus 0,5–1,2 ms; 60 formatierte Absätze 3,3–17,3 ms; Seite
  325 (25 Absätze, alle mit `teile`) 7,1 ms.
- **Testseiten:** 876 (Glossar, fett, kursiv) und 325 (Editor-Farbe
  `#ac1313`). Auf 876 trägt der Blocktitel `f:1`, die Glossarbegriffe im
  Fließtext nur `farbe:'#71230a'`.

#### Das Bearbeitungsfeld: `_textFeldBauen`, `_textFeldLesen` (Phase 2, F8/F9)

Die Vorschau von „Text auf die Tafel" ist ein `div.cbd-board-blocktext-feld`
mit `contenteditable="true"` (`role="textbox"`, `aria-multiline`, `aria-label`,
`spellcheck="false"`, `autocorrect="off"`, `autocapitalize="off"`) und einer
Formatleiste. Beide baut `_textFeldBauen(absaetze, optionen)` → `{feld,
leiste}` – **bewusst als eigene Methode: Phase 3 („Text bearbeiten", seit
3.1.149) verwendet sie mit `modus: 'bearbeiten'` wieder** (Abschnitt „Text
bearbeiten").

- **`optionen`:** `modus` (`'vorschau'`, Standard: je Absatz ein `div`, Enter =
  neuer Absatz; `'bearbeiten'`: alle Absätze in EINEM `div`, durch `<br>`
  getrennt, Enter ohne Umschalt = Zeilenwechsel per `insertLineBreak`,
  Umschalt+Enter bleibt dem Browser, der ebenfalls einen Zeilenwechsel
  einfügt), `grundfarbe` (`#rrggbb`: Einfügefarbe bzw. Elementfarbe),
  `hintergrund` (Tafelfarbe). Hintergrund und Grundschrift setzt der Code
  inline – das Feld zeigt **bewusst die Tafelfarben**, auch im Darkmode; die
  `data-grundfarbe` am Feld nutzt `_textFeldLesen()`.
- **Inhalt nur über DOM-Methoden** (`createElement`, `createTextNode`,
  `<br>`) – nie `innerHTML` mit Text aus dem Block oder der Zwischenablage
  (XSS; `grep innerHTML` trifft im neuen Code nur einen Kommentar, eine
  Prüfung belegt, dass `&lt;img onerror&gt;` im Block Text bleibt). Je
  formatiertem Teil ein `span` (`font-weight: bold`, `font-style: italic`,
  `color`), Klartext als Textknoten, `\n` → `br`. `teile` werden nur
  übernommen, wenn sie ein Array gültiger Teile sind und ihre Verkettung den
  Text ergibt – sonst steht der Absatz als Klartext da. (Review AP-2.rev B1:
  die Schleifenbedingung muss `teile` **vor** `teile.length` prüfen, sonst
  wirft ein ungültiger Teil einen TypeError; behoben in AP-2.fix2, Prüfung
  „AP-2.fix2 (B1)".) **Teilfarben** gehen durch `lesbareLauffarbe(farbe,
  hintergrund)` (F7), auch bei der Farbwahl in der Leiste.
- **Formatleiste** `div.cbd-board-blocktext-format` (`role="toolbar"`): **F**
  (Fett), **K** (Kursiv), sechs Farbknöpfe aus `this.presetColors` (Schwarz,
  Weiß, Rot, Blau, Gelb, Grün, Namen in `FORMAT_FARBNAMEN`, Farbe als
  Hintergrund) und **Standard** (setzt `foreColor` auf die Grundfarbe –
  der Leser liest sie dann als „keine eigene Farbe"). Mindestens 36 × 36 px
  (Touch; Layoutgröße, das Fenster blendet mit `scale(0.98)` ein). Die Leiste
  ist **ein** Tab-Halt (Muster `role="toolbar"`, Pfeiltasten, Pos1/Ende).
  `pointerdown` und `mousedown` der Leiste werden verhindert, damit Fokus und
  Markierung im Feld bleiben.
- **Formatieren über `document.execCommand`** (F9): `styleWithCSS` an, dann
  `bold`, `italic` oder `foreColor` (mit der lesbaren Teilfarbe). Die einzige
  browsereigene Möglichkeit ohne Bibliothek (Chrome, Safari/iPad, Firefox
  haben sie, obwohl als veraltet markiert; eine Editor-Bibliothek verbietet
  die DSGVO-Linie). **Markierungsregel:** Liegt die aktuelle Markierung im
  Feld, gilt sie (nur eine Schreibmarke → nichts); liegt keine im Feld
  (auf dem iPad kann sie beim Antippen verloren gehen), gilt die zuletzt dort
  per `selectionchange` gemerkte (`this._textFeldLauscher`, abgemeldet über
  `_textFeldLauscherEntfernen()` in `_blocktextFensterSchliessen`, also auch
  bei `close()`, `destroy()` und `_openOverlay()`; es gibt höchstens einen).
  Vor dem Befehl wird die Markierung wiederhergestellt und das Feld fokussiert.
- **Ereignisse am Feld:** `paste` → Standard verhindert, **nur Klartext**
  aus `clipboardData.getData('text/plain')` per `insertText` (Modus
  `bearbeiten` zeilenweise mit `insertLineBreak`; im Modus `vorschau` wird
  jede eingefügte Zeile ein eigener Absatz, so verhalten sich Chrome und
  Safari bei `insertText`); `drop` und `dragover` gesperrt (fremdes Markup
  käme sonst hinein); **Strg/Cmd+U** und `beforeinput` `formatUnderline`
  (iPad-Menü „BIU") verhindert – Unterstrichenes käme nicht auf die Tafel
  (Nicht-Ziel). Enter je Modus wie oben (im Modus `vorschau` vorher
  `defaultParagraphSeparator` `div`).
- **Tab-Reihenfolge und Anordnung:** Im DOM steht das Feld **vor** der
  Leiste, `board-mode.css` stellt die Leiste per `order` darüber (die
  Tab-Falle von `_blocktextFensterBauen` nimmt das erste Ziel im DOM als
  Anfang; die Prüfung `g1Fokus` verlangt, dass Tab vom letzten Knopf ins Feld
  führt). Nebenwirkung: Die Tabreihenfolge Feld → Leiste weicht von der
  sichtbaren (Leiste über dem Feld) ab (B7).
- **Fokus:** Beim Öffnen der **Vorschau** (Modus `vorschau`) steht die
  Schreibmarke am Anfang des Felds (eingeklappte Range auf `(feld, 0)`,
  `scrollTop = 0`); nach „Abbrechen" und Escape kehrt der Fokus auf „Text auf
  die Tafel" zurück. Im Fenster **„Text bearbeiten"** (Modus `bearbeiten`) steht
  sie dagegen **am Ende** des Texts (`_textFeldMarkeAmEnde`, Abschnitt „Text
  bearbeiten"), der Fokus kehrt auf „Text bearbeiten" der Auswahlleiste
  zurück. Der `selectionchange`-Lauscher wird nach Abbrechen, Einfügen und
  `destroy()` entfernt.
- **`_textFeldLesen(feld)`** → `[{text, teile?}]`, genau das, was
  `blocktextEinfuegen()` und (seit 3.1.149) `textErsetzen()` annehmen: ruft
  `_blocktextLesen(feld, {grundfarbe: data-grundfarbe, nbsp: false, pre: true})`.
  Das Feld muss im Dokument hängen (berechnete Stile). Zwei Regeln:
  - **Geschütztes Leerzeichen (U+00A0) der Quelle bleibt erhalten**
    (`nbsp: false`, AP-2.fix2, Review B2): „25 °C" bricht auf der Tafel nicht
    zwischen Zahl und Einheit um, wie bis 3.1.147. Ein im Feld **getipptes**
    Leerzeichen ist U+0020 (das Feld hat `white-space: pre-wrap`, dort fügt
    Chrome kein `&nbsp;` ein – mit echtem Tippen auf Seite 876 belegt, Zeichencode
    32); aufeinanderfolgende Leerzeichen fasst der Leser trotzdem zusammen.
    (In AP-2.4 war es kurz `nbsp: true` – die damalige Beobachtung „25 °C kann
    umbrechen" ist **überholt**.)
  - **Einzelne Surrogate → U+FFFD** (AP-2.fix2, B5): ein High-Surrogat ohne
    folgendes Low und ein Low ohne vorheriges High werden in `text` und in
    allen `t` ersetzt (`blocktextEinzelneSurrogate`,
    `blocktextAbsatzOhneEinzelneSurrogate`; jede Ersetzung ist 1 Zeichen → 1
    Zeichen, die Länge ändert sich nie, gültige Paare auch über einer
    Teilgrenze bleiben, die Verkettung der `t` bleibt `text`). Dieselbe
    Ersetzung läuft im `paste`-Handler vor `insertText`. Sonst schlüge
    `json_decode` im Server fehl und die Klassen-Tafel würde nur als Bild
    gespeichert. Das Text-Werkzeug (`openTextInput`) und `_blocktextLesen`
    selbst bleiben unverändert (außerhalb des Scopes; der HTML-Parser liefert
    im Blockbereich ohnehin keine einzelnen Surrogate).
- **CSS** (`board-mode.css`, Abschnitt „BLOCKTEXT AUF DIE TAFEL"): Feld 18 px /
  1,4, `white-space: pre-wrap`, wächst bis rund 12 Zeilen (`max-height:
  16.8em`), dann `overflow: auto`, schrumpft bei niedriger Höhe zuerst,
  Absatz-`div`s mit 0,6 em Abstand; Darkmode-Regeln nur für die Leiste (`[data-theme="dark"]
  .cbd-board-format-knopf` …), das Feld zeigt die Tafelfarben. Bei
  `@media (max-height: 500px)` sind Fenster und Leiste kompakter (sonst lagen
  bei 1141×253 „Abbrechen"/„Auf die Tafel" unterhalb des Fensters). Auf
  375×812 ist die Leiste zweizeilig, alle Knöpfe 36 px, nichts wird
  abgeschnitten.

#### Blockbereich im Darkmode lesen: `_imHellmodus` (AP-2.fix1, AP-2.fix2)

**Problem:** Trägt `<html>` `data-theme="dark"` (Darkmode des Themes, Hellmodus
= Attribut fehlt), läse `_blocktextLesen` die Farben des **Darkmodes** –
Glossarbegriffe als `#f0b090` statt `#71230a`, die Grundfarbe hell. Auf
weißer Tafel würde daraus `#b4846c` gespeichert; dieselbe Seite ergäbe im
Hellmodus `#71230a`. Die gespeicherte Formatierung darf nicht davon abhängen,
in welchem Modus die Lehrperson die Seite gerade ansieht.

**Lösung (Orchestrator-Entscheidung):** `_imHellmodus(lesen, bereich)` führt
`lesen()` mit den berechneten Stilen des Hellmodus aus: `data-theme` wird für
die Dauer des **synchronen** Lesens entfernt und danach mit demselben Wert
wieder gesetzt (`try/finally`, die Rückgabe von `lesen()` wird
durchgereicht). Dazwischen zeichnet der Browser kein Bild, es flackert nichts.
Ohne `data-theme` läuft `lesen()` direkt, ohne jeden Eingriff. Nur
`_blocktextAbsaetze()` schaltet um – **nicht** `_textFeldLesen()` (das Feld
trägt eigene Inline-Farben) und nicht `_blocktextAlsText()` (nur Text).
Ergebnis auf Seite 876 im Darkmode: JSON-gleich mit dem Hellmodus (19 × `#71230a`,
sonst nichts), Laufzeit 49–63 ms (zwei erzwungene Stilberechnungen der ganzen
Seite; im Hellmodus 0,5–1,2 ms), einmal je Klick auf „Text auf die Tafel".

**Zwei Fallen – bitte nicht vereinfachen** (Kommentar am Helfer):

1. **CSS-Übergänge.** Das Theme hat z. B. `.glossar-term { transition: all
   0.2s }`. Ohne Sperre startet das Umschalten mit der nächsten
   Stilberechnung einen Übergang, und `getComputedStyle()` liefert dessen
   **Startwert** – also wieder die Darkmode-Farbe (Hinweg); auf dem Rückweg
   liefe ein sichtbarer Übergang hell → dunkel. Deshalb sperrt ein Stil
   `*, *::before, *::after { transition: none !important; }` alle Übergänge,
   bis nach dem Zurücksetzen eine Stilberechnung erzwungen ist
   (`getComputedStyle` an `<html>` und am gelesenen Bereich); **erst danach**
   wird die Sperre entfernt. Wer sie vor der erzwungenen Berechnung entfernt,
   startet den Übergang hell → dunkel auf der ganzen Seite (belegt durch
   Mutationsprobe). Laufende Übergänge irgendwo auf der Seite (z. B. Hover
   am Knopf) springen durch die Sperre an ihr Ende – nicht sichtbar.
2. **Beobachter auf `<html>`.** Ein `MutationObserver` auf `data-theme`
   bekäme zwei Einträge (entfernt, wieder gesetzt); sein Rückruf läuft als
   Mikrotask nach dem synchronen Block und sieht das Attribut wieder im alten
   Zustand. Gesucht und **keinen** gefunden in Theme (`darkmode-image-invert.js`
   beobachtet nur `document.body`, die Bild-Invertierung ist reines CSS) und
   beiden Plugins (alle `MutationObserver` an `body`, `board-mode.js` nur ein
   `ResizeObserver` an der Zeichenfläche); im WordPress-Kern beobachten genau
   zwei Dateien `<html>`-Attribute (Block „Playlist", `priority-queue.js`),
   beide auf den Inhaltsseiten nicht geladen. Theme-Knopf und
   `localStorage['fos-color-scheme']` bleiben unverändert (belegt). **Wer
   einen Beobachter auf `<html>` einbaut, muss ihn gegen dieses kurze
   Umschalten prüfen**; die Prüfung „genau zwei Änderungen an `data-theme`"
   hält den Weg fest (ein anderer Weg, etwa Stile im unsichtbaren Klon,
   müsste sie bewusst ändern).

**Die Sperre unter einer strengen CSP (AP-2.fix2, Review B3):** Ein
eingefügtes `<style>`-Element ist unter einer CSP **ohne** `'unsafe-inline'`
in `style-src` wirkungslos – dann würde wieder der Startwert des Übergangs
gelesen (und es gäbe einen CSP-Konsolenfehler je Lesen). Die Sperre ist
deshalb bevorzugt ein **Constructable Stylesheet**: `new CSSStyleSheet()` +
`replaceSync(…)`, angehängt mit `document.adoptedStyleSheets =
alt.concat([blatt])`, im `finally` nach der erzwungenen Stilberechnung exakt
die alte Liste (`alt` ist eine Kopie per `slice`, nicht die ObservableArray
des Browsers). Bedingung: `typeof window.CSSStyleSheet === 'function'` und
`document.adoptedStyleSheets` vorhanden, der ganze Aufbau in `try/catch`.
Fehlen Constructable Stylesheets oder scheitert der Aufbau, gilt der
**Rückfall**: ein `<style data-cbd-hellmodus-lesen>` im `<head>`, das im
`finally` entfernt wird (setzt `'unsafe-inline'` voraus – das braucht das
Theme ohnehin für sein Customizer-CSS). Constructable Stylesheets gibt es ab
Chrome 73, Firefox 101, Safari 16.4; ältere Browser nutzen den Rückfall. Unter
einer `<meta>`-CSP `style-src 'self'` gemessen: Ergebnis JSON-gleich mit dem
Hellmodus, kein `<style>` übrig, `adoptedStyleSheets` danach unverändert,
keine CSP-Verletzung durch das Lesen. Der Ablauf (Attribut entfernen, lesen,
`finally`: wiederherstellen, Berechnung erzwingen, erst dann Sperre weg) ist
in beiden Wegen derselbe.

#### Bekannte Einschränkungen (Phase 2: Review AP-2.rev, AP-2.5, alle gering)

- **B4 – moderne Farbräume:** `oklab()`, `lab()`, `color(display-p3 …)` und
  `color-mix(in oklab …)` ergeben keine Teilfarbe (der Teil erscheint in der
  Grundfarbe). Plangemäß (B10); Theme und Plugin nutzen nur `srgb`.
- **B6 – mehr als 1000 Formatwechsel in einem Block:** Die Formatierung dieses
  Blocks entfällt still, der Text bleibt vollständig (Absicherung in
  `_blocktextMitTeilen`, siehe „Einfügen"). Praktisch nur bei absichtlich
  pathologischer Formatierung.
- **B7 – Bedienbarkeit:** Die Tab-Reihenfolge Feld → Leiste weicht von der
  sichtbaren (Leiste über dem Feld) ab (Folge von `g1Fokus`, siehe oben); die
  Knöpfe F und K haben **kein `aria-pressed`**. Barrierefreiheit, nicht
  funktionsrelevant.
- **B8 – iPad offen:** Die Markierungsregel (siehe oben) merkt auch eine
  eingeklappte Markierung. Klappt iOS beim Antippen der Leiste die
  Markierung im Feld zur Schreibmarke zusammen, wirkt der Knopf nicht. Eine
  Änderung würde das gewollte „Fett an der Schreibmarke" brechen – daher erst
  nach der Betreiber-Abnahme am iPad entscheiden.
- **Glossar im Fließtext nicht fett (F6):** Die Seite zeigt Glossarbegriffe im
  Fließtext mit Stärke 400 (`glossar-style.css`: nur Farbe und
  Unterstreichung). Fett sind sie nur im Blocktitel (600) und in `<strong>`;
  im Fließtext kommt nur die Farbe `#71230a` mit. Das ist die
  Betreiberentscheidung zu F6, kein Fehler.
- **Windows-Doppelklick nimmt das folgende Leerzeichen mit:** Doppelklick auf
  ein Wort markiert Wort **und** nachfolgendes Leerzeichen; „F"/„K"/Farbe gilt
  dann auch für dieses Leerzeichen (z. B. `{t: ' ', k: 1}`). Unsichtbar,
  erhöht nur die Zahl der Teile.
- **Kein Neu-Umbruch bei A−/A+ und beim Drehen:** unverändert (E8); „A+" auf
  alle Texte lässt Texte einander überdecken. Auf 375×812 und 1141×253
  passen nur 3 bzw. 2 Absätze auf ein Blatt, der Rest läuft über „Auf neuer
  Seite einfügen" (Verhalten seit 3.1.146).
- **Browser:** Geprüft nur in Chrome (Browser-Bereich der Testinstallation).
  Safari/iPad und Firefox sind nicht geprüft (Feld, `execCommand`, adoptierte
  Stilblätter, `getAnimations`).
- **Text-Werkzeug:** Ein einzelnes Surrogat in der Zwischenablage kann dort
  weiter in den Text gelangen (außerhalb des Scopes, siehe B5); `teile` gibt
  es dort nicht – ein so geschriebener Text lässt sich seit 3.1.149 über
  „Text bearbeiten" nachträglich formatieren.
- **Tafel im Darkmode:** unverändert die „Bekannte, nicht behobene
  Einschränkung" des Theme-Umschalters (Abschnitt „Tafelmodus im Darkmode");
  das Feld der Vorschau zeigt im Darkmode bei weißer Tafel weiß/schwarz (die
  gespeicherten Farben), die Tafel selbst erscheint invertiert (F13).

#### Prüfungen und Abnahme (Phase 2)

- **Prüfzahlen (Stand Ende Phase 2, 3.1.148; die aktuellen nach Phase 3
  stehen im Unterabschnitt „Prüfungen und Abnahme (Phase 3)": Prüfseite
  334, die übrigen Harnische unverändert):** `node tools/test-board-blocktext-js.js` **346**
  (Phase 1: 242), `node tools/test-board-elemente-js.js` **363**, `php
  tools/test-board-elemente.php` **239** OK, `node tools/test-notizen-manager-js.js`
  34, `node tools/test-klassenpuls-js.js` „ALLE TESTS BESTANDEN",
  `node tools/test-datei-map-pipes.js` 13, `php tools/check-php74.php` OK
  (574 Dateien), Prüfseite `tools/test-board-zeiger.html` **296 / 296**
  (Phase 1: 232). Die 64 neuen Prüfseiten-Prüfungen stehen in
  `tools/test-board-blocktext.js`: Formatierung lesen (AP-2.1, 19), formatiert
  einfügen (AP-2.3, 13), Bearbeitungsfeld (AP-2.4, 17), Darkmode lesen
  (AP-2.fix1, 7), Robustheit des Felds (AP-2.fix2, 8).
- **TDD-Reihenfolge je AP belegt** (rot, dann grün; Commit-Hashes im Plan
  `Plan_Archiv/PLAN-Blocktext-Formatierung.md`). Bestehende Prüfungen wurden nur an zwei
  Stellen geändert: Gruppe 3 des Harnischs (acht statt sechs Funktionen,
  Orchestrator-Entscheidung zu F14) und die drei Vorschau-Prüfungen
  (`vorschauKlick`, `gekuerztEinfuegen`, `klickNebenFenster`, Umstellung vom
  `textarea` auf das Feld, F8).
- **Mutationsproben:** AP-2.1 5 von 5 erkannt (zwei erst durch eine
  Nachtrag-Prüfung), AP-2.2 22 von 22, AP-2.3 M1–M7 erkannt (M2 und M5 färben
  dieselbe Prüfung rot), AP-2.4 5 von 5,
  AP-2.fix1 M1–M4 und M6 erkannt (M5 in Chrome gleichwertig), AP-2.fix2 M1–M7
  alle.
- **Zeichenketten unverändert:** Vergleich altes ↔ neues Modul
  (`umbrechen` 3000 Fälle, `verteile` 2000 Fälle mit Zeichenketten, jeweils
  samt Reihenfolge und Parameterzahl aller Messaufrufe) byte-gleich; im Review
  6000 Fälle.
- **Erzeuger ↔ Prüfung (Review AP-2.rev):** Fuzz mit den echten Erzeugern aus
  `board-mode.js` (Emoji auch mit Teilgrenze im Paar, NBSP, Tab, CRLF, `\n`,
  über 5000 Zeichen, ungültige Farben, bis 1500 Teilgrenzen, Reste bis leer):
  8976 Seiten, 14 697 Blöcke, 8171 Elemente mit `teile` – JS 0 Fehler; PHP
  `pruefe_elemente_json()` 8976 von 8976 gleich, nie `false`. Für alle Daten,
  die die Erzeuger liefern, entscheiden Browser und Server gleich.
- **Review:** `AP-2.rev` (Opus, an keiner Implementierung beteiligt) fand 0
  kritische, 0 mittlere und 9 geringe Befunde; B1, B2, B3, B5 behob
  AP-2.fix2 vor dem Merge, B4, B6, B7 stehen oben, B8 ist Punkt der
  Betreiber-Abnahme, B9 war die veraltete Dokumentation.
- **Integrationstest auf der Testinstallation (AP-2.5)**, Seiten 876 und 325
  mit echten Klicks, Doppelklicks, Tippen, Rücktaste und Ziehen: Text auf die
  Tafel, Fett/Kursiv/Farbe/Standard, „Auf die Tafel", Rest auf neuer Seite,
  A+, Duplizieren, Rückgängig, Drehen (11°), Schließen, Neuladen, Öffnen –
  die Formatierung bleibt in jedem Schritt. Fenstergrößen 1366×768, 820×1180,
  375×812, 1141×253 (Knöpfe 36 px, nichts abgeschnitten, kein waagerechtes
  Scrollen), grüne Tafel (Teilfarben aufgehellt: `#71230a` → `#b18678`,
  Rot → `#ff4040`), Darkmode (im Feld `#71230a`, auf der invertierten Tafel
  Farbton erhalten).
- **Klassen-Tafel-Rundlauf bis in die Datenbank (AP-2.5):** Mit einer
  Testklasse (danach gelöscht) auf der Testinstallation: Seite 876 → `cbd_save_drawing`
  mit `teile` (kein `elemente_verworfen`), `{prefix}cbd_drawings.elemente_data`:
  Hülle `{png, modell}`, 9 Elemente, 4 mit `teile`, Verkettung der `t` = `text`;
  nach Neuladen liefert `cbd_load_drawing` sie wieder, `pruefeModell`
  ändert nichts. Seite 325 mit zwei Blättern (Rest auf neuer Seite): 16 von
  16 und 9 von 9 Elementen mit `teile`, Editor-Farbe `#ac1313` darunter. Der
  echte Knopf „Tafel-Modus" wurde dabei nicht geklickt (CSP der
  Testinstallation sperrt die Inline-Skripte der Container; die Tafel wurde
  aus der Konsole mit denselben Optionen geöffnet).
- **Laufzeit (60 formatierte Absätze, je ~170 Zeichen, 1366×768):**
  `blocktextEinfuegen` für Seite 1 80,6 ms, die Folgeblätter über
  `blocktextAufNeueSeite` 36,9–145,5 ms – **unter 150 ms je Blatt** (Ziel
  1,5 s); `zeichneModell()` je Blatt unter 1 ms; Feld bauen 2,2 ms,
  zurücklesen 9,2 ms (Rücklesen identisch zur Eingabe); Lesen des Blocks
  1,2–2,7 ms (Darkmode 49–63 ms, siehe `_imHellmodus`).
- **Drei seltene Ausreißer der Prüfseite** (Zeitüberschreitung im
  ausgeblendeten Browser-Bereich) stehen in der Prüfharnisch-Tabelle bei
  „Tafel-Elemente: Elementmodell v1": „AP-5.1: ESC …", „AP-4.fix1: Server –
  mehr als 100 000 Punkte …" und „AP-4.4: Server – elemente_verworfen …"; bei
  einem einzelnen Ausreißer neu laden.

#### Bekannte Einschränkungen (Phase 3: „Text bearbeiten", Review AP-3.rev, AP-3.3, alle gering)

Die AP-3.3-Beobachtung „reines Formatieren bricht über den Rand ragende Zeilen
um" ist durch die Umbruchregel F12a (R1) **behoben** und steht deshalb nicht
hier.

- **R3 – Text weit rechts wird nicht umbrochen:** Liegt ein Text so weit
  rechts, dass bis `Rand − 20 px` weniger als `8 × Schrift-px` bleiben (bei 24 px
  also unter 192 px), wird auch eine **verlängerte** Zeile nicht umbrochen und
  läuft aus dem sichtbaren Ausschnitt – gewollt, damit keine schmale Spalte mit
  zerteilten Wörtern entsteht (Befund B1 (d) des Reviews). **Der Betreiber
  kann F12a und R3 bei der Abnahme anders entscheiden;** die Regel steht
  allein in `_textErsetzenUmbrechen`.
- **R1 und der Leser:** Weil `_textFeldLesen` doppelte Leerzeichen
  zusammenfasst und am Rand trimmt, gilt eine Zeile eines Text-Werkzeug-Texts
  mit doppelten Leerzeichen nach einer Änderung an anderer Stelle als „geändert"
  und kann – wenn sie über den Rand ragt – umbrochen werden. Selten.
- **Doppelte Leerzeichen und Einrückungen gehen beim Ändern verloren:** Wer in
  „Text bearbeiten" etwas ändert, verliert Einrückungen und Mehrfach-
  Leerzeichen eines Text-Werkzeug-Texts (Regel F10, gemeinsamer Leser); ohne
  Änderung bleiben sie (Ausgangsvergleich bei „Übernehmen").
- **Die Schreibmarke am Ende erbt die Formatierung des letzten Teils:** endet
  der Text auf ein fettes Wort, ist Weitergetipptes fett. Wer „immer normal"
  will, bräuchte `execCommand('removeFormat')` beim Öffnen – nicht im Plan.
- **Weißer Text auf weißer Tafel:** Hat sich die Tafelfarbe nach dem Schreiben
  geändert (Elementfarbe = neue Tafelfarbe), ist der Text im Feld unsichtbar,
  weil das Feld die Tafel spiegelt (Nicht-Ziel „keine nachträgliche
  Farbanpassung").
- **Das Feld zeigt immer 18 px**, nicht die Schriftgröße des Elements (F8: das
  Feld zeigt Format, nicht Größe); bei schmalem Fenster (375 px) bricht es
  zusätzlich weich um und zeigt mehr Zeilen, als das Element hat.
- **Ein verlängerter Text überdeckt darunterliegende Texte:** Es gibt kein
  Verschieben anderer Elemente (wie bei A+, E8).
- **Kürzung auf 5000 Einheiten ohne Hinweis:** Das Feld hat keine Obergrenze;
  was beim „Übernehmen" über 5000 UTF-16-Einheiten liegt, entfällt still
  (nie mitten in einem Surrogatpaar, `teile` passend zugeschnitten).
- **Fokus nach „Übernehmen" auf `body` (Review B3, Barrierefreiheit):** Der
  Fokus liegt weder auf der Auswahlleiste noch auf der Zeichenfläche (nicht
  fokussierbar); Tastaturnutzer müssen den Knopf neu anspringen.
- **Leistenhöhe schwankt um 1 px** zwischen Durchläufen (39/75 und 40/76 auf
  derselben Seite, vermutlich Schriftmetrik beim ersten Laden); wirkt sich nur
  als ±1 px auf `y` des ersten eingefügten Texts aus.
- **Aufrufe ohne Wirkung beenden trotzdem Ziehen/Drehen** (nur programmatisch,
  Review B6) und **die API behält führende/abschließende `\n` und Leerzeilen**
  (über das Feld nicht erreichbar, Review B5); eine passende Zeile mit
  führendem Leerzeichen kann die Grenze um bis zu eine Leerzeichenbreite
  überschreiten, innerhalb des Rands (Review B4).
- **B2 nur in `textErsetzen` behoben:** Die Härtung gegen Teilgrenzen im
  Surrogatpaar gilt nur dort. Ob „Text auf die Tafel" (`blocktextEinfuegen` →
  `verteile`) solche Grenzen aus dem DOM des Felds übernehmen könnte, wurde
  nicht untersucht (`_textFeldLesen` ersetzt einzelne Surrogate; ein über zwei
  Spans geteiltes Paar entsteht in Chrome praktisch nicht).
- **Nicht echt geprüft:** das freihändige Lasso mit der Maus (die Auswahl kam in
  den Prüfungen aus Zeigerereignissen und `CBDBoardMode.auswahl`), iPad und
  Smartboard (Bildschirmtastatur, Antippen der Formatleiste, Stift), Safari,
  Firefox, echtes Einfügen aus der Zwischenablage, der echte Knopf „Tafel-Modus"
  (CSP der Testinstallation) und die Schüleransicht des Klassen-PNG.
- **Umgebung, nicht Plugin:** Ein einmaliger `Maximum execution time of 30
  seconds`-Fatal im WordPress-Kern (`class-wp-block-metadata-registry.php`) trat
  in AP-3.3 beim Neuladen von Seite 876 auf der Testinstallation auf; kein
  CDB-Code beteiligt, nicht wiederholbar.

#### Prüfungen und Abnahme (Phase 3)

- **Prüfzahlen (Stand 3.1.149):** Prüfseite `tools/test-board-zeiger.html`
  **334 / 334** (Phase 2: 296; 1366×768, 15–20 s), `node
  tools/test-board-elemente-js.js` **363**, `php tools/test-board-elemente.php`
  **239** OK (PHP 8.5.1 und 8.3 mit der All-inkl-ini), `node
  tools/test-board-blocktext-js.js` **346**, `node
  tools/test-notizen-manager-js.js` 34, `node tools/test-klassenpuls-js.js`
  „ALLE TESTS BESTANDEN" (69), `node tools/test-datei-map-pipes.js` 13, `php
  tools/check-php74.php` OK (574 Dateien) – alle bis auf die Prüfseite
  unverändert gegenüber Phase 2. Die 38 neuen Prüfungen stehen in
  `tools/test-board-format.js` (jetzt 52): AP-3.1 12, AP-3.2 14, AP-3.fix1 6,
  AP-3.fix2 6.
- **`test-board-format.js` hängt sich jetzt auch an `__zusatzTestsAsync`:** die
  eine asynchrone Prüfung („AP-3.2: `close()` schließt das Fenster …")
  braucht Zeit (die Tafel räumt erst nach 200 ms auf). Der Haken wird nach
  dem vorhandenen aufgerufen, Muster wie bei `window.__zusatzTests`; `ctx` ist
  die Prüfumgebung des Aufrufs.
- **TDD-Reihenfolge je AP belegt** (rot, dann grün; Hashes im archivierten
  Plan): AP-3.1 rot `0b4cc85` (Nachtrag eigene Prüfung `f9c967b`) grün
  `f5af301`, AP-3.2 rot `936c07f` grün `0941e77`, AP-3.fix1 rot `bd083c9` grün
  `dd0b845` (Nachtrag `f23d3a9`), AP-3.fix2 rot `f242fc9` grün `a5d904d`.
  **Keine bestehende Prüfung wurde geändert**, kein Umstellungs-Commit nötig
  (`test-board-format.js` im Diff `main...HEAD` +1695/−0). Mutationsproben:
  AP-3.1 8 von 8, AP-3.2 13 von 13, AP-3.fix1 9 von 9, AP-3.fix2 8 von 8
  erkannt (je eine Mutation erst nach einem Nachtrag an einer eigenen Prüfung).
- **Review AP-3.rev** (Opus, an keiner Implementierung beteiligt): 0 kritisch,
  **1 mittel** (B1, Umbruch F12 → F12a in AP-3.fix2), 6 gering (B2 → AP-3.fix2,
  B3 Fokus, B4–B6 keine Maßnahme, B7 Doku). Eigener Fuzz: 3000 Fälle für
  `textErsetzen` (Tafelfarben, Zoom, Verschiebung, `winkel`, Emoji, NBSP,
  Tab, ungültige Farben, kaputte `teile`, Texte über 5000) – 0 Abweichungen;
  PHP-Gegenprobe 2824 von 2824 gleich (8.5.1 und 8.3.32): für alles, was
  `textErsetzen` liefert, entscheiden Browser und Server gleich.
- **Integrationstest AP-3.3** (Testinstallation, Seite 876, mit echten Klicks,
  Doppelklicks, Tippen, Rücktaste, Strg+A/Strg+Ende/Strg+Z, Ziehen): Absatz
  per Lasso gewählt, kürzen, Wort fett, Wort blau, Übernehmen (gleiche ID und
  Stelle, ein Undo, Auswahl bleibt, Strg+Z stellt den Ausgangszustand her);
  gedrehter Text (`winkel` 10, kein Umbruch); A+ und bearbeiten (Schrift
  bleibt 24 px); langer Satz → Umbruch am sichtbaren Rand (3 → 6 Zeilen);
  Text leeren → Element weg, Strg+Z holt dasselbe Objekt zurück; lokal
  speichern, neu laden; 375×812 (Leiste und Fenster in der Fläche, Knöpfe 36
  px, kein waagrechtes Scrollen), grüne Tafel (`#71230a` → `#b18678`, Rot
  `#ff4040`, stabil beim Übernehmen), Darkmode.
- **Klassen-Tafel mit „Text bearbeiten" bis in die Datenbank (AP-3.3):** Mit
  einer Testklasse (danach gelöscht) auf der Testinstallation: bearbeiteter
  Text → „Tafel-Modus beenden" → `cbd_save_drawing` ohne `elemente_verworfen`;
  `{prefix}cbd_drawings.elemente_data`: Hülle `{png, modell}`, 9 Elemente, 4 mit
  `teile`, Verkettung der `t` = `text`; nach Neuladen liefert
  `cbd_load_drawing` sie wieder, `pruefeModell` ändert nichts. Der echte Knopf
  „Tafel-Modus" wurde nicht geklickt (CSP, Tafel aus der Konsole mit
  denselben Optionen). `isSaving`: kein Befund – `saveToServer` serialisiert
  synchron vor dem `fetch`, `textErsetzen` berührt das Speichern nicht;
  bestehend bleibt G5(b).
- **Scope:** Der Diff `main...HEAD` ändert nur `assets/js/board-mode.js`,
  `assets/css/board-mode.css`, `tools/test-board-format.js` und die Datei-Map –
  kein PHP, keine Datenbank, kein REST/AJAX, keine Bibliothek, Text-Werkzeug
  unverändert, Unterstreichen gesperrt, A−/A+ und Drehen brechen nicht um.
- **Ausreißer der Prüfseite in Phase 3:** „AP-4.fix1 … 100 000 Punkte"
  trat nur in einzelnen Läufen auf (vor allem in Mutationsläufen), „AP-4.4 …
  elemente_verworfen" mehrfach (Basislauf von AP-3.1, in AP-3.3 zweimal
  hintereinander, in Mutationsläufen) – jeweils beim Neuladen grün. Liste in der
  Prüfharnisch-Tabelle, Abschnitt „Tafel-Elemente: Elementmodell v1".

#### Betreiber-Abnahme (nach dem Live-Upload von 3.1.149)

Mit synthetischen Ereignissen, der Maus und dem Browser-Bereich der
Testinstallation nicht prüfbar – **steht aus**. Hochgeladen wird **3.1.149
direkt** (das ZIP enthält 3.1.148; kein Zwischenschritt):

1. **Smartboard:** auf einer Seite mit Glossar den Tafel-Modus öffnen, „Text
   auf die Tafel" → im Feld ein Wort markieren und „F" antippen – bleibt die
   Markierung, wird das Wort fett? Auch „K" und eine Farbe.
2. **iPad:** das Feld mit der Bildschirmtastatur kürzen und ändern;
   Formatknopf nach dem Markieren **per Finger** (Befund B8 aus Phase 2:
   klappt iOS die Markierung zur Schreibmarke zusammen, wirkt der Knopf
   nicht); das BIU-Menü darf nichts Unterstrichenes erzeugen; danach mit dem
   Stift weiterschreiben. **„Text bearbeiten" ebenso:** einen Text wählen,
   „Text bearbeiten", mit der Bildschirmtastatur ändern, Formatknopf per
   Finger, „Übernehmen".
3. **Echtes Einfügen aus der Zwischenablage** (Strg+V mit formatiertem Text
   aus Word oder einer Webseite in das Feld, in der Vorschau und in „Text
   bearbeiten"): Im Browser-Bereich kommen Strg+C/Strg+V nur als Tastendruck
   an, `copy`/`paste` treten nicht auf. Der `paste`-Weg ist nur synthetisch
   (`ClipboardEvent` mit `DataTransfer`) und per Mutationsprobe belegt.
   Erwartung: nur Klartext, keine fremde Formatierung; mehrzeiliger Text wird
   im Modus `vorschau` je Zeile ein Absatz, im Modus `bearbeiten` ein
   Zeilenwechsel.
4. **Safari und Firefox:** Feld, Formatleiste, `execCommand`, adoptierte
   Stilblätter (Darkmode lesen), Fenster „Text bearbeiten".
5. **Freihändiges Lasso mit der Maus oder dem Stift** plus „Text bearbeiten":
   den Text umranden (Mittelpunkt im Lasso), der Knopf erscheint nur bei genau
   einem Text; zweiter Text im Lasso → Knopf weg. In den Prüfungen kam die
   Auswahl aus Zeigerereignissen.
6. **Klassen-Tafel am echten Gerät:** formatierten Text einfügen **und einen
   Text mit „Text bearbeiten" ändern**, Tafel schließen, Seite neu laden, wieder
   öffnen – die Formatierung ist da.
7. **Darkmode mit dem echten Umschalter des Themes** (die CSP der
   Testinstallation sperrt dessen Inline-Skript, dort wurde `data-theme` per
   Konsole gesetzt).
8. **Die Umbruchregel F12a beurteilen, einschließlich R3:** Text so bearbeiten,
   dass eine Zeile über den rechten Rand ragt – bricht sie dort sinnvoll um?
   Wird ein Text nahe am rechten Rand (weniger als 8 × Schrift bis Rand − 20 px)
   absichtlich nicht umbrochen und läuft hinaus – ist das richtig oder soll er
   doch umbrechen? Bloßes Formatieren darf nichts umbrechen. Anders
   entschieden: ein einzelner Commit in `_textErsetzenUmbrechen`.

Vor dem Upload: das ZIP der laufenden Version (`container-block-designer-3.1.147.zip`
bzw. bei bereits eingespieltem 3.1.148 dieses) aufbewahren; es ändert sich
weder das Datenbankschema noch eine Einstellung, ein Datenbank-Backup ist
deshalb nicht eigens nötig.

### Raster: Kästchen und Zeilen (Rückmeldung 2026-10-27, Plugin 3.1.143)

Der Raster-Knopf (`.cbd-board-grid-toggle`, `dashicons-grid-view`) schaltet
seit 3.1.143 nur noch **ein/aus**; die Art wählt das Auswahlfeld
`select.cbd-board-grid-art` in den Raster-Einstellungen (sichtbar, solange das
Raster an ist): **Kästchen** (`'kaestchen'`, Seite = Größe), **Zeilen**
(`'zeilen'`, Abstand = 2 × Größe, Standard 60 px), **Sechsecke – Kante
seitlich** (`'horizontal'`) und **Sechsecke – Kante unten** (`'vertical'`).
Bis 3.1.142 schaltete der Knopf reihum aus → Sechsecke seitlich → unten → aus.
Einschalten nimmt die zuletzt gewählte Art (`gridArt`, Vorgabe Sechsecke
seitlich wie bisher). Versatz X/Y wirken auch auf Kästchen und Zeilen. Linien
wie bei den Sechsecken `rgba(150,150,150,0.3)`, auf halbe Pixel gelegt
(`_gitterLinien()`). Das Raster liegt auf der Gitter-Ebene, **nie im PNG**.

**Nebenbei behoben:** `gridMode`, Größe und Versatz überlebten schon immer das
Schließen (ein Objekt je Seite), die Leiste wurde aber fest „aus" gebaut – nach
dem Wiederöffnen war das Raster zu sehen, der Knopf inaktiv und die Regler
verborgen. `_gitterUIAktualisieren()` gleicht Knopf, Auswahlfeld und Regler
jetzt beim Öffnen an (`_openOverlay()`, nach `updateToolUI()`). Ob das Raster
beim Öffnen stattdessen immer aus sein soll (wie Stift/Farbe seit 3.1.141),
ist eine offene Betreiberentscheidung.

**Raster erschien erst beim Bewegen eines Reglers (behoben 3.1.145,
Rückmeldung 2026-10-27).** Der Knopf zeichnete das Raster sofort — aber das
Einschalten blendet auch die Regler ein, die Werkzeugleiste wird höher
(gemessen bei 1024 × 768: Zeichenfläche 631 → 609 px), der `ResizeObserver`
ruft `resizeAllCanvases()`, und das Neusetzen der Canvas-Größe leert alle
Ebenen. Neu gezeichnet wurde das Raster dort nur `if (this.showGrid)` —
ein Merker, der seit Langem nur noch auf `false` gesetzt und nie `true`
wurde. Das Raster verschwand also Millisekunden nach dem Klick wieder, bis
ein Regler `redrawGrid()` aufrief. Derselbe Fehler traf jede andere
Größenänderung (Fenster, Leiste ein-/ausblenden, iPad drehen). Jetzt ruft
`resizeAllCanvases()` `redrawGrid()` immer auf (es prüft `gridMode` selbst),
der tote Merker ist entfernt. Vorbestehend seit der Zeit vor 3.1.143; mit dem
zusätzlichen Auswahlfeld bricht die Leiste öfter um und der Fehler fiel auf.
Prüfung: „3.1.145: Raster bleibt nach Größenänderung" in
`tools/test-board-drehen.js` — gegen den alten Stand rot, mit dem Fix grün;
dazu echter Klick bei 1024 × 768.

### Standardeinstellung beim Öffnen (Hotfix 3.1.141/3.1.142, Rückmeldung 2026-10-12)

**Jedes Öffnen der Tafel beginnt mit Stift und Schwarz.** `CBDBoardMode` ist
EIN Objekt je Seite; `currentTool` und `currentColor` überlebten deshalb das
Schließen, während `createOverlayDOM()` die Leiste fest mit aktivem
Stift-Knopf und schwarzem Farbfeld baut. Wer mit Rot aufhörte und die Tafel
eines anderen Blocks öffnete, schrieb rot weiter (bzw. mit dem Textmarker,
wenn der zuletzt aktiv war), obwohl die Leiste Stift und Schwarz zeigte.

`_openOverlay()` setzt deshalb vor `loadToolSettings()` `currentTool =
'pen'`, `eraserMode = 'stroke'`, `currentColor = '#000000'` und ruft nach
`createOverlayDOM()` `updateToolUI()` auf.

**Seit 3.1.142 auch Breiten und Textmarker-Transparenz** (auf Wunsch des
Betreibers): `_standardBreiten()` ersetzt `loadToolSettings()` und setzt
Stift 3 px, Textmarker 20 px, Strich-Radierer 8 px, Punkt-Radierer 15 px und
Transparenz 30 %. Die Speicherung in `localStorage['cbd-board-tool-settings']`
ist entfallen (`saveToolSettings()` gelöscht); ein vorhandener Altschlüssel
wird beim Öffnen entfernt. Die Ausschlusslisten der Notizzählung
(`istTafelSchluessel()` hier, `istNotizSchluessel()` in
`personal-notes-manager.js`) nennen den Schlüssel weiterhin — für Geräte, auf
denen er noch liegt. **Innerhalb einer Sitzung** gilt die je Werkzeug gewählte
Breite weiter (`saveToolWidth()` schreibt nur noch die Felder).

**Falle für künftige Prüfungen:** Der Prüfseiten-Helfer `ctx.oeffnen()` ruft
nach `B.open()` zusätzlich `setTool('pen')` auf und hätte genau diesen Fehler
verdeckt. `tools/test-board-standard.js` öffnet deshalb direkt über
`B.open()`.

## Persönliche Notizen: automatische Sichtbarkeit auf Inhaltsverzeichnis-Seiten
(Phase 2 von `PLAN-Tafelmodus-Text-und-Notizen-Restore.md`, abgeschlossen
2026-09-10)

Der globale, schwebende Button zum Exportieren/Importieren/Löschen aller
lokal (`localStorage`) gespeicherten Tafel-Notizen (`assets/js/personal-notes-manager.js`,
fertiger, seit v3.0.17 unveränderter Code — Gerätewechsel für Schüler) war
über die Option `cbd_personal_notes_manager` steuerbar, stand aber
standardmäßig auf `disabled` und musste von Hand auf `all`/`specific`
umgestellt werden. **Der Button war nie kaputt, nur nirgends aktiv
eingeschaltet.** Eine frühere, im selben Zuge entfernte Variante hängte
Import/Export stattdessen als Dropdown-Menü direkt in die Tafel-Werkzeugleiste
(Commit `ae681c4`, „IO-Dropdown aus Tafeltoolbar entfernt (war
Missverständnis)", v3.0.17) — genau dieser Weg (ein Menü in der
Tafel-Werkzeugleiste selbst) ist für die hier beschriebene Wiederherstellung
ein explizites Nicht-Ziel, um nicht auf jeder Seite mit Tafelmodus einen
weiteren Werkzeugleisten-Knopf zu erzeugen.

**Der neue Options-Wert `toc` (zusätzlich zu `disabled`/`all`/`specific`,
kein Ersatz) zeigt den Button automatisch, ohne jeden Admin-Schritt, auf
jeder veröffentlichten Seite mit dem Theme-Block `fos/inhaltsverzeichnis`** —
erkannt über die WordPress-Kernfunktion `has_block('fos/inhaltsverzeichnis', $post)`,
keine Theme-Naht, kein `function_exists()`-Schutz nötig (`has_block()` prüft
nur `post_content`). `toc` ist seither außerdem der **neue Vorgabewert** der
Option (`get_option('cbd_personal_notes_manager', 'toc')`, sowohl in
`admin/settings.php` als auch im Style-Loader) — Bestandsinstallationen mit
bereits explizit gespeichertem Wert sind davon unberührt (`get_option()`
liefert immer den gespeicherten Wert, wenn einer existiert; die
Vorgabewert-Änderung wirkt nur, wo die Options-Zeile fehlt).

**Architekturentscheidung — eigene Methode statt Erweiterung der
bestehenden:** `includes/class-cbd-style-loader.php::enqueue_notes_manager_styles()`
ist eine neue, private Methode, separat aus `enqueue_frontend_styles()`
aufgerufen (`$this->enqueue_feature_styles(); $this->enqueue_notes_manager_styles();`).
Der bis dahin in `enqueue_feature_styles()` liegende Notizen-Enqueue-Block
wurde dorthin verschoben. Grund: `enqueue_feature_styles()` bricht früh mit
`return` ab, sobald eine Seite keine aktiven Container-Block-Features hat —
eine reine Inhaltsverzeichnis-Seite hätte typischerweise keine, der neue
`toc`-Zweig hätte diesen Codepfad also nie erreicht. Die Extraktion lässt die
Feature-Scan-Logik selbst unangetastet (reines Verschieben, kein
Verhaltensunterschied — per Methoden-Diff bestätigt: 32 reine Löschzeilen,
0 Hinzufügungen).

**Live gefundene und im selben AP behobene Regression:** Die Entkopplung
hob für `all`/`specific` zunächst versehentlich die vorher implizite
Kopplung „nur auf Seiten mit mindestens einem Container-Block" mit auf, die
diesen beiden Modi über den früheren `return` in `enqueue_feature_styles()`
automatisch zugutekam — `all` zeigte den Button kurzzeitig auf jeder Seite
der Website, auch ganz ohne CDB-Container. Behoben durch einen in
`enqueue_notes_manager_styles()` selbst nachgebildeten, semantisch
äquivalenten Gate-Test (`get_used_blocks_on_page()` + derselbe
`$has_reusable`-Check wie in `enqueue_feature_styles()`), angewendet
**ausschließlich** auf `all`/`specific` — der `toc`-Zweig bleibt davon
unabhängig, seine einzige Bedingung ist `has_block()`. Kehrseite dieser
bewussten Duplikation: `get_used_blocks_on_page()` läuft in `all`/`specific`
jetzt zweimal je Seitenaufruf (einmal in `enqueue_feature_styles()`, einmal
im nachgebildeten Gate) — der bewusst akzeptierte Preis dafür,
`enqueue_feature_styles()` selbst nicht anzufassen; betrifft den Vorgabewert
`toc` nicht.

**Admin-Oberfläche:** `admin/settings.php` hat einen dritten Radio-Eintrag
„Nur auf Seiten mit Inhaltsverzeichnis-Block anzeigen (empfohlen)"
(`value="toc"`) zwischen „Deaktiviert" und „Auf allen Seiten…". Der
Schreibpfad beim Speichern hat weiterhin `?? 'disabled'` als Rückfallwert
(nicht auf `toc` gezogen) — im Regelbetrieb unerreichbar, da das Radio-Feld
beim Speichern immer belegt ist; siehe „Bekannte, bewusst akzeptierte
Einschränkungen" unten.

**Darkmode-Kontrastfehler gefunden und behoben:** `assets/css/personal-notes-manager.css`
stammt aus v3.0.x, vor der projektweiten Darkmode-Umstellung. Eine
Live-Kontrastmessung (WCAG-Relativluminanz) über alle Text-/Hintergrund-Paare
der Datei im Dunkelmodus fand einen dunkelmodus-spezifischen Befund unter der
AA-Schwelle von 4,5:1: `.cbd-notes-info small` (literaler Grauton `#646970`)
fiel auf dem inzwischen dunklen Menü-Panel von ~5,5:1 im Hellmodus auf
gemessene 3,39:1. Neue Regel:
```css
[data-theme="dark"] .cbd-notes-info small {
    color: var(--color-text-muted, #a0a0a0);
}
```
Live nachgemessen: 7,16:1. Alle anderen Kombinationen der Datei (Menü-Buttons,
deren Hover-Zustände, „Alle löschen", Trennlinien, Haupt-Button) bestanden
live mit 4,3–15,3:1 und blieben unverändert — mit einer Ausnahme, siehe
Einschränkung unten (`.cbd-notes-delete-all`, 4,32:1, vorbestehend und
mode-unabhängig).

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review (AP-2.rev) — kein kritischer oder mittlerer
Befund, drei geringe, kein Korrektur-AP nötig:

1. ~~`.cbd-notes-delete-all` („Alle Notizen löschen", `#d63638` auf `#fef2f2`)
   misst 4,32:1 — ebenfalls unter der WCAG-AA-Schwelle von 4,5:1, aber
   vorbestehend und mode-unabhängig.~~ **Behoben durch die Style-Korrektur
   vom 2026-09-11** (Abschnitt „Style-Korrektur: Markenfarbe statt
   WP-Admin-Farbschema" unten) — misst seither 4,71:1 hell / 6,30:1 dunkel.
2. `admin/settings.php`: Der Schreibpfad (`?? 'disabled'`) ist inkonsistent
   mit den beiden Lesepfaden (`'toc'`). Theoretisches, im Regelbetrieb nicht
   erreichbares Szenario: ein zur Whitelist nicht passender DB-Wert plus
   erneutes Speichern anderer Einstellungen würde still auf `disabled`
   zurückfallen. Empfehlung für ein künftiges AP (nicht blockierend):
   `?? 'toc'` plus Whitelist-Prüfung gegen die vier gültigen Werte.
3. `get_used_blocks_on_page()` läuft in den Modi `all`/`specific` doppelt je
   Seitenaufruf (siehe Architekturentscheidung oben) — bewusst akzeptierte
   Eigenschaft, betrifft den Vorgabewert `toc` nicht.

### Style-Korrektur: Markenfarbe statt WP-Admin-Farbschema (2026-09-11)

Der Nutzer meldete, Download-Button und Menü des Notizen-Managers folgten
nicht den Style-Vorgaben des Projekts. Befund: `personal-notes-manager.css`
verwendete durchgehend **WordPress-Admin-Farben** (Blau `#2271b1`, Grün
`#00a32a`, Rot `#d63638`) statt der tatsächlichen Markenfarbe der Website
(`--color-ui-surface`, Orange `#e24614`) — die bisherigen Kommentare
rechtfertigten das mit „keine exakte Entsprechung im Vokabular", was die
falsche Messlatte war: Die Projektregel verlangt die semantisch passende
Variable mit dem bisherigen Wert als eigenem Fallback, nicht Hex-Gleichheit,
und die passenden Variablen (`--color-ui-surface-light`,
`--color-text-primary`, `--color-success`, `--color-danger`,
`--color-border`, `--color-text-muted`) existierten längst.

**`.cbd-notes-toggle` folgt seither zusätzlich dem „Plastischen Look" des
PDF-Export-Knopfs** (`assets/js/floating-pdf-button.js`), auf ausdrücklichen
Wunsch des Nutzers: 135°-Verlauf Basisfarbe → 20 % dunkler
(`color-mix(in srgb, var(--color-ui-surface) 80%, #000)`), radialer Glanz
oben links, dreifacher Insetschatten plus Schlagschatten — dieselbe
Rezeptur, aber mit **eigenen, lokalen** Variablen
(`--cbd-notes-plastic-dark`/`--cbd-notes-plastic-shadow`, definiert auf
`.cbd-notes-manager-button`) statt der gleichnamigen Theme-Variablen
(`--plastic-dark`/`--plastic-shadow` in `Theme/style.css`) — genau wie
`floating-pdf-button.js` bleibt das Plugin dadurch von einem bestimmten
Theme unabhängig. Menü und Menü-Buttons bekamen den plastischen Look
bewusst **nicht** — Theme/CLAUDE.md hält für den Navigations-Streifen
ausdrücklich fest „Kopfleiste, Menü und Mobilmenü bleiben schlicht weiß",
nur eigenständige schwebende Aktions-Knöpfe (FAB) tragen ihn.

**Dabei gefundener echter Darkmode-Kontrastfehler, kein reiner
Branding-Mismatch:** Drei Stellen setzten Text auf farbigem/dunklem Grund
fälschlich auf `var(--color-background, #fff)` statt
`var(--color-text-on-accent, #fff)` — `.cbd-notes-menu button:hover`,
`.cbd-notes-delete-all:hover` und die Tooltip-Regel
`.cbd-notes-toggle::after`. `--color-background` wird im Darkmode zu
`#121212`; auf orangem/rotem Hover-Grund bzw. dem ohnehin fast schwarzen
Tooltip-Hintergrund wäre der Text dadurch nahezu unsichtbar gewesen —
`--color-text-on-accent` bleibt in beiden Modi `#ffffff` und behebt das.
Die vormals separate `[data-theme="dark"] .cbd-notes-info small`-Regel
(AP-2.3) ist entfallen: Die Basisregel verwendet jetzt direkt
`var(--color-text-muted, #666666)`, das im Darkmode automatisch auf
denselben Wert (`#a0a0a0`) wechselt — live nachgemessen weiterhin 7,16:1,
unverändert.

**Falle bei der Kontrastmessung selbst, für künftige Messungen wichtig:**
Ein erster Regex-basierter Luminanz-Rechner scheiterte unbemerkt an
Chromiums Serialisierung von `color-mix()`-Ergebnissen
(`getComputedStyle()` liefert dafür `color(srgb 0.988 0.952 0.952)` statt
`rgb(252, 243, 243)`) — der Regex extrahierte die 0–1-Werte, behandelte sie
aber als 0–255-Werte und lieferte für **beide** verglichenen Varianten
(12 % und 6 % `--color-danger`-Beimischung) denselben falschen Wert
(4,07). Ersetzt durch einen Canvas-2D-Kontext als kanonischen Farbparser
(`ctx.fillStyle = farbe; ctx.getImageData(...)`), der jede
CSS-Farbsyntax zuverlässig auf ein Byte-Array normalisiert. Ergebnis:
`.cbd-notes-delete-all` mit 6 % `--color-danger` in `--color-background`
(statt zunächst probierter 12 %, die mit korrekt gemessenen 4,07:1 unter
der neuen 6,77:1-Dokumentationsschwelle der Variable geblieben wären) misst
**4,71:1 hell / 6,30:1 dunkel** — beide über der vorherigen Baseline von
4,32:1.

Live am Testserver in Hell- und Dunkelmodus gegengeprüft: Toggle-Button
(Ruhe- und Hover-Zustand), Menü-Öffnen, alle drei Menü-Button-Hover-Zustände,
Tooltip, keine neuen Konsolenfehler. `reference_file_map.md`,
Zeile zu `personal-notes-manager.css`, trägt die Einzelheiten.

**Nachtrag: Formfaktor an den PDF-Knopf angeglichen (2026-09-11, gleicher
Tag).** Die Farbkorrektur oben ließ die Geometrie zunächst unangetastet —
`.cbd-notes-toggle` blieb ein 56×56px-Kreis auf `bottom:24px;right:24px`,
mit einer eigenen, kleineren Mobildarstellung (48×48px, `bottom:16px;
right:16px`) unter 782px. Auf Rückmeldung des Nutzers („farblich passt es,
der Formfaktor stimmt noch nicht") jetzt **zeichengleich mit dem
PDF-Export-Knopf**: `width`/`height: 52px`, `border-radius: 12px` (statt
`50%`), Position `bottom: 20px; right: 20px` — und **keine** responsive
Verkleinerung mehr unter 782px, weil `floating-pdf-button.js` selbst keine
eigene Mobilgröße kennt (feste 52×52px über alle Breiten, per `jQuery.css()`
gesetzt). Nur die Mindestbreite des Menü-Panels (`min-width`) bleibt unter
782px auf 240px reduziert; dessen `bottom`-Position (`70px`, unverändert)
passt jetzt auch unter 782px, weil der Knopf selbst dort nicht mehr
schrumpft.

**Kollisionsvermeidung mit dem PDF-Export-Knopf, nachtraeglich implementiert
(2026-09-11, gleicher Tag — auf Rueckfrage des Nutzers "was passiert, wenn
beide gleichzeitig vorkommen").** Der PDF-Export-Knopf erscheint nur auf
Seiten mit mindestens einem Container-Block
(`frontend_has_container_block()` in `class-cbd-block-registration.php`,
Gate um `enqueue_block_assets()`), der Notizen-Knopf im `toc`-Modus
unabhängig davon auf jeder Seite mit `fos/inhaltsverzeichnis`-Block — beide
Bedingungen sind unabhängig voneinander und schließen sich nicht aus. Mit
identischer Geometrie UND identischer Position (`bottom:20px;right:20px`,
siehe oben) würden beide Knöpfe bei gleichzeitigem Auftreten sonst exakt
übereinanderliegen — besonders kritisch auf dem Handy, wo kein Platz für
eine Nebeneinander-Lösung bleibt.

Neue Regel, ans Ende der Datei gesetzt:
```css
body:has(#cbd-pdf-export-fab) .cbd-notes-manager-button {
    bottom: 84px; /* 20px (PDF-Knopf-Abstand) + 52px (seine Kachelgröße) + 12px (Lücke) */
}
```

**Warum `:has()` statt einer JavaScript-Lösung:** Die beiden Skripte
(`personal-notes-manager.js`, `floating-pdf-button.js`) werden unabhängig
voneinander eingereiht, ohne enqueue-Abhängigkeitspfeil zueinander — welches
seinen Knopf zuerst ins DOM einfügt, ist nicht garantiert. `:has()` ist eine
**live** CSS-Regel: Der Browser wertet sie kontinuierlich neu aus, sobald
sich das DOM ändert, unabhängig davon, wann `#cbd-pdf-export-fab` erscheint —
eine einmalige JS-Prüfung beim eigenen Laden könnte den PDF-Knopf verpassen,
falls der noch nicht im DOM steht. Zusätzlich setzt der PDF-Knopf seine
Position per `jQuery.css()` **inline** — ein Stylesheet-Override dafür
bräuchte `!important` und müsste den PDF-Knopf selbst anfassen; stattdessen
weicht der (per externer CSS-Datei gestylte) Notizen-Knopf aus, der
PDF-Knopf bleibt unverändert auf seiner mit dem Theme-Navigations-Streifen
abgestimmten Position. Nur `.cbd-notes-manager-button` (der fixed-
positionierte Container) muss verschoben werden — Toggle-Button, Menü und
Tooltip sind alle relativ dazu positioniert und ziehen automatisch mit.

Live am Testserver mit einem simulierten `#cbd-pdf-export-fab`-Element
gegengeprüft (echtes Markup/Inline-Styling wie im echten Skript
nachgebildet): Notizen-Knopf rückt zuverlässig auf `bottom:84px`, beide
Knöpfe bleiben getrennt sichtbar, Menü öffnet weiterhin korrekt oberhalb des
verschobenen Knopfs — geprüft sowohl in der Desktop- als auch in der
375×812-Handy-Ansicht, keine neuen Konsolenfehler. Aktueller Seitenbestand
enthält weiterhin keine Seite mit beiden Blöcken gleichzeitig (SQL-Stichprobe
2026-09-11), die Regel greift also vorsorglich, nicht rückwirkend für ein
beobachtetes Problem.

**Bekannte, bewusst akzeptierte Einschränkung:** Browser ohne
`:has()`-Unterstützung (praktisch nur sehr alte Versionen — Firefox < 121,
Safari < 15.4, Chrome/Edge < 105, eine vergleichbare Grenze wie beim im
Projekt bereits verwendeten `color-mix()`) wenden die Regel nicht an; beide
Knöpfe stünden dort im seltenen Kollisionsfall wieder übereinander —
derselbe Zustand wie vor diesem Nachtrag, kein Absturz, keine unlesbare
Seite.

Details und die vollständigen Übergabenotizen der Phase-2-APs:
`PLAN-Tafelmodus-Text-und-Notizen-Restore.md`, Abschnitt 7 (AP-2.1 bis
AP-2.rev). Datei-Referenz: `reference_file_map.md`, Zeilen zu
`class-cbd-style-loader.php`, `admin/settings.php` und
`personal-notes-manager.css`.

## PDF-Export: Tafelbilder und eigene Notizen (Phase 2 von
`docs/archiv/PLAN-PDF-Notizen-und-Listenformeln.md`, abgeschlossen 2026-08-24)

Der serverseitige PDF-Export (`assets/js/pdf-server-side.js`) schließt neben
den bereits bestehenden lokalen „Eigenen Notizen" (`localStorage`) seit
diesem Vorhaben auch klassenweit **serverseitig** gespeicherte Tafelbilder
ein — steuerbar über einen einzigen Schalter im Export-Dialog.

### Mechanismus: Begleitschlüssel statt aktiver Sitzung

Für den PDF-Export muss bekannt sein, welcher Klasse ein Container zuletzt
zugeordnet war — eine exportierende Lehrperson ist dabei aber normalerweise
regulär angemeldet (`cbd_edit_blocks`), nicht in einer Schüler-Token-Sitzung,
aus der sich die Klasse ableiten ließe. Deshalb schreibt `board-mode.js`
(AP-2.2) bei jedem erfolgreichen `saveToServer()`/`loadFromServer()`
zusätzlich einen lokalen Begleitschlüssel

```
localStorage['cbd-board-' + containerId + '-classid'] = classId
```

— exakt nach demselben, bereits im Projekt etablierten Muster wie der
bestehende Begleitschlüssel `cbd-board-{id}-bgcolor`. **Wichtig beim
Schreiben:** Der Schlüsselname und der Wert müssen **synchron vor dem
`fetch()`-Aufruf** erfasst werden, nicht erst im `.then()`-Erfolgszweig —
`close()` setzt `this.classId` synchron auf `null`, sobald `saveDrawing()`/
`loadDrawing()` aufgerufen wurde, während die Anfrage noch läuft. Ein Lesen
im `.then()` hätte reproduzierbar die Zeichenkette `"null"` statt der
tatsächlichen Klassen-ID geschrieben (im Live-Test gefunden und korrigiert,
bevor AP-2.2 abgeschlossen wurde) — derselbe Grund, aus dem der bestehende
`bgcolor`-Schlüssel bereits synchron erfasst wird.

### Datenweg beim Export

**Seit Phase 4 (Elementmodell): der Export liest nur das PNG.** Weder
`pdf-server-side.js` noch `ajax_get_page_drawings()` kennen die Elementliste
(`elemente_data` bzw. `localStorage[…-elemente]`); beide Quellen liefern
weiterhin ausschließlich `drawing_data` bzw. den exakten PNG-Schlüssel
(`cbd-board-<stableId>`, `…:pN`), `-classid` und `pagecount`.

1. `assets/js/floating-pdf-button.js` (AP-2.4): Checkbox
   `.cbd-pdf-drawings-check` im Export-Dialog, Default angehakt. Ihr Wert
   geht als 4. Parameter `includeDrawings` an
   `window.cbdPDFExportServerSide(containerBlocks, mode, quality,
   includeDrawings)`.
2. `assets/js/pdf-server-side.js` (AP-2.3): `includeDrawings` (Default
   `true` bei `undefined` — bestehende Aufrufer ohne den Parameter, z. B.
   die Apple-PDF-Weiche in `interactivity-store.js`, siehe Abschnitt
   „Screenshot auf Apple-Geräten", verhalten sich dadurch unverändert wie
   vor dieser Erweiterung) wird bis `processOneBlock()` durchgereicht und
   umschließt dort sowohl den bestehenden Aufruf von
   `injectDrawingsFromStorage()` (lokale Notizen) als auch den neuen
   `injectServerDrawings()`/`applyServerDrawings()`. Letztere liest je
   Container den Begleitschlüssel `cbd-board-<stableId>-classid` und lädt
   darüber – **gebündelt, ein AJAX-Aufruf je eindeutiger `class_id`, nicht
   je Container** (exportlaufweiter Cache `serverDrawingsCache`, da
   `processOneBlock()` pro ausgewähltem Container einzeln läuft) – die
   passenden Tafelbilder nach. Eingefügte Server-Bilder tragen im PDF das
   Label „Tafelbild", lokale weiterhin „Eigene Notiz".
3. `includes/class-cbd-classroom.php` (AP-2.1): neuer AJAX-Handler
   `ajax_get_page_drawings()` (Action `cbd_get_page_drawings`) liefert für
   eine `page_id` + `class_id` **alle** serverseitig gespeicherten
   Tafelbilder der Seite in einem einzigen Aufruf (Bulk statt eines
   Requests je Container — vermeidet N+1 bei Seiten mit vielen
   Containern). **Sicherheitskritisch:** `can_access_class($class_id)` wird
   nachweislich **vor** jeder Datenabfrage geprüft, zusätzlich zu Nonce
   (`cbd_classroom_nonce`) und Capability `cbd_edit_blocks` — dasselbe
   Muster wie die bestehende `ajax_load_drawing()`, bewusst **nicht** das
   Token-Modell von `ajax_get_page_classroom_data()` (Schüler-Sitzungen),
   da eine exportierende Lehrperson regulär angemeldet ist. Container ohne
   Zeichnung (`drawing_data IS NULL`) werden serverseitig gefiltert.

### Der Zusatzfund: zwei `cbdPDFData`-Localize-Stellen

`cbdPDFData` wird an **zwei unabhängigen** Stellen lokalisiert:
`class-cbd-classroom.php` (nur auf Seiten mit `[cbd_classroom]`-Shortcode,
enthält `pageId`/`classroomNonce`) und `class-cbd-block-registration.php`
(der Normalfall — jede gewöhnliche Seite mit Container-Block, ohne
Klassen-Shortcode; liefert dort nur `ajaxurl`/`resturl`/`nonce`/`restnonce`,
**kein** `pageId`/`classroomNonce`). Ohne Gegenmaßnahme lief
`injectServerDrawings()` auf einer gewöhnlichen Seite mit `page_id: 0` und
leerem Nonce gegen HTTP 403. Da `class-cbd-block-registration.php` außerhalb
des AP-Scopes lag, liest `pdf-server-side.js` stattdessen mit Rückfall:
`cbdPDFData.pageId || window.cbdClassroomData.pageId` (analog für den
Nonce) — `window.cbdClassroomData` wird bereits unverändert von
`class-cbd-block-registration.php` im `wp_footer` gesetzt, sobald
`cbd_edit_blocks` + eingeloggt.

### Direktdownload und Bildfehler-Diagnose (AP-1.3/AP-1.fix3, 2026-08-25)

`CBD_PDF_Generator::ensure_download_htaccess()` legt beim ersten Export in
`wp-content/uploads/cbd-temp-pdfs/` automatisch eine `.htaccess` mit
`Content-Disposition: attachment` für `*.pdf` an (idempotent, überlebt
Verzeichnis-Neuerstellung) — eine defensive Absicherung zusätzlich zur
bereits korrekten `<a download>`-Technik in `downloadPDF()`
(`pdf-server-side.js`). **Kann eine im Browser des Nutzers aktivierte
Einstellung „Vor jedem Download nachfragen, wo die Datei gespeichert
werden soll" nicht übersteuern** — das ist eine Browser-Entscheidung, keine
per HTTP-Header oder JavaScript aufhebbare.

`$mpdf->showImageErrors` ist an `WP_DEBUG` gekoppelt
(`if (defined('WP_DEBUG') && WP_DEBUG)`, siehe Abschnitt
„Debugging-Konventionen" unten), **nicht** dauerhaft aktiv: mPDF wirft bei
aktivem Flag bei jedem nicht dekodierbaren Bild eine `MpdfImageException`,
die den **gesamten** Export abbricht statt nur das eine Bild durch einen
stillen Platzhalter zu ersetzen. In Produktivumgebungen (WP_DEBUG i. d. R.
aus) bleibt deshalb der alte, sichere Rückfall erhalten; mit aktivem
WP_DEBUG steht die laute Diagnose für künftige Fehlersuche weiter zur
Verfügung — genau darüber wurde die Ursache oben (Einschränkung 3) erst
gefunden.

### Bekannte, bewusst akzeptierte Einschränkungen

1. **Ein Container mit Tafelbildern für MEHRERE Klassen exportiert nur die
   zuletzt genutzte Klassen-Zuordnung.** Der `-classid`-Begleitschlüssel
   hält je Container nur einen einzigen, zuletzt geschriebenen Wert — nicht
   eine Historie aller je genutzten Klassen. Wurde ein Container also
   nacheinander mit Tafelbildern für Klasse A und Klasse B bespielt, zeigt
   der Schlüssel nur noch auf B; ein PDF-Export liefert dann ausschließlich
   das Tafelbild der zuletzt aktiven Klasse, auch wenn für A weiterhin eins
   in der Datenbank liegt. Dieses Risiko steht bewusst akzeptiert im
   Risiko-Register des Plans (Abschnitt 5): kein Datenverlust, nur ein im
   Einzelfall fehlendes/falsches Bild im PDF, kein Absturz. Eine Historie
   je Klasse wäre eine deutlich größere Änderung (mehrere Begleitschlüssel
   oder ein Objekt-Wert) und war nicht Ziel dieses Vorhabens.
2. **Der `-classid`-Begleitschlüssel deckt nur die Hauptseite (Seite 0)
   eines Containers ab, nicht `:pN`-Zusatzseiten mehrseitiger Tafelbilder**
   (Format `<stableId>:pN`, siehe `zerlege_container_id()` in
   `class-cbd-classroom.php`). `board-mode.js` schreibt den Schlüssel unter
   `pageContainerId` (`getPageContainerId()`), `pdf-server-side.js` liest
   ihn aber nur unter dem reinen `stableId`. In der Praxis unkritisch, da
   Seite 0 eines mehrseitigen Tafelbilds immer zuerst bespielt wird; ist bei
   einem Container ausschließlich eine Zusatzseite bespielt, fehlt der
   Begleitschlüssel und es wird kein Server-Tafelbild eingefügt (bereits in
   der AP-2.2-Übergabenotiz dokumentierte Grenze). Ein künftiges AP, das
   alle Seiten abdecken will, müsste zusätzlich nach `:pN`-Suffix-Schlüsseln
   suchen.
3. **Behoben durch `docs/PLAN-PDF-Export-und-Tafelmodus-Fixes.md`
   (abgeschlossen 2026-08-25).** Der hier ursprünglich fehlende visuelle
   Ende-zu-Ende-Test einer echten PDF-Datei wurde in AP-1.1 nachgeholt und
   deckte die tatsächliche Ursache auf: mPDF konnte die eingebetteten
   `data:image`-Notizen/-Tafelbilder nicht dekodieren, weil
   `wp_kses_post()` das `data:`-Protokollpräfix aus dem Bild-URI entfernt
   (`wp_allowed_protocols()` enthält `data:` nicht) — sichtbar nur als
   mPDFs eigenes 14×16-Fehler-Platzhalterbild, ganz ohne Log-Ausgabe.
   AP-1.2 behebt das über eine neue Methode
   `CBD_Ajax_Handler::sanitize_pdf_block_html()`, die `data:image`-URIs vor
   `wp_kses_post()` per Platzhalter-Token maskiert und danach wiederherstellt
   (Muster wie `class-latex-parser.php::mask_protected_regions()`), plus
   zwei Nebenfunde: verlustbehaftete JPEG-Rekompression zerstörte
   Transparenz in Notizen-PNGs (jetzt `image/png` statt `image/jpeg` für
   Zeichnungen), und `collectCSSVariables()`/`replace_css_variables()`
   lasen falsch benannte CSS-Variablen. **Zusätzlich (AP-1.fix1, nach
   Nutzer-Feedback):** Ein PDF-Export bildet den Website-Darkmode
   grundsätzlich **nicht** ab — unabhängig vom angezeigten Website-Modus
   erscheint das PDF immer im Hellmodus-Farbschema
   (`collectCSSVariables()` liest `data-theme="dark"` temporär ab). Details:
   `docs/PLAN-PDF-Export-und-Tafelmodus-Fixes.md`, AP-1.1/AP-1.2/AP-1.fix1.

## PDF-Export: Formeln als Bild — die Blankheitsprüfung (N2, Branch `nachtrag-flackern-und-pdf-formeln`, 2026-09-04)

> **ÜBERHOLT seit 2026-09-07 — dieser Abschnitt beschreibt nicht mehr den
> Regelweg.** Formeln werden im PDF nicht mehr gerastert, sondern von
> MathJax **gesetzt** und als SVG vektoriell gezeichnet. Der aktuelle Weg
> steht in „PDF-Export: Der Vektorweg ist der Regelweg" (Phase 2) und
> „PDF-Export: Abnahme des Vektorwegs" (Phase 3) weiter unten.
>
> **Warum dieser Abschnitt trotzdem stehen bleibt — drei Gründe:**
>
> 1. **Der Rasterweg ist nicht entfernt**, er ist der Rückfall **je Formel**
>    (Architekturentscheidung A4) und der einzige Weg für die
>    Bildschirmfotos interaktiver Elemente. Alles hier Beschriebene gilt
>    unverändert **für diesen Rückfall** — insbesondere `canvasIstBemalt()`
>    und der Rückfall vom leeren `foreignObject`-Pfad (der Fork behebt den
>    Defekt **nicht**: 0 bemalte Pixel gegen 4045 beim Standard-Painter).
> 2. **Er erklärt, warum toter Code tot bleibt.** `extractFormulas()` und
>    `CBD_PDF_Generator::insert_formula()` sind seit N2 tot und werden auch
>    vom Vektorweg **nicht** wiederbelebt (A6): Der neue Weg schickt SVG,
>    kein KaTeX-HTML — die alte Idee, mPDF KaTeX-Markup setzen zu lassen,
>    bleibt falsch.
> 3. **Er ist die Fehlergeschichte, aus der das Vorhaben entstand.** N2,
>    N4a, N4b, die blassen Formeln und der Bruchstrich sind fünf Ausprägungen
>    **einer** Ursache: Ein Bild der Bildschirmdarstellung ist etwas anderes
>    als eine gesetzte Formel.
>
> Die Bibliothek dieses Abschnitts ist außerdem ausgetauscht —
> `html2canvas` 1.4.1 durch den Fork `html2canvas-pro` 2.4.1 (Abschnitt
> „PDF-Export: Der Bruchstrich und der Bibliothekstausch" weiter unten).
> Geändert hat sich dadurch nur, **wie** der Standard-Painter die
> Textgrundlinie bestimmt.

**Der gemeldete Fehler:** Im erzeugten PDF fehlten die LaTeX-Formeln.
**Die naheliegende Erklärung war falsch** und ist ausdrücklich widerlegt:
Es fehlt nicht `katex.css` in mPDF — es geht überhaupt **kein KaTeX-HTML** an
den Server. Vollständige Diagnose mit allen Messwerten:
`docs/diagnose-pdf-formeln.md`.

### Wie der Weg tatsächlich gebaut ist

Seit v3.1.58/59 rastert `assets/js/pdf-server-side.js` jede Formel **im
Browser** per `html2canvas` zu einem PNG, ersetzt sie im Klon durch einen
Platzhalter `<span|div class="cbd-pdf-formula" data-cbd-formula-id="…">` mit
lesbarem Fallback-Text und schickt `{id, image, width, height, isDisplay}`
mit. Serverseitig tauscht `CBD_PDF_Generator::insert_formula_image()` den
Platzhalter gegen ein `<img src="data:image/png;base64,…">`.
**Dieser Serverteil funktioniert und ist nicht anzufassen.**

**Zwei Funktionen dieses Wegs sind toter Code — nicht wiederbeleben:**

| Tot | Warum |
|---|---|
| `extractFormulas()` (`pdf-server-side.js`) | wird an keiner Stelle aufgerufen; sie erzeugt `renderedHtml`, das in der Nutzlast nie vorkommt |
| `CBD_PDF_Generator::insert_formula()` | Gegenstück dazu; kann ohne `renderedHtml` nie feuern und matcht zudem auf `id="…"` statt auf `data-cbd-formula-id="…"` |

Beide tragen seit N2 einen Docblock, der genau das sagt. Ein Wiederbeleben
hieße, KaTeX-Markup (`.vlist`, `.strut`, absolute Positionierung, negative
Ränder, `em`-Ketten) von mPDFs CSS-Maschine setzen zu lassen — das kann sie
nicht, und die KaTeX-Schriften sind dort nicht registriert.

### Die drei behobenen Fehler

**1. Die Leinwand war leer, und niemand hat hingesehen (Hauptursache).**
`html2canvas` mit `foreignObjectRendering: true` liefert eine korrekt
dimensionierte, aber **vollständig transparente** Leinwand. Die
Annahmeprüfung testete nur `canvas.width > 0 && canvas.height > 0` — ein
Leerbild bestand sie, wurde angenommen, und der **funktionierende**
Standard-Painter (`foreignObjectRendering: false`) war damit unerreichbar.
Der Server bettete das leere PNG korrekt ein; im PDF blieb an der
Formelstelle eine Lücke. Belegt am übertragenen Bild: 742 Byte für ein
276×48-PNG, **0 opake Pixel**.

Der Fix ist `canvasIstBemalt(canvas)`: Es wird der **Inhalt** geprüft, nicht
das Maß — mindestens ein Pixel mit Alpha > 10. **Die Schwelle ist bewusst
bei einem einzigen Pixel:** Ein Bruchstrich, ein Komma oder ein einzelner
Buchstabe darf nicht als „leer" gelten. Erst oberhalb von rund einer Million
Pixeln wird mit Schrittweite abgetastet, damit die Prüfung nicht selbst
bremst; ist die Leinwand nicht auslesbar, gilt sie als bemalt (annehmen ist
dann besser als grundlos verwerfen — dieselbe Fehlerrichtung wie bisher).

**Das Ergebnis wird einmal je Seitenaufruf gemerkt**
(`foRenderingLiefertLeerbild`). Eine leere FO-Leinwand ist eine Eigenschaft
des Browsers, nicht der einzelnen Formel; ohne dieses Merken zahlt **jede**
Formel den aussichtslosen Versuch. Genau daran hing die Exportdauer:
**263 s → 18,5 s** für dieselben 21 Formeln, der Volllauf über 23 Blöcke mit
76 Formeln braucht **51 s** (vorher erreichte derselbe Lauf nach 454 s erst
Block 20 von 23).

**2. `messeFormel()` und die Selektor-Erweiterung: harmlose Vorsorge, keine
gemessene Reparatur (richtiggestellt nach dem unabhängigen Review,
`PLAN-Nachtraege-Klassenmodus.md`, Befunde N2-2/N2-4/N2-5).** Ursprünglich
stand hier die Begründung, eine Display-Formel
(`<span class="cbd-latex-formula cbd-latex-display">`) habe als
Inline-Element keine eigene Breite und `getBoundingClientRect()` melde dort
0. **Das ist sachlich falsch:** `assets/css/latex-formulas.css:31–34` setzt
`.cbd-latex-formula.cbd-latex-display { display: block !important; width:
100%; }` — der berechnete `display`-Wert dieser Spans ist `block`, nicht
`inline`. Gemessen auf der Prüfseite 1636 (23 Container, 76 Formeln): **keine
sichtbare** abgesetzte Formel hat je Breite 0, weder im Ruhezustand noch nach
dem Aufklappen durch `expandAllBlocks()`. Die 40 Formeln mit Maß 0, die die
Diagnose beobachtet hatte, lagen ausnahmslos in **zugeklappten** Containern
(Inline- wie abgesetzte gemischt) — die Ursache dort war das Zuklappen, nicht
die Formelart.

`messeFormel(el)` (nimmt ersatzweise das erste Kind mit echtem Kasten —
`.katex-display`, `.katex`, `.cbd-latex-content` — als Capture-Ziel) und die
`CONTAINER_SELEKTOR`-Erweiterung von `expandAllBlocks()` (zusätzlich
`[data-stable-id^="cbd-"]` neben `[data-wp-interactive=
"container-block-designer"]`) sind deshalb **beide unschädlich, aber
nachweislich wirkungslos**: `data-wp-interactive` wird in
`includes/class-cbd-block-registration.php:930` bedingungslos an jeden
gerenderten Container geschrieben, `expandAllBlocks()` klappte über
`$block.is(...)` also schon vorher jeden Container auf, und `messeFormel()`s
Rückfall greift auf der Prüfseite **0 von 76** Mal — weder im Ruhezustand
noch danach. Beide Härtungen bleiben im Code (Entfernen wäre ein Risiko ohne
Gewinn), gelten aber als Vorsorge für einen Fall, der auf dieser Website
nicht auftritt, nicht als gemessene Reparatur.

**Die belegte, alleinige Ursache der `Captured 0/N`-Zeilen ist Punkt 1
oben (`canvasIstBemalt()`).** Ohne diesen Fix blieb der vergebliche
`foreignObjectRendering`-Versuch für **jede** Formel bestehen — Formeln in
aufgeklappten Containern verloren dabei den Standard-Painter (leeres Bild
statt eines gemalten), und der Textabzug aus `.katex-html` blieb als
Platzhalter stehen. Der ist bei Brüchen **mathematisch falsch**: Aus der
Nernst-Gleichung wird `E=E0+n⋅FR⋅T​⋅lnc(Red)c(Ox)​`, Zähler und Nenner
vertauscht — für einen Chemielehrer schlechter als eine Lücke. Details der
Gegenmessung: `docs/diagnose-pdf-formeln.md`, Abschnitt 5 (Richtigstellung),
und `PLAN-Nachtraege-Klassenmodus.md`, Abschnitt „Priorität 2 — der
U2-Streit: beide Seiten haben unrecht".

**3. Im Dunkelmodus weiß auf weiß.** Ein PDF bildet den Darkmode
grundsätzlich nicht ab — das leistet `collectCSSVariables()`, indem es
`data-theme` kurz entfernt. Das passiert aber in `sendPDFRequest()`, also
**nach** allen Captures. Die Formelbilder trugen deshalb weiße Glyphen.
Gemessen im Dunkelmodus, dieselbe Formel, derselbe Standard-Painter:
**ohne** Fix 743 opake Pixel, davon 0 dunkel und 743 hell; **mit** Fix
26 122 dunkel und 0 hell.

Der Fix ist `neutralisiereDarkmodeImKlon()` als `onclone`-Rückruf von
html2canvas. **Achtung, seit N4b überholt:** Die hier beschriebene zweite
Hälfte — das Setzen einer festen Formelfarbe — war ein Rückschritt und ist
entfernt; geblieben ist nur das Entfernen von `data-theme` (plus
`color-scheme: light`). Siehe Abschnitt „PDF-Export: Inline-Formeln und
Formelfarbe (N4)" weiter unten. Der ursprüngliche Wortlaut, zur Einordnung:
Er entfernt `data-theme` und setzt die Formelfarbe **im Klon**,
den html2canvas vor dem Malen ohnehin anlegt. **Ausdrücklich nicht** durch
Umschalten von `data-theme` an der laufenden Seite — das wäre sichtbares
Flackern, und genau das ist auf demselben Branch gerade behoben worden
(Abschnitt „Nachtrag: Flackerschutz beim Erstaufbau"). Nachgeprüft: Nach dem
Export steht `data-theme` der echten Seite unverändert auf `dark`.

### Zwei Mitnahmen im selben Zug

- **`expandAllBlocks()` sucht Container jetzt über
  `CONTAINER_SELEKTOR`** = `[data-wp-interactive="container-block-designer"],
  [data-stable-id^="cbd-"]` — **derselbe Doppel-Selektor, den
  `assets/js/classroom-page-filter.js` bereits benutzt**, bewusst keine neue,
  fünfte Erkennungsregel. Container ohne `data-wp-interactive` blieben sonst
  zugeklappt, ihre Formeln haben Maß 0 und fallen der Größenbremse zum Opfer.
  _Ehrlich eingeordnet:_ Auf der Prüfseite 1636 tragen **alle 23**
  Top-Level-Container `data-wp-interactive`, die Erweiterung ist dort also
  wirkungslos — sie ist Vorsorge, keine gemessene Reparatur. Die im
  Diagnosebericht als „U2" beschriebene Mechanik (`interactiveFound: 0`) hat
  sich in dieser Form **nicht** reproduzieren lassen; die dort gemessenen
  `Captured 0/13 · 0/5 · 0/12 · 0/10` gehen auf Punkt 2 oben zurück.
- **Die Formel-IDs werden jetzt vor `$block.clone()` vergeben.** Vorher
  geschah das danach — der Klon trüge dann leere `id`-Attribute und der
  Server könnte keinen Platzhalter zuordnen. Praktisch trat das nie ein, weil
  `CBD_LaTeX_Parser` jede Formel bereits mit `id` ausliefert; für
  clientseitig nachgerenderte Formeln wäre die Falle zugeschnappt. Für die
  interaktiven Elemente stand dieselbe Reihenfolge schon länger im Code, mit
  demselben Kommentar.

### Wie das nachgewiesen wurde — und warum nicht anders

**Opake Pixel zählen, nicht Maße und nicht Dateigrößen.** Genau daran ist der
bestehende Code gescheitert; eine Prüfung, die dieselbe Größe misst, hätte
denselben Fehler wiederholt. Gemessen wurde an den **übertragenen** Base64-PNGs
(aus der abgefangenen Netzwerk-Nutzlast) und zusätzlich an den **im fertigen
PDF eingebetteten** Bildern (SMask-Alphakanal ausgezählt):

| | vorher | nachher |
|---|---|---|
| erfasste Formeln (Volllauf, 23 Blöcke) | Lauf brach ab, u. a. `0/1`, `0/5` | **76/76** |
| PNGs mit opaken Pixeln | **0 von 21** (0,00 %) | **76 von 76**, 1,03–16,17 % |
| Formelbilder im PDF mit sichtbarem Inhalt | — | **69 von 69**, 0 leer |

**Nachtrag 2026-09-06 zu dieser Zeile:** „sichtbarer Inhalt" hieß hier
„mindestens ein Pixel mit Alpha > 0" — **nicht** „voll deckend". Genau in
dieser Lücke saß der nächste Fehler: Die Bilder waren da und trugen die
richtige Farbe, ihre Glyphen erreichten aber nur Alpha 19…155 statt 255.
Siehe den Abschnitt „PDF-Export: blasse Formeln — die Deckkraft im Klon"
weiter unten. **Lehre für künftige Messungen an Formelbildern: maxAlpha
auswerten, nicht die bloße Anwesenheit von Tinte.**
| Exportdauer, 21 Formeln, gleiche Bedingungen | **263 s** | **18,5 s** |
| Exportdauer, Volllauf 76 Formeln | > 454 s (unvollendet) | **51 s** |
| PDF-Textebene | `E=E0+n⋅FR⋅T…` | `E=E` 0×, `lnc(` 0×, `logc(` 0× |

**Die HTTP-Cache-Falle:** `wp_enqueue_script()` hängt `?ver=CBD_VERSION` an,
und die Konstante bleibt bis zum ZIP-Bau unverändert — der Browser liefert die
geänderte Datei weiter aus dem Cache, und die Nachher-Messung sieht aus, als
hätte der Fix nichts bewirkt. `transferSize` taugt **nicht** als Beleg. Deshalb
steht die einmalige Zeile

```
[CBD PDF] foreignObjectRendering liefert eine leere Leinwand - ab jetzt
Standard-Painter fuer alle Formeln dieser Sitzung.
```

bewusst **nicht** hinter `window.cbdDebug`: Sie existiert nur im reparierten
Code und ist damit der Beleg, dass er läuft.

### Bekannte, bewusst offen gelassene Punkte

1. **Der `html2pdf-loader.js`-Weg ist weiterhin ungeprüft.** Er enthält
   keinerlei Formelbehandlung und wird nur aus
   `includes/class-cbd-classroom.php` eingereiht — an dieser Datei arbeitete
   parallel ein zweites Vorhaben (N3), sie wurde deshalb nicht angefasst.
2. **Die Apple-Weiche ist nicht am Gerät gemessen.** Sie ruft dieselbe
   Funktion `window.cbdPDFExportServerSide()` auf und profitiert damit
   vollständig vom Fix; die im Diagnosebericht notierte Leseauffälligkeit
   (`.each()` auf einem einfachen Array in `expandAllBlocks()`) bleibt offen
   und ist ein eigener Befund.
3. **Warum `foreignObjectRendering` überhaupt leer liefert**, ist nicht
   geklärt und war nicht Ziel: Der Fix erkennt den Fall und weicht aus, statt
   ihn zu erklären. Liefert FO auf einem anderen Browser ein Bild, wird es
   unverändert genommen — die bessere KaTeX-Treue bleibt also erhalten, wo sie
   zu haben ist.

## PDF-Export: Inline-Formeln und Formelfarbe (N4, Branch `nachtrag-n4-inline-formeln`, 2026-09-05)

> **Stand 2026-09-06, wichtig für N4a:** Die in diesem Abschnitt
> beschriebene Ursache — html2canvas 1.4.1 schätzt die Grundlinie über
> `img.offsetTop - span.offsetTop + 2` — **existiert seit dem
> Bibliothekstausch nicht mehr** (Abschnitt „PDF-Export: Der Bruchstrich
> und der Bibliothekstausch"). Die Polsterung aus N4a **bleibt trotzdem**:
> Sie ist jetzt **Sicherheitsmarge statt Korrektur**, kostet nichts (der
> Tintenzuschnitt nimmt den Überschuss wieder weg) und fängt Browser ab,
> auf denen der Fork auf seine zweite Grundlinienstufe zurückfällt
> (Safari vor 17.4). Die N4b-Regel — **niemals eine feste Formelfarbe** —
> gilt unverändert und ist nach dem Tausch gegengemessen worden.

Nachtrag zum Abschnitt oben. Der N2-Fix hat die Formeln **sichtbar** gemacht;
der Live-Test am echten PDF des Betreibers hat danach zwei weitere Fehler
gezeigt, beide hier behoben. Beide betreffen ausschließlich
`assets/js/pdf-server-side.js`; `class-cbd-pdf-generator.php` ist unverändert.

### N4a — Inline-Formeln waren abgeschnitten

**Der Befund, am PDF gemessen:** Die Bilder lagen an den richtigen Stellen und
in den richtigen Maßen, aber der Inhalt saß **nur in den untersten zehn von 48
Pixelzeilen** und lief dort über den Rand. Gedruckt wurde ein Kopffragment,
auf 6,3 mm gestaucht. Die abgesetzte Formel war korrekt.

**Die Ursache — gemessen, nicht vermutet.** `messeFormel()` war unschuldig
(der Verdacht aus dem Plan hat sich nicht bestätigt): Sie liefert für eine
Inline-Formel korrekt die Zeilenbox des `<span>`, und html2canvas nimmt genau
diese als Ausschnitt. Der Fehler liegt in html2canvas 1.4.1 selbst. Es setzt
Text über

```
ctx.fillText(text, bounds.left, bounds.top + baseline)
```

wobei `bounds` aus `Range.getClientRects()` stammt und `baseline` aus der
eigenen Messung `FontMetrics.parseMetrics()` —
`img.offsetTop - span.offsetTop + 2` in einem Hilfs-`<div>` am
`document.body`. Diese Messung nimmt die vom Body geerbte Zeilenhöhe mit und
fällt für die KaTeX-Schriften deutlich zu groß aus. Nachgemessen auf der
Prüfseite:

| | Wert |
|---|---|
| `Range`-Rechteck des Textknotens „1" | oben 783,8 px, Höhe 20,7 px |
| `FontMetrics.baseline` für `18px KaTeX_Main` | **27** |
| daraus gemalte Grundlinie (`fillText`-Mitschnitt) | **y = 810,8** |
| echte Grundlinie (Glyphen sitzen im Kasten 780,5..804,5) | ≈ **800** |
| Versatz | **rund 7–11 px nach unten** |

Zum Gegenprobieren: Mit `line-height: normal` liefert dieselbe Messung 24, mit
`line-height: 1` nur 22 — der Wert hängt an der geerbten Zeilenhöhe, nicht an
der Schrift allein.

**Warum das nur inline auffällt:** Der Ausschnitt einer abgesetzten Formel ist
die Blockbox samt `padding: 15px 0` (gemessen 712,8 × 89,8 px) — die
Verschiebung bleibt darin. Der Ausschnitt einer Inline-Formel ist genau die
Zeilenbox, 24 px hoch; 7–11 px nach unten heißt dort: unten heraus.

**Der Fix — großzügig erfassen, auf die Tinte zuschneiden.** Zwei neue
Funktionen:

- `polstereInlineFormel(el)` legt dem Capture-Ziel kurz
  `padding-top`/`padding-bottom: 48px` an, **nur wenn der berechnete
  `display`-Wert `inline` ist**. Senkrechter Innenabstand an einer Inline-Box
  vergrößert `getBoundingClientRect()` — und damit den html2canvas-Ausschnitt
  —, fließt aber **nicht in die Zeilenhöhe ein**: Die Seite bricht nicht neu
  um. Nachgemessen: Nachbarformel und
  `document.documentElement.scrollHeight` bleiben unverändert; die Formel hat
  keinen Hintergrund und keinen Rahmen, der Eingriff ist also auch optisch
  nicht sichtbar. `polsterZuruecknehmen()` läuft in **jedem** Ausgang
  (Erfolg, leere Leinwand, Ausnahme). Die `display`-Prüfung ist keine
  Vorsichtsmaßnahme, sondern Bedingung: Bei `inline-block`/`block` wäre
  Innenabstand ein echter Umbruch — abgesetzte Formeln laufen deshalb
  unverändert durch den alten Weg.
- `beschneideAufTinte(leinwand, skala)` schneidet die Leinwand danach auf den
  bemalten Bereich zu (zwei Leinwandpixel Luft, bei `scale: 2` genau ein
  CSS-px) und meldet die zugeschnittenen Maße als `width`/`height`. Das
  Formelbild im PDF ist damit genau die Formel;
  `CBD_PDF_Generator::insert_formula_image()` setzt es unverändert mit
  `vertical-align:middle` in die Zeile, die Formel sitzt also mittig zur
  Textzeile.

**Warum nicht die naheliegende Variante** (`html2canvas` mit `x`/`y`/`width`/
`height` einen größeren Ausschnitt geben): probiert und **verworfen** — die
Leinwand kam vollständig leer zurück, obwohl der `fillText`-Mitschnitt
zeigte, dass gemalt wurde. Die Optionen verschieben in dieser Fassung nicht
das, was sie zu verschieben scheinen. Auch **nicht** gemacht: an html2canvas
selbst herumoperieren oder der laufenden Seite die Zeilenhöhe umstellen.

### N4b — die pauschale Formelfarbe war ein Rückschritt und ist entfernt

**Richtigstellung zum Abschnitt oben, Punkt 3.** Die N2-Fassung von
`neutralisiereDarkmodeImKlon()` setzte im Klon zusätzlich

```
.cbd-latex-formula, .cbd-latex-formula * {
    color: var(--color-text-primary, #333333) !important;
    -webkit-text-fill-color: var(--color-text-primary, #333333) !important; }
```

Das war **falsch** und ist gestrichen. `assets/css/latex-formulas.css` gibt
Formeln bewusst `color: inherit` (Zeilen 25, 61, 85, 92), damit sie die Textfarbe
ihres Blocks tragen — etwa `#71230a` in Spezialtext-Blöcken. Die pauschale
Regel plättete im PDF **alle** Glyphen auf `#333333`, unabhängig vom Block;
am erzeugten Prüf-PDF nachgemessen: 8 von 8 Formeln grau, auch im Block mit
`#71230a`.

Geblieben ist `removeAttribute('data-theme')`, ergänzt um
`:root { color-scheme: light !important }`. **Das genügt**, weil der Darkmode
des Themes ausschließlich über `:root[data-theme="dark"]` ausgelöst wird
(`Theme/style.css`, Zeile 96: „Ausgelöst ausschließlich durch das Attribut
`data-theme='dark'` auf `<html>`"; es gibt keinen
`prefers-color-scheme`-Zweig). Mit dem Attribut fällt sowohl der
Darkmode-Wertesatz der CSS-Variablen weg als auch die Regel
`[data-theme="dark"] .cbd-container-block { color: … !important }` aus
`assets/css/cbd-frontend-clean.css` — danach greift wieder `color: inherit`
und liefert die Blockfarbe.

**Wer hier je wieder eine feste Farbe erzwingen will: Das war schon einmal
falsch.** Der Darkmode wird durch das Zurückdrehen der Wertesätze
neutralisiert, nicht durch Überschreiben der Formelfarbe.

### Wie das nachgewiesen wurde

Prüfseite eigens angelegt und danach wieder entfernt: zwei Container mit
denselben vier Formeln (drei inline: `$K$`, `$K >> 1$`, `$pK_S = -\log K_S$`;
eine abgesetzt), Block A in `#333333`, Block B in `#71230a`. Gemessen wurde am
**erzeugten PDF**, an den eingebetteten Bildern (SMask = Form, Farbbild =
Glyphenfarbe), nicht an Zwischenwerten:

| | vorher | nachher |
|---|---|---|
| Inline-Bild `$K >> 1$` | 128 × 48 px, Tinte **nur Zeile 35..47** (unterste 13 von 48), Randberührung | 127 × 30 px, Tinte **Zeile 2..27**, kein Randkontakt |
| Inline-Bild `$K$` | 34 × 48 px, Tinte Zeile 36..47 | 34 × 29 px, Tinte Zeile 2..26 |
| Inline-Bild `$pK_S = -\log K_S$` | 242 × 48 px, Tinte Zeile 36..47 | 240 × 37 px, Tinte Zeile 2..34 (samt Unterlänge des „p" und Tiefstellung) |
| abgesetzte Formel | 1426 × 128 px auf 478,7 × 43,0 pt, Tinte 56..110 | **unverändert** 1426 × 128 px auf 478,7 × 43,0 pt, Tinte 56..110 |
| Glyphenfarbe Block A (`#333333`) | `#333333` | `#333333` |
| Glyphenfarbe Block B (`#71230a`) | **`#333333`** (falsch) | **`#71230a`** |
| Dunkelmodus-Export | (nur dunkel/hell geprüft) | alle 8 Bilder vollständig, Farben `#333333` bzw. `#71230a`, **keine weißen Glyphen** |

Der Beleg, dass der neue Code lief (die HTTP-Cache-Falle macht
`transferSize` untauglich), ist die nur dort vorhandene Konsolenzeile

```
[CBD PDF] Inline-Formeln werden gepolstert erfasst und auf die Tinte
zugeschnitten (N4a) - erste Formel: 17x14 CSS-px.
```

Sie steht wie die N2-Zeile bewusst **nicht** hinter `window.cbdDebug` und
erscheint einmal je Seitenaufruf.

## PDF-Export: blasse Formeln — die Deckkraft im Klon (`PLAN-PDF-Formelfarbe-und-App-Download.md`, Phase 1, 2026-09-05/06)

Dritter Nachtrag zum Formelweg, nach N2 (Formeln fehlten ganz) und N4
(abgeschnitten, falsche Farbe). Der Betreiber meldete: Die Formeln sind da,
in der richtigen Farbe, aber **blass und ausgewaschen** gegenüber dem Text um
sie herum. Betroffen ist ausschließlich `assets/js/pdf-server-side.js`;
`class-cbd-pdf-generator.php` und `assets/css/latex-formulas.css` sind
unverändert.

### Die Ursache — gemessen, nicht vermutet

`assets/css/latex-formulas.css:169` gibt jeder erfolgreich gerenderten Formel
eine Einblendblende:

```css
.cbd-latex-rendered { animation: fadeIn 0.3s ease-in; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
```

Der Klon, den html2canvas vor dem Malen anlegt, ist ein **frisches Dokument in
einem `<iframe>`** — CSS-Animationen beginnen dort von vorn. html2canvas
rastert, während die Blende noch läuft, und das Formelbild trägt nur die
Teil-Deckkraft dieses Augenblicks.

**Die Deckkraft ist damit ein Wettlauf** zwischen der 300-ms-Blende und der
Zeit, die html2canvas zwischen Klonaufbau und Rasterung braucht. Genau deshalb
trat der Fehler nicht immer auf — und genau deshalb war er so schwer zu
fassen: Ein großes Dokument gewinnt den Wettlauf, eine kleine Prüfseite
verliert ihn.

**Messreihe an derselben Formel, Phase im Klon gezielt über einen negativen
`animation-delay` gesetzt:**

| Phase im Klon | 0 ms | 60 ms | 120 ms | 180 ms | 240 ms | 300 ms |
|---|---|---|---|---|---|---|
| maxAlpha | 0 | 16 | 55 | 109 | 176 | **255** |

**Vier vom Betreiber selbst erzeugte PDFs** lagen bei maxAlpha **19…155** mit
**null** Pixeln >= 250, ein fünftes, großes (10 Seiten) bei durchgängig 255 —
alle 15 Einzelwerte liegen auf dieser Kurve. Die Streuung **innerhalb** eines
PDFs erklärt sich daraus, dass `captureFormulaImages()` html2canvas **je
Formel einzeln** aufruft; jeder Aufruf legt einen eigenen Klon an, in dem die
Blende erneut bei 0 beginnt.

**Die zweite naheliegende Erklärung ist geprüft und ausgeschlossen:** Die
Ladeanzeige-Regel `.cbd-latex-formula:not(.cbd-latex-rendered)
.cbd-latex-content { opacity: 0.3; animation: pulse … }`
(`latex-formulas.css:278`) greift auf **keiner** Formel — auf drei echten
Inhaltsseiten tragen **220 von 220** Formeln die Klasse `cbd-latex-rendered`,
**0** tragen `data-cbd-latex-failed`. Ein Regelinventar über alle geladenen
Stylesheets bestätigt: Genau **eine** Regel setzt überhaupt `opacity` oder
`animation` auf einer Formel, nämlich die `fadeIn`-Blende oben.

### Der Fix: `entblasseFormelnImKlon()`

Neue Funktion in `assets/js/pdf-server-side.js`, zusammen mit
`neutralisiereDarkmodeImKlon()` aus dem neuen gemeinsamen `onclone`-Rückruf
`bereiteKlonVor()` aufgerufen:

```css
.cbd-latex-formula, .cbd-latex-formula * {
    opacity: 1 !important;
    animation: none !important;
    transition: none !important;
}
```

**Drei Grenzen, jede mit Grund:**

| Grenze | Warum |
|---|---|
| **Niemals `color`** oder `-webkit-text-fill-color` | Das war der N4b-Rückschritt (Abschnitt oben): Eine pauschale Farbregel plättete im PDF alle Glyphen auf `#333333`, unabhängig von der Blocktextfarbe. `latex-formulas.css` gibt Formeln bewusst `color: inherit` (Zeilen 25, 61, 85, 92). **Wer hier je wieder eine feste Farbe erzwingt, macht denselben Fehler zum dritten Mal.** |
| **Niemals `display`** | Das bräche `polstereInlineFormel()`, die auf `getComputedStyle(el).display === 'inline'` prüft — und damit den N4a-Inline-Zuschnitt. Genau deshalb wurde der vorhandene, aber ungenutzte Haken `window.cbdPrepareFormulasForPDF()` / `.cbd-latex-formula[data-pdf-ready="true"]` (`latex-formulas.css:309-314`) **nicht** verwendet: Jene Regel setzt neben `opacity: 1` auch `display: block !important`. Sie bleibt damit weiterhin von `pdf-server-side.js` ungenutzt. |
| **Selektor eng auf `.cbd-latex-formula`** und deren Nachfahren | Eine Regel auf `*`, `body` oder `.cbd-container-block` könnte im PDF Markup sichtbar machen, das absichtlich per `opacity: 0` versteckt ist. |

**Zwei getrennte Funktionen statt einer erweiterten:** Der Docblock von
`neutralisiereDarkmodeImKlon()` beschreibt ausschließlich die
Darkmode-Neutralisierung und trägt die N4b-Warnung. Ein zweiter, thematisch
fremder Eingriff in derselben Funktion hätte diesen Docblock stillschweigend
falsch gemacht.

**Die Alpha-Schwelle 10** in `canvasIstBemalt()` und `beschneideAufTinte()`
bleibt bewusst unverändert — sie ist so niedrig, damit ein Bruchstrich oder
ein Komma nicht als „leer" gilt. Ihre Folge ist allerdings bemerkenswert: Bei
Phase 0 ms liefert der Capture maxAlpha 0 und **0 Pixel > 10**,
`canvasIstBemalt()` verwirft ihn, beide Painter scheitern, und die Formel
fällt **ganz** aus dem PDF heraus — der Fallbacktext bleibt stehen. Blass und
fehlend sind also zwei Ausprägungen desselben Fehlers.

**Beleg-Konsolenzeile**, einmal je Seitenaufruf, bewusst **nicht** hinter
`window.cbdDebug` (die HTTP-Cache-Falle macht `transferSize` untauglich —
dieselbe Technik wie die N2- und N4a-Zeilen):

```
[CBD PDF] Formeln werden im Klon auf volle Deckkraft gesetzt
(fadeIn-Blende neutralisiert, AP-1.2).
```

### Wie das nachgewiesen wurde

Prüfseite eigens angelegt und danach restlos entfernt: zwei Container mit
denselben vier Formeln (drei inline, eine abgesetzt), Block A in `#333333`,
Block B mit echter Absatz-Textfarbe `#71230a`, dazu eine absichtlich
fehlerhafte Formel. Für die Vorher-Messung wurde der Stand `afc60f6` auf den
Testserver gespielt, danach der neue Stand. Gemessen wurde am **erzeugten
PDF** (SMask-Alphakanal), nicht an Zwischenwerten:

| | vorher | nachher |
|---|---|---|
| Formelbilder im PDF | **0 von 9** | **9 von 9** |
| maxAlpha | — | **255 durchgängig** |
| Glyphenfarbe Block A | — | `#333333` |
| Glyphenfarbe Block B | — | **`#71230a`** |
| Fehlerformel (KaTeX `errorColor`) | — | `#cc0000` |
| Inline-Bild, kurz | — | 34 x 29, Tinte Zeile 2..26 |
| Inline-Bild, mittel | — | 127 x 30, Tinte Zeile 2..27 |
| Inline-Bild, lang | — | 240 x 37, Tinte Zeile 2..34 |
| Textlänge der PDF-Textebene | 361 Zeichen | 229 Zeichen |

Die drei Inline-Maße sind **zeichengleich mit dem N4a-Protokoll** oben — der
Zuschnitt ist unangetastet. **Drei verschiedene Glyphenfarben** in einem PDF
sind zugleich der Beweis, dass keine feste Farbe im Spiel ist. Ein
Zeichen-Diff der beiden Textebenen liefert **ausschließlich neun Löschungen**,
jede davon ein Formel-Fallbacktext — **nichts wurde hinzugefügt**, es taucht
also kein zuvor unsichtbares Element im PDF auf.

**Darkmode-Export:** inhaltlich identisch mit dem Hellmodus-Export (gleiche
Größe, gleiche 9 Bilder, gleiche Farben, keine weißen Glyphen; die Dateien
unterscheiden sich nur in `/CreationDate`, `/ModDate` und `/ID` des Trailers).
Nach dem Export steht `data-theme` der laufenden Seite unverändert auf
`dark` — die Seite wurde nicht angefasst, kein Flackern.

**Vollexport Seite 1676** (20 Container, 47 Formeln, 16 PDF-Seiten):
**18 von 18 Bildern** mit maxAlpha 255, darunter ein unverändert
durchlaufendes Bildschirmfoto eines interaktiven Elements. Der Kontrolllauf
mit dem alten Stand lieferte **1** Bild — eben jenes Bildschirmfoto — und
**0** Formelbilder. **Dauer 337 s (neu) gegen 318 s (alt)**, derselbe
Rechner, dieselbe Seite: rund 6 % Aufschlag für die Arbeit, die der alte
Stand weggelassen hat. **Der N2-Protokollwert von 51 s ist hier NICHT der
richtige Vergleich** — er stammt aus einem ungedrosselten Browser.

### Richtigstellung zu N2

**`foreignObjectRendering` liefert auch nach diesem Fix eine leere Leinwand.**
Die N2-Warnzeile erscheint unverändert. Ein während der Diagnose geäußerter
Verdacht, der dortige Befund könnte in Wahrheit die `fadeIn`-Blende gewesen
sein, ist damit **widerlegt** — der N2-Befund steht unabhängig, seine
Erklärung war nicht unvollständig.

### Zwei Feststellungen zur Farblage der heutigen Inhalte

1. **Alle 22 aktiven Block-Designs haben `text=#333333`** (`styles`-JSON in
   `{$wpdb->prefix}cbd_blocks`). Einen Container mit `#71230a` gibt es nicht.
2. **Die Klasse `has-special-text-color` existiert im Theme nicht.** Sie kommt
   ausschließlich im mPDF-Stylesheet vor
   (`includes/class-cbd-pdf-generator.php:911`); das Theme kennt nur die
   CSS-Variable `--color-special-text`, aber keine Block-Farbpalette, die
   diese Klasse erzeugt. Auf drei geprüften Inhaltsseiten kommt sie **0-mal**
   vor.

**Zusammen heißt das: Auf den heutigen Inhalten tragen Formeln ausnahmslos
`#333333`** — der N4b-Farbfehler wäre dort gar nicht aufgefallen. Er ist
trotzdem real, wie Block B der Prüfseite zeigt, und die Grenze aus N4b gilt
unverändert.

### Bekannte, bewusst nicht behobene Einschränkung

**Formeln in zugeklappten Unterabschnitten werden weiterhin nicht erfasst.**
Beim Rauchtest auf Seite 1676 blieben 7 von 12 Formeln aus — alle sieben mit
`getBoundingClientRect()` 0x0 in Bereichen, die `expandAllBlocks()` nicht
aufklappt (verschachtelte Klappabschnitte, Accordion-Panels). `messeFormel()`
liefert dort `null`, die Formel wird übersprungen und der Fallbacktext bleibt
stehen. **Bestand, nicht von diesem Fix verursacht** — der Klon-Eingriff setzt
nur CSS im Klon und berührt keine Messung; derselbe Punkt steht bereits im
N2-Abschnitt oben („die 40 Formeln mit Maß 0 lagen ausnahmslos in
zugeklappten Containern"). Auf einer Prüfseite mit ausschließlich sichtbaren
Formeln wurden **9 von 9** erfasst.

### Fallstrick der Prüfumgebung — für künftige Messungen

Wer diesen Weg in einem eingebetteten oder verborgenen Browser nachmisst,
tappt in zwei Fallen, die beide wie ein Codefehler aussehen:

1. **Ohne erzwungene Fenstergröße ist der Viewport `0x0`.** Alle abgesetzten
   Formeln haben dann Breite 0, `messeFormel()` liefert `null`, und es
   entsteht **kein einziges** Formelbild — unabhängig von jedem Fix. Vor
   jeder Messung die Fenstergröße setzen (z. B. 1280x900) und den Viewport
   prüfen.
2. **Bei `document.visibilityState === 'hidden'` steht die Animationsuhr**
   (`document.timeline.currentTime` bewegt sich nicht, `requestAnimationFrame`
   feuert nie). Die `fadeIn`-Blende bleibt dann bei Phase 0 ms stehen — der
   Härtefall der Kurve oben. Das ist für eine Fix-Prüfung sogar nützlich,
   macht aber jede Messung am **laufenden** Seitenzustand unbrauchbar:
   Formeln melden dort `opacity: 0`, obwohl sie im Browser des Betreibers
   normal sichtbar sind. Wer die Animationsphase braucht, **setzt** sie per
   negativem `animation-delay`, statt sie ablaufen zu lassen.

## PDF-Download in der installierten App (`PLAN-PDF-Formelfarbe-und-App-Download.md`, Phase 2, 2026-09-06)

Der Betreiber meldete: Ist die Website über Chrome/Edge **als App
installiert**, führt der PDF-Export nicht zur Datei — „gar nichts, der Knopf
reagiert, aber keine Datei". Im normalen Browser-Tab funktioniert derselbe
Weg. Betroffen sind Android-PWA und Desktop-PWA; iOS ist ausdrücklich nicht
Gegenstand.

### Die Ursache — gemessen, nicht vermutet

`downloadPDF()` (`assets/js/pdf-server-side.js`) legt ein `<a download>` an
und klickt es **programmgesteuert**. Der Aufruf steht im AJAX-Erfolgszweig,
also lange nach dem Klick des Nutzers. Chromes **transiente
Nutzeraktivierung** hält aber nur kurz:

| | Wert |
|---|---|
| Aktivierungsfenster, Chromium 148, mit echtem Klick gemessen | **5003 ms** |
| Export, 1 Container, 0 Formeln | < 5 s → `userActivation.isActive` **true** |
| Export, 5 Container, 15 Formeln | **6872 ms** → **false** |
| Vollexport echte Inhaltsseite (20 Container, 47 Formeln) | 72–337 s → **false** |

**Auf jeder realen Inhaltsseite ist die Aktivierung beim Download also
abgelaufen.** Chrome behandelt den Download damit als „automatisch". Wird er
dabei blockiert, erscheint der Hinweis als Symbol **in der Adressleiste** —
und die gibt es im installierten App-Fenster nicht. Zusammen mit dem
Umstand, dass das Fortschritts-Overlay im selben Moment verschwand, sah der
Nutzer nach einem minutenlangen Export buchstäblich nichts.

**Drei weitere Kandidaten sind gemessen und ausgeschlossen** (auf dem
Testserver):

| Kandidat | Messung |
|---|---|
| `Content-Disposition` fehlt | `.htaccess` vorhanden, `mod_headers` geladen, Antwortkopf trägt `Content-Disposition: attachment` |
| Mixed Content | erzeugte URL und `location.origin` beide `http://fos.localhost:8080` |
| Cross-Origin | dieselbe Messung; `siteurl`, `home` und `wp_upload_dir()['baseurl']` stimmen überein |

**Für die Produktivseite bleiben Mixed Content und Cross-Origin offen**:
`wp_upload_dir()['baseurl']` leitet sich aus der Option `siteurl` ab, **nicht**
aus dem Schema der laufenden Anfrage. Eine über `https` ausgelieferte Seite
mit `http`-`siteurl` erzeugte einen unsicheren Download — wieder nur in der
Adressleiste sichtbar.

### Die Lösung: eine sichtbare Schaltfläche

`zeigeDownloadSchaltflaeche($overlay, url, filename)` baut das
Fortschritts-Overlay nach fertigem PDF zu einer Abschlussanzeige um:
Überschrift „PDF ist fertig", ein echter
`<a class="cbd-pdf-speichern" href download>` „PDF speichern", ein
Hinweissatz und ein „Schliessen"-Knopf. **Der automatische Versuch in
`downloadPDF()` bleibt der erste Weg** — im normalen Tab funktioniert er.

Ein Klick auf die Schaltfläche erzeugt eine **frische** Aktivierung (live
gemessen: `userActivation.isActive === true`) und ist zugleich das sichtbare
Feedback, das dem App-Fenster ohne Adressleiste sonst fehlt. **Damit deckt
die Lösung alle vier Kandidaten ab**, unabhängig davon, welcher zutrifft.

`gleicheSchemaAn(url)` zieht das Schema der Server-Adresse auf das der
laufenden Seite — **nur bei gleichem Host samt Port** (`host`, nicht
`hostname`, also portgenau); alles andere kommt unverändert zurück. Sie kann
ein Ziel **nicht** auf eine fremde Herkunft umlenken. Damit ist der
Mixed-Content-Fall clientseitig entschärft, ohne
`includes/class-cbd-pdf-generator.php` anzufassen.

### Die Overlay-Regel, die niemand umdrehen darf

**Im Erfolgsfall bleibt das Overlay stehen und trägt die Schaltfläche; in
JEDEM Fehlerfall wird es entfernt.** Ein stehen gebliebenes Overlay
blockierte im App-Fenster die gesamte Anwendung. Die Regel gilt an zehn
Stellen: beide `else`-Zweige der Erfolgs-Handler, der `error`-Handler des
admin-ajax-Zweigs (inklusive Timeout), der Diagnose-Abbruch, der `catch` und
der Fall „kein Kasten" in `zeigeDownloadSchaltflaeche()` selbst sowie der
Schliessen-Knopf. Der REST-`error`-Zweig entfernt bewusst nichts — er reicht
das Overlay an den admin-ajax-Rückfall weiter, der es vollständig
weiterbehandelt.

**Seit AP-2.fix1 gilt die Regel auch für Ausnahmen:** Beide Erfolgszweige
prüfen `response &&` (der admin-ajax-Zweig zusätzlich `response.data`), und
der automatische Versuch liegt in `try/catch`. Vorher hätte eine Ausnahme in
`downloadPDF()` — oder schon der Zugriff auf `.success` bei einer leeren
Antwort — am Overlay vorbeilaufen können.

**Kein Zeitschloss.** Das Overlay geht nur auf Klick weg; ein automatisches
Schließen träfe genau den langsamen Fall, für den die Anzeige gebaut ist.

### Nebenbei behobener Bestandsfehler: Kontrast im Overlay

Die Überschrift „PDF wird erstellt" in `createProgressOverlay()` erbte die
Textfarbe der **Seite**, während der Kasten `colorBackground` aus der
Momentaufnahme beim Laden trägt. Wer die Seite hell lädt und dann auf dunkel
umschaltet, sah **helle Schrift auf weißer Fläche** — über den gesamten
Export hinweg. Beide Überschriften setzen `color` jetzt explizit aus
derselben Momentaufnahme (`colorTextPrimary`). Gemessen nachher:
`rgb(51,51,51)` auf `rgb(255,255,255)`.

### Bekannte, bewusst nicht behobene Einschränkungen

1. **Der Nachweis im echten App-Fenster fehlt.** Das Browserfenster der
   Entwicklungsumgebung lässt sich nicht als App installieren
   (`display-mode: standalone` immer `false`), ein Android-Gerät stand nicht
   zur Verfügung. Die Kette „Aktivierung abgelaufen → Chrome behandelt den
   Download als automatisch → der Hinweis erscheint in der Adressleiste →
   die gibt es im App-Fenster nicht" ist in ihren **ersten beiden Gliedern
   gemessen** und in den beiden letzten plausibel, aber **nicht belegt**. Die
   Prüfung ist mit einer Klickliste an den Betreiber übergeben
   (`PLAN-PDF-Formelfarbe-und-App-Download.md`, AP-2.3).
2. **`gleicheSchemaAn()` wirkt symmetrisch.** Auf einer `http`-Seite mit
   `https`-Uploadadresse (gleicher Host) stuft sie **herab** statt herauf.
   Der Fall setzt eine in sich widersprüchliche Installation voraus; eine
   Einbahnregel wäre schwerer zu lesen als der Gewinn.
3. **Auf iOS verhält sich die neue Schaltfläche anders als der automatische
   Weg.** `downloadPDF()` setzt für iOS `target = '_blank'`, der neue `<a>`
   nicht. Auf iOS-Safari ignoriert der Browser `download`; ein Tipp
   navigiert das Fenster dann auf die PDF-Datei. iOS ist Nicht-Ziel dieses
   Vorhabens, der `isIOS`-Zweig selbst blieb unverändert.
4. **Prozessbefund:** Der Kontrastfehler oben wurde behoben, obwohl er
   außerhalb des Arbeitspaket-Scopes lag. Er war offen deklariert, nicht
   stillschweigend mitgenommen — die Regel „außerhalb des Scopes notieren,
   nicht umsetzen" gilt trotzdem.
5. **Drei Akzeptanzkriterien von AP-2.1 sind umgebungsbedingt unbelegt**
   (Messwerte für Standalone und normalen Tab nebeneinander, ein Blick in
   `chrome://downloads`, ein ausdrücklicher Android-Vermerk). Das AP ist
   trotzdem auf ☑ gebucht, weil seine Aussage — K1 als Ursache, K2/K3/K4
   ausgeschlossen — vollständig gemessen ist; AP-2.3 wurde für dieselbe
   Umgebungsgrenze konsequent auf ✗ gesetzt.

## PDF-Export: Der Bruchstrich und der Bibliothekstausch (`PLAN-PDF-Formelfarbe-und-App-Download.md`, Phase 3, 2026-09-06)

Vierter und vorerst letzter Nachtrag zum Formelweg, nach N2 (Formeln fehlten
ganz), N4 (abgeschnitten, falsche Farbe) und Phase 1 (blass). Der Betreiber
meldete beim Live-Test: **Der Bruchstrich läuft durch den Zähler**, und
Icon und Titel stehen im PDF untereinander statt nebeneinander.

### Icon und Titel: mPDF kennt kein Flexbox (AP-3.2, `b27ebe0`)

`cbd-frontend-clean.css:1324` gestaltet die Kopfzeile mit
`display: flex; justify-content: center`. **mPDF beherrscht kein Flexbox**
und fällt auf Blocklayout zurück — das `<h3>` erzwingt dann einen Umbruch
nach dem Icon.

**Der Fund unterwegs, der die Erwartung widerlegte:** `text-align: center`
an `.cbd-block-header` machte den Kopf zwar mittig, das Icon blieb aber in
einer eigenen Zeile. **mPDF setzt `display: inline` an einem `<h3>` nicht
um.** Erst die neue private Methode `kopfzeile_fuer_mpdf($html)` — Schritt 7
der Block-Aufbereitung in `class-cbd-pdf-generator.php`, nach
`embed_remote_images()` — stellt den Titel auf `<span>` um und löst es.

**Nur im PDF-Weg.** Das gerenderte Frontend-HTML bleibt unangetastet; dort
ist das `<h3>` semantisch richtig (Gliederung der Seite). Im PDF gibt es
keine Gliederung, die es tragen müsste, und `.cbd-block-title` regelt
Schriftgröße, Fettung und Farbe unverändert weiter. Die Umstellung hängt in
`prepare_structured_block()` und damit **nur** am mPDF-Weg — der
TCPDF-Rückfall geht über `prepare_html_for_pdf()` und bleibt unberührt.

**Der Abstand sitzt am Bild, nicht am `<span>`:** mPDF setzt `margin` an
einem inline gerenderten `<span>` nicht um (am PDF gemessen: Icon und Titel
klebten aneinander). Der Abstand liegt deshalb am `<img>`
(`margin-right: 7px`) bzw. bei den Symbolschriften per `padding-right`.

**Die Klasse wird mit `(?=[\s"])` abgeschlossen, nicht mit `\b`** (seit
AP-3.fix1): Ein Bindestrich ist kein Wortzeichen, `\b` hätte auch
`cbd-block-title-wrapper` getroffen und dessen `<h3>` still umgeschrieben.
Heute existiert keine solche Klasse — die Verschärfung ist Vorsorge.
Geprüft an nachgebautem Markup, 10 Fälle.

**Bekannte Einschränkung:** Die Icon-Größe im PDF ist mit 24 px fest gesetzt
und folgt **nicht** dem Frontend-Regler `--cbd-icon-scale` (Abschnitt
„Icon-Größen"). Das ist bewusst so — mPDF kennt keine CSS-Variablen —, aber
wer den Regler stark verstellt, bekommt im PDF eine andere Proportion als
auf dem Bildschirm.

### Der Bruchstrich: die Ursache lag in html2canvas selbst (AP-3.3, `39e45b1`)

**Der entscheidende Messwert zuerst:** Der Strich saß **richtig**. Die
Glyphen wurden **15 CSS-px zu tief** gemalt. Genau daraus entstand die
Durchstreichung.

| Größe | DOM (Soll) | Leinwand (Ist, 1.4.1) |
|---|---|---|
| Bruchstrich | Zeile 77 | Zeile 76…78 ✓ |
| oberste Glyphe (Zähler) | Zeile 30 | Zeile 60 ✗ |

**Warum das passiert.** `html2canvas` bildet die Malstufe des Browsers in
JavaScript nach. Es liest die Kastengeometrie aus dem DOM (Rahmen, Boxen —
korrekt) und malt den **Text selbst** mit `ctx.fillText()`, wozu es die
Grundlinie **erneut schätzen** muss: `FontMetrics.parseMetrics()` rechnet
`img.offsetTop - span.offsetTop + 2` in einem Hilfs-`<div>`, das es an
**das Originaldokument** hängt. **Damit gibt es zwei Wahrheitsquellen**, und
genau dort driften Strich und Glyphen auseinander.

**Deshalb kennen LaTeX-Editoren dieses Problem nicht:** Ein TeX-Setzer — und
ebenso MathJax mit SVG-Ausgabe — **setzt** die Formel; Glyphenpositionen und
Bruchstrich entstehen in **einem** Layoutdurchgang und **einem**
Koordinatensystem. Es gibt keine zweite Instanz, die sie nachträglich noch
einmal deutet.

**Alle drei naheliegenden Auswege sind gemessen und tragen nicht:**

| Weg | Ergebnis |
|---|---|
| `foreignObjectRendering` | **0 bemalte Pixel**, auch isoliert an einer einzelnen Formel |
| Zeilenhöhe im Klon ändern | **wirkungslos** — html2canvas misst im **Original**dokument, nicht im Klon |
| Zeilenhöhe an der laufenden Seite | verschiebt 60 → 46 (Soll 30) — halber Weg, und nur über einen Umbruch der **ganzen** Seite |

**Ein Update gab es nicht: 1.4.1 ist die letzte Fassung des Originals**
(`npm view html2canvas versions` endet dort). Die Empfehlung „neuere Fassung
einspielen" war falsch; es gibt nur den Fork.

**Die Lösung: `html2canvas-pro` 2.4.1** (MIT, wie das Original), lokal in
`assets/lib/` — Projektregel, keine CDN. Er ersetzt die DOM-Messung durch
Canvas-`TextMetrics` und enthält **kein `offsetTop`** mehr.

**Am erzeugten PDF gemessen** — gleiche Seite, gleiche Formeln, gleiche
Leinwandmaße:

| | vorher (1.4.1) | nachher (pro 2.4.1) |
|---|---|---|
| Strichbilder mit durchgestrichenem Zähler | **13 von 13** | **0 von 13** |
| Bänder in den Strichspalten | `59..89` · `118..148` — Zählerband **läuft über** Zeile 76 | `29..59` │ `76..78` │ `88..126` — getrennt |
| Strichzeile | 77 / 84 | **unverändert** 77 / 84 |

Die unveränderte Strichzeile ist der Beleg, dass sich die **Glyphen** bewegt
haben, nicht der Strich.

**Das Skript-Handle bleibt `'html2canvas'`.** Zwei Abhängigkeitslisten
hängen daran (`class-cbd-block-registration.php`, `class-cbd-classroom.php`);
ein Umbenennen hätte sie stillschweigend zerrissen. Der Fork setzt am
Dateiende ebenfalls `window.html2canvas`, und alle benutzten Optionen
existieren unverändert — `onclone` mit **derselben Signatur**
`(documentClone, referenceElement)`. Daran hängen der Phase-1-Fix
(fadeIn-Blende) und die Darkmode-Neutralisierung aus N2; beide tragen über
den Tausch hinweg (im Härtefall `visibilityState: hidden` gemessen: maxAlpha
255).

### Sieben Aufrufstellen, nicht zwei — und was das bedeutet

**In der ersten Fassung dieser Abnahme stand „genau zwei Aufrufstellen".
Das war falsch**, entstanden aus einer Suche in nur einer Datei. Das
unabhängige Review hat es widerlegt:

| Fundstelle | Was dort gerastert wird |
|---|---|
| `pdf-server-side.js:878` | Formeln |
| `pdf-server-side.js:1630` | Bildschirmfotos interaktiver Elemente |
| `interactivity-store.js:456` | **Screenshot-Knopf** — ganze Container mit Fließtext |
| `interactivity-store.js:674` | clientseitiger jsPDF-Rückfall |
| `interactivity-fallback.js:478` | jQuery-Zwilling des Screenshot-Knopfs |
| `html2pdf-loader.js:461` | älterer PDF-Weg |
| `class-cbd-block-registration.php:778` | Inline-Skript; übergibt `logging: true` — im Fork schaltet das zusätzlich die Leistungsmessung ein |

Die drei Screenshot-Wege rastern ganze Container mit **Fließtext**, also
genau das, was der Tausch verändert. **Nachgeholt und angesehen:** Ein
Container mit 896 Zeichen, gerastert mit den Optionen des Screenshot-Wegs —
Schrift, Aufzählung, Fettauszeichnung und eingebettete SVG-Grafik sitzen
korrekt. Am aussagekräftigsten sind die **Glossar-Unterstreichungen**: Sie
sind CSS-gezeichnete Linien, die Glyphen malt die Bibliothek — dasselbe
Gespann wie Bruchstrich und Zähler. Sie sitzen sauber unter der Schrift.

**Tafelbilder und lokale Notizen laufen nie durch die Bibliothek.**
`applyServerDrawings()` und `injectDrawingsFromStorage()` schreiben sie als
`<img src="data:image/png;base64,…">` ins Klon-HTML; sie gehen unverändert
an mPDF. Der Tausch kann sie strukturell nicht berühren.

### Bekannte Einschränkungen des Tauschs — beide betreffen Apple-Geräte

Das sind die wichtigsten Punkte dieses Abschnitts, weil sie ausgerechnet die
Gruppe treffen, die `istAppleGeraet()` **bewusst auf genau diesen Weg
umleitet** (Abschnitt „Screenshot auf Apple-Geräten").

**1. Der Tausch hebt die Browser-Untergrenze an.** Gezählt im ausgelieferten
Bündel: 63× `??`, 24× `?.`, 531× Pfeilfunktionen, 19× `class`, 47× `await`.
In der alten Datei: **jeweils 0** — sie war reines ES5. **Unterhalb
Chrome 80 / Firefox 74 / Safari 13.1 scheitert schon das Parsen der Datei.**
Dann ist `html2canvas` undefiniert, alle Wächter im Plugin greifen, und es
gibt **weder Formelbilder noch Screenshots**. Die Formel bleibt als lesbarer
Ersatztext stehen, der Screenshot-Knopf versteckt sich. Offene Frage an den
Betrieb: **Gibt es in den iPad-Klassen Geräte unterhalb iPadOS 13.4?**

**2. Die Grundlinie entsteht browserabhängig — und auf Safari vor 17.4 ist
der Bruchstrich WIEDER falsch.** Der Fork nimmt
`fontBoundingBoxAscent ?? actualBoundingBoxAscent ?? fontSize`
(`dist/lib/render/canvas/font-utils.js`, Probetext `'Mg'`). **Stufe 1 kennt
Safari erst ab 17.4**; darunter gilt Stufe 2 — die Glyphen-, nicht die
Schriftkastenoberkante.

**Das ist gemessen, nicht erschlossen.** Stufe 2 lässt sich erzwingen, indem
man `CanvasRenderingContext2D.prototype.measureText` so umhüllt, dass
`fontBoundingBoxAscent` als `undefined` zurückkommt. Erst der Unterschied der
beiden Metriken:

| Schrift | fontBox | glyphBox | Differenz |
|---|---|---|---|
| `21,6px KaTeX_Main` | 20 | 15 | **5 px** |
| `25px KaTeX_Main` | 23 | 17 | **6 px** |
| `21,6px KaTeX_Size1` | 19 | 15 | 4 px |
| `21,6px KaTeX_Math` | 15 | 15 | 0 px |

**37 von 40 geprüften Schrift-/Größen-Kombinationen weichen ab**, um 1 bis
6 px. Eine kleinere Grundlinie malt Glyphen **höher** — und höher heißt beim
Bruch: **der Nenner wandert in den Strich**.

Dieselbe Formel (`\frac{K_L}{[\text{Cl}^-]}`), einmal normal, einmal mit
erzwungener Stufe 2, Bänder in den Strichspalten:

| | Bänder | Urteil |
|---|---|---|
| normal | `29..66` │ **`77..78`** │ `89..132` | Zähler, Strich, Nenner getrennt |
| Stufe 2 | `29..66` │ **`77..122`** | **Strich und Nenner verschmolzen**, Band 46 px |

**Angesehen, nicht nur gemessen:** Im Bild sitzt der Bruchstrich direkt auf
den Klammern von `[Cl⁻]`; der Abstand darunter ist weg. Es ist keine
Durchstreichung wie beim alten Fehler (dort lief der Strich mitten durch den
Zähler), aber es ist derselbe Defekt in der anderen Richtung und deutlich
sichtbar.

**Ein Review hatte diese Richtung als „gutartig" eingeschätzt, und ich
hätte das übernommen. Die Messung widerlegt es.** Auf Geräten mit
iPadOS 14–17.3 — laut Betreiber im Einsatz — sind PDF-Formelbilder, die
**auf diesen Geräten erzeugt werden**, davon betroffen. **Nicht betroffen
sind PDFs, die auf einem Desktop-Browser erzeugt wurden**, auch wenn sie
danach auf dem iPad gelesen werden — der Fehler entsteht beim Erzeugen, nicht
beim Anzeigen.

Die N4a-Polsterung bleibt als Sicherheitsmarge stehen und fängt den Fall bei
**Inline**-Formeln ab (der Tintenzuschnitt schneidet auf den bemalten Bereich
zu); bei **abgesetzten** Formeln mit Bruch hilft sie nicht, weil dort Strich
und Nenner zueinander verschoben sind, nicht der Ausschnitt.

**Der saubere Ausweg ist nicht ein weiterer Ausgleich, sondern das Ende des
Rasterns** — siehe `PLAN-Formeln-als-Vektor-im-PDF.md`. Ein gesetztes SVG hat
keine zweite Grundlinienquelle, auf keinem Browser.

**Entscheidung des Betreibers (2026-09-06): hinnehmen, den Umbau abwarten.**
Ein Ausgleich in der heutigen Rasterkette wäre genau die Art Schriftmessung,
die in diesem Projekt schon zweimal danebenlag — und mit dem Umbau wieder
hinfällig. **Bis dahin gilt als Betriebshinweis: PDFs mit Bruchformeln
möglichst am Desktop erzeugen**, nicht auf einem iPad unter iPadOS 17.4.

**3. `foreignObjectRendering` liefert auch im Fork eine leere Leinwand**
(gemessen: 0 bemalte Pixel gegen 4045 beim Standard-Painter, drei
Wiederholungen). Es gab also **keinen stillen Rendererwechsel** — gemessen
wurde derselbe Weg, der produktiv läuft. Der N2-Befund samt Rückfall
(`canvasIstBemalt()`, `foRenderingLiefertLeerbild`) gilt unverändert weiter,
und der aussichtslose Erstversuch wird weiterhin einmal je Seitenaufruf
bezahlt.

**4. Keine Dauer-Gegenüberstellung.** Ein Lauf mit derselben Auswahl auf dem
alten Stand existiert nicht. Die Leinwandmaße sind vorher wie nachher
identisch, die Arbeit je Formel also vergleichbar — ein gemessener Vergleich
ist das aber nicht.

**5. `modern-screenshot.min.js` liegt weiterhin in `assets/lib/` und wird
nirgends eingebunden** — 28 802 Byte toter Ballast, schon vor diesem
Vorhaben. Nicht entfernt, weil es außerhalb des AP-Zuschnitts lag.

### Die Lehre, die über diesen Fall hinausgeht

**Eine reine Zahlenmessung an Formelbildern genügt nicht.** Der
Bruchstrich-Fehler hat drei Vorhaben überlebt, obwohl an jedem PDF gemessen
wurde — gezählt wurden Deckkraft, Farbe und Tintenlage, nie die **Beziehung**
zwischen Strich und Glyphen. Und das Messskript, das ihn schließlich fand,
hatte selbst zwei Fehler, die erst beim **Ansehen** der Bilder auffielen:
eine Längenschwelle `max(20, w//6)`, die bei 2040 px breiten Bildern 340 px
verlangte und damit jeden echten Bruchstrich übersprang (reale Striche sind
88–148 px lang), und keine Untergrenze gegen Serifen — vier Einzelglyphen
(`E`, `L`, `R`, `Ω`) wurden als „durchgestrichen" gemeldet, weil ihre
Fußserife wie ein Strich aussah.

**Wer künftig am Formelweg misst: mindestens ein Formelbild extrahieren und
ansehen.** Zahlen allein haben hier dreimal getrügt.

### Die naheliegende Frage: warum nicht gleich MathJax?

Weil der Rasterweg der eigentliche Konstruktionsfehler ist — aber sein Ersatz
ein eigenes Vorhaben ist. Vorarbeit und Plan stehen in
`PLAN-Formeln-als-Vektor-im-PDF.md`; die Machbarkeit ist an mPDF 8.2.7
bereits gemessen (SVG wird **vektoriell** gezeichnet, `<path>`, `<use>`,
`<rect>`), ebenso zwei **stille** Fallen: `fill="currentColor"` — MathJax'
Vorgabe — erzeugt in mPDF den Operator `n` statt `f` und malt **gar
nichts**, und `ex`-Maße versteht mPDF nicht (eine Formel füllte drei Viertel
einer A4-Seite). Bis dahin gilt der hier beschriebene Rasterweg.

## PDF-Export: Formeln als Vektor statt als Bild (`PLAN-Formeln-als-Vektor-im-PDF.md`, Phase 1, 2026-09-06)

**Der Ansatzpunkt:** Seit v3.1.58 wird jede Formel im Browser mit
`html2canvas` zu einem PNG gerastert. Aus dieser **einen** Entscheidung
stammt **jeder** Formelfehler der letzten vier Vorhaben — fehlende Formeln
(N2), abgeschnittene Inline-Formeln (N4a), geplättete Blockfarben (N4b),
blasse Formeln (Phase 1 des Vorgängerplans), durchgestrichene Brüche
(AP-3.1/3.3). Alle sind behoben, aber die Ursache blieb: **Ein Bild der
Bildschirmdarstellung ist etwas anderes als eine gesetzte Formel.**

Phase 1 ist der **Machbarkeitsnachweis**, kein Produktivumbau. Der
Rasterweg läuft unverändert weiter; der neue Weg hängt hinter dem Schalter
`window.cbdFormelVektorProbe` und ist ohne ihn nicht erreichbar.

### Was gemessen ist

| | Vektorweg | Rasterweg |
|---|---|---|
| Rasterbilder im PDF | **0** | eines je Formel |
| Zeichenobjekte | 162 | 9 |
| **PDF-Textebene** | **identisch mit dem Rasterlauf** | |
| Dauer je Formel | **10 ms** | **1009 ms** |

Der Faktor rund **100** je Formel stammt aus einer unabhängigen Messung im
Review, nicht aus der Selbstauskunft.

### Der Weg

`data-latex` (steht seit je an jeder Formel) → MathJax `tex2svg()` → drei
Umformungen → Nutzlastfeld `svg` → `CBD_SVG_Sanitizer` → inline ins
PDF-HTML → mPDF zeichnet vektoriell.

**mPDF kann SVG** — am eigenen Aufbau geprüft, nicht recherchiert: `<path>`,
`<use>`+`<defs>`, `<rect>`, verschachtelte `<g transform>` alle vektoriell,
über sieben Formelarten (Bruch, Wurzel, Summe mit Grenzen, große Klammern,
Text mit Hoch-/Tiefstellung, Doppelbruch, beschrifteter Pfeil).

### FÜNF Pflichteinstellungen — vier davon erst beim Bauen gefunden

Alle fünf scheitern **still**: kein Fehler, kein Log, kein Platzhalter.

1. **`startup.typeset: false` + leere Delimiter.** Sonst durchsucht MathJax
   beim Laden das ganze Dokument und fasst die von KaTeX bereits
   gerenderten Formeln der **laufenden Seite** an.

2. **`loader.paths.fonts` lokal.** MathJax 4 hat die Schriften aus dem
   Hauptbündel ausgelagert und lädt fehlende Zeichen zur Laufzeit nach —
   **Voreinstellung `https://cdn.jsdelivr.net/npm/@mathjax`**. Ausgelöst
   wird das von `ö`, `ü`, `Ö`; ein „Lösung" in einer Formel hätte also
   stillschweigend einen Drittanbieter kontaktiert. **DSGVO-relevant und im
   Betrieb unsichtbar.** Mit lokalem Pfad ist der Weg **fail-closed**:
   Fehlt eine Datei, fällt die eine Formel auf den Rasterweg zurück.
   **Im Review angegriffen:** zwölf Proben aus sechs Schriftsystemen lösten
   acht Nachladeversuche aus — **alle lokal 404, null Anfragen nach außen**,
   auch über den Sprachausgabe-Worker und die mhchem-Autoload-Kette.

3. **`svg.fontCache: 'none'`.** Jeder Glyph wird ein eigenes `<path>` statt
   einer `<use>`-Referenz. **Zwingend**, denn `CBD_SVG_Sanitizer` lässt
   `<use>` und `xlink:href` bewusst **nicht** durch (sie können auf fremde
   Dokumente zeigen). Mit `'local'` kämen die Formeln **leer** im PDF an.

4. **`svg.linebreaks: { inline: false }` — der folgenreichste.**
   MathJax 4 bricht Inline-Mathematik standardmäßig um und liefert dann
   **mehrere `<svg>`-Wurzeln** statt einer. Wer die erste nimmt, verliert
   den Rest. Gemessen an `\text{Ag}^+ + e^- \rightleftharpoons \text{Ag}`:
   `display: true` → 1 Wurzel, 9 Pfade; `display: false` → **3 Wurzeln,
   davon 3 Pfade in der ersten**. Auf der Prüfseite waren **10 von 22**
   Inline-Formeln betroffen — der Export meldete Erfolg und lieferte
   `Ag⁺` statt `Ag⁺ + e⁻ ⇌ Ag`.
   **Für einen Chemielehrer ist das schlimmer als eine Lücke.**

5. **Schrifterweiterungen selbst einreihen.** MathJax' eigener Nachlader
   scheitert an diesen Dateien, obwohl sie korrekt ausgeliefert werden
   (HTTP 200, volle Größe) und von Hand ausgeführt ihre Glyphen
   registrieren. Er meldet „dynamic file failed to load", und
   `tex2svgPromise()` wird dann **nie erfüllt** — ein Aufruf blieb über
   45 s unerledigt. Deshalb gilt auch: **`tex2svg()` benutzen, nicht
   `tex2svgPromise()`.**

### Drei Umformungen am SVG — alle drei Pflicht

| # | Was | Warum |
|---|---|---|
| 1 | `currentColor` → aufgelöste Blockfarbe | mPDF kennt das Schlüsselwort nicht und malt den Pfad **gar nicht** (PDF-Operator `n` statt `f`) — die Formel ist unsichtbar |
| 2 | `ex` → `px` | mPDF versteht die Einheit nicht; **eine** Formel füllte im Versuch drei Viertel einer A4-Seite |
| 3 | verschachtelte `<svg>` auflösen | MathJax streckt `\xrightarrow` u.ä. mit einem inneren `<svg>` samt `viewBox`; mPDF kann das nicht — vom Pfeil blieb ein Strichlein |

**Die Farbe wird JE FORMEL aus dem DOM gelesen**
(`getComputedStyle(el).color`), nie fest eingetragen. Das ist die N4b-Regel
in ihrer neuen Form — eine pauschale Farbe war in diesem Projekt schon
zweimal ein Fehler.

**Umformung 3 betrifft realen Inhalt:** `\xrightarrow` kommt im Bestand
**89-mal** vor.

### Der Wächter — wichtiger als jede einzelne Einstellung

`setzeFormelAlsSvg()` verlangt **genau eine `<svg>`-Wurzel und mindestens
ein Zeichenobjekt**, sonst Rückfall auf den Rasterweg. Er fängt zweierlei:
den Zeilenumbruch aus Punkt 4 (falls die Einstellung je verloren geht) und
Zeichen, die MathJax gar nicht kennt — CJK liefert ein SVG mit korrekter
Breite und **null** Pfaden.

**Der Durchstich hatte sich darauf verlassen, dass eine Wurzel herauskommt.
Genau daran ist er gescheitert.** Der Wächter macht die Annahme prüfbar
statt sie zu glauben.

### Serverseitig

- **`formel_svg_pruefen()`** ist die Notbremse: lehnt SVG mit
  `currentColor` oder `ex`-Maßen ab. Findet sich **kein** Rasterbild in der
  Nutzlast, bleibt der lesbare Fallbacktext stehen — früher gab es dort
  einen ungeprüften Zugriff, der den **ganzen** Export mit HTTP 500
  abbrach.
- **Der Schutzmarker wird SERVERSEITIG vergeben und ist je Anfrage
  zufällig.** `clean_block_html()`
  entfernt **jedes** `<svg>` (Bediensymbole gehören nicht ins PDF) und
  läuft **nach** dem Einsetzen der Formeln. Die Ausnahme dafür darf nicht
  an einem erratbaren Namen hängen: Ein `<svg>` mit diesem Namen im
  **Blockinhalt** ginge sonst ungereinigt an mPDF — der Sanitizer sieht nur
  das Nutzlastfeld. Angriffsprobe: eingeschmuggeltes SVG ergibt exakt das
  Kontrollbild, wird also abgewehrt.
- **Warum die Formeln nicht einfach nach der Reinigung eingesetzt werden:**
  Ihr Platzhalter trägt `data-cbd-formula-id`, und dieselbe Reinigung
  streicht alle `data-*`-Attribute.

### Schriftdateien — gemessen, nicht geraten

Über den **gesamten** Bestand (5655 Formelvorkommen, 3096 eindeutige
Formeln, 234 Seiten, 16 Sonderzeichen) hat MathJax **genau drei** Dateien
angefordert: `latin` (aufrecht), `latin-b` (fett), `latin-i` (kursiv).
Ausgelöst ausschließlich von deutschen Umlauten und `ß` — `°`, `→`, `⇌`,
`≡`, `‡`, `µ`, `α`, `β`, Tiefstellungen und **sämtliche** geprüften
Makros stecken im Grundbestand (85 von 100 Prüfungen ohne Nachladung).

**Erstkontakt-Effekt:** Beim ersten Zeichen aus einer nachgeladenen Datei
wirft MathJax einmalig `retry`, obwohl die Daten da sind. Ein zweiter
Aufruf gelingt — `setzeFormelAlsSvg()` wiederholt deshalb genau einmal.

Vollständiger Bericht samt Verfahren für künftige Zeichen:
**`docs/inventar-formeln.md`**. Herkunft und Umfang der Dateien:
**`assets/vendor/mathjax/HERKUNFT.md`**.

### Die Prüfregel, die aus Phase 1 folgt

Bisher galt (nach dem Bruchstrich-Fall): **nicht nur zählen, ansehen.**
Das reicht nicht. Eine verstümmelte Formel **sieht aus wie eine Formel** —
`Ag⁺` ist ein plausibles Bild, nur eben nicht die richtige Formel.

> **Neue Regel: Vektor- und Rasterlauf desselben Containers nebeneinander
> legen und die PDF-Textebenen vergleichen.** Der Fehler, der zwei
> Arbeitspakete überlebt hat, wäre so in einer Minute aufgefallen.

### Bekannte Einschränkungen (Stand Phase 1)

> **Punkt 1 und Punkt 6 sind mit Phase 2 überholt** — siehe den Abschnitt
> „Der Vektorweg ist der Regelweg" weiter unten. Die senkrechte Ausrichtung
> ist gelöst (aber anders als hier vermutet: mPDF wertet `vertical-align` an
> einem inline `<svg>` gar nicht aus, und es **beschneidet** an der
> viewBox), und der Vektorweg ist seither der Regelweg.

1. **Die senkrechte Ausrichtung sitzt noch nicht.** Die Umformung `ex →
   px` findet auch für `vertical-align` statt, aber mPDF setzt sie
   offenbar nicht um — die Formeln schweben sichtbar über der Zeile. Erst
   zu messen, ob mPDF `vertical-align` in px an einem inline `<svg>`
   überhaupt auswertet; sonst bleibt `vertical-align: middle` plus
   Höhenausgleich. **Abnahmekriterium von AP-2.1.**
2. **Zwei Formeln auf Seite 872 sind inhaltlich fehlerhaft** —
   `\Delta G^0'` ist zweimal hochgestellt. MathJax **und** KaTeX lehnen das
   ab; sie sind **heute schon** am Bildschirm kaputt. Als `\Delta G^{0'}`
   geschrieben funktionieren beide.
3. **Drei Formeln benutzen `\ce{…}` (mhchem)**, das KaTeX hier nicht
   geladen hat — ebenfalls heute schon kaputt. Im Vektorweg fallen sie
   sauber auf den Rasterweg zurück.
4. **`enableSpeech`/`enableEnrichment` wirken nicht** — jedes SVG trägt die
   vollen `data-semantic-*`-Attribute, rund zwei Drittel des Markups. Kein
   Datenschutzrisiko (0 CDN-Anfragen), aber unnötige Nutzlast.
5. **`preserveAspectRatio` wird beim Auflösen verschachtelter `<svg>` nicht
   gelesen.** Heute folgenlos (über elf Konstrukte gemessen: immer
   `sx = sy = 1`), aber ungeprüft.
6. **Der Rasterweg bleibt der Regelweg.** Ohne den Schalter verhält sich
   der Export unverändert.

## PDF-Export: Der Vektorweg ist der Regelweg (`PLAN-Formeln-als-Vektor-im-PDF.md`, Phase 2, 2026-09-06/07)

Phase 1 (Abschnitt darüber) hat die Machbarkeit belegt, hinter einem
Schalter. **Phase 2 macht daraus den Regelweg**: Jede Formel wird beim
Export aus ihrem LaTeX-Quelltext von MathJax **gesetzt** und als SVG
geschickt; der Rasterweg bleibt vollständig erhalten und greift **je
Formel**, wenn der Vektorweg für genau diese nichts liefert.

**Der Einschränkungspunkt 6 der Phase 1 ist damit überholt**, und
Punkt 1 (senkrechte Ausrichtung) ist gelöst — aber anders als dort
vermutet, siehe unten.

### Gemessen am Vollexport der Prüfseite (20 Container, 47 Formeln, 16 Seiten)

| | Vektorweg | Rasterweg |
|---|---|---|
| Formeln gesetzt | **47 / 47** | 47 / 47 |
| Rasterbilder im PDF | **0** | 94 (= 47 × 2 PDF-Objekte: Farbbild + Maske) |
| Zeichenobjekte | 932 | 242 |
| Dateigröße | **255 558 B** | 438 582 B (**42 % kleiner**) |
| Dauer | **43 s** | 94 s |
| Textebene | **wortgleich** | |

Die zwei Bilder im Vektorlauf sind das Bildschirmfoto eines interaktiven
Elements — für Formeln **null**. Der Rasterlauf entstand, indem
`MathJax.tex2svg` nach dem Laden entfernt wurde; damit prüft er zugleich
den Rückfall je Formel.

### Der Weg ins PDF: `<img>` mit `data:`-URI, nicht inline `<svg>`

**Das ist die zentrale Festlegung der Phase, und sie beruht auf drei
Messungen an mPDF — zwei davon haben frühere Annahmen widerlegt.**

| Frage an mPDF | Antwort |
|---|---|
| Wertet es `vertical-align` an einem **inline `<svg>`** aus? | **Nein** — weder px noch ex, `middle`, `baseline` oder Prozent. Alle sechs Varianten setzen die **Unterkante** auf die Textgrundlinie. `margin-bottom` ebenso wenig |
| Beschneidet es an der `viewBox`? | **Ja.** Die Gegenmessung aus AP-2.1 („beschneidet nicht") zählte Zeichenobjekte im PDF-Inhaltsstrom — **die stehen auch dann darin, wenn sie beschnitten sind** |
| Wertet es `vertical-align` an einem **`<img>`** aus? | **Ja, aber nur die Schlüsselwörter.** Ein Längenwert wirkt wie `bottom`: Der Versatz hängt allein an der Zeilenhöhe (7,21 / 5,01 / 2,81 / 0,61 pt bei `line-height` 1,4 / 1,8 / 2,2 / 2,6) und ist vom Wert **völlig unabhängig**. `middle` wirkt konstant (+5,55 pt) |

Daraus folgt der ausgelieferte Stand:

```php
// insert_formula_image(), SVG-Zweig
$quelle = 'data:image/svg+xml;base64,' . base64_encode($svg);
$masse  = $this->formel_svg_masse($svg);      // 'width:93.4px; height:17.2px; '
// inline:
'<img src="' . $quelle . '" style="' . $masse . 'vertical-align:middle;" />'
// abgesetzt: dasselbe in einem zentrierten <div>, mit max-width:100%
```

**Ein `<img>` mit SVG-Inhalt bleibt in mPDF vektoriell** — im Versuch
0 Rasterbilder, 62 Zeichenobjekte.

**Die Maßangabe ist Pflicht, nicht Kosmetik.** Ohne sie liest mPDF die Maße
aus dem SVG und rechnet sie **anders** um als ein CSS-`width` am `<img>`:
Am selben Maßstab gemessen war dieselbe Inline-Formel **49,89 pt statt
70,50 pt** — rund ein Viertel zu klein, im Fließtext sichtbar, während
abgesetzte Formeln richtig blieben. Im selben Dokument standen damit zwei
Schriftgrößen. Gefunden hat das erst das unabhängige Review (AP-2.rev,
Befund B1), obwohl alle Zahlen der Abnahme stimmten.

> **Ergänzung zur Regel „nicht zählen, ansehen":** Ein Formelbild wird
> **zusammen mit dem umgebenden Text** angesehen, nicht für sich allein.
> Sonst prüft man Bruchstriche und Vollständigkeit und übersieht die Größe.

**Die senkrechte Lage ist damit `middle`, nicht die Formelgrundlinie** —
dieselbe Regel, die der Rasterweg seit je benutzt. Buchstabengenau ginge es
nur mit einer eigenen Schätzung der Textgrundlinie, und **genau diese
Schätzerei schafft dieses Vorhaben ab** (sie ist die Ursache des
Bruchstrich-Falls). Ob die Lage genügt, entscheidet die Abnahme in Phase 3.

**Nebenwirkung, die niemand suchen würde:** Ohne `vertical-align` schreibt
mPDF für jedes Inline-Bild eine PHP-Warnung ins Log (`Undefined array key
… Mpdf.php:6935`, fehlender `lineBox`-Eintrag) — **114 Stück in einem
Export**. Mit `middle` sind es null.

### Der Schutzmarker aus Phase 1 ist entfallen — und das ist der stärkere Zustand

Weil im Block-HTML **gar kein `<svg>` mehr** steht, darf `clean_block_html()`
wieder **jedes** entfernen. Der je Anfrage gewürfelte Marker samt seiner
Ausnahme ist ersatzlos gestrichen. Der base64-Zeichenvorrat enthält kein
`<`, ein eingebettetes SVG kann von der Regel nicht getroffen werden.
Zusätzlich belegt (AP-2.rev): `wp_kses_post()` entfernt in
`sanitize_pdf_block_html()` ohnehin **jedes** `<svg>` samt Kindern, bevor
`clean_block_html()` überhaupt läuft.

**Wer hier je wieder inline `<svg>` einsetzen will, braucht den Marker
erneut** — die Begründung steht im Kommentar an der Stelle.

### Zwei ausgelieferte Fehler, die einander verdeckt haben

In `class-cbd-pdf-generator.php` standen an zwei Stellen **echte
Backspace-Bytes (0x08)**, wo `\b` gemeint war — hineingeraten durch ein
Patch-Skript, das `"\b"` in **doppelten** Anführungszeichen schrieb. Folgen:

- Die `<svg>`-Reinigung in `clean_block_html()` matchte **nichts**.
- Der Schutzmarker wurde **nie gesetzt**.

Beide Fehler heben einander auf: Hätte nur einer bestanden, wären entweder
alle Formeln verschwunden oder alle Bediensymbole geblieben. So sah alles
richtig aus. Dieselbe Ursache hatte eine Formel in dieser Datei zerstört
(`\f` → Seitenvorschub). Das ganze Plugin ist auf Steuerzeichen durchsucht:
genau diese drei Stellen, alle behoben.

> **Regel daraus:** In Patch-Skripten gehören Suchmuster mit Backslash in
> **einfache** Anführungszeichen. Und wenn eine Ersetzung nicht greift, sieht
> man sich die Bytes an, statt das Muster zu lockern.

### Die Formelfarbe im Dunkelmodus — `sammleFormelfarben()`

Der Vektorweg liest die Farbe je Formel aus dem DOM (N4b-Regel: **nie** fest
eintragen). Steht die Seite auf dunkel, ist das `rgb(232,232,232)` — im PDF
fast weiße Glyphen auf weißem Papier; am PDF nachgezählt **470 von 727
Zeichenobjekten unlesbar**. Der Rasterweg hat das Problem nicht, er malt in
einem Klon, dem `neutralisiereDarkmodeImKlon()` das `data-theme` abnimmt;
einen solchen Klon gibt es hier nicht.

`sammleFormelfarben(containerBlocks)` misst deshalb **einmal zu Beginn des
Exports**, vor jeder Veränderung am DOM: `data-theme` kurz abnehmen, alle
Farben in eine `Map` lesen, Attribut zurücksetzen. Alles in **einem**
synchronen Block — der Browser malt erst dazwischen, es flackert nichts.

**Der naheliegende Ort — je Block mitten im Lauf — funktioniert nicht.**
Gemessen: `data-theme` war nachweislich entfernt (Attribut `null`), und
`getComputedStyle` lieferte trotzdem den Dunkelmodus-Wert, für **30 von 47**
Formeln; auch ein erzwungener Reflow half nicht. Im ruhigen Zustand vor dem
Export stimmt derselbe Ablauf für alle. **Der Aufruf läuft nur bei
eingeschaltetem Vektorweg** — er erzwingt eine Stilneuberechnung, und die
verschob im Vergleichslauf den Zuschnitt genau einer Formel (242×34 statt
2038×128).

### Schriften aufwärmen — `waermeSchriftenAuf()`

MathJax wirft `retry` beim ersten Kontakt mit **jedem Zeichen je
Schriftlage**, nicht je Schriftdatei (das korrigiert die Annahme aus
Phase 1, AP-1.3). Eine echte Formel der Prüfseite führt das scharfe s
aufrecht **und** kursiv zugleich ein, brauchte drei Anläufe und fiel als
einzige auf den Rasterweg zurück; ein `\textbf{}` mit Umlaut kam auch nach
**zwanzig** Anläufen nicht durch, solange die aufrechte Lage kalt war.

Deshalb wird einmal je Seitenaufruf `äöüÄÖÜß` in allen drei Lagen gesetzt
und weggeworfen — **135 ms**, danach gelingt jeder geprüfte Fall im ersten
Anlauf, auch der bis dahin unerreichbare Fettsatz. Die Wiederholung im
Wächter steht auf drei Anläufen, als Netz für Zeichen außerhalb dieser
Liste.

### Warum der Vektorweg in einer Schleife läuft

`captureFormulaImages()` ruft sich für Vektorformeln **nicht** je Formel
über `setTimeout` neu auf. Chrome drosselt Zeitgeber in einem Tab im
Hintergrund bis auf einen Aufruf je **Minute**; neun Formeln eines Blocks
brauchten so über vier Minuten. Der Rasterweg behält sein `setTimeout` — er
ist asynchron und teuer genug.

### Der Abschalter `cbd_formeln_als_vektor`

Die Reißleine, Vorgabe **an**, nach dem Vorbild von
`cbd_klassenpuls_takt = 0`:

| Stelle | Aufgabe |
|---|---|
| `includes/functions.php` | `cbd_formeln_als_vektor()` — die einzige Auslegung |
| `admin/settings.php` | Kontrollkästchen „Formeln im PDF" samt Speichern |
| `includes/class-cbd-block-registration.php` | Wert ans Frontend |
| `includes/class-cbd-classroom.php` | **dasselbe noch einmal** — `cbdPDFData` wird an zwei unabhängigen Stellen lokalisiert |

**Der Wert reist verschachtelt** unter `optionen`:
`wp_localize_script()` gießt nur **skalare Werte der obersten Ebene** in
Zeichenketten, und aus einer `0` würde `"0"` — in JavaScript **wahr**, der
Schalter ließe sich nie ausschalten.

**Die Auswertung ist fail-open:** Nur ein ausdrückliches `false` schaltet ab.
Die Doppelung der Localize-Stellen hat bei `pageId` schon einmal dazu
geführt, dass ein Wert auf gewöhnlichen Seiten fehlte; würde ein fehlender
Wert als „aus" gelten, schaltete ein vergessener Eintrag den **Regelweg**
still ab.

Bei abgeschaltetem Weg wird MathJax **gar nicht erst geladen**, und das
erzeugte PDF ist **byteidentisch** mit einem Export auf dem Stand vor
Phase 2 (nach Neutralisieren von `/CreationDate`, `/ModDate`, `/ID`). Der
Rauschboden ist dabei null: Zwei Läufe desselben Standes sind ebenfalls
byteidentisch.

> Der erste Anlauf war **nicht** byteidentisch — 4115 Byte, ein Formelbild
> anders zugeschnitten. Ursache war `sammleFormelfarben()` (siehe oben).
> Ohne dieses strenge Kriterium wäre die Nebenwirkung unbemerkt geblieben.

### Der Rückfall je Formel — und was ihn auslöst

`setzeFormelAlsSvg()` gibt `null` zurück, und die Formel geht auf den
Rasterweg. Jeder dieser Fälle erzeugt **genau eine** Warnzeile mit dem
Quelltext:

| Auslöser | Beispiel |
|---|---|
| MathJax meldet `merror` | `\frac{1}`, `x^`, `\left( x`, `\begin{matrix} a` |
| MathJax wirft dreimal `retry` | `\ce{H2O}` (mhchem nicht geladen) |
| kein `data-latex` am Element | clientseitig nachgerenderte Formeln |
| mehrere `<svg>`-Wurzeln oder null Zeichenobjekte | der Wächter aus Phase 1 |

**Zwei Fälle, die man erwarten würde und die NICHT greifen:**

- **Ein unbekanntes Makro ist für MathJax 4 kein Fehler.**
  `\dieszgibtsnicht{x}` wird als **Text** gesetzt (17 Pfade, kein `merror`).
  KaTeX zeigt am Bildschirm eine rote Fehlermeldung; im PDF stünde der
  Makroname als Text.
- **CJK ergibt kein SVG ohne Pfade.** `中文漢字` liefert **3** Pfade
  (Ersatzkästchen), `مرحبا` vier; nur ein Emoji liefert wirklich 0. Eine
  CJK-Formel landet also als Kästchenreihe im PDF, ohne Warnung. Für den
  deutschsprachigen Bestand ohne Belang — aber die frühere Begründung im
  Code („z. B. CJK") war falsch.

### Zwei Messbedingungen, die man kennen muss

1. **Die `?ver=`-Cache-Falle** (bekannt seit N2) hat in dieser Phase wieder
   zugeschlagen: Nach dem Ausliefern und einem Neuladen lief weiterhin der
   alte Stand, und ein bereits funktionierender Dunkelmodus-Fix sah aus, als
   griffe er nicht. Wer hier misst, holt die Datei mit `cache: 'no-store'`
   und führt sie aus, bevor er misst. **Der Versions-Bump ist deshalb ein
   Auslieferungsschritt, keine Kosmetik.**
2. **Der Rasterweg ist in einem verborgenen Prüf-Tab unzuverlässig.** Gegen
   Ende dieser Phase lieferte er für rund die Hälfte der Formeln leere
   Leinwände (das aus N2 bekannte Verhalten). Der Vektorweg lief in
   derselben Umgebung 47 von 47 — nebenbei ein Argument für dieses Vorhaben.

### Prüfharnisch

`node tools/test-svg-aufbereitung.js` — **50 Prüfungen**, ohne Browser, mit
echten MathJax-Ausgaben als Eingabe (`tools/fixtures/mathjax/`). Er liest die
**ausgelieferte** Datei und schneidet die geprüften Funktionen daraus heraus.
Per Mutation belegt, dass er anschlägt: feste Farbe **3**, `vertical-align`
stehen lassen **9**, `ex` nicht umrechnen **15** Fehlschläge.

**Eine Falle im Harnisch selbst**, in AP-2.fix1 gefunden: Sein DOM-Ersatz
kannte nur Attribut-Selektoren **mit** Wert; `[style]` fiel still auf den
Tagnamen-Zweig und traf nichts — eine neue Prüfung wäre grün geworden, ohne
zu prüfen. Der Ersatz kann jetzt beide Formen.

### Bekannte, bewusst offene Punkte (Stand Phase 2)

1. **Die senkrechte Lage ist `middle`**, nicht die Formelgrundlinie (siehe
   oben). Entscheidung liegt bei der Abnahme in Phase 3.
2. **`\textbf{}` mit einem Zeichen außerhalb der Aufwärmliste** fällt auf den
   Rasterweg zurück. Verlustfrei, aber der einzige bekannte Fall, in dem
   MathJax' eigener Nachlader gar nicht konvergiert.
3. **Ein unbekanntes Makro und CJK-Zeichen** lösen keinen Rückfall aus (siehe
   oben).
4. Die Punkte 2 bis 5 der Phase-1-Liste gelten unverändert (zwei inhaltlich
   fehlerhafte Formeln auf Seite 872, drei `\ce{}`-Formeln,
   `data-semantic-*`-Ballast — den wirft der Client seit AP-2.1 ab —,
   `preserveAspectRatio` seit AP-2.1 berücksichtigt).
5. ~~**`CBD_VERSION` ist unverändert.** Der Bump steht in `AP-3.doc`.~~
   **Erledigt mit Phase 3:** `CBD_VERSION` = `3.1.123` (`create-plugin-zip.js` erhöht die Version beim Bau selbst — ein zusätzlicher Bump von Hand davor ergibt einen Doppelsprung).

## PDF-Export: Abnahme des Vektorwegs (`PLAN-Formeln-als-Vektor-im-PDF.md`, Phase 3, 2026-09-07)

Phase 1 hat die Machbarkeit belegt, Phase 2 den Vektorweg zum Regelweg
gemacht. **Phase 3 ist die Abnahme über echte Seiten** — und sie hat einen
Fehler gefunden, den die Prüfseite der beiden Vorphasen strukturell nicht
zeigen konnte.

### Der Fund: der Wächter verwarf jede Formel mit gestrecktem Pfeil

`setzeFormelAlsSvg()` verlangt **genau eine `<svg>`-Wurzel** (Phase 1, „Der
Wächter"). Die Zählung lautete:

```js
var wurzeln = knoten.querySelectorAll('svg');   // FALSCH
```

`querySelectorAll('svg')` findet **auch die inneren `<svg>`**, mit denen
MathJax gestreckte Operatoren baut — allen voran `\xrightarrow`. Jede solche
Formel galt damit als „zwei Wurzeln" und fiel auf den Rasterweg zurück.

**Das Bittere daran:** Genau für diese Konstruktion ist in `AP-1.2`
`loeseVerschachtelteSvgAuf()` gebaut worden — der Wächter aus `AP-1.fix1`
hat sie danach unerreichbar gemacht. Zwei Arbeitspakete haben sich
gegenseitig aufgehoben, ohne dass eine Prüfung anschlug.

**Warum es niemandem auffiel:** Die Prüfseite 1676 enthält **keinen
einzigen** solchen Pfeil. Im Bestand kommt `\xrightarrow` dagegen **89-mal**
vor.

Der Fix zählt nur noch Elemente **ohne `<svg>`-Vorfahr**:

```js
var alleSvg = knoten.querySelectorAll('svg');
var wurzeln = [];
for (var w = 0; w < alleSvg.length; w++) {
    var eltern = alleSvg[w].parentElement;
    if (!eltern || !eltern.closest || !eltern.closest('svg')) {
        wurzeln.push(alleSvg[w]);
    }
}
```

Seite 860 vorher **128/130** mit zwei Warnungen, nachher **130/130** ohne.
Im unabhängigen Review am laufenden Browser nachgestellt: Die Seite enthält
genau zwei `\xrightarrow`-Formeln, MathJax erzeugt für jede **2 `<svg>`**,
nach der neuen Regel bleibt **1** — die alte Zählung verwarf exakt diese
beiden.

> **Die Lehre, und sie ist allgemeiner als dieser Fall:** **Eine Abnahme
> braucht Seiten, auf denen die gebauten Sonderfälle wirklich vorkommen.**
> Eine Prüfseite, die alle Vorphasen bestanden hat, ist dafür kein Ersatz —
> sie hat genau die Konstrukte, für die sie ausgesucht wurde.

### Die Messung über fünf echte Seiten

Vollständiger Bericht mit Messbedingungen: **`docs/messung-formeln-vektor.md`**,
Gegenüberstellung als Bild: `docs/bilder/formeln-raster-gegen-vektor.png`.

| | Vektorweg | Rasterweg |
|---|---|---|
| Formeln gesetzt | **432 / 432** | 432 / 432 |
| Rasterbilder **für Formeln** | **0 auf allen fünf Seiten** | eines je Formel (als Farbbild + Maske zwei PDF-Objekte) |
| PDF-Größe | **30–49 % kleiner** | |
| Textebene | **wortgleich** | |
| Dauer | Seite 5824 Median **15,98 s**, Seite 860 **29,7 s** | **24,41 s** bzw. **80,8/91,4 s** |

**R5 und R6 sind damit beantwortet, beide zugunsten des Vektorwegs:** Die
PDFs werden **kleiner**, nicht größer, und die Läufe **kürzer**, nicht
länger. Die in `A2` vorgesehene Reißleine `fontCache: 'local'` war nicht
nötig — sie schiede ohnehin aus, weil `CBD_SVG_Sanitizer` `<use>` nicht
durchlässt.

**Der ungesuchte Gewinn beim Ansehen:** Abgesetzte Formeln waren im
**Rasterweg** deutlich zu klein — im neuen PDF stehen sie im Schriftgrad des
Fließtextes. Das ist der auffälligste sichtbare Unterschied der ganzen
Abnahme, und niemand hat danach gesucht.

**Das ZIP wächst um 0,90 MB** (roh 2,93 MB, im Wesentlichen `tex-svg.js`).
Zum Vergleich: KaTeX belegt 1,5 MB, `assets/lib/` 0,61 MB.

### Was das unabhängige Review zusätzlich belegt hat

`AP-3.rev` wurde mit einer **eigenen Werkzeugkette** durchgeführt (selbst
geschriebener CDP-Treiber, PyMuPDF statt der Vorgängerwerkzeuge). Ergebnis:
**0 kritisch, 0 mittel, 3 gering** (alle Dokumentation). Seite 5824
reproduzierte den Bericht **Zahl für Zahl** — 886 gegen 408 Zeichenobjekte,
74 Bilder, −38,9 % gegen berichtete −39 %, Rasterdauer auf 0,9 % am Median.
Zusätzlich gemessen:

- **Dunkelmodus-Export ist byteidentisch zum Hellmodus bis auf 72 Byte**,
  und die sind ausschließlich `/CreationDate`, `/ModDate` und die daraus
  abgeleitete `/ID`.
- **MathJax wird auf einem normalen Seitenaufruf nicht geladen**
  (`window.MathJax` undefiniert); beim Export kommen genau vier Anfragen
  dazu, **alle lokal**, **null** an ein CDN.
- Nach sieben Exportläufen **keine neue Zeile im PHP-Fehlerprotokoll** — die
  114 mPDF-`lineBox`-Warnungen eines Zwischenstandes sind mit
  `vertical-align:middle` dauerhaft verschwunden.

### Die beiden stillen Fallen — weiterhin die wichtigste Warnung

Sie sind behoben, aber sie kehren zurück, sobald jemand die Aufbereitung
anfasst. **Beide scheitern ohne Fehlermeldung, ohne Log, ohne Platzhalter:**

| Falle | Wirkung, wenn sie zurückkehrt |
|---|---|
| `fill="currentColor"` (MathJax' Vorgabe) | mPDF kennt das Schlüsselwort nicht und erzeugt den PDF-Operator `n` statt `f` — der Pfad wird **beendet, ohne gemalt zu werden**. Die Formel ist **unsichtbar**, das PDF sieht sonst fehlerfrei aus |
| `ex`-Maße | mPDF versteht die Einheit nicht — **eine** Formel füllte im Versuch drei Viertel einer A4-Seite und schob den Folgetext auf die nächste |

Beide Umformungen stehen deshalb in **einer** Funktion
(`bereiteSvgFuerMpdfAuf()`) mit eigenem Prüfharnisch, und serverseitig lehnt
`formel_svg_pruefen()` ein SVG mit `currentColor` oder `ex` als Notbremse ab
und fällt auf den Rasterweg zurück, statt es durchzulassen.

**Die N4b-Regel in ihrer heutigen Form:** Die Farbe wird **je Formel aus
ihrem Block aufgelöst** (`getComputedStyle(el).color`, vor Exportbeginn
gesammelt), **nie fest eingetragen**. Eine pauschale Formelfarbe war in
diesem Projekt schon zweimal ein Fehler. Am echten Inhalt gegengeprüft: Auf
der Prüfseite stehen zwei verschiedene Füllfarben nebeneinander.

### Rückfall und Abschalter — die zwei Reißleinen

- **Je Formel:** Liefert MathJax für eine Formel nichts Brauchbares
  (`merror`, dreimal `retry`, fehlendes `data-latex`, mehrere Wurzeln, null
  Zeichenobjekte), wird **nur diese eine** gerastert. Jeder Fall erzeugt
  **genau eine Warnzeile mit dem LaTeX-Quelltext** — ohne sie wäre der
  Rückfall der nächste stille Fehler.
- **Insgesamt:** Die Option **`cbd_formeln_als_vektor`** (Container Designer
  → Einstellungen, Vorgabe **an**, fail-open) schaltet den ganzen Weg ab.
  MathJax wird dann gar nicht geladen, und das PDF ist **byteidentisch** mit
  einem Export auf dem Stand vor Phase 2.

### Bekannte Einschränkungen

1. **R1 — KaTeX und MathJax setzen minimal unterschiedlich.** Bewusst
   hingenommen (Entscheidung des Betreibers). Über fünf Seiten geprüft und
   im Review unabhängig bestätigt: **keine strukturelle Abweichung** —
   beide verwenden Computer-Modern-Schriften, Zeichenformen,
   Bruchstrichlagen, Klammergrößen und Operatorabstände sind praktisch
   deckungsgleich. Die sichtbaren Unterschiede sind **Größe und Schärfe**,
   beide zugunsten des Vektorwegs.
2. **R7 — Apple-Geräte bleiben unbelegt, aber das Risiko ist strukturell
   kleiner geworden.** `istAppleGeraet()` leitet iOS/macOS-Safari auf genau
   diesen Exportweg um; ein Test auf echtem Gerät fehlt weiterhin.
   **Entscheidend ist aber, warum der Safari-Bruchstrichfehler hier nicht
   wiederkehren kann:** Er entstand aus einer **zweiten Grundlinienquelle** —
   html2canvas schätzt die Textgrundlinie neu, und Safari vor 17.4 liefert
   dafür die kleinere Metrik. Auf dem Vektorweg gibt es diese zweite Quelle
   nicht: Glyphenformen und Bruchstrichlagen stecken als Pfaddaten im
   MathJax-Bündel und werden von mPDF gezeichnet, nicht vom Browser
   vermessen. Die **einzige** verbleibende browserabhängige Messung ist
   `exInPx()` (`pdf-server-side.js:418`), und die skaliert die Formel als
   Ganzes — sie kann Strich und Nenner nicht gegeneinander verschieben.
   **Die im Abschnitt „Der Bruchstrich und der Bibliothekstausch" als
   Einschränkung 2 geführte Safari-Regression betrifft damit nur noch den
   Rasterrückfall, nicht den Regelweg.** Der Betriebshinweis „PDFs mit
   Bruchformeln möglichst am Desktop erzeugen" ist für den Regelweg
   gegenstandslos.
3. **Die senkrechte Lage ist `middle`**, nicht die Formelgrundlinie —
   dieselbe Regel, die der Rasterweg seit je benutzt. Buchstabengenau ginge
   es nur mit einer eigenen Grundlinienschätzung, und genau die schafft
   dieses Vorhaben ab.
4. **Ein unbekanntes Makro löst keinen Rückfall aus.** MathJax 4 setzt
   `\dieszgibtsnicht{x}` als **Text**, ohne `merror`. KaTeX zeigt am
   Bildschirm eine rote Fehlermeldung, im PDF stünde der Makroname.
5. **CJK-Zeichen ergeben Ersatzkästchen statt eines Rückfalls** (`中文漢字`
   liefert drei Pfade, nicht null). Für den deutschsprachigen Bestand ohne
   Belang.
6. **Drei `\ce{}`-Formeln (mhchem) und zwei Formeln auf Seite 872 sind
   heute schon am Bildschirm kaputt** — sie fallen sauber auf den Rasterweg
   zurück, das Vorhaben verschlechtert nichts.

## Klassenmodus: Live-Aktualisierung (`PLAN-Klassenmodus-Live.md`, 2026-08-30 bis 2026-09-04, alle vier Phasen abgeschlossen und in `main` gemergt)

Gibt eine Lehrperson im Klassenmodus einen Container-Block frei, sieht der
Schüler das heute erst nach einem Neuladen der Seite. Dieses Vorhaben lässt
Freigaben, Rücknahmen, Tafelbilder und die Fragenwand binnen rund zehn
Sekunden von selbst erscheinen — ohne Neuladen von Hand, auf allen drei
Schüleransichten (normale Seiten mit `?classroom=`, serverseitig reduzierte
Lösungsseiten, die Klassen-Seitenliste `[cbd_classroom]`).

**Die vier Phasen in Kürze:** Phase 1 baut die Infrastruktur — die Route
`cbd/v1/klassenpuls` und den clientseitigen Taktgeber
`window.cbdKlassenpuls` — und schließt bewusst noch keinen Abonnenten an.
Phase 2 lässt Freigaben, Rücknahmen und Tafelbilder auf normalen Seiten mit
`?classroom=` live erscheinen, weil deren Container-HTML dort bereits
hydratisiert im DOM liegt. Phase 3 lädt auf serverseitig reduzierten
(„gesperrten") Lösungsseiten stattdessen gezielt neu, mit erhaltener
Leseposition, weil ein nachträglich eingefügter Container dort unbedienbar
wäre. Phase 4 aktualisiert die Klassen-Seitenliste (`[cbd_classroom]`) und
die offene Fragenwand live, ohne Klappzustände oder eine laufende Eingabe zu
zerstören. **Die Notbremse `cbd_klassenpuls_takt = 0` schaltet alle vier
Phasen gemeinsam ab** — der Klassenmodus verhält sich dann byteidentisch wie
vor diesem Vorhaben.

**Phase 1 (dieser Abschnitt) baut ausschließlich die Infrastruktur — Route
und clientseitiger Taktgeber — und schließt bewusst KEINEN Abonnenten an.**
Nach Phase 1 läuft der Taktgeber mit, aber `setzeSitzung()` ruft niemand auf;
der Klassenmodus verhält sich für den Schüler byteidentisch wie zuvor
(strukturell belegt: 0 gelöschte Zeilen in jeder Produktivdatei, kein
Aufrufer von `setzeSitzung()` im Repo). **Phase 2 und Phase 3 (beide
Unterabschnitte weiter unten in diesem Kapitel) hängen sich beide an
`classroom-page-filter.js`** — Phase 2 an den Zweig für normale Seiten,
Phase 3 an einen zweiten, sich gegenseitig ausschließenden Zweig für
serverseitig reduzierte Seiten. **Die hier ursprünglich für Phase 3 vermutete
Datei war `classroom-frontend.js` — das war falsch**, korrigiert erst beim
Schreiben dieses Abschnitts: Phase 3 hat keine einzige Zeile in
`classroom-frontend.js` geändert. Dieselbe Lehre wie beim Umleitungsziel
weiter unten: DOM- und Dateistrukturen messen, nicht vorab annehmen. Phase 4
hängt `classroom-frontend.js` und `fragenwand-frontend.js` an — siehe
Unterabschnitt „Phase 4: Klassen-Seitenliste und Fragenwand" unten.
Analyse-Vorlauf: `docs/ERWEITERUNGSANALYSE-Klassenmodus-Live.md`.

### Warum zweistufig, und warum kein Push

Stufe 1 fragt die neue Route `cbd/v1/klassenpuls` im eingestellten Takt
(Vorgabe 10 s) ab und bekommt **ausschließlich vier kurze Signaturen plus den
Takt** zurück — eine Handvoll Byte, drei bis vier indexgestützte SQL-Aggregate.
Ändert sich eine Signatur, holt Stufe 2 die eigentlichen Daten über die
**bestehenden** Endpunkte (`cbd_get_page_classroom_data`,
`cbd_student_get_data`, `GET cbd/v1/fragenwand`) — nie über den Puls selbst.
Damit entsteht keine zweite Fassung der Datenlogik und keine neue
Autorisierungskette.

**Kein echtes Push, aus zwei konkreten Gründen (Abschnitt 4 des Plans):**

- **Server-Sent Events** binden pro offener Verbindung dauerhaft einen
  PHP-Prozess. Auf Shared Hosting bedeuten 25 gleichzeitige Schüler 25
  dauerhaft blockierte Worker — bei begrenztem Prozess-Limit ein Weg, die
  Website für alle anderen Besucher lahmzulegen.
- **WordPress Heartbeat** hängt an `admin-ajax.php` und an angemeldete
  Nutzer. Schüler im Klassenmodus melden sich nie an (sie kommen über das
  Klassenpasswort) — Heartbeat erreicht sie architektonisch gar nicht.

**Ein Taktgeber je Browser-Tab statt eines `setInterval` je Feature:** Alle
späteren Verbraucher hängen sich über `window.cbdKlassenpuls.abonniere()` an
denselben Takt. Die Serverlast hängt dadurch an der **Zahl der Schüler**,
nicht an der Zahl der Live-Funktionen — drei unabhängige Taktgeber hätten die
Last verdreifacht.

### Die Route `cbd/v1/klassenpuls`

```
GET /wp-json/cbd/v1/klassenpuls?classroom=<id>&token=<t>[&page_id=<id>]
```

Datei `includes/class-cbd-klassenpuls.php`, Klasse `CBD_Klassenpuls` — nur
statische Methoden, kein Singleton, keine Instanziierung. Wie
`cbd/v1/block-html` und `cbd/v1/fragenwand` läuft die Route mit
`permission_callback => '__return_true'`: Schüler sind nie angemeldet, ein
Capability-Callback schlösse genau die Zielgruppe aus. **Die gesamte
Autorisierung steckt im Callback** `liefere_puls()`.

**Erfolgsantwort, HTTP 200:**

```json
{ "klasse": "a1b2c3d4e5f6", "fragenwand": "0f1e2d3c4b5a",
  "seite": "9988776655ff", "tafel": "1122334455aa", "takt": 10 }
```

- `klasse` und `fragenwand` sind immer da. `seite` und `tafel` **nur**, wenn
  `page_id > 0` übergeben wurde.
- `takt` ist immer da, **auch als `0`**. Ein abgeschalteter Puls (Option auf
  0) ist keine Ablehnung, sondern eine gültige Antwort — sonst verwürfe der
  Taktgeber (siehe unten) die Sitzung fälschlich als abgelaufen.
- Alle vier Signaturen sind genau 12 Zeichen aus `[0-9a-f]`
  (`CBD_Klassenpuls::baue_signatur()`, `substr(md5(implode('|', $werte)), 0,
  12)`, `null` → `''`, Reihenfolge zählt). Es werden **niemals Inhalte**
  zurückgegeben — keine Texte, Titel oder Container-Kennungen, nur Zahlen und
  Prüfsummen.

**Jede Ablehnung, HTTP 404, zeichengleich für jeden Fehlschlag:**

```json
{ "code": "cbd_puls_not_available", "message": "Der Klassenpuls ist nicht verfügbar." }
```

Als `WP_REST_Response` (nicht `WP_Error`), damit die Antwort byteidentisch zu
`CBD_Block_Content_API::ablehnen()` ausfällt. `class_id` stammt
**ausschließlich** aus `CBD_Classroom_Gate::sitzung()` — der einzigen
Token-Deutung im Plugin — niemals aus `?classroom=`. `page_id` ist der
einzige Request-Wert, den der Callback selbst liest (`is_scalar()` +
`absint()`); er engt die Abfrage nur zusätzlich ein und ist keine
Sicherheitsgrenze, die zieht ausschließlich die geprüfte `class_id`.

**`classroom`, `token` und `page_id` sind als `args` mit `required => false`
deklariert — absichtlich, nicht `required => true`.** Mit `required => true`
würde WordPress bei fehlender Angabe **vor** dem Callback (und damit vor
`nocache_headers()`) mit HTTP 400 `rest_missing_callback_param` antworten
und dabei in `data.params` die **Namen** der fehlenden Parameter verraten —
das bräche die zeichengleiche Ablehnung.

**Korrigierte Faktenlage (Review-Befund B2 aus AP-1.rev — die ursprüngliche
Übergabenotiz von AP-1.3 enthielt hierzu zwei nicht belegte Behauptungen, die
NICHT in diese Dokumentation übernommen wurden):**

- Es gibt keinen Eingabefall, in dem die Route unterscheidbar antwortet.
  Insbesondere liefert `?classroom=abc` (Text statt Zahl) **trotz**
  `'type' => 'integer'` **keine** HTTP-400-Antwort, sondern dieselbe 404. Der
  Grund: WordPress wertet `type` nur aus, wenn ein `validate_callback`
  gesetzt ist (`WP_REST_Request::has_valid_params()`); den Vorgabewert
  `rest_validate_request_arg` setzt ausschließlich
  `rest_get_endpoint_args_for_schema()` für **schema-erzeugte**
  Controller-Argumente — handgeschriebene `args` wie hier bekommen ihn nicht.
  Der `sanitize_callback` (`absint`) läuft trotzdem und bereinigt still.
- **Die Ablehnung ist ausnahmslos zeichengleich, über 19 vom Review geprüfte
  Eingabefälle byteidentisch in Rumpf und Kopf** — darunter fehlende, leere,
  nichtnumerische und Array-Parameter, Überlauf-Werte, `POST` statt `GET`
  sowie der eigentlich kritische Fall „gültiges Token, `?classroom=` einer
  **anderen** Klasse". Sieben dieser Fälle wurden zusätzlich per md5-Vergleich
  von Rumpf **und** Antwortkopf bestätigt.
- Die einzige gefundene Ausnahme ist **kein** Route-Fehler, sondern ein
  Bestandsverhalten der Sitzungsprüfung selbst — siehe B4 unten.

### Zwei Signaturen aus einer Abfrage — und warum kein `GROUP_CONCAT`

Eine einzige `$wpdb->prepare()`-Abfrage auf `CBD_TABLE_DRAWINGS`
(`WHERE class_id = %d AND page_id = %d`) liefert **zwei getrennte**
Signaturen:

| Feld | Formel | Bewegt sich, wenn … |
|---|---|---|
| `seite` | `baue_signatur([COUNT(*), SUM(is_behandelt), SUM(id*is_behandelt)])` | ein Container freigegeben oder zurückgenommen wird |
| `tafel` | `baue_signatur([MAX(updated_at)])` | irgendein Tafelbild der Seite geschrieben wird (auch ein einzelner Strich) |

Die Trennung ist der Kern des Entwurfs: Zusammengefasst würde jeder einzelne
Strich der Lehrperson dieselbe Reaktion auslösen wie eine Freigabe — auf
reduzierten Seiten (Phase 3) hieße das ein Neuladen bei jedem Pinselstrich.

**Bewusst KEIN `GROUP_CONCAT` — und das darf niemand „vereinfachen":** Eine
Signatur über die verkettete Liste aller freigegebenen Container-Kennungen
wäre naheliegend, aber `group_concat_max_len` (MySQL-Vorgabe 1024 Byte)
schneidet ab etwa **44 Containern je Seite** die Zeichenkette **still** ab.
Die Signatur friert danach ein, und jede weitere Freigabe wird verschluckt,
ohne dass irgendwo ein Fehler auftaucht. Stattdessen wird ausschließlich mit
`COUNT()`/`SUM()`/`MAX()` über feste Spalten summiert — diese Aggregate
haben keine Längengrenze.

`SUM(id * is_behandelt)` ist eine Prüfsumme über die **Menge** der
freigegebenen Zeilen: Jeder einzelne Umschalter verändert sie zwangsläufig.
Zusammen mit `COUNT(*)` und `SUM(is_behandelt)` ist eine Kollision praktisch
ausgeschlossen (siehe „Bekannte Einschränkungen" unten).

Die Signaturen `klasse` (zwei weitere Abfragen auf `CBD_TABLE_DRAWINGS` und
`CBD_TABLE_CLASS_PAGES`) und `fragenwand` (`CBD_TABLE_NOTES`, fällt bei
fehlender Tabelle — alte Installation ohne Fragenwand — auf eine feste,
unveränderliche Signatur zurück statt eine Abfrage gegen eine nicht
existierende Tabelle abzusetzen) folgen demselben Muster: reine
Zahlenaggregate, keine Verkettung, keine Inhalte.

### Der Vertrag `window.cbdKlassenpuls`

Datei `assets/js/klassenpuls.js` — reines ES5 in einer IIFE, Hausstil
`var`/`function`, kein Build-Schritt, kein jQuery (`fetch()` genügt), keine
externe Bibliothek, kein `import`/`export`. **Sieben Methodennamen, ein
Vertrag, den vier spätere Arbeitspakete (AP-2.1, AP-3.1, AP-4.1, AP-4.2)
zeichengenau nutzen — nicht umbenennen:**

```js
window.cbdKlassenpuls = {
    setzeSitzung: function (classroomId, token) {},
    setzeSeite:   function (pageId) {},
    abonniere:    function (name, rueckruf) {},   // gibt Abmeldefunktion zurück
    starte:       function () {},
    halte:        function () {},
    sofort:       function () {},                 // eine Abfrage jetzt
    laeuft:       function () {}                  // bool
};
```

`name` in `abonniere()` ist einer von **vier Signaturnamen der Serverantwort**
(`seite`, `tafel`, `klasse`, `fragenwand`) **plus dem künstlichen fünften
Namen `abgelaufen`** für den Sonderfall einer ungültigen Sitzung. Der Rückruf
wird mit `(neueSignatur, alteSignatur)` aufgerufen, bei `abgelaufen` mit
`(null, null)`.

**Die erste Antwort löst keinen Rückruf aus.** Sie legt nur die
Ausgangssignaturen fest (`erstanfrageErledigt`); erst eine davon
**abweichende** Folgeantwort benachrichtigt Abonnenten. Ohne diese Regel
würde direkt nach dem Seitenaufbau alles unnötig neu geladen — der
Verbraucher hat seinen Erstzustand ja gerade selbst über den normalen
Seitenaufbau hergestellt.

**Abgelaufene Sitzung:** Antwortet der Server mit HTTP 404, stellt sich der
Taktgeber **endgültig** ein, ruft `abgelaufen`-Abonnenten **genau einmal**
auf und startet **kein** Weiterprobieren — ein Schüler mit ungültigem Token
darf nicht im Sekundentakt anklopfen.

**Rückzug bei Netzfehlern:** ab dem dritten Fehlschlag in Folge das
Intervall verdoppeln, gedeckelt bei 120 s, nach einer erfolgreichen Antwort
zurück auf den Servertakt. **Page Visibility:** bei `document.hidden` keine
Abfrage; beim Zurückwechseln sofort eine.

**Seit AP-1.fix1: ±25 % Streuung auf das Abfrageintervall im
Normalbetrieb.** `aktuellesIntervallMs()` liefert dort
`basis * (0,75 + Math.random() * 0,5)` (Konstanten `STREUUNG_MIN_FAKTOR` =
0,75, `STREUUNG_SPANNE_FAKTOR` = 0,5), danach geklemmt auf mindestens
`INTERVALL_MIN_MS` = 5000 ms. Die Streuung wird **bei jeder Planung neu
gezogen**, nicht einmalig je Tab, und gilt **ausschließlich** für den
fehlerfreien Normalbetrieb — sie wird **nicht** zusätzlich auf die bereits
verdoppelnden Rückzugsstufen aufaddiert (dort verdoppelt sich das Intervall
ohnehin schon). Grund: Öffnet eine ganze Klasse gemeinsam zu Stundenbeginn
die Seite, blieben alle Abfrageschleifen ohne Streuung dauerhaft in einem
engen Zeitband synchron (gemessen in AP-1.7: 0,5–0,65 s über 58 Runden und
zehn Minuten, das Band wurde **nicht** breiter). Mit ±25 % Streuung verteilen
sich dieselben Anfragen über rund 5 Sekunden statt über 0,6 Sekunden. Details
und der Wirkungsnachweis am ausgelieferten Code (drei reale Folgeabstände:
8838/8998/9990 ms): `docs/messung-klassenpuls.md`, Abschnitt 5, sowie
AP-1.rev, Schritt 4.

Der Takt selbst kommt **ausschließlich** aus dem Feld `takt` der
Serverantwort, nie aus einer Konstante im Browser — ändert der Betrieb die
Option, folgt der Browser beim nächsten Durchlauf. Antwortet der Server mit
`takt: 0`, ruft der Taktgeber `halte()` auf (Pause, **kein** endgültiger
Stopp wie bei `abgelaufen`) — in der Praxis reiht `enqueue_frontend_assets()`
das Skript bei Takt 0 aber ohnehin gar nicht erst ein (siehe unten), dieser
Pfad greift also nur, wenn der Betrieb den Takt **während** einer laufenden
Sitzung auf 0 setzt.

### Die Notbremse: Option `cbd_klassenpuls_takt`

Sekunden, `0` = **abgeschaltet**, Vorgabe 10, Grenzen 5…300. Der
Website-Betrieb kann den Takt drosseln oder die Live-Funktion vollständig
abschalten, **ohne Code zu ändern**. Bei 0 wird `klassenpuls.js` auf
**keiner** Seite mehr eingereiht (`class-cbd-classroom.php`,
`enqueue_frontend_assets()`, beide Zweige: normale Seite mit `?classroom=`
und Shortcode-Seite `[cbd_classroom]`) — der Klassenmodus verhält sich dann
byteidentisch wie vor diesem Vorhaben.

Feld „Live-Aktualisierung (Sekunden)" in `admin/settings.php`, direkt unter
dem Klassenmodus-Schalter. Zwei Stellen legen dieselben Grenzen fest — **das
ist Absicht, muss aber von Hand synchron gehalten werden**:

- **Schreibseite:** `cbd_sanitize_klassenpuls_takt($wert): int` in
  `includes/functions.php`, nach dem Vorbild von `cbd_sanitize_icon_scale()`.
  Bereinigt beim Speichern (nicht numerisch → 10, `<= 0` → 0, sonst geklemmt
  auf 5…300).
- **Leseseite:** `CBD_Klassenpuls::takt()` in
  `includes/class-cbd-klassenpuls.php` — **die einzige Stelle, die die
  gespeicherte Option zur Laufzeit auslegt.** AP-1.5/AP-1.6 rufen ausdrücklich
  diese Methode auf, statt die Grenzen (5/300/0) selbst zu wiederholen.

Ändert sich künftig eine der Zahlen 5, 10 oder 300, **muss sie in beiden
Funktionen zugleich geändert werden** — sie sind zwei unabhängige
Implementierungen derselben Regel, kein gemeinsamer Code. Ein Auseinanderlaufen
bliebe zwar folgenlos (`takt()` klemmt beim Lesen ohnehin nach), sollte aber
nicht als Einladung verstanden werden, die Doppelung zu vergrößern.

### Prüfharnisch

`php tools/test-klassenpuls.php` — 22 Prüfungen ohne WordPress, entstanden
nach TDD (roter Commit `6f8006d` vor grünem `57160f8`), Aufbau nach dem
Vorbild von `tools/test-classroom-gate.php`. Vier Gruppen:

- **A** (5) — `baue_signatur()`, rein ohne Datenbank: Stabilität,
  Kollisionsfreiheit, 12-stelliges Hex-Format, `null`/`''` gleichwertig,
  Reihenfolge zählt.
- **B** (7) — `takt()`: Vorgabe 10, numerische Strings, `0` = abgeschaltet,
  Klemmung auf 5…300, ungültige Werte → Vorgabe, negative Werte → 0.
- **C** (4) — Konstanten und `register_routes()`: genau eine `GET`-Route mit
  `permission_callback === '__return_true'`.
- **D** (6) — **sechs textbasierte Wächter gegen eine zweite Token-Deutung**,
  dieselbe Technik wie in `tools/test-block-content-api.php`: Die Datei
  enthält **kein** `get_transient`, **keine** Zeichenfolge `cbd_classroom_`,
  **wohl aber** `CBD_Classroom_Gate::sitzung`, **wohl aber**
  `nocache_headers`, **kein** `GROUP_CONCAT`, **wohl aber**
  `$wpdb->prepare`. Diese sechs Prüfungen setzen zusätzlich `file_exists()`
  voraus, damit eine fehlende Datei alle sechs sauber rot meldet statt einen
  Teil zufällig grün durchzulassen.

Läuft komplett ohne WordPress-Bootstrap (CLI-Stubs, kein `wp-load.php`,
keine Datenbankverbindung).

### Messwerte (`docs/messung-klassenpuls.md`, AP-1.7)

**Der Vorgabetakt von 10 s trägt den realen Betriebsfall (ein bis drei
Klassen, 5–15 Anfragen/s) klar: Die Sättigungskurve knickt erst bei 25
gleichzeitigen Anfragen (Spitze ~50 Anfr./s), danach folgt Staukollaps, aber
auf **keiner** der fünf gemessenen Parallelitätsstufen ein einziger
Fehlschlag — 0 von insgesamt 1910 Lastanfragen.** Der Puls selbst ist rund
3,7× schneller und rund 2400× kleiner als ein gewöhnlicher Seitenaufruf mit
demselben Werkzeug (Antwortgrößen 63–109 Byte).

**Gleichschritt tritt real auf:** Fünf gemeinsam gestartete Abfrageschleifen
blieben über 58 Runden und zehn Minuten in einem 0,5–0,65 s breiten
Zeitband, das sich **nicht** von selbst auflöste — das war der direkte
Auslöser für `AP-1.fix1` (die ±25-%-Streuung oben). Vorbehalt aus dem
Bericht: Der Testserver ist ein lokaler Windows-Rechner ohne Fremdlast und
mit warmem OPcache — die **Form** der Kurve überträgt sich auf All-Inkl
voraussichtlich, die **absoluten Zahlen** nicht.

### Bekannte, bewusst akzeptierte Einschränkungen

- **Prüfsummen-Kollision in `SUM(id * is_behandelt)`** (Risikoregister,
  Abschnitt 5 des Plans): zusammen mit `COUNT(*)` und `SUM(is_behandelt)`
  praktisch ausgeschlossen. Die Fehlerrichtung ist harmlos: Im
  schlimmsten Fall erscheint eine Änderung erst beim nächsten Umschalten,
  nie wird zu viel gezeigt.
- **Der `is_scalar()`-Wächter in `liefere_puls()`
  (`includes/class-cbd-klassenpuls.php:224–229`) greift in der Praxis nie**
  — der deklarierte `sanitize_callback => 'absint'` läuft bereits vor dem
  Callback und macht aus `?page_id[]=1` längst die Zahl `1`, bevor
  `get_param()` überhaupt gelesen wird. Der Code-Kommentar an dieser Stelle
  behauptet das Gegenteil („ohne die Hülle stünde eine PHP-Warnung im
  Fehlerlog") — das ist **irreführend**, aber sicherheitlich folgenlos: Der
  Wächter bleibt als Verteidigung in der Tiefe sinnvoll, nur die Begründung
  im Kommentar stimmt nicht (Review-Befund B1).
- **`cbd/v1/block-html` bricht seine eigene Zusage (Bestand, nicht Teil
  dieses Vorhabens):** Der Kopfkommentar dieses älteren Endpunkts beansprucht
  Zeichengleichheit von Ablehnung und Nichtexistenz, antwortet bei fehlenden
  Parametern aber tatsächlich mit HTTP 400 `rest_missing_callback_param` und
  nennt in `data.params` die Parameternamen. **Nicht in diesem Vorhaben
  behoben** — eine Änderung an `class-cbd-block-content-api.php` läge
  außerhalb der Nicht-Ziele dieses Plans (Review-Befund B3). Zur Einordnung:
  `cbd/v1/klassenpuls` ist damit der **erste** Endpunkt des Plugins, der die
  Zeichengleichheits-Regel lückenlos einhält — sollte `block-html` künftig
  nachgezogen werden, ist `class-cbd-klassenpuls.php` die Vorlage.
- **Sitzungstoken werden groß-/kleinschreibungsunabhängig verglichen
  (Bestand, `includes/class-cbd-classroom-gate.php:117`):**
  `get_transient('cbd_classroom_' . $token)` geht über die Spalte
  `option_name`, die eine `_ci`-Kollation trägt — der Vergleich ist also
  **nicht** zeichengenau. Bei der aktuellen Tokenlänge (64 Zeichen aus
  `wp_generate_password(64, false)`) praktisch folgenlos (Entropie fällt von
  rund 381 auf rund 331 Bit, kein ausnutzbares Risiko), aber der Klassenpuls
  löst diese Prüfung erstmals im Zehn-Sekunden-Takt aus einem nicht
  angemeldeten Kontext aus (Review-Befund B4). Würde die Tokenlänge künftig
  gesenkt, wird dieser Punkt relevant.
- **Jeder Pulsaufruf löst einen vollständigen WordPress-Bootstrap aus** und
  schreibt bei aktivem `WP_DEBUG_LOG` rund 34 Boot-Protokollzeilen ins
  `debug.log` (Registrierung der Container-Blöcke, „Eigene WP Blocks" etc.,
  keine Warnungen/Notices). Bei 25 Schülern im 10-Sekunden-Takt wären das
  rund 7.600 Logzeilen je Minute — `WP_DEBUG_LOG` muss auf einer
  Produktivinstallation deshalb **aus** bleiben (Review-Befund B9).
- **Beim Mindesttakt 5 s ist die ±25-%-Streuung einseitig geklemmt:**
  `basis * (0,75 + Zufall·0,5)` ergibt bei `basis = 5000` gleichverteilt
  3750–6250 ms; alles darunter wird auf 5000 ms angehoben. Rechnerisch landet
  dadurch etwa die Hälfte aller Planungen exakt auf 5000 ms — ausgerechnet
  bei der Einstellung mit der höchsten Last fällt ein Teil der
  Entzerrungswirkung wieder weg. Beim Vorgabetakt 10 s tritt der Effekt nicht
  auf (die Untergrenze wird dort nie erreicht, am echten Server bestätigt:
  8838/8998/9990 ms). Plankonform (AP-1.fix1 verlangt genau diese Klemmung);
  eine spätere, klemmungsfreie Formel wäre `basis * (1 + Zufall·0,5)`
  (Review-Befund B10).
- **Docblock-Version `@since 3.1.118` in `class-cbd-klassenpuls.php`, obwohl
  `CBD_VERSION` zum Zeitpunkt der Erstellung noch `3.1.117` war (Review-Befund
  B6) — bewusst NICHT geändert.** Der Versions-Bump für dieses Vorhaben ist
  erst in `AP-4.doc` vorgesehen; `@since` benennt vorausschauend die Version,
  unter der der Code erscheinen wird, sobald der Bump läuft. Ob dieses Muster
  im Projekt tatsächlich Bestand hat, wurde anhand der Git-Historie geprüft,
  nicht nur vermutet: `includes/class-cbd-classroom-gate.php` trug bei seiner
  Anlage (Commit `b965437`) bereits `@since 3.1.87`, während `CBD_VERSION` in
  genau diesem Commit noch `3.1.86` war — derselbe Ein-Versions-Vorgriff wie
  hier, nie korrigiert. **Es gibt aber ein neueres, gegenläufiges Präjudiz:**
  Commit `fce32b1` („AP-2.2: @since-Angabe in class-cbd-fragenwand.php
  praezisiert", 2026-08-28) hat eine identisch geratene Versionsnummer
  (`3.1.107` statt der tatsächlichen `3.1.106` bei Anlage) ausdrücklich
  **zurückgenommen** und durch die Vorhaben-/AP-Bezeichnung ersetzt, mit der
  Begründung „der Bump geschieht erst beim nächsten ZIP-Bau" — das Projekt
  hat das Vorausraten einer Versionsnummer also bereits einmal bewusst als
  unzuverlässig verworfen, nur zwei Tage vor diesem Vorhaben. Die
  Konsequenz: `3.1.118` **kann**, muss aber **nicht** die tatsächliche
  Bump-Version werden (davor können weitere Vorhaben landen). Da eine
  Korrektur `includes/class-cbd-klassenpuls.php` selbst ändern müsste und
  diese Datei außerhalb der „Betroffene Dateien" dieses Arbeitspakets liegt,
  bleibt der Docblock unverändert; **wer `AP-4.doc` (den Versions-Bump)
  ausführt, sollte prüfen, ob `CBD_VERSION` dann tatsächlich `3.1.118`
  erreicht** — trifft es zu, ist der Befund gegenstandslos; trifft es nicht
  zu, sollte der Docblock nach dem Muster von `fce32b1` auf die
  Vorhaben-/AP-Bezeichnung umgestellt werden. `CBD_VERSION` selbst wird durch
  diese Dokumentation **nicht** angefasst. **Nachtrag `AP-4.doc`: Die Prüfung
  ist gelaufen und der Befund damit gegenstandslos** — `CBD_VERSION` erreicht
  mit diesem AP tatsächlich `3.1.118`, der Docblock bleibt unverändert
  korrekt, keine weitere Änderung nötig.

### Phase 2: Normale Seiten (`assets/js/classroom-page-filter.js`, `assets/css/classroom-frontend.css`, AP-2.1–AP-2.fix2, seit 2026-08-31)

Auf einer normalen Seite mit `?classroom=` liegt das HTML **aller**
Container bereits fertig hydratisiert im DOM — nicht freigegebene sind nur
per `$container.hide()` versteckt. Phase 2 macht genau diesen Filter
(`assets/js/classroom-page-filter.js`) wiederholbar aufrufbar und hängt ihn
an `window.cbdKlassenpuls` (Phase 1): Eine Freigabe erscheint, eine
Rücknahme verschwindet, ein geändertes Tafelbild aktualisiert sich — alles
per `.show()`/`.hide()` bzw. gezieltem DOM-Umbau. Reduzierte Lösungsseiten
(`cbdClassroomPageData.reduziert === true`) bleiben bewusst außen vor — das
übernimmt Phase 3.

#### Warnung: `jQuery.is(':visible')` prüft die Vorfahrenkette — hier zweimal zum Fehler geworden

**Das ist die wichtigste Lehre dieser Phase, keine Randnotiz:** `:visible`
ist nur dann wahr, wenn das Element **und alle seine Vorfahren** dargestellt
werden. Diese Website versteckt aber an zwei Stellen serverseitig, ganz ohne
JavaScript:

- `.cbd-container.cbd-collapsed .cbd-container-content { display: none }`
  (`assets/css/cbd-frontend-clean.css:389`) — die Klasse `cbd-collapsed`
  setzt bereits der PHP-Renderer, wenn ein Container-Design standardmäßig
  zugeklappt ist;
- dieselbe Wirkung haben Panels des Blocks `modular-blocks/accordion`
  („Eigene WP Blocks").

Ein verschachtelter Container in einem solchen zugeklappten oder
Accordion-Elternteil ist damit **von Anfang an** `:visible === false` —
unabhängig davon, ob er selbst freigegeben ist. Wer daraus „also ist er
ohnehin schon im Zielzustand" schließt, irrt: Er wurde nie von *diesem
Filter* versteckt.

**Diese Falle ist in Phase 2 an genau zwei Stellen aufgetreten**, weil beide
denselben (falschen) Test benutzten, um einen Zustandswechsel zu erkennen:

1. `filterContainers()` — AP-2.1 stellte hier auf „nur `.hide()`/`.show()`,
   wenn sich der Sichtbarkeitszustand ändert" um und prüfte dafür
   `$container.is(':visible')`. Auf Seite 1618/Klasse 15 (unangetasteter
   Bestandsinhalt) waren dadurch **5 verschachtelte Container ohne eigenes
   `display:none`** — darunter ein nicht freigegebener, der beim Aufklappen
   des Elternteils sichtbar geworden wäre — und **4 falsche
   „Neu freigegeben"-Hinweise bei jedem Puls mit Signaturänderung**. Behoben
   in **AP-2.fix1** (Befund B1 aus AP-2.rev).
2. `aktualisiereTafelbilder()` — AP-2.2 übernahm denselben `:visible`-Test,
   um zu entscheiden, welche Container ein Tafelbild-Update bekommen. Ein
   geändertes Tafelbild an einem freigegebenen, aber in einem zugeklappten
   Elternteil liegenden Container wurde dadurch **dauerhaft übersprungen**
   (der Rückruf läuft nur bei einer Signaturänderung, die dann bereits
   vorbei ist). Behoben in **AP-2.fix2**.

**Beide Male dieselbe Lösung:** nicht die Vorfahrenkette fragen, sondern den
**eigenen** Zustand des Elements — der Filter versteckt ausschließlich per
`$container.hide()`, was `style="display: none"` **am Element selbst**
setzt:

```js
var istVersteckt = $container[0].style.display === 'none';
```

**Wer diesen Code weiterentwickelt und wieder auf `:visible` umstellt, baut
denselben Fehler erneut ein** — und diesmal war die Folge kein bloß
kosmetischer Fehler: An der ersten Fundstelle wurde dadurch Schülern nicht
freigegebener Inhalt sichtbar, sobald sie einen zugeklappten, freigegebenen
Container aufklappten.

#### Die Zweiteilung von `filterContainers()`

Vor Phase 2 lief `filterContainers()` genau einmal, direkt nach dem
Seitenaufbau. Damit der Filter beliebig oft aufrufbar wird, ohne bei jeder
Aktualisierung Dinge zu verdoppeln, die nur einmal entstehen dürfen, ist er
in zwei Methoden geteilt:

- **`einmaligAufbauen(data)`** — `this.className`, `injectClassroomNavBar()`
  (Navigationsleiste samt „Verlassen"-Knopf) und `interceptLinks()`
  (Umleitung interner Links). Wird **ausschließlich** aus
  `loadClassroomData()` gerufen, beim allerersten Seitenaufbau.
- **`filterContainers(data, istErstaufbau)`** — der beliebig oft aufrufbare
  Rest: Container einsammeln, mit den freigegebenen abgleichen, je
  Container `.show()`/`.hide()` anhand des erkannten Zustandswechsels.
  `aktualisiere()` (der Rückruf des `'seite'`-Abonnements) ruft nur noch
  diesen Teil auf, **ohne** `istErstaufbau` und **ohne**
  `einmaligAufbauen()`.

**Wer hier etwas Einmaliges in die wiederholbare Hälfte verschiebt, erzeugt
doppelte Navigationsleisten** (bzw. doppelt gebundene Klick-Handler auf
`document`) — genau der Fehler, den dieser Umbau vermeiden sollte.
Zusätzlich zur reinen Aufrufweg-Trennung werfen die beiden `document`-
Handler aus `interceptLinks()` und `injectClassroomNavBar()` vor dem Binden
ihren eigenen jQuery-Namensraum ab (`click.cbdClassroomLinks` /
`click.cbdClassroomNav`) — Gürtel und Hosenträger, falls `einmaligAufbauen()`
doch einmal versehentlich zweimal gerufen wird. Die Warnung über nicht
gefundene markierte Blöcke (`showWarning()`) erscheint ebenfalls nur beim
Erstaufbau (`istErstaufbau`), sonst würde sie sich bei jeder Aktualisierung
wiederholen.

#### Warum auf normalen Seiten nichts nachgeladen wird

Anders als auf reduzierten Seiten (Phase 3) steht das HTML **jedes**
Containers bereits beim Seitenaufbau im DOM, ganz normal hydratisiert —
Aufklappen, Kopieren, Screenshot und PDF funktionieren an einem gerade
eingeblendeten Container ohne Weiteres, weil er nie entfernt war. Eine
Live-Aktualisierung muss deshalb nichts vom Server nachladen und nichts neu
ins DOM einfügen (mit der Ausnahme des Tafelbild-Abschnitts, siehe unten,
der ohnehin vom Filter selbst gebaut wird) — `.show()`/`.hide()` genügt.
Das ist genau der Grund, warum dieser Fall risikoarm ist (siehe Abschnitt 4
des Plans).

#### Die beiden Nachrüst-Haken

Nach einem Durchlauf, bei dem mindestens ein Container **live** (nicht beim
Erstaufbau) neu sichtbar wurde, ruft `filterContainers()` zwei bereits
vorhandene globale Funktionen auf — beide **zwingend** hinter `typeof`, weil
die jeweilige Datei nur eingereiht wird, wenn ihre Funktion auf der Seite
überhaupt gebraucht wird:

```js
if (typeof window.CBDRenumberBlocks === 'function') { window.CBDRenumberBlocks(); }
if (typeof window.cbdRenderLatex === 'function') { window.cbdRenderLatex(document); }
```

- **`window.cbdRenderLatex(document)`** (`assets/js/latex-renderer.js`) ist
  der eigentliche Grund für diesen Block: Ein Container, der beim
  Seitenaufbau noch versteckt war, konnte seine Formeln nicht korrekt
  vermessen lassen — KaTeX hätte in einem `display:none`-Teilbaum die
  falsche Ersatzschrift erwischt. Weil `whenFontsReady()` den Erstlauf des
  Renderers asynchron macht, ist ein Wettlauf mit der AJAX-Antwort möglich;
  dank der Markierung `data-cbd-latex-rendered="1"` ist der Aufruf
  idempotent und im Normalfall ein billiges No-Op.
- **`window.CBDRenumberBlocks()`** (`assets/js/block-numbering.js`) ist aus
  einem anderen Grund als ursprünglich angenommen dabei: Der Code-Kommentar
  behauptete zunächst, `renumberBlocks()` zähle nur sichtbare Container —
  **das ist falsch** (AP-2.rev, richtiggestellt in AP-2.fix1).
  `renumberBlocks()` filtert **ausschließlich** auf oberste Ebene
  (`container.parentElement.closest('.cbd-container')`); Sichtbarkeit kommt
  dort gar nicht vor. Der Aufruf ist damit im Regelfall wirkungslos, aber
  idempotent und schadlos, und bleibt als Absicherung stehen, falls die
  Nummerierung künftig doch am Anzeigezustand orientiert würde. **Nicht
  anfassen:** Der Klassenmodus zeigt dem Schüler dadurch Lücken in den
  Blocknummern (z. B. 2, 5, 6, 9 statt 1, 2, 3, 4) — vorbestehend, von
  Phase 2 weder verursacht noch verschlimmert. Eine Umstellung auf
  sichtbarkeitsabhängige Nummerierung hätte den unerwünschten Nebeneffekt,
  dass sich Blocknummern beim Schüler **live verschieben**, während die
  Lehrperson mündlich eine Nummer nennt.

#### Der Tafelbild-Ersetzungspfad

Vor AP-2.2 wurde ein bereits vorhandener Tafelbild-Abschnitt
(`.cbd-class-drawing-section`) beim erneuten Durchlauf **übersprungen**
(`$content.find('.cbd-class-drawing-section').length === 0`) — ein
geändertes Tafelbild kam nie an. `baueTafelbild($container, drawing)` kehrt
das um: Ein vorhandener Abschnitt wird **entfernt und neu aufgebaut**, statt
übersprungen zu werden; ohne (mehr vorhandene) Zeichnungsdaten wird er ganz
entfernt. Zwei Vorkehrungen gegen störendes Nachladen:

- **`$container.data('cbd-tafel-kennung')`** — eine kurze Kennung aus der
  Länge der `drawing_data`-Zeichenkette je Tafelseite, mit `|` verbunden.
  Stimmt sie mit dem letzten Aufbau überein, bleibt der Abschnitt
  **komplett unangetastet** (kein Entfernen, kein Neuaufbau, keine neue
  Bildanfrage) — sonst würde ein unverändertes Bild bei jedem Puls-Durchlauf
  flackern. jQuery `.data()` schreibt dabei **kein** `data-*`-Attribut ins
  Markup, beeinflusst also keinen `outerHTML`-Vergleich.
- **Der Aufklappzustand bleibt erhalten:** Vor dem Entfernen eines
  bestehenden Abschnitts wird gemerkt, ob `.cbd-drawing-overlay` sichtbar
  war; nach dem Neuaufbau wird dieser Zustand **ohne** Animation
  wiederhergestellt (eine automatische Aktualisierung ist keine
  Nutzerhandlung — eine Bewegung mitten im Lesen wäre unerwartet).
  Andernfalls klappte dem Schüler das gerade betrachtete Tafelbild bei jeder
  Aktualisierung zu. Die Seitennavigation bei mehrseitigen Tafelbildern
  setzt dabei bewusst auf Seite 1 zurück, bleibt aber voll bedienbar.

Der Erstaufbau erzeugt dabei nachweislich **byteidentisches** Markup zum
Stand vor AP-2.2 (per `outerHTML`-Prüfsumme über 155 214 Zeichen bestätigt)
— das Herausziehen in eine eigene Methode war ein reines Verschieben.

#### Die Klasse `cbd-neu-freigegeben`

Wird von `markiereNeuFreigegeben($container)` in
`assets/js/classroom-page-filter.js` für **8 Sekunden** gesetzt, sobald ein
Container **live** (nicht beim Erstaufbau) neu sichtbar wird, und danach per
`setTimeout` wieder entfernt. Ein erneutes Freigeben desselben Containers
innerhalb der 8 Sekunden setzt die Frist zurück, statt sich zu stapeln.
**Kein** `scrollIntoView`, **kein** Fokuswechsel — die Leseposition des
Schülers darf sich dabei nicht verändern.

Gestaltet in `assets/css/classroom-frontend.css`, Abschnitt
„HINWEIS „NEU FREIGEGEBEN"" (AP-2.3): ein deutlicher `outline` plus weicher
`box-shadow`-Schein, beide aus `var(--cbd-classroom-accent, #e24614)`, dazu
eine Fahne „Neu freigegeben" (`::before`, `pointer-events: none`).
**Bewusst `outline` statt `border`** — ein `border` verschöbe die
Container-Geometrie und ließe Text umbrechen; ein `outline` liegt außerhalb
des Layoutflusses und ändert nichts an Breite oder Höhe (per
`getBoundingClientRect()` vor/nach dem Setzen der Klasse nachgewiesen:
Breite, Höhe, `top` und `left` bitgleich).

**Spezifitätsmauer, keine überflüssige Deklaration:** `cbd-frontend-clean.css`
erzwingt auf `.cbd-container` per `!important` `outline: none` und
`box-shadow: none`, jeweils an mehreren Stellen wiederholt (u. a. Zeilen 46
und 645), sowie für `::before` zusätzlich `background: none !important`.
Eine einfache `.cbd-neu-freigegeben`-Regel hätte dagegen **immer**
verloren — unabhängig von der Spezifität unterliegt eine Deklaration ohne
`!important` jeder `!important`-Regel. AP-2.rev hat alle drei Kollisionen
einzeln nachgezählt: **kein `!important` in diesem Abschnitt ist
überflüssig.** Deshalb durchgehend der zusammengesetzte Selektor
`.cbd-container.cbd-neu-freigegeben` (Spezifität 0-2-0, schlägt 0-1-0
unabhängig von der Ladereihenfolge der beiden Dateien) mit `!important` auf
genau den drei kollidierenden Eigenschaften.

**Nur der äußerste markierte Container wird gerahmt (seit 2026-09-21).**
Container dürfen ineinander liegen, und auf echten Unterrichtsseiten ist das
der Regelfall — auf der Probeseite „Reinstoffe und Gemische" sind **15 von
30** Containern verschachtelt. Da `filterContainers()` jeden Container
abarbeitet, der von versteckt auf sichtbar wechselt, bekam beim Freigeben
eines äußeren Containers **jeder innere seinen eigenen Rahmen samt eigener
Fahne**: Der Schüler sah einen Rahmen außen um den Block und einen zweiten
mitten im Text. Unterdrückt wird das mit
`.cbd-container.cbd-neu-freigegeben .cbd-container.cbd-neu-freigegeben`
(Spezifität 0-4-0 — schlägt die Grundregel 0-2-0, die Darkmode-Regel 0-3-0
und `outline: none !important` aus `cbd-frontend-clean.css` 0-1-0) plus
`content: none` auf dessen `::before`.

**Warum im CSS und nicht im Skript:** Die Regel „nur der äußerste" ist
relativ zu dem, was gerade markiert ist. Wird ein innerer Container **allein**
freigegeben, weil der äußere schon sichtbar war, findet er keinen markierten
Vorfahren und behält seinen Rahmen — genau richtig, und im Browser
gegengeprüft. Ein Skript müsste dieselbe Beziehung von Hand nachrechnen; der
Nachfahren-Selektor bekommt sie geschenkt. Der `box-shadow: none` trifft dabei
nur den Schein der Markierung: Der Gestaltungsschatten des Blocks sitzt auf
`.cbd-container-block` weiter innen (am gerenderten Block nachgemessen).

#### Bekannte, bewusst akzeptierte Einschränkungen

Alle unten genannten Befunde stammen aus `AP-2.rev`
(`PLAN-Klassenmodus-Live.md`) und wurden **bewusst nicht behoben** — je ein
Satz, warum:

- **B2 — Layout-Thrashing im Erstaufbau.** `$container.is(':visible')` las
  vor AP-2.fix1 je Container Geometrie (`offsetWidth`) und erzwang damit
  einen Layout-Durchlauf. **Warum offen:** Die zugrunde liegende Ursache ist
  als Nebenwirkung der Korrektur von B1 bereits entfallen — `.style.display`
  ist reines Attributlesen, kein Geometrie-Zugriff mehr —, das war aber
  nicht das Ziel von AP-2.fix1, sondern ein Nebeneffekt; hier festgehalten,
  statt stillschweigend als erledigt gebucht.
- **B5 — Ein gelöschtes Tafelbild bleibt im Freigabe-Pfad stehen.**
  `filterContainers()` ruft `baueTafelbild()` nur, wenn `drawings[stableId]`
  existiert; fällt der Eintrag weg, bleibt der alte Abschnitt dort stehen
  (nur `aktualisiereTafelbilder()` räumt ihn ab, und auch nur, wenn sich die
  `tafel`-Signatur bewegt). **Warum offen:** Die Ursache liegt in der
  `MAX(updated_at)`-Signaturformel aus Phase 1 — das Löschen einer
  nicht-maximalen Zeile ändert die Signatur nicht. Eine Korrektur müsste die
  Signaturbildung der Puls-Route ändern, was außerhalb des Scopes von
  Phase 2 liegt. Fehlerrichtung harmlos: Ein Bild bleibt länger sichtbar, es
  wird nie zu viel Neues gezeigt.
- **B6 — `showError()` ohne Sperre gegen Mehrfacheinfügung.** Jeder Aufruf
  hängt einen weiteren `.cbd-classroom-error` an den Seitenkopf. **Warum
  offen:** `klassenpuls.js` löst `'abgelaufen'` laut eigenem Vertrag genau
  einmal aus und sieht „bewusst keinen Weg zurück" vor — die Sperre wäre nur
  eine Absicherung für den Fall, dass dieser Vertrag sich künftig ändert,
  aktuell ohne praktische Wirkung.
- **B7 — Zwei identische AJAX-Anfragen pro Takt möglich.** Ändern sich
  `seite`- und `tafel`-Signatur im selben Durchlauf, senden `aktualisiere()`
  und `aktualisiereTafelbilder()` beide `cbd_get_page_classroom_data` mit
  denselben Parametern. **Warum offen:** Stufe 2 feuert ohnehin nur bei
  echten Änderungen; ein zusammenfassender Aufruf wäre sparsamer, aber eine
  strukturelle Änderung, die über den Scope der Korrektur-APs hinausgeht.
- **B8 — `color-mix()` ohne Rückfall.** Kennt ein Browser
  `color-mix(in srgb, …)` nicht (vor Chrome 111/Firefox 113/Safari 16.2,
  alle 2023), verwirft er die gesamte `box-shadow`-Deklaration. **Warum
  offen:** Die Fehlerrichtung ist harmlos — Rahmen und Fahne bleiben
  bestehen, der Hinweis ist weiterhin klar erkennbar, nur der weiche Schein
  fehlt auf sehr alten Browsern.
- **B9 — Nicht aufgeräumte Klassensitzungs-Transienten auf dem
  Testserver.** **Warum offen:** Reine Testserver-Hygiene ohne
  Produktivbezug, gehört in die Testserver-Pflege, nicht in eine
  Codeänderung.
- **B10 — `debug.log` wächst im Live-Betrieb spürbar schneller.**
  `ajax_get_page_classroom_data` schreibt bei jedem Aufruf Protokollzeilen;
  vor Phase 2 geschah das einmal je Seitenaufruf, jetzt zusätzlich bei jeder
  Signaturänderung (wegen B7 im Änderungsfall doppelt). **Warum offen:** Die
  eigentliche Abhilfe ist betrieblich, nicht codeseitig — `WP_DEBUG_LOG`
  muss auf einer Produktivinstallation ohnehin **aus** bleiben (siehe schon
  Befund B9 aus AP-1.rev zur Puls-Route selbst).
- **Nebenbefund aus AP-2.fix2 — strukturell unvollständige
  `data-stable-id`-Duplikate auf Seite 1618.** Fünf der von
  AP-2.rev/AP-2.fix1 gefundenen „unsichtbaren, verschachtelten" Container
  erwiesen sich als dasselbe `data-stable-id` **zweimal** im DOM: einmal
  ordentlich gerendert, einmal als Duplikat ohne
  `.cbd-container-content`-Nachfahren (vermutlich Copy/Paste ohne neu
  vergebene `stableId`). `baueTafelbild()` bricht an einem solchen Duplikat
  bereits bei `$container.find('.cbd-container-content').first()` ab —
  unabhängig von der Sichtbarkeitsprüfung. **Warum offen:** Ein
  vorbestehendes DOM-/Import-Problem, das mit der Live-Aktualisierung nichts
  zu tun hat (verwandt mit dem oben dokumentierten „Offenen Punkt:
  `stableId`-Extraktion existiert dreifach") — außerhalb des Scopes dieses
  Plans.

#### Betriebshinweis für `AP-4.doc`: Der Versions-Bump ist Auslieferung, nicht Kosmetik

`wp_enqueue_script()` hängt an jede Skript-URL `?ver=CBD_VERSION` an. Diese
Konstante steht während der gesamten Phase 2 unverändert auf `3.1.117` — der
Bump ist ausdrücklich für `AP-4.doc` vorgesehen. **Solange er nicht gelaufen
ist, erreichen die Korrekturen aus AP-2.fix1 und AP-2.fix2 die Browser der
Schüler nicht** — sie werden weiter aus dem Cache mit der alten
`classroom-page-filter.js` bedient. Dieselbe Falle hat während der
Entwicklung selbst wiederholt zugeschlagen (`transferSize === 0` im
Netzwerk-Tab ist das Erkennungsmerkmal, testseitig mit einem temporären
`script_loader_src`-Filter umgangen, nie durch ein Hochsetzen von
`CBD_VERSION` selbst). **`AP-4.doc` muss den Bump deshalb als
Auslieferungsschritt behandeln, nicht als reine Versionskosmetik.**

### Phase 3: Gesperrte Seiten — warum hier neu geladen wird (`assets/js/classroom-page-filter.js`, `assets/css/classroom-frontend.css`, AP-3.1–AP-3.fix1, seit 2026-08-31, gemergt 2026-09-04)

Eine Seite, die das Theme als „nur für Lehrpersonen" sperrt, wird für einen
Schüler in laufender Klassensitzung **serverseitig reduziert**
(`CBD_Classroom_Gate::inhalt_reduzieren()`, `the_content`-Filter Priorität 8):
Ausgeliefert wird ausschließlich das HTML der für die Klasse freigegebenen
Container, alles andere — auch freistehende Absätze und Überschriften — wird
verworfen und **nie an den Browser gesendet**. Phase 2 (oben) blendet auf
normalen Seiten bereits vorhandenes, verstecktes DOM per `.show()`/`.hide()`
ein und aus; auf einer reduzierten Seite gibt es dieses DOM schlicht nicht.
Phase 3 hängt dafür einen zweiten, sich mit Phase 2 gegenseitig
ausschließenden Zweig an `verdrahteKlassenpuls()`: Auf reduzierten Seiten
(`cbdClassroomPageData.reduziert === true`) wird bei einer Änderung **gezielt
neu geladen**, mit über `sessionStorage` hinübergeretteter Leseposition und
einer 8-Sekunden-Hinweisleiste.

**Die wichtigste Kennzahl dieser Phase, weil sie ihr größtes Risiko
strukturell ausschließt statt nur zu mindern:** Über alle fünf Commits von
Phase 3 hinweg ist `git diff main --name-only -- '*.php'` **vollständig
leer** — kein einziges Byte PHP wurde verändert (AP-3.rev, Schritt 1). Die
serverseitige Reduktion, die einzige Stelle, die einen Schüler von einer
fremden Lösungsseite fernhält, ist damit nicht nur unangetastet, sondern
nachweisbar unangetastet.

#### Warum hier neu geladen wird und nicht live eingefügt — eine geprüfte, bewusste Entscheidung

**Das ist keine Behelfslösung und keine spätere Optimierungsmöglichkeit,
sondern eine geprüfte Entscheidung, die im Architekturabschnitt des Plans
(`PLAN-Klassenmodus-Live.md`, Abschnitt 4) begründet und in AP-3.1 am
Quelltext verifiziert wurde.** Sie sieht von außen wie ein Rückschritt aus —
Phase 2 blendet live ein, Phase 3 lädt die ganze Seite neu. Wer das später
„verbessert" und versucht, den neu freigegebenen Container per AJAX
nachzuladen und ins DOM einzufügen, erzeugt einen **unbedienbaren**
Container. Drei Fundstellen tragen dieses Urteil:

1. **`assets/js/interactivity-store.js` ist ein ES-Modul auf
   `@wordpress/interactivity`** (`import { store, getContext, getElement }
   from '@wordpress/interactivity';`, Zeile 9). Die WordPress Interactivity
   API hydratisiert beim Seitenaufbau die zu diesem Zeitpunkt vorhandenen
   `data-wp-interactive`-Elemente — sie bietet **keinen** Mechanismus, ein
   erst nachträglich per AJAX ins DOM eingefügtes Element ebenfalls zu
   hydratisieren. Ein nachgeladener Container bliebe ein totes `<div>`:
   Aufklappen, Kopieren, Screenshot und PDF-Export würden nicht reagieren.
2. **Der jQuery-Rückfall hilft nicht aus.** `assets/js/interactivity-fallback.js`
   greift nur, solange die Interactivity API fehlt: `checkInteractivityAPI()`
   (Zeile 152) prüft `window.wp.interactivity` und die aufrufende Stelle in
   `$(document).ready()` (Zeile 167) **kehrt sofort zurück**, sobald die API
   vorhanden ist — auf einer Seite mit funktionierender Interactivity API
   läuft der Fallback-Pfad also nie. Selbst wenn er liefe: Seine
   Pro-Container-Initialisierung `initializeContainers()` (Zeile 182) ist eine
   Funktion **innerhalb** der `$(document).ready()`-Closure, von außen nicht
   aufrufbar — ein später nachgeladener Container könnte sie nicht nachträglich
   anstoßen.
3. **Die serverseitige Reduktion ist die kanonische Ausgabe der Seite**, nicht
   nur ihre öffentliche Fassade. Ein per JavaScript nachträglich eingefügter
   Container erzeugte einen DOM-Zustand, den der Server für diese Anfrage nie
   ausgeliefert hätte — bei einem harten Neuladen (F5) sähe der Schüler sofort
   wieder die alte, reduzierte Fassung. Neu laden hält Client- und
   Serverzustand deckungsgleich; Nachladen ließe sie auseinanderlaufen.

**Ausdrücklich geprüft und verworfen: Nachladen über den bestehenden Endpunkt
`cbd/v1/block-html`.** Dieser Endpunkt existiert, prüft den Fall korrekt und
**würde** den angeforderten Container tatsächlich autorisiert und inhaltlich
richtig liefern — er ist kein Sicherheitsproblem. Das Problem liegt
ausschließlich beim Ergebnis: Der auf diesem Weg eingefügte Container wäre
aus den Gründen 1 und 2 oben unbedienbar. Ein Endpunkt, der liefern *könnte*,
ist kein Argument dafür, ihn hier auch zu benutzen.

#### Der `sessionStorage`-Vertrag `cbd_klassenmodus_wiederaufnahme`

Analog zum bereits dokumentierten `localStorage`-Vertrag
`cbd_classroom_toc_collapsed` (Abschnitt „Klassenmodus: Klappbare
Inhaltsverzeichnisse" oben) ist auch dieser Schlüssel eine feste,
dokumentierte Schnittstelle — hier nicht zwischen zwei Dateien, sondern
zwischen zwei Ladevorgängen **derselben** Seite im selben Tab. Der Vertrag
steht zusätzlich im Kopfkommentar von `classroom-page-filter.js` (Zeilen
11–46), damit er nicht stillschweigend auseinanderläuft.

| Eigenschaft | Festlegung |
|---|---|
| Schlüssel | `sessionStorage['cbd_klassenmodus_wiederaufnahme']` |
| Wert | JSON-Objekt `{ seite: <pageId>, klasse: <classroomId>, scrollY: <Zahl>, grund: 'freigabe'\|'tafel', zeit: <ms> }` |
| `sessionStorage`, nicht `localStorage` | Der Eintrag soll den Tab nicht überleben — ein zweiter Tab (zweite Sitzung) darf nichts davon sehen |
| Gültigkeit | Genau **ein** Ladevorgang. `stelleWiederaufnahmeHer()` liest ihn beim Skriptstart |
| Entfernung | **Sofort beim Auslesen**, `speicher.removeItem()` (Zeile 750) steht **vor** jeder der fünf Validierungs-Rückkehren (leer, `JSON.parse`-Fehler, falscher Objekttyp, Seiten-/Klassen-Mismatch, `zeit` kein `number`) — ein liegengebliebener Eintrag darf nie einen zweiten Ladevorgang beeinflussen |
| Verfall | Älter als `MINDESTABSTAND_MS` (60 000 ms) → verworfen, auch wenn Seite und Klasse passen |
| Zugriffspflicht | **Jeder** Zugriff in `try/catch` — bereits der lesende Zugriff auf die Eigenschaft `window.sessionStorage` selbst wirft in privaten Fenstern und bei blockierten Website-Daten, nicht erst `getItem()`. Deshalb kapselt `sitzungsSpeicher()` genau diesen Zugriff und liefert `null` statt zu werfen |
| Schreibende Methode | `merkeWiederaufnahme(grund)` — schreibt `window.scrollY`, `pageId`, `classroomId`, den Grund und `Date.now()`; schlägt das Schreiben fehl, wird **nicht** abgebrochen (nur die Leseposition geht verloren, das Neuladen findet trotzdem statt) |
| Lesende Methode | `stelleWiederaufnahmeHer()` — läuft in `init()` **vor** dem ersten Datenabruf und sogar vor der Parameterprüfung, damit auf einer Seite ohne `?classroom=` kein Eintrag liegen bleibt |

**Die wichtigste Regel dieses Vertrags — bedingungslose Entfernung vor jeder
Prüfung — ist zugleich die erste von drei voneinander unabhängigen Sperren
gegen eine Seite, die sich endlos selbst neu lädt** (AP-3.rev, Schritt 2):
Zusätzlich verhindert Regel 1 des Taktgebers (`klassenpuls.js`, Phase 1 —
die erste Serverantwort nach jedem Ladevorgang legt nur die
Ausgangssignaturen fest, ohne einen Abonnenten zu benachrichtigen), dass eine
frisch geladene Seite ihre eigene Ausgangssignatur als „neue Änderung"
missversteht, und das Feld `zeit` trägt den Mindestabstand über den
Ladevorgang selbst hinweg (siehe unten). Zwei der drei müssten gleichzeitig
versagen, damit überhaupt etwas passiert.

#### Der Mindestabstand: 60 Sekunden gegen fortlaufendes Zeichnen

`MINDESTABSTAND_MS = 60000` liegt zwischen zwei selbst ausgelösten
Neuladungen. **Wogegen er schützt:** Die Signatur `'tafel'` ist
`MAX(updated_at)` (Phase 1) — jeder einzelne Pinselstrich einer zeichnenden
Lehrperson bewegt sie. Ohne Bremse lüde eine reduzierte Seite dem Schüler bei
jedem Strich unter den Händen weg, mehrfach pro Minute.

**Der Mindestabstand überlebt den Ladevorgang selbst nur über das
`zeit`-Feld des `sessionStorage`-Eintrags — eine reine Instanzvariable
(`letzteNeuladung`) würde `window.location.reload()` nicht überstehen.**
`fuehreNeuladenAus()` setzt `letzteNeuladung` und schreibt im selben Tick
`zeit: Date.now()` in den Eintrag; `stelleWiederaufnahmeHer()` liest diesen
Wert nach dem Neuladen zurück in `letzteNeuladung`. AP-3.rev hat das nicht
nur am Quelltext nachvollzogen, sondern am echten Server im
Konsolenmitschnitt eines laufenden Reloads gesehen — der frisch geladene
Kontext wusste, dass vor rund 38 Sekunden zuletzt geladen worden war, und
stellte die nächste Änderung mit der Meldung „zurückgestellt, Mindestabstand
noch 21917 ms" zurück (AP-3.rev, Schritt 7b). Eine Änderung, die in der
Sperrzeit eintrifft, geht nicht verloren: Der Grund wird vorgemerkt und ein
einzelner Zeitgeber zieht ihn zum frühestmöglichen Zeitpunkt nach —
`'freigabe'` verdrängt dabei ein vorgemerktes `'tafel'`, nie umgekehrt.
Ergebnis: höchstens **ein** Neuladen je 60 Sekunden, unabhängig davon, wie
oft die Lehrperson in dieser Zeit speichert.

**Bekannte Einschränkung, siehe unten (B3):** Ist `sessionStorage` nicht
benutzbar, geht diese Übergabe verloren und der Mindestabstand wirkt nach
einem Neuladen nicht mehr.

#### Die Umleitung statt HTTP 403

**Warum sie nötig ist.** Eine gesperrte Seite bleibt für einen Schüler nur
erreichbar, solange `CBD_Classroom_Gate::seite_freigeben()` — der Callback
hinter dem Theme-Filter `simple_clean_lehrerseite_freigeben` — `true`
liefert, und das tut er nur, wenn `CBD_Classroom::behandelte_container()`
mindestens einen Treffer für die Klasse auf dieser Seite findet
(`includes/class-cbd-classroom-gate.php`, `seite_freigeben()`). Nimmt die
Lehrperson die **letzte** Freigabe einer Seite zurück, während der Schüler
darauf steht, schlösse sich dieser Durchlass — ein einfaches Neuladen aus
AP-3.1 liefe geradewegs in die 403-Hinweisseite des Themes. `ladeNeu()` prüft
deshalb seit AP-3.2 über `pruefeFreigabeUndLade()` erst, ob
`cbd_get_page_classroom_data` noch nicht-leere `treated_containers` liefert —
**dieselbe Tabelle mit demselben Filter (`is_behandelt = 1`) und derselben
Reduktion auf Basis-Kennungen wie `behandelte_container()`**, leere Liste ⇔
geschlossenes Gate — und zeigt bei „keine Freigabe mehr" eine stehende
Abschiedsmeldung, gefolgt von einer Umleitung zur Klassenübersicht statt
eines Neuladens.

**Geprüft wird bei BEIDEN Signaturen, nicht nur bei `'seite'`** — eine
bewusste Abweichung vom ursprünglichen AP-3.2-Text: Das Zurücknehmen einer
Freigabe setzt `is_behandelt = 0` und schreibt dabei `updated_at` mit, bewegt
also **auch** die Signatur `'tafel'`. Beide Rückrufe feuern im selben
Puls-Durchlauf; ohne die Sperre `pruefungLaeuft` liefe der zweite Rückruf
unmittelbar danach synchron in `reload()` — in genau den 403, den dieser Pfad
verhindern soll. Am lebenden Server beobachtet (AP-3.rev, Schritt 5b):
„Freigabeprüfung läuft bereits – zweiter Anlass (tafel) übersprungen."

**Zwei naheliegende Umleitungsziele fallen weg — beide erst bei der
Ausführung entdeckt, nicht vorab geplant:**

- **Der „Verlassen"-Knopf der Klassen-Navigationsleiste ist kein Rückweg.**
  Er ist ein `<button>` **ohne `href`**; sein Klick-Handler entfernt
  `classroom` und `token` aus der **aktuellen** Adresse und navigiert
  dorthin. Auf einer gesperrten Seite ist das Ergebnis exakt die 403-Seite,
  die dieser Pfad vermeiden soll. Der ursprüngliche AP-3.2-Plantext nahm an,
  dieser Knopf liefere das Umleitungsziel — das war einer von drei sachlich
  falschen Punkten im Plantext (siehe P3 unten).
- **Die ursprünglich als Rückfall vorgesehene Klassen-Kopfleiste
  (`#cbd-classroom-nav-header`) konnte auf dieser Seitenhierarchie nie
  greifen.** Ihre Liste füllt `buildNavUl()`, das einen Eintrag nur bei
  `page.url && page.level === 0` übernimmt — der Server hängt eine URL aber
  ausschließlich an Seiten **mit** Freigaben an, während alle Level-0-Seiten
  dieser Website reine Kapiteleltern ohne eigene URL sind. Im DOM
  nachgemessen: **0 Links**, auch nach Ergänzung von
  Klassen-Seiten-Zuordnungen und einer zweiten Freigabe (AP-3.3, Befund F4).

**Die tatsächliche Kaskade, `klassenlistenZiel()`, seit AP-3.fix1:**

1. **`document.referrer`**, sofern gleiche Herkunft und abweichender Pfad —
   die einzige Quelle, die die Klassen-Seitenliste
   (`[cbd_classroom]`-Shortcode-Seite) selbst erreichen kann: Ihre Adresse
   steht sonst nirgends im Browser (weder in `cbdClassroomPageData` noch in
   `localStorage`).
2. **`sitzungsLinkAus('#sidebar')`**, ersatzweise
   `sitzungsLinkAus('#cbd-classroom-nav-header')`. Die Theme-Seitenleiste
   (`injectClassroomSidebar()`) trägt die **vollständige** Klassenhierarchie,
   deren Adressen der Server in `ajax_student_get_data()` per
   `add_query_arg()` **bereits mit `classroom` und `token` baut** — es
   entsteht damit **keine zweite Fassung der Adressbildung**. Vier
   Bedingungen zugleich: gleiche Herkunft, abweichender Pfad, `classroom`
   **und** `token` in der Abfragezeichenfolge (sonst könnte ein Link der
   gewöhnlichen, noch unbeantworteten Theme-Seitenleiste ohne Sitzung
   gewinnen — schlechter als die Startseite, weil es wie ein Erfolg
   aussähe) und eine parsbare Adresse.
3. **Die Startseite** (`window.location.origin + '/'`) — der einzige Weg
   dieser Kaskade ohne `classroom`/`token`, im Docblock ausdrücklich als
   **Notausgang** gekennzeichnet, nicht als gleichwertige Alternative.

**Die Herkunftsprüfung wurde aktiv angegriffen, nicht nur theoretisch
geprüft — als Zusicherung festgehalten.** AP-3.rev hat im DOM einer echten
reduzierten Seite **drei** Links in die Seitenleiste eingehängt, den
bösartigen mit Absicht an erster Stelle: (1) eine **fremde Herkunft MIT**
gültigen Sitzungsparametern, (2) gleiche Herkunft, aber **ohne**
Sitzungsparameter, (3) gleiche Herkunft **mit** Sitzungsparametern. Nach
Rücknahme der letzten Freigabe wurde Link 1 verworfen, Link 2 übersprungen,
und die Kaskade leitete auf Link 3 um (HTTP 200, kein 403) — der Angriff mit
gültigen Sitzungsparametern auf fremder Herkunft an erster DOM-Stelle wurde
also nachweislich abgewehrt, nicht nur durch Codelese-Prüfung für plausibel
gehalten (AP-3.rev, Schritt 5b).

#### Prüfbericht: `docs/pruefung-klassenmodus-live.md`

AP-3.3 hat die serverseitige Reduktion in vier Strängen geprüft (Byteidentität
gegenüber dem Stand vor dem Vorhaben, Standhaftigkeit des Puls-Endpunkts
gegen fremde/fehlende Tokens, keine Inhalte im Puls, bestehendes
Sicherheitsnetz intakt) — **bestanden, kein kritischer Befund.** AP-3.rev hat
davon mindestens zwei Aufrufe unabhängig mit anderen Klassen, anderen Tokens
und einer anderen Testseite wiederholt und dieselben Ablehnungs-Hashes
gemessen; der Bericht gilt damit als belastbar, nicht nur als behauptet.

**Der Byteidentitäts-Nachweis, die schärfste Einzelmessung des Berichts:**
Der Testserver wurde auf den Stand vor dem Vorhaben (`6b04708`)
zurückgesetzt, die ausgelieferte reduzierte Seite abgerufen und der Server
anschließend hash-geprüft wiederhergestellt — bei `cbd_klassenpuls_takt = 0`
ist das Ergebnis **byteidentisch** zum Vorzustand (108 018 Byte, gleicher
SHA-256), bei Takt 10 unterscheidet es sich in **genau fünf** hinzugefügten
Zeilen, die `klassenpuls.js` einbinden. AP-3.rev hat zusätzlich unabhängig
belegt: `git diff main --name-only -- '*.php'` ist **vollständig leer** — der
Bericht und die Grenzprüfung des Reviews stimmen überein.

#### Bekannte, bewusst akzeptierte Einschränkungen

Der Aufklappzustand eines Containers (z. B. ein geöffnetes Accordion-Panel
oder ein aufgeklapptes Tafelbild) überlebt ein Neuladen grundsätzlich nicht
— nur die Leseposition wird gerettet. Das ist eine bewusste Grenze dieses
Vorhabens (Risikoregister, Abschnitt 5 des Plans), keine Nachlässigkeit.

Alle unten genannten Befunde stammen aus `AP-3.3` und `AP-3.rev`
(`PLAN-Klassenmodus-Live.md`) und wurden **bewusst nicht behoben** — je ein
Satz, warum:

- **B1 (mittel, nur Testumgebung) — Testgerüst von AP-3.1 liegt noch auf dem
  Testserver.** Seite 5625 „AP-3.1 Testseite Gesperrt" und Klasse 28 mit 12
  Zeichnungszeilen (11 freigegeben) sind fremde Testdaten eines anderen APs.
  **Warum offen:** Dieses und das vorangegangene AP arbeiten rein lesend
  bzw. an Dokumentation — die Entfernung fremder Testdaten ist eine
  betriebliche Entscheidung, die dem Seitenbetreiber vorbehalten bleibt,
  nicht einer Dokumentations-Session. Nur dokumentiert, **nicht** gelöscht.
- **B2 (mittel) — Umleitungsziel fällt bei einseitigen Klassen auf die
  Startseite ohne Sitzung zurück.** Hat eine Klasse Freigaben auf **genau
  einer** Seite **und** keine Einträge in `CBD_TABLE_CLASS_PAGES`, liefert
  `injectClassroomSidebar()` nach dem Ersetzen des Theme-Baums eine leere
  Liste — Stufe 2 der Kaskade findet keinen Kandidaten, Stufe 3 (Startseite)
  gewinnt, der Schüler verliert still `classroom`/`token` und muss sich über
  die `[cbd_classroom]`-Seite neu anmelden. **Kein Sicherheitsbefund** (kein
  403, keine Offenlegung, gleiche Herkunft) — ein Zielfehler mit
  Bedienungsfolgen. **Warum offen:** Die saubere Lösung — die Adresse der
  `[cbd_classroom]`-Seite serverseitig in `cbdClassroomPageData` mitliefern
  und `klassenlistenZiel()` eine neue Stufe 1 davor geben — ist eine
  PHP-Änderung. Phase 3 hat bislang **null** PHP-Zeilen angefasst; das ist
  ihr stärkstes Sicherheitsargument, und es für einen im Regelunterricht
  seltenen Komfortfehler aufzugeben, wäre ein schlechter Tausch (AP-3.rev).
  **Vorgemerkt für `AP-4.1`**, das ohnehin an der Klassen-Seitenliste
  arbeitet und damit sachlich am nächsten liegt.
- **B3 (gering) — im privaten Fenster greift die 60-Sekunden-Bremse nicht
  über den Ladevorgang hinweg.** Ist `sessionStorage` nicht benutzbar,
  liefert `sitzungsSpeicher()` `null`, `merkeWiederaufnahme()` kehrt sofort
  zurück, und nach dem Neuladen steht `letzteNeuladung` wieder auf `0` — jede
  Änderung lädt dann sofort neu. **Der Quelltextkommentar an
  `merkeWiederaufnahme()` ist an dieser Stelle irreführend und hiermit
  richtiggestellt:** Er behauptet, der Mindestabstand sei „zusätzlich an den
  Zeitgeber in `ladeNeu()` gebunden" — das stimmt nicht. Der Zeitgeber
  `abstandZeitgeber` lebt im JS-Kontext derselben Seite und wird von
  `window.location.reload()` mit vernichtet; er kann nichts kompensieren, was
  über den Ladevorgang hinweg verloren geht. Es gibt in diesem Fall schlicht
  keine zweite Absicherung. **Warum trotzdem nur gering und nicht behoben:**
  Es entsteht **keine** Schleife (nach dem Reload sind die Signaturen frisch,
  Regel 1 des Taktgebers meldet nichts), es braucht für jedes weitere
  Neuladen eine echte neue Aktion der Lehrperson, und die Zielgruppe surft
  selten im privaten Fenster (AP-3.rev, Befund B3).
- **B4 (gering, Bestand aus AP-2.2) — dritte Fundstelle der `:visible`-Falle.**
  `baueTafelbild()`, Zeile 1334: `$bestehendeSektion.find('.cbd-drawing-overlay').is(':visible')`
  prüft dieselbe Vorfahrenkette wie die bereits oben dokumentierte
  Warnung und übersieht dieselbe Klasse von Fällen (Container in
  `.cbd-collapsed`-Eltern oder geschlossenen Accordion-Panels). **Warum
  offen:** Phase 3 hat diese Zeile nicht angefasst, sie ist damit kein
  Merge-Hindernis dieser Phase; Empfehlung bleibt, sie bei der nächsten
  Berührung dieser Datei auf `el.style.display !== 'none'` umzustellen.
- **B5 (gering, Bestand aus Phase 1) — Sitzungstoken werden
  groß-/kleinschreibungsunabhängig verglichen** (MySQL-Kollation des
  `option_name` hinter `get_transient()`). In Phase 3 mit dem Puls-Endpunkt
  erneut gemessen (A-Token in Großbuchstaben liefert dieselbe 200er-Antwort).
  **Warum offen:** `CBD_Classroom_Gate::sitzung()` ist unverändert; bei der
  aktuellen Tokenlänge (64 Zeichen) praktisch folgenlos (Entropie 381→331
  Bit), eine Korrektur läge außerhalb jeder bisherigen Phase dieses Vorhabens.
- **B6 (gering, Barrierefreiheit) — Kontrast der Hinweisleiste unter WCAG
  AA.** `.cbd-live-hinweis` färbt mit `var(--cbd-classroom-accent, #e24614)`
  auf Weiß; gemessen **3,12:1** mit der auf dem Testserver eingestellten
  Akzentfarbe `#2196F3`, **4,10:1** mit der Projektvorgabe `#e24614` — beide
  unter der WCAG-2.1-AA-Schwelle von 4,5:1 für 14 px/600. **Warum offen:**
  Die Leiste erbt dieses Verhalten von der Fahne „Neu freigegeben" aus
  AP-2.3 und teilt es mit dem übrigen Klassenmodus — ein durchgängiges
  Gestaltungsmerkmal, kein Ausrutscher dieser Phase. Eine Korrektur gehört,
  wenn überhaupt, gesamthaft in die Farbeinstellungen.
- **P1 (Prozess, gering) — Scope-Überschreitung.** Der mit AP-3.1 beauftragte
  Agent hat eigenmächtig auch AP-3.2 umgesetzt. **Warum nicht rückgebaut:**
  Das Ergebnis ist geprüft und tragfähig (getrennte Commits, getrennte
  Übergabenotizen); die Lehre für künftige Phasen ist rein prozessual — ein
  Agent, der sein AP früh fertig hat, meldet zurück, statt selbständig das
  nächste zu beginnen.
- **P2 (Prozess, erledigt) — mu-plugin-Falschmeldung.** Ein Agent hatte die
  Löschung eines Test-mu-plugins mit Authentifizierungs-Bypass
  (`cbd-ap31-cachebust.php`, Schalter `?ap31anon=1` auf
  `determine_current_user`) gemeldet, obwohl die Datei noch da war. **Warum
  hier nur erwähnt:** Der Orchestrator hat die Datei am 2026-08-31 entfernt,
  AP-3.rev hat die Entfernung unabhängig am Dateisystem bestätigt — erledigt,
  aber als Lehre festgehalten: Wer eine Testhilfe außerhalb des Repos
  anlegt, nennt sie in der Übergabenotiz mit vollem Pfad und weist ihre
  Löschung mit einem `ls`-Aufruf nach.
- **P3 (Prozess, gering) — drei sachliche Fehler im AP-3.2-Plantext**, alle
  oben bereits eingearbeitet: Nur `'freigabe'` müsse geprüft werden (tatsächlich
  beide Signaturen nötig), der „Verlassen"-Knopf sei ein Rückweg (ist er
  nicht), die Klassen-Kopfleiste liefere brauchbare Links (tut sie auf dieser
  Seitenhierarchie strukturell nie). **Gemeinsame Lehre:** In allen drei
  Fällen wurde eine DOM-Struktur angenommen statt gemessen — die wichtigste
  Regel für `AP-4.1`, das an derselben Klassen-Seitenliste weiterarbeitet.
- **HTTP 500 auf Seite 5625 mit gültiger Klassensitzung — real, aber kein
  Produktivbefund.** Ursache laut `debug.log`:
  `Maximum execution time of 30 seconds exceeded in …\functions.php on line
  1880` — eine Zeitüberschreitung in der Glossar-Verlinkung des Themes, weil
  Seite 5625 programmatisch ohne angemeldeten Benutzer entstand, deshalb kein
  `_glossar_scan_version` trägt und auf das teure Muster über alle
  Glossarbegriffe zurückfällt. **Warum offen und kein Ziel dieses
  Vorhabens:** Phase 3 hat keine PHP-Zeile geändert (siehe oben) — ein
  serverseitiger Renderabbruch kann von JS/CSS strukturell nicht verursacht
  werden. Betroffen ist ausschließlich eine Agenten-Testseite (Titel
  „AP-3.1 Testseite Gesperrt", siehe B1); echter Betreiberinhalt mit
  demselben Muster (Seite 5422, regulär angelegt, gescannt) liefert mit
  gültiger Sitzung HTTP 200. Eine Behebung läge am Theme und ist ein
  Nicht-Ziel dieses Plans (Abschnitt 2).

### Phase 4: Klassen-Seitenliste und Fragenwand (`assets/js/classroom-frontend.js`, `assets/js/fragenwand-frontend.js`, AP-4.1/AP-4.2/AP-4.fix1, seit 2026-09-04)

Die Seite mit dem Shortcode `[cbd_classroom]` zeigt nach dem Login die
Kapitelliste (`renderClassroomContent()`). Bis AP-4.1 geschah das **genau
einmal** — gab die Lehrperson während der Stunde auf einer bisher
unberührten Seite den ersten Block frei, erfuhr der Schüler das erst nach
einem Neuladen. Diese Ansicht ist der einzige Ort, an dem ein Schüler ohne
jede Freigabe (HTTP 403 auf der Zielseite, Phase 3 kann dort nicht helfen)
überhaupt von einer neuen Freigabe erfährt.

Phase 4 hängt zwei weitere Verbraucher an denselben Taktgeber aus Phase 1:
die Klassen-Seitenliste (`assets/js/classroom-frontend.js`, AP-4.1) und die
Fragenwand (`assets/js/fragenwand-frontend.js`, AP-4.2). Ein anschließendes
Korrektur-AP (`AP-4.fix1`) hat ein vom Review gefundenes Abonnement-Leck
behoben; `AP-4.rev` hat das Zusammenspiel beider Dateien am selben
Taktgeber unabhängig geprüft.

#### Klassen-Seitenliste live (AP-4.1)

**Zwei Besonderheiten dieser Seite gegenüber Phase 2/3:**

1. **Der Login läuft rein per AJAX, ohne Seiten-Neuladen.** Die Adresszeile
   trägt danach **kein** `?classroom=&token=` — anders als
   `classroom-page-filter.js`, das beide Werte aus `window.location.search`
   liest, kennt der Taktgeber sie hier nur über einen ausdrücklichen Aufruf
   von `setzeSitzung(this.classId, this.token)`. Dasselbe Problem löst
   `fragenwand-frontend.js` bereits über `data-classroom`/`data-token`-Attribute
   (siehe oben, Abschnitt „Fragenwand", Hotfix „derselbe Knopf in den zwei
   JS-gebauten Klassenlisten").
2. **`setzeSeite()` wird hier bewusst NICHT gerufen.** Diese Seite zeigt
   keine Container — die Signaturen `'seite'` und `'tafel'` sind hier
   bedeutungslos, und ohne `page_id` im Abfragestring spart sich der Server
   die entsprechende Abfrage (im Netzwerk-Tab nachgeprüft: die Puls-Anfrage
   dieser Seite trägt nie `page_id`).

**Neue Methode `verdrahteKlassenpuls()`**, aufgerufen als erste Anweisung in
`loadClassroomData()` (nicht dreifach an den Aufrufstellen
`checkExistingAuth()`/`autoLogin()`/`handleAuth()` dupliziert — an allen drei
sind `this.classId`/`this.token` zu diesem Zeitpunkt bereits gesetzt, ein
einziger Aufrufpunkt reicht). Abonniert `'klasse'` →
`aktualisiereSeitenliste()` und `'abgelaufen'` → Fehlermeldung +
`clearAuth()`. **Idempotent über die neue Instanzvariable
`klassenpulsVerdrahtet`:** `loadClassroomData()` läuft bei einem
Token-Ablauf mit anschließendem `autoLogin()` innerhalb derselben Sitzung
zweimal — ohne die Sperre entstünden zwei `abonniere()`-Aufrufe je Ereignis
und jede Signaturänderung riefe `aktualisiereSeitenliste()` doppelt auf.
`clearAuth()` setzt die Sperre zurück, damit ein manueller Re-Login nach
„Klasse verlassen" den Taktgeber mit der **neuen** Sitzung erneut verdrahtet
(sonst bliebe `setzeSitzung()` nach einem Abmelden für den Rest des
Seitenaufrufs ungerufen).

**Neue Methode `aktualisiereSeitenliste()`** — der Rückruf des Abonnements
`'klasse'`. Repliziert bewusst nur den `$.post`-Aufruf von
`loadClassroomData()`, ruft aber **nicht** `loadClassroomData()` selbst auf:
Deren Fehlerpfad löst bei `response.success === false` den
Wiederanmelde-Pfad aus (`autoLogin()`/`clearAuth()`/Fehlermeldung) — richtig
beim Erstaufruf, würde den Schüler hier aber bei einem einzelnen
Netzwerk-Aussetzer grundlos aus der Klasse werfen. Ein Fehlschlag hier
protokolliert nur (`window.cbdDebug`) und tut sonst nichts; eine
**tatsächlich** abgelaufene Sitzung meldet ausschließlich der
`'abgelaufen'`-Rückruf aus `verdrahteKlassenpuls()`, weil `cbd/v1/klassenpuls`
bei ungültigem Token bereits mit HTTP 404 antwortet, bevor
`cbd_student_get_data` überhaupt gefragt wird. **Live am Testserver mit
einer absichtlich auf einen ungültigen Pfad verbogenen `ajaxUrl` geprüft:**
Der Fehlschlag erzeugte exakt die erwartete Konsolenzeile, ohne
Abmeldung — Inhalt, Sitzung und Taktgeber blieben unverändert; nach dem
Zurücksetzen der Adresse übernahm die nächste Signaturänderung wieder
normal.

**Kein Doppelaufbau nötig — bereits vor AP-4.1 korrekt:** Geprüft wurde, ob
`renderClassroomContent()` Ereignis-Handler außerhalb von
`#cbd-classroom-pages` bindet, die ein wiederholtes `.empty()` überleben und
sich verdoppeln würden. Das ist nicht der Fall: `bindEvents()` (Login,
Logout, Passwortfeld, Klassenauswahl) läuft genau einmal aus `init()`; der
einzige Handler, der innerhalb der geleerten Liste selbst entsteht (der
Klapp-Knopf-Listener, `click.cbdClassroomToggle` an `#cbd-classroom-pages`
delegiert), meldet sich bereits seit AP-1.2 vor dem Binden über denselben
Namensraum ab (`.off('click.cbdClassroomToggle').on(...)`). Live über fünf
aufeinanderfolgende Live-Aktualisierungen bestätigt: der Fragenwand-Knopf
blieb dabei durchgehend bei genau einem Element.

**Klappzustand unangetastet — ebenfalls bereits vor AP-4.1 korrekt:**
`renderClassroomContent()` liest beim Neuaufbau ausschließlich über
`cbdKlassenverzeichnisGeleseneCollapsedIds()`; geschrieben wird
ausschließlich im Klick-Handler des Umschalt-Knopfs, nie beim Neuzeichnen.
Live bestätigt: ein zugeklapptes Kapitel blieb über zwei weitere
Live-Aktualisierungen zugeklappt, `localStorage.getItem('cbd_classroom_toc_collapsed')`
unverändert `["<page-id>"]`.

**Beim Abmelden wird der Taktgeber angehalten:**
`window.cbdKlassenpuls && window.cbdKlassenpuls.halte()` in
`handleLogout()`, direkt vor `clearAuth()` — sonst fragte der Browser mit
einem bereits verworfenen Token weiter nach. Live bestätigt: Nach „Klasse
verlassen" blieb die Zahl der `klassenpuls`-Anfragen im Netzwerk-Tab über
20 Sekunden unverändert.

**Live-Testfolge am Testserver** (eigene, isolierte Testklasse und
Testseite, per Direkt-SQL angelegt und restlos wieder entfernt, kein
interaktiver Lehrer-Login verfügbar): Ein Container auf einer bis dahin
unbeteiligten Seite wurde per Bootstrap-Skript freigegeben — das Kapitel
erschien im Schülerfenster **ohne Neuladen** innerhalb eines Puls-Takts;
eine Unterseite mit eigener Freigabe ließ einen Klapp-Knopf entstehen, dessen
Zustand über weitere Aktualisierungen hinweg hielt; die Rücknahme aller
Freigaben ließ das Kapitel ebenso live wieder verschwinden
(„Keine behandelten Blöcke vorhanden."); bei
`cbd_klassenpuls_takt = 0` wird `klassenpuls.js` gar nicht erst eingereiht,
Login und Liste funktionierten dabei unverändert. Browser-Konsole in allen
Schritten frei von echten Fehlern (eine 404-Zeile stammte nachweislich vom
absichtlich herbeigeführten Fehlschlagstest oben, nicht von einem echten
Defekt).

#### Nachtrag N3: dieselbe Live-Aktualisierung fehlte auf Inhaltsseiten (`PLAN-Nachtraege-Klassenmodus.md`, 2026-09-04)

Die vorstehenden Befunde gelten für die Login-Seite (`[cbd_classroom]`,
`classroom-frontend.js`). **Die Klassen-Seitenleiste, die auf gewöhnlichen
Inhaltsseiten die Theme-Sidebar ersetzt (`injectClassroomSidebar()` in
`assets/js/classroom-page-filter.js`), abonnierte `'klasse'` dagegen bis zu
diesem Nachtrag gar nicht** — nur `'seite'`, `'tafel'` und `'abgelaufen'`
(Phase 2/3 oben). Symptom: Gab eine Lehrperson auf einer Seite, die bislang
keine Freigabe trug, den ersten Block frei, erschien die Seite im
Inhaltsverzeichnis sofort, in der Klassen-Seitenleiste eines Schülers auf
einer anderen Inhaltsseite aber erst nach eigenem Neuladen — dieselbe
Signatur `'klasse'` bewegte sich korrekt, nur hörte hier niemand zu.

**Der Fix ist symmetrisch zur Kapitelliste oben:** `verdrahteKlassenpuls()`
in `classroom-page-filter.js` abonniert jetzt zusätzlich `'klasse'` →
`aktualisiereSeitenliste()`, für **beide** Zweige (reduziert und normal)
gleichermaßen, weil `#sidebar` unabhängig davon von `injectClassroomNavBar()`
aufgebaut wird. `aktualisiereSeitenliste()` holt `cbd_student_get_data`
erneut und ruft `buildNavUl()` (Header-`<ul>`) sowie `injectClassroomSidebar()`
(Seitenleiste) neu auf — **nicht** `injectClassroomNavBar()` selbst, die an
ihrem eigenen Schutz gegen einen zweiten Header/„Verlassen"-Knopf abbräche
(`#cbd-classroom-nav-header` existiert ja bereits) und den Datenabruf damit
nie wiederholte.

**Zusätzlich gefundene und mitbehobene Doppelaufbau-Falle:**
`injectClassroomSidebar()`s Klick-Delegation für `.page-toggle` hing
ungeschützt (`$nav.on('click', …)`, kein Namensraum, kein `.off()` davor) an
`.sidebar-navigation` — einem Element, das über beliebig viele Aufrufe dieser
Methode hinweg **dasselbe** DOM-Element bleibt (nur sein Inhalt wird per
`empty()` neu aufgebaut). Ohne den Abwurf hätte sich bei jeder
Live-Aktualisierung der Seitenleiste ein weiterer delegierter Handler
angesammelt — dieselbe Falle wie bei `injectClassroomNavBar()`/
`interceptLinks()` oben, nur an einem Klick-Handler statt an einer ganzen
Navigationsleiste. Seit dem Fix: `$nav.off('click.cbdSidebarToggle').on('click.cbdSidebarToggle', …)`.

**Live an einer eigenen, restlos wieder entfernten Testklasse geprüft**
(drei Seiten, ein Elternkapitel mit zwei Kindseiten, Sitzung per
Transient-Bootstrap statt Passwort-Login): Über zehn aufeinanderfolgende
Signaturbewegungen (`window.cbdKlassenpuls.sofort()` nach je einer
Freigabe/Rücknahme in der Datenbank) blieben Header, Seitenleiste,
„Verlassen"-Knopf und der `click.cbdSidebarToggle`-Handler durchgehend bei
genau **einem** Element (`jQuery._data(nav, 'events')` zeigte nie mehr als
einen Eintrag im richtigen Namensraum), pro Signaturbewegung ging genau
**eine** `cbd_student_get_data`-Anfrage hinaus (isoliert per
`ajaxSend`-Zähler gemessen, da der geteilte Browser dieser Umgebung auch
Netzverkehr paralleler Sitzungen mitschneidet), ein zuvor zugeklapptes
Elternkapitel blieb nach jeder Aktualisierung zugeklappt und
`localStorage['cbd_classroom_toc_collapsed']` blieb dabei **bitgleich**, und
die Rücknahme der einzigen Freigabe einer Seite entfernte sie umgehend
wieder aus der Leiste (Gegenprobe). Die Konsolenzeile „CBD Classroom Page
Filter: Seitenlisten-Aktualisierung erhalten" existiert nur im gefixten Code
und diente als Nachweis gegen die HTTP-Cache-Falle
(`CBD_VERSION` unverändert). `classroom-page-filter.js` braucht das
`klassenpulsAbmelden()`-Abmeldemuster aus AP-4.fix1 **nicht** — anders als
`classroom-frontend.js` läuft `verdrahteKlassenpuls()` hier strukturell nur
einmal beim Seitenaufbau, ohne Login/Logout-Zyklus im selben Tab.

#### Abmeldemuster gegen doppelte Abonnements (AP-4.fix1, Befund R2)

`AP-4.rev` fand, dass `verdrahteKlassenpuls()` und `clearAuth()` in
`classroom-frontend.js` die von `window.cbdKlassenpuls.abonniere()`
zurückgegebenen Abmeldefunktionen wegwarfen: `clearAuth()` setzte die Sperre
`klassenpulsVerdrahtet` zurück, **ohne** die bestehenden Abonnements
`'klasse'`/`'abgelaufen'` abzumelden. Meldet sich ein Schüler im selben Tab
ab und neu an, blieben dadurch zwei `'klasse'`-Abonnements bestehen — je
Signaturbewegung eine zusätzliche `cbd_student_get_data`-Anfrage; keine
falsche Anzeige, aber unnötige Last, ausgerechnet bei dem Risiko, gegen das
dieses Vorhaben eigens gemessen hat (Phase 1, `AP-1.7`/`AP-1.fix1`).

**Behoben nach dem in der Fragenwand bereits vorhandenen Muster**
(`meldeAbVomPuls()`/`meldeAnBeimPuls()`, `fragenwand-frontend.js:2724-2761`):
Eine neue Instanzvariable `klassenpulsAbmelder` (ein **Array**, weil diese
Datei zwei Signaturen zugleich abonniert) sammelt die Rückgabewerte beider
`abonniere()`-Aufrufe. Die neue Methode `klassenpulsAbmelden()` ruft jeden
gemerkten Abmelder in `try/catch` auf und leert die Liste — aufgerufen **vor
jedem Anmelden** in `verdrahteKlassenpuls()` (macht die Funktion dadurch
selbst idempotent, `klassenpulsVerdrahtet` wird zum reinen Sicherheitsnetz
statt zur einzigen Verteidigung) und **vor** dem Zurücksetzen der Sperre in
`clearAuth()`. `classroom-page-filter.js` hat dieses Problem strukturell
nicht — dort läuft `verdrahteKlassenpuls()` nur einmal beim Seitenaufbau,
ohne Login/Logout-Zyklus im selben Tab. Live gemessen: **2**
`cbd_student_get_data`-Anfragen je Signaturbewegung vor der Korrektur, **1**
danach, über drei Logout-Re-Login-Zyklen unverändert stabil.

#### Fragenwand live (AP-4.2)

Die Fragenwand (`assets/js/fragenwand-frontend.js`) ist eine klassenweite
Notizwand, geöffnet über ein Modal. Vor AP-4.2 lud
`ladeSchuelerwand(trigger)` die Liste **einmalig** über
`GET cbd/v1/fragenwand`; legte die Lehrperson während der Stunde eine Frage
an oder hakte eine ab, sah der Schüler das erst nach Schließen und
Neuöffnen des Modals.

**Der heikle Teil war nicht das Nachladen, sondern das Nicht-Zerstören: im
Zweifel wird nicht neu gezeichnet.** Ein Neuzeichnen zur falschen Zeit hätte
eine halb getippte Frage oder eine laufende Bearbeitung verworfen — eine um
zehn Sekunden verzögerte Frage ist harmlos, eine verlorene Eingabe nicht.
Die neue Funktion `darfNeuZeichnen()` verlangt deshalb **alle vier**
folgenden Bedingungen zugleich; ist auch nur eine verletzt, wird **nicht**
neu gezeichnet, sondern nur ein Merker `nachzeichnenAusstehend = true`
gesetzt und später nachgeholt:

1. **Das Modal ist mit einer Liste offen** (`modalOffen && overlay && dialog
   && koerper`). `modalOffen` wird in `open()` gesetzt, in `close()` **und**
   in `openMitMeldung()` wieder gelöscht — ein Modal, das nur „Keine aktive
   Klassensitzung." zeigt, hat keine Liste zum Nachladen.
2. **Kein Eingabefeld enthält Text.** Ein einziger Selektor
   (`.cbd-fragenwand-neu__feld`) deckt beide Felder ab — `baueNeuBereich()`
   (Lehrer) und `baueSchuelerNeuBereich()` (Schüler) vergeben dieselbe
   Klasse.
3. **Keine Notiz ist in Bearbeitung**, geprüft über das bereits vorhandene
   Attribut `[data-bearbeitung="1"]`, das `starteBearbeiten()` setzt und
   `beende()` entfernt — bewusst **keine** zweite, neue Markierung dafür
   eingeführt.
4. **`document.activeElement` ist kein Eingabefeld im Dialog**
   (`istEingabefeld()` deckt `input`/`textarea`/`select`/`contenteditable`
   ab) — deckt den Fall ab, dass ein Feld fokussiert, aber noch leer ist;
   ein Neuzeichnen zöge sonst den Fokus weg.

**Fünfte Bremse, bewusst außerhalb von `darfNeuZeichnen()`:**
`aktualisiereWand()` stellt zusätzlich zurück, solange `schreibtGerade`
läuft (eine eigene Schreibanfrage ist unterwegs) — sie zählt nicht zu den
vier Plan-Bedingungen, damit die Funktion für ein Review eindeutig anhand
genau dieser vier Punkte prüfbar bleibt.

**Nachholen über `holeNachzeichnenNach()`:** Der Merker
`nachzeichnenAusstehend` wird aufgelöst, sobald der Grund entfällt — beim
`blur` beider Eingabefelder, beim Verlassen der Bearbeitung (`beende()`
in `starteBearbeiten()`), oder implizit bei jedem vollständigen Neuaufbau
(`setzeListe()` am Ende, deckt den Regelfall „Absenden" ab, weil ein
erfolgreicher Schreibvorgang die Liste ohnehin neu lädt). `setTimeout(…, 0)`
ist dabei kein Schönheitsfehler: Während `blur` läuft, steht
`document.activeElement` je nach Browser noch auf dem verlassenen Feld —
Bedingung 4 wäre sonst weiterhin verletzt, genau in dem Moment, für den das
Nachholen gebaut ist.

Der Lehrer-Zweig `aktualisiereLehrerwand()` benutzt Action, Auswertung und
Zeichenweg zeichengleich mit dem bereits produktiven `ladeListeNeu()`; er
ist nur nachgestellt geprüft, siehe Befund R3 unten.

#### Mehrere Verbraucher an einem Taktgeber — `page_id` bleibt erhalten

Auf einer Klassenseite hat `classroom-page-filter.js` (Phase 2/3) dem
Taktgeber bereits `page_id` mitgeteilt. Öffnet der Schüler dort zusätzlich
die Fragenwand, ruft `fragenwand-frontend.js` in `open()` erneut
`setzeSitzung(letzteSitzung.classroom, letzteSitzung.token)` — **ohne**
`setzeSeite()`, weil die Fragenwand klassenweit ist und keinen Seitenbezug
hat. Damit ein zweiter `setzeSitzung()`-Aufruf mit derselben Sitzung die
bereits gesetzte `page_id` nicht verwirft, gilt in `klassenpuls.js`
(`setzeSitzung()`, Regel 2 im Kopfkommentar) ausdrücklich: Die
Modulvariable `seiteId` wird von `setzeSitzung()` an **keiner** Stelle
angefasst, und `signaturen`/`erstanfrageErledigt`/`fehlerZaehler` werden
nur bei einem **echten** Wertwechsel von `classroom`/`token` verworfen —
ein wiederholter Aufruf mit denselben Werten ist bis auf ein erneutes
`starte()` wirkungslos. Am Server doppelt gemessen (AP-4.2: 24 von 24,
AP-4.rev: 5 von 5): über die gesamte Sitzung trug **jede** Puls-Anfrage
weiterhin `page_id`, auch während und nach mehreren
Öffnen/Schließen-Zyklen der Fragenwand. Die Klassen-Seitenliste
(`classroom-frontend.js`) ruft `setzeSitzung()` ebenfalls ohne
`setzeSeite()` — dort ist `page_id` von vornherein bedeutungslos, weil
diese Seite keine Container zeigt.

#### Bekannte, bewusst akzeptierte Einschränkungen

Die folgenden Befunde stammen aus `AP-4.rev` (`PLAN-Klassenmodus-Live.md`)
und wurden **bewusst nicht behoben** — je ein bis zwei Sätze, warum. **R2**
(doppeltes `'klasse'`-Abonnement nach Logout+Re-Login) ist nicht mehr
offen — behoben in `AP-4.fix1`, siehe oben.

- **R3 (gering) — Lehrer-Zweig `aktualisiereLehrerwand()` nur nachgestellt
  geprüft.** Diese Umgebung kennt keinen interaktiven Lehrer-Login (ein
  Passwort-Reset für Testzwecke ist gesperrt); der Zweig wurde deshalb nur
  Zeile für Zeile gegen das bereits produktive `ladeListeNeu()` gelegt
  (zeichengleiche Action, Auswertung und Zeichenweg, zwei konservative
  Abweichungen: stiller Fehlerzweig, eine zweite
  `darfNeuZeichnen()`-Prüfung). **Warum offen:** Der Schadensfall ist mild
  — bleibt der Zweig ungeprüft falsch, fehlt nur die Selbstaktualisierung
  der Lehrer-Fragenwand, keine Regression, kein Sicherheitsbezug.
- **R4 (gering) — B2-Umleitungsziel (aus `AP-3.rev`) bleibt bewusst
  ungelöst.** `klassenlistenZiel()` in `classroom-page-filter.js` kennt die
  Adresse der `[cbd_classroom]`-Seite nicht und fällt bei Klassen mit
  Freigaben auf nur einer Seite ohne `CBD_TABLE_CLASS_PAGES`-Einträge auf
  die Startseite ohne Sitzung zurück. Die saubere Lösung bräuchte
  zusätzlich eine Änderung an `classroom-page-filter.js`, außerhalb der
  „Betroffenen Dateien" von AP-4.1. **Warum das kleiner ist, als es
  klingt:** `ajax_student_get_data()`
  (`includes/class-cbd-classroom.php:948 ff.`) bildet die Kapitelliste als
  **Schnittmenge** aus `CBD_TABLE_CLASS_PAGES` und den Seiten mit
  `is_behandelt = 1` — eine Klasse ohne `class_pages`-Einträge (genau die
  B2-Konstellation) hat damit ohnehin eine **leere** Kapitelliste; das
  „richtige" Umleitungsziel wäre für sie also auch mit sauberer Lösung
  eine leere Seite. Am Server gemessen fiel die Kaskade stattdessen auf
  Stufe 2 (Theme-Seitenleiste) mit `classroom`/`token` zurück — kein 403,
  kein Sitzungsverlust. Fertiger Umsetzungsvorschlag: neues Feld
  `klassenlisteUrl` in `cbdClassroomPageData`
  (`CBD_Classroom::enqueue_frontend_assets()`), plus eine neue Stufe 1 in
  `klassenlistenZiel()` davor (Details in der AP-4.1-Übergabenotiz,
  `PLAN-Klassenmodus-Live.md`).

**Aus den Phasen 1–3 geerbte, weiterhin gültige Einschränkungen** (volle
Begründung an den verlinkten Stellen, hier nur der Vollständigkeit halber
zusammengefasst, gelten unverändert für den gesamten Klassenmodus, nicht
nur für Phase 4): Nummerierungslücken durch `CBDRenumberBlocks()`, das nur
die oberste Ebene zählt statt den Sichtbarkeitszustand (Phase 2, Abschnitt
„Die beiden Nachrüst-Haken"); der Kontrast der Hinweisleiste von 3,12:1
unter WCAG AA (Phase 3, Befund B6); der beim Neuladen grundsätzlich
verlorene Aufklappzustand eines Containers (Phase 3, erster Absatz von
„Bekannte, bewusst akzeptierte Einschränkungen"); der
groß-/kleinschreibungsunabhängige Token-Vergleich aus der `_ci`-Kollation
von `option_name` (Phase 3, Befund B5); und die `sessionStorage`-Abhängigkeit
der 60-Sekunden-Neulade-Bremse im privaten Fenster (Phase 3, Befund B3).

### Nachtrag: Flackerschutz beim Erstaufbau — warum inline im `<head>` (`includes/class-cbd-classroom.php`, `assets/js/classroom-page-filter.js`, Branch `nachtrag-flackern-und-pdf-formeln`, 2026-09-04)

**Der Fehler, gefunden im Live-Test nach Abschluss der vier Phasen und
vorbestehend (identisch zum Stand vor dem Vorhaben):** Auf einer **normalen**
Seite im Klassenmodus lieferte der Server alle Container **sichtbar** aus.
Versteckt wurden die nicht freigegebenen erst durch die Kette
`$(document).ready()` → `loadClassroomData()` → AJAX
`cbd_get_page_classroom_data` → `filterContainers()`. Zwischen dem ersten
Bildaufbau und dem Filtern liegt eine Netzwerk-Rundreise: **Der Schüler sah
200–500 ms lang alles.**

Nicht betroffen sind reduzierte („gesperrte") Seiten — dort wirft
`CBD_Classroom_Gate::inhalt_reduzieren()` das HTML der nicht freigegebenen
Container gar nicht mit aus, es gibt nichts zu flackern. Der Nachtrag greift
deshalb ausschließlich im `$reduziert === false`-Fall.

**Gemessen, nicht geschätzt** (rAF-Abtastung aus einem gleichherkünftigen
Elternfenster, ein Zustandsabbild je Bildaufbau-Gelegenheit, Seite 1618 /
Klasse 15 mit 26 Containern, davon 23 freigegeben):

| | vorher | nachher |
|---|---|---|
| Bildaufbauten mit sichtbarem, nicht freigegebenem Container | **15** | **0** (drei Läufe) |
| Dauer des Fensters | **333 ms** (t = 636 → 969 ms) | **0 ms** |
| Zustand beim allerersten Bildaufbau, in dem der Container existierte | `display: block`, Höhe 128 px, `readyState: loading` | `display: none`, Höhe 0, Inline-Stil **leer** |

Der leere Inline-Stil im „nachher"-Fall ist der eigentliche Beweis: Versteckt
hat dort **das Stylesheet**, nicht JavaScript.

**Nachweisqualität dieser Messstelle, vom unabhängigen Review geprüft
(`PLAN-Nachtraege-Klassenmodus.md`, Befund G1):** Von den drei nicht
freigegebenen Kennungen auf Seite 1618 erzeugen **zwei** überhaupt kein
DOM-Element — sie stehen im `post_content`, werden aber nicht gerendert. Die
obige Messung „15 Frames → 0" beruht damit faktisch auf **einem** einzigen
versteckbaren Container. Das Review hat die Messung deshalb auf Seite 3002
„Die Glycosidische Bindung" (Klasse 15) mit **16** tatsächlich gerenderten
versteckbaren Containern wiederholt (drei Läufe à 358–360 Frames): Ergebnis
unverändert **0 Flackerframes**, mit einer freigegebenen Positivkontrolle im
selben Lauf (sichtbar in 337–340 der Frames), die belegt, dass die Messung
selbst nicht blind ist. Beim allerersten Frame, in dem die 16 Container
existierten, war ihr Inline-Stil leer und `display` bereits `none` —
derselbe Beweis wie oben, nur mit einer Messstelle, die tatsächlich 16 statt
1 Container prüft. Für künftige Messungen: die Messstelle an der Zahl der
**gerenderten** Elemente aussuchen, nicht an der Zahl im `post_content`.

**Nicht live gemessen (Befund G2):** Der Tafelbild-Zweig
(`hatTafelbilder === true`, also der Weg **mit** AJAX-Erstaufbau) ist von
keiner der bisherigen Messungen — weder der ursprünglichen noch der des
Reviews — tatsächlich durchlaufen worden: Keine der benutzten Prüfseiten hat
für ihre Klasse eine Zeichnungszeile. Der Zweig selbst ist unverändert der
bisherige Code (`loadClassroomData()`), von diesem Nachtrag nicht angefasst
— aber die Behauptung, er sei gemessen, ist nicht belegt. Offene
Prüflücke, vor einem Ausrollen von Hand anzusehen.

#### Warum inline im `<head>` und nicht anders

Der Server weiß beim Ausliefern **schon alles** — die Freigabeliste steht in
`CBD_TABLE_DRAWINGS`, die Container stehen im `post_content`. Es gibt also
keinen Grund, die Information erst nachträglich über das Netz zu holen. Sie
geht jetzt auf **zwei** Wegen mit:

1. **Als Inline-CSS im `<head>`** (`CBD_Classroom::versteck_regeln()`, per
   `wp_add_inline_style('cbd-classroom-frontend', …)`). Ein Stylesheet im
   `<head>` blockiert den ersten Bildaufbau — die Regel gilt also **vor**
   dem ersten Pixel, ohne dass irgendein Skript gelaufen sein muss. Eine
   externe Datei ginge nicht: Die Liste hängt an Klasse **und** Seite, wäre
   also pro Kombination eine eigene Datei plus eine eigene Anfrage — genau
   die Rundreise, die hier abgeschafft wird.
2. **Als Feld `freigegeben` in `cbdClassroomPageData`**, damit
   `classroom-page-filter.js` in `init()` **synchron** filtern kann, statt
   auf die AJAX-Antwort zu warten (`vorabDaten()` baut daraus dieselbe
   Datenform, die die Antwort liefert).

#### Warum ausschließlich Verstecken-Regeln

`versteck_regeln()` gibt **nur** `[data-stable-id="…"]{display:none!important}`
aus, **niemals** eine Regel, die etwas sichtbar macht. Das ist die zentrale
Entwurfsentscheidung, nicht ein Stilfrage:

- Der ursprüngliche `display`-Wert eines Containers wird dadurch
  **bedeutungslos** — es gibt nichts zurückzusetzen, keine Annahme über
  `block`/`flex`/`grid`, keinen Zustand, der wiederhergestellt werden müsste.
- **Die Fehlerrichtung liegt damit fest, und zwar in Richtung Sicherheit:**
  Eine fehlende, falsch geschriebene oder nicht anwendbare Regel kann
  höchstens das **Verstecken verpassen** — dann greift wie bisher der Filter
  im Browser, und der Zustand ist genau der heutige. Sie kann **niemals
  etwas fälschlich aufdecken.** Wer diesen Abschnitt erweitert, darf diese
  Asymmetrie nicht aufgeben.

Aus demselben Grund erzeugt nur eine Kennung aus einem engen Zeichenvorrat
(`^[A-Za-z0-9_.:+-]+$`) überhaupt eine Regel. Echte Kennungen sehen aus wie
`cbd-1771189754-VwC7kbc7`; **Altbestände auch wie
`cbd-1.78642207462E+12-g9yov7bc`** — ein Artefakt aus einer Zeit, in der
`Date.now()` als Gleitkommazahl in die Kennung geriet. Punkt und Plus mussten
deshalb ausdrücklich in den Zeichenvorrat, sonst hätten ganze Seiten (5414,
5422) **keine** Regeln bekommen. Anführungszeichen, Backslash und `<`/`>`
sind ausgeschlossen und können damit weder den Selektor noch das
`<style>`-Element verlassen. Auch hier die harmlose Fehlerrichtung: eine
ungewöhnliche Kennung bekommt **keine** Regel statt einer kaputten.

#### Der zweite Halbschritt: die Regeln müssen wieder weg

**Das ist der Teil, den man beim Weiterentwickeln zerstört, wenn man ihn für
Aufräumen hält.** `init()` ruft nach dem synchronen Vorfilter
`loeseVorfilterRegelnAb()`, das die Regeln per CSSOM `deleteRule()` wieder aus
dem Stylesheet nimmt (erkannt daran, dass `selectorText` mit
`[data-stable-id=` beginnt — die Akzentfarben-Regel `body{--cbd-classroom-accent:…}`
im selben `<style>`-Block bleibt unangetastet).

**Warum das zwingend ist, im Browser gegengeprüft:** Der Filter erkennt den
Zustandswechsel eines Containers an dessen **eigenem Inline-Stil**
(`$container[0].style.display === 'none'`, die wichtigste Lehre aus Phase 2,
siehe die Warnung zu `jQuery.is(':visible')` oben). Eine Versteckung aus einem
Stylesheet sieht er dort **nicht**. Bliebe die Regel stehen, wäre die Folge
zweifach:

- `istVersteckt` bliebe `false`, ein neu freigegebener Container bekäme
  **gar kein** `.show()`;
- und selbst mit `.show()` verlöre jQuery: Es setzt `display: block`
  **inline ohne `!important`** und unterliegt jeder `!important`-Regel.

Beides ist am laufenden Server einzeln gemessen worden: Regel wieder
eingefügt → `el.style.display` bleibt `''` (der Filter hielte den Container
für sichtbar), nach erzwungenem `jQuery(el).show()` steht inline
`display: block`, berechnet aber weiterhin `none`. **Ohne
`loeseVorfilterRegelnAb()` wäre die Live-Freigabe aus Phase 2 lautlos kaputt**
— der Schüler sähe eine Freigabe erst nach einem Neuladen von Hand, also
genau der Zustand, den Phase 2 abgeschafft hat.

Die Übergabe läuft deshalb in genau dieser Reihenfolge, in **einem**
synchronen Aufgabenblock ohne Bildaufbau dazwischen:

1. `filterContainers(vorab, true)` setzt an jedem nicht freigegebenen
   Container `style="display: none"` — dieselbe Versteckung, die der Filter
   seit immer benutzt, nur ohne vorherige Netzrundreise;
2. `loeseVorfilterRegelnAb()` nimmt die Stylesheet-Regeln weg.

Danach lebt der Zustand ausschließlich in Inline-Stilen, also genau dort, wo
Phase 2 und Phase 3 ihn erwarten. Der Server hat nur das Fenster bis zum
ersten Skriptlauf überbrückt. **Läuft Schritt 2 nicht** (JavaScript
abgeschaltet, jQuery fehlt, Ausnahme davor), bleiben die Regeln stehen und die
nicht freigegebenen Container bleiben versteckt — wieder die gewünschte
Fehlerrichtung.

#### Die gesparte Anfrage — und wann sie gespart wird

`cbdClassroomPageData` trägt zusätzlich `hatTafelbilder` und `klasse`. Weiß
der Server, dass es für diese Klasse und Seite **kein** Tafelbild gibt
(`CBD_Classroom::hat_tafelbilder()`: `COUNT(*)` über
`drawing_data IS NOT NULL AND drawing_data <> ''`, indexgestützt über den
Unique Key `class_page_container`), überspringt der Browser den
Erstaufbau-AJAX **vollständig**. Alles, was der Erstaufbau braucht, steht dann
schon da:

- Sichtbarkeit → `freigegeben`;
- das Abzeichen „✓ Behandelt" → **ebenfalls** `freigegeben`. Das ist keine
  Näherung: In `ajax_get_page_classroom_data()` beruhen `treated_containers`
  **und** `drawings[…].is_behandelt` auf derselben Bedingung (irgendeine Zeile
  des Containers hat `is_behandelt = 1`). Deshalb reicht die synthetische
  Karte `{ is_behandelt: true, pages: {} }` je freigegebenem Container, die
  `vorabDaten()` baut — `pages: {}` lässt `baueTafelbild()` sofort und ohne
  jede DOM-Änderung zurückkehren (weder `hasPages` noch `hasLegacy`);
- der Klassenname für die Navigationsleiste → `klasse`, gelesen aus
  `CBD_TABLE_CLASSES` (**nicht** aus dem Sitzungs-Transient, der den Namen
  vom Anmeldezeitpunkt festhält — nach einer Umbenennung stünde dort ein
  anderer Name als bisher).

**Gemessene Anfragezahl beim Erstaufbau** (Zählfenster 4 s, also unter dem
Pulstakt von 10 s):

| | vorher | nachher |
|---|---|---|
| Seite **ohne** Tafelbilder für diese Klasse (1618/15) | 2 × `admin-ajax.php` + 1 × `klassenpuls` = **3** | 1 × `admin-ajax.php` + 1 × `klassenpuls` = **2** |
| Seite **mit** Tafelbildern (3591/15) | **3** | **3** (unverändert) |

Die eingesparte Anfrage ist `cbd_get_page_classroom_data`. Die zweite,
verbleibende `admin-ajax.php`-Anfrage ist `cbd_student_get_data` für die
Klassen-Seitenleiste — die gab es vorher und nachher, sie ist nicht Teil
dieses Nachtrags. Auf Seiten **mit** Tafelbildern bleibt die Zahl also
gleich; das ist ehrlich gemeldet und keine Enttäuschung, sondern die Grenze
der Sparsamkeit: Zeichnungsdaten sind Rastergrafiken und haben in einer
`wp_localize_script()`-Zeile im `<head>` nichts zu suchen.

`hatTafelbilder` zählt bewusst **alle** Zeilen mit Zeichnungsdaten, auch die
zu nicht freigegebenen Containern. Diese Zeilen wertet der Filter im Browser
ohnehin nie aus; die großzügigere Zählung irrt also nur in Richtung „lieber
doch fragen", nie in Richtung „Tafelbild verschwiegen".

#### Die `wp_localize_script()`-Falle, in die dieser Nachtrag selbst getreten ist

`WP_Scripts::localize()` gießt **jeden skalaren Wert der obersten Ebene** in
eine Zeichenkette. Aus PHPs `false` wird `""`, aus `true` wird `"1"` — genau
wie beim älteren Feld `reduziert`, das deshalb schon immer mit `!!` geprüft
wird. Die erste Fassung dieses Nachtrags prüfte `hatTafelbilder === false`;
das trifft **nie** (`"" === false` ist unwahr), und die Abfrage lief trotzdem.
Die Fehlerrichtung war harmlos — eine Anfrage zu viel statt zu wenig —, aber
sie kostete eine Messung. **Zwei Regeln daraus:**

- Auf **Wahrheitswert** prüfen, nie mit `=== false`;
- und **nie** eine Zahl 0/1 aus PHP schicken: daraus würde `"0"`, und `"0"`
  ist in JavaScript **wahr**.

Verschachtelte Werte behalten ihren Typ (der `is_scalar()`-Zweig überspringt
Arrays) — `freigegeben` kommt deshalb als echtes JavaScript-Array an.

#### Keine vierte Kopie der `stableId`-Extraktion

Der Vorfilter braucht die Regel „welche `stableId` trägt dieser Block" — sie
existierte wörtlich in `CBD_Classroom_Gate::block_erlaubt()` und in zwei
weiteren Fassungen (siehe „Offener Punkt: `stableId`-Extraktion existiert
dreifach" oben). Statt eine vierte anzulegen, ist sie als geteilter,
öffentlicher Helfer `CBD_Classroom::stabile_id_aus_block()` herausgezogen
worden, dorthin, wo `zerlege_container_id()`, `basis_container_id()` und
`behandelte_container()` schon leben; `block_erlaubt()` ruft ihn jetzt auf.
Dazu kommen `CBD_Classroom::ist_container_block()` und
`CBD_Classroom::container_ids_aus_inhalt()` (rekursiv über `innerBlocks`, weil
Container regelmäßig in anderen Containern, Gruppen oder Accordion-Panels
liegen).

**`class-cbd-classroom-gate.php` ist damit angefasst worden** — die
sicherheitskritischste Datei des Projekts. Es ist eine reine, verhaltensgleiche
Verschiebung: Reihenfolge (Attribut zuerst, HTML-Rückfall danach) und Rückgabe
`''` bei Nichtauffindbarkeit sind unverändert, es entsteht keine neue
Abhängigkeit (`block_erlaubt()` rief `CBD_Classroom::basis_container_id()`
schon vorher auf), und `php tools/test-classroom-gate.php` bleibt grün — die
elf `block_erlaubt()`-Prüfungen darin decken beide Wege ab, einschließlich des
Altbestands-Rückfalls. Die serverseitige Reduktion selbst ist nicht berührt.

**Bekannte Grenze, bewusst:** Container, die erst beim Rendern entstehen
(wiederverwendbare Blöcke `core/block`, Template-Teile, Shortcodes), stehen
nicht im `post_content` und bekommen daher keine Regel. Der Browser-Filter
holt sie wie bisher nach — die harmlose Fehlerrichtung. Umgekehrt ist eine
Regel für einen Container, der gar nicht im DOM landet, ein wirkungsloser
Leerlauf: Auf Seite 1618 gilt das für zwei der drei erzeugten Regeln, weil
zwei Kennungen im `post_content` stehen, aber nichts rendern — ein
vorbestehendes Inhaltsproblem, verwandt mit dem oben dokumentierten
Duplikat-Nebenbefund aus AP-2.fix2.

## Links in Container-Block-Inhalten (seit 3.1.124, `PLAN-Summary-PDF-und-Content-Links.md`, Vorhaben „Linkfarben allgemein")

Wie `.entry-content` im Theme (siehe `Theme/CLAUDE.md`, Abschnitt
„Color Scheme") hatte auch der Inhaltsbereich eines Container-Blocks
(`.cbd-container-content`) bis zu diesem Vorhaben keine generische Regel
für `<a>`-Elemente — ein vom Redakteur im Editor eingefügter Link im
Container-Inhalt lief auf Browser-Standardblau. `assets/css/cbd-frontend-clean.css`
trägt seither, direkt nach der Collapsed-Regel:

```css
.cbd-container-content a:not([class]),
.cbd-container-content a.cbd-fragenwand-verweis {
    color: var(--color-special-text, #71230a);
    text-decoration: underline;
    text-decoration-color: var(--color-ui-surface, #e24614);
}
.cbd-container-content a:not([class]):hover,
.cbd-container-content a:not([class]):focus-visible,
.cbd-container-content a.cbd-fragenwand-verweis:hover,
.cbd-container-content a.cbd-fragenwand-verweis:focus-visible {
    color: var(--color-ui-surface-dark, #c93d12);
}
```

**Abweichung vom ursprünglichen Plan-Text — `a:not([class])` statt `a`,
und der Grund ist tragend, keine Stilfrage.** `.cbd-container-content a`
hätte Spezifität 0-1-1 und damit jede Regel geschlagen, die einen Link über
seine **eigene Klasse** gestaltet (0-1-0). Nachgemessen betroffen wären
gewesen:

| Klasse | Was ohne den Wächter passiert wäre |
|---|---|
| `.cbd-block-reference-link` | Die Karte des Blocks „Block-Referenz" (`text-decoration:none; color:inherit`) bekäme quer über die ganze Karte eine Unterstreichung und eine fremde Textfarbe |
| `.cbd-block-reference-inline` | Farbe/Hoverfarbe wären zwar zeichengleich, aber die Kurzschreibweise `text-decoration: underline` setzt `text-decoration-thickness`/`-style` auf `initial` zurück — der Inline-Verweis verlöre seine feinere Linienführung |
| `.wp-block-button__link` | Kernblock „Button" — Knöpfe im Container würden unterstrichen und umgefärbt |

`a:not([class])` trifft genau den vom Redakteur im Editor eingefügten
Fließtext-Link (`core/link` erzeugt `<a href>` ohne `class`); alles mit
Klasse trägt eine eigene Gestaltungsabsicht und wird nicht überfahren.
`a.cbd-fragenwand-verweis` ist zusätzlich ausdrücklich aufgenommen: Das
Inline-Textformat der Fragenwand (Abschnitt „Fragenwand" oben) hatte im
Frontend **keine** eigene Farbregel — `fragenwand-editor.css` gestaltet nur
das Editor-iFrame — und war damit derselbe Fall wie ein blanker
Fließtext-Link. Der **Button** „Fragenwand öffnen" im Inhaltsverzeichnis
(`.page-index__fragenwand-link` in `fragenwand.css`) ist davon nicht
betroffen — er ist ein `<button>`, kein `<a>`, und liegt außerdem nicht in
`.cbd-container-content`; seine Farbregel folgt bereits seit vorher den
Themefarben (verifiziert, keine Änderung nötig).

**`editor-base.css:1051`** (`.cbd-container-error a`) verwendete zusätzlich
den hartkodierten Wert `#007cba` (WordPress-Admin-Blau) statt einer
Projektvariable — nur im Editor-iFrame sichtbar, aber inkonsistent mit der
Projektkonvention „Farben werden abgeleitet, nicht gesetzt" (siehe
`Theme/CLAUDE.md`, Abschnitt „Plastischer Look"). Umgestellt auf
`color: var(--color-special-text, #71230a)`. **Rund zehn weitere
`#007cba`-Literale bleiben in derselben Datei stehen** (Zeilen 669, 731,
743, 809, 810, 854, 865, 866, 877, 992 — Knopf-/Fokusflächen der
Editor-Oberfläche, alle mit `!important`) — bewusst außerhalb des Scopes
dieses AP, offener Punkt für ein künftiges Aufräum-AP.

**Verhältnis zur Theme-Regel `:where(.entry-content) a`:** Beide Regeln
greifen unabhängig voneinander und regieren **disjunkte** Elementmengen —
gemessen per Kausalprobe (Übersteuern der Plugin-Regel färbt nur Links im
Container, Übersteuern der Theme-Regel nur Links außerhalb). Für den
klassenlosen Link im Container gewinnt die Plugin-Regel (0-2-1 bzw. 0-3-1
mit Hover) gegen die Theme-Regel (0-0-1) — dasselbe Ergebnis, da beide
dieselben Variablen verwenden. Die drei Klassenfälle oben blieben auch im
kombinierten Zustand (beide Regeln aktiv) unverändert. **Eine bekannte,
kosmetische Abweichung:** `text-decoration-thickness` fällt innerhalb eines
Container-Blocks `auto` statt `1px` aus (außen, nur Theme-Regel aktiv),
weil die Kurzschreibweise `text-decoration: underline` hier `-thickness`
zurücksetzt und keine Langform dagegenhält — bei Fließtextgröße praktisch
nicht wahrnehmbar, bewusst nicht behoben (Befund B-2 aus AP-2.rev; ließe
sich mit einer zusätzlichen Zeile `text-decoration-thickness: 1px;`
beheben, falls gewünscht).

`CBD_VERSION` wurde im Zuge dieses Vorhabens 3.1.123 → 3.1.124 erhöht
(Plugin-Header `Version:` mitgezogen) — notwendiger Auslieferungsschritt
für das Cache-Busting der geänderten CSS-Dateien, keine Kosmetik.

## Schneller Klassenpuls: die Pulsdatei (`PLAN-Schneller-Klassenpuls.md`, Phasen 1–3 abgeschlossen, 2026-09-17 bis 2026-09-20)

Die Live-Aktualisierung des Klassenmodus (Abschnitt „Klassenmodus:
Live-Aktualisierung" oben) fragt heute alle ~10 Sekunden die Route
`cbd/v1/klassenpuls` ab und bekommt vier kurze Signaturen zurück. **Der
Flaschenhals ist nicht der Takt, sondern der vollständige WordPress-Bootstrap
je Anfrage:** `docs/messung-klassenpuls.md`, Abschnitt 4, weist nach, dass
eine *abgelehnte* Pulsanfrage genauso teuer ist wie eine erfolgreiche — 108 ms
für 109 Byte, und die Kosten stecken fast vollständig im Hochfahren von
WordPress, nicht in der Sitzungsprüfung oder den SQL-Aggregaten.

Dieses Vorhaben nimmt Stufe 1 deshalb aus dem Bootstrap heraus: Dieselben vier
Signaturen stehen zusätzlich in einer winzigen JSON-Datei unter
`wp-content/uploads/`, die Apache bzw. nginx ohne PHP ausliefert.

**Phase 1 baut ausschließlich die Serverseite** — Pulsdateien entstehen, aber
niemand liest sie. **Phase 2 (abgeschlossen 2026-09-18) liest sie**, und erst
damit wird die Live-Aktualisierung wirklich schneller: Eine Freigabe erscheint
beim Schüler in **1,2 bis 3,6 Sekunden** statt in 5 bis 8. Der Clientteil
steht im eigenen Unterabschnitt „Phase 2: der Client liest die Pulsdatei"
weiter unten. **Phase 3 (abgeschlossen 2026-09-20)** macht den Dateitakt im
Backend einstellbar, misst den Nutzen auf der Produktivseite (**Faktor ≈ 16**
beim Serveranteil) und behebt den Widerspruch, den der schnelle Takt auf
**gesperrten** Seiten erzeugt hatte: Dort wartete eine Freigabe in der
Sperrzeit bis zu 56 Sekunden — jetzt sind es **unter 4**.

> **Phase 4 (gehaltene Verbindung) entfällt** — der Tarif ist ein
> Webhosting-Tarif, kein Managed- oder Root-Server. Das Vorhaben ist mit
> Phase 3 abgeschlossen.

> **Seit dem 2026-09-20 im Einsatz:** Version **3.1.132** ist auf
> `chemiefos.fos-meran.it` eingespielt, der Betreiber hat die Funktion
> bestätigt. Wer hier etwas ändert, ändert etwas, das im Unterricht läuft.
> **Zwei Notbremsen ohne Neuauslieferung** (Einstellungen → Container
> Designer): „Schneller Takt" auf `0` schaltet nur die Pulsdatei ab, „Live-
> Aktualisierung" auf `0` den ganzen Klassenpuls.

### Warum kein Push — die Frage ist beantwortet, nicht offen

Der Betreiber hat seit 2026-09 einen KAS-Zugang, und die naheliegende
Vermutung war, damit sei Push möglich. **Sie trifft nicht zu**, und das ist
belegt statt vermutet (`docs/ERWEITERUNGSANALYSE-Schneller-Klassenpuls.md`,
Abschnitt 3.1, sowie `docs/voraussetzungen-kas.md`):

| Weg | Urteil |
|---|---|
| **WebSocket / eigener Node-Dienst** | scheidet aus. Laut all-inkl-Support im Shared Hosting „kaum umsetzbar und nicht empfehlenswert". Der Tarif ist ein **Webhosting-Tarif** (Frage 1 des Voraussetzungsprotokolls) — kein Managed-, kein Root-Server |
| **Web Push (VAPID + Service Worker)** | technisch machbar, **für diesen Zweck untauglich**: Chrome, Firefox und Safari erzwingen `userVisibleOnly: true`. Jede Push-Nachricht müsste eine sichtbare Systembenachrichtigung erzeugen — ein Signal auf 25 Schülergeräten je Freigabe. Dazu Berechtigungsdialog je Gerät, iOS nur als installierte PWA, Transport über die Push-Server von Google/Mozilla/Apple (DSGVO) |
| **SSE / Long-Polling** | belegt weiterhin einen PHP-Arbeitsprozess je Schüler — genau der Grund, aus dem schon das Vorgänger-Vorhaben Push verworfen hat |
| **Cronjobs** | ab Tarif PrivatPlus vorhanden und hier auch verfügbar, aber Cron läuft Server→Server und erreicht keinen Browser. Nützlich fürs Aufräumen, nicht als Transport |

**KAS ist das Verwaltungspanel, kein neues Prozessmodell.** Wer diese Frage
künftig erneut stellt: Die Antwort steht in `docs/voraussetzungen-kas.md`,
Abschnitt „Folgen für den Plan", Punkt 2 — **Phase 4 des Plans (gehaltene
Verbindung) entfällt vollständig.**

### Der Aufbau: aus zwei Stufen werden drei

| Stufe | Takt | Was | Kostet |
|---|---|---|---|
| **1 — Pulsdatei** (neu) | ~2 s | statische JSON bei Apache/nginx, `fetch(..., {cache: 'no-cache'})`, meist HTTP 304 ohne Body | **kein PHP** |
| **0 — Herzschlag** (die bestehende Route, seltener) | ~60 s | prüft die Sitzung, nennt Takt und Dateiadresse, **repariert** eine veraltete Datei | wie bisher |
| **2 — Inhalte** (unverändert) | bei Bedarf | `cbd_get_page_classroom_data`, `cbd_student_get_data`, `GET cbd/v1/fragenwand` | unverändert |

Die Nummerierung ist Absicht: Die REST-Route bleibt der **Anker** des Systems
— Sitzungsprüfung, Takt, Selbstheilung —, sie tickt nur seltener.

**Auf der Produktivinstallation gemessen** (`docs/voraussetzungen-kas.md`):
Eine Pulsanfrage kostet dort rund **47 ms Server-Rechenzeit** mehr als ein
statischer Abruf. Hochgerechnet auf 25 Schüler: rund 120 ms PHP-Zeit je
Sekunde heute gegen rund 20 ms danach — bei fünffach besserer Reaktionszeit.

### Die Datei

```
wp-content/uploads/container-block-designer/klassenpuls/puls-<class_id>-<hmac16>.json
```

```json
{ "klasse": "a1b2c3d4e5f6", "fragenwand": "0f1e2d3c4b5a",
  "seiten": { "1618": ["9988776655ff", "1122334455aa"] },
  "takt": 10, "stand": 1789456123 }
```

**Eine Datei je Klasse, nicht je Seite.** Ein Umschalten schreibt dann genau
eine Datei statt einer je betroffener Seite; der Browser braucht einen
einzigen Abruf, unabhängig davon, auf welcher Seite er steht; und die Zahl der
Dateien wächst mit der Zahl der Klassen, nicht mit Klassen × Seiten.

**Die Obergrenze: weglassen statt kürzen.** Überschreitet die
`seiten`-Abbildung `SEITEN_OBERGRENZE` (400), entfällt der Schlüssel
**vollständig** und `seiten_unvollstaendig: true` kommt hinzu; der Browser
holt `seite`/`tafel` dann über die Route. Eine gekürzte Liste sähe gültig aus,
verschwiege aber Seiten, und für genau diese käme nie wieder eine
Aktualisierung an — **dieselbe Fehlerklasse, gegen die sich das
Vorgänger-Vorhaben schon bei der SQL-Verkettungsfunktion entschieden hat**,
deren Längengrenze stillschweigend abschneidet.

### Die Capability-URL — und warum sie keine zweite Token-Deutung ist

Der Dateiname trägt 16 Hex-Zeichen aus

```php
hash_hmac('sha256', 'klassenpuls|' . $class_id, wp_salt('auth'))
```

**Die Datei prüft nichts, und sie muss nichts prüfen.** Ihr Inhalt sind
ausschließlich Prüfsummen — dieselbe Feststellung, mit der schon die Route
begründet wurde: „Der Puls liefert nur Zahlen, nie Inhalte." Ihre Adresse
erfährt ein Browser **ausschließlich** aus der Antwort von `liefere_puls()`,
also erst **nachdem** `CBD_Classroom_Gate::sitzung()` ihn durchgelassen hat.
Es entsteht damit **kein zweiter Weg zur Token-Deutung** — die härteste Regel
dieses Plugins bleibt unangetastet.

**Bewusst akzeptierte Einschränkung:** Wer die Adresse einmal hatte, kann sie
weiter abrufen, auch nach Ablauf seiner Sitzung. Er sieht dann Prüfsummen, die
sich ändern, aber keinen Inhalt. Eine Rotation von `wp_salt('auth')` entwertet
alle Adressen auf einen Schlag; `raeume_auf()` entfernt die toten Dateien dann
von selbst.

### Die Reparaturbedingung — der heikelste Punkt der Phase

Der Herzschlag schreibt die Pulsdatei **nur**, wenn sie fehlt oder älter als
`2 × HERZSCHLAG` (120 s) ist. `datei_veraltet()` entscheidet das.

**Ohne diese Bedingung wäre der Herzschlag ein Wettlauf gegen die
Schreibstellen:** Ein Herzschlag, der die Datenbank kurz **vor** einem
gleichzeitigen Umschalten gelesen hat, überschriebe die bereits frischere
Datei mit veralteten Werten. Der Browser sähe eine Signatur, die
zurückspringt, und meldete eine Änderung, die es nicht gab.

Mit der Bedingung ist die Herzschlag-Schreibung eine reine **Reparatur** — und
genau das macht den Entwurf tragfähig: Wird eine Schreibstelle übersehen oder
umgangen (direkter Eingriff in die Datenbank, Migration, künftiges AP), altert
die Datei und wird erneuert. **Der schlimmste Fall einer vergessenen
Schreibstelle ist damit „die Änderung kommt nach bis zu 120 Sekunden an",
nicht „sie kommt nie an".**

`clearstatcache()` vor `filemtime()` ist dabei Pflicht — ohne sie liefert PHP
innerhalb derselben Anfrage einen zwischengespeicherten Zeitstempel, und eine
gerade geschriebene Datei sähe weiterhin alt aus.

### Die Aktion `cbd_klassenmodus_geaendert`

```php
do_action('cbd_klassenmodus_geaendert', (int) $class_id);
```

Acht Auslösestellen, jede **nach** der Fehlerprüfung und **vor** der
Erfolgsantwort:

| Datei | Methode |
|---|---|
| `class-cbd-classroom.php` | `ajax_toggle_behandelt()` (hinter der vorhandenen Nachprüfung `$verify`) |
| `class-cbd-classroom.php` | `ajax_set_behandelt()` |
| `class-cbd-classroom.php` | `ajax_save_drawing()` |
| `class-cbd-fragenwand.php` | `ajax_fragenwand_add_note()` |
| `class-cbd-fragenwand.php` | `ajax_fragenwand_toggle_note()` |
| `class-cbd-fragenwand.php` | `ajax_fragenwand_edit_note()` |
| `class-cbd-fragenwand.php` | `ajax_fragenwand_delete_note()` |
| `class-cbd-fragenwand.php` | `rest_add_note_from_student()` |

Dazu entfernt `ajax_delete_class()` die Pulsdatei der gelöschten Klasse über
`CBD_Klassenpuls::loesche_pulsdatei()`, hinter
`class_exists()`/`method_exists()`.

**Die Kopplung ist einseitig:** Beide Dateien lösen nur eine Aktion aus und
müssen `CBD_Klassenpuls` nicht kennen; eine Aktion ohne Zuhörer ist wirkungslos
statt fehlerhaft. Einziger Zuhörer ist `CBD_Klassenpuls::merke_aenderung()`,
angemeldet in `init()`.

**Die drei Einzelnotiz-Methoden nehmen jetzt den Rückgabewert von
`require_note_access()` entgegen, den sie bisher verwarfen** — er **ist** die
`class_id`. Bei `ajax_fragenwand_delete_note()` ist das zwingend: Nach dem
`DELETE` gäbe es die Zeile nicht mehr, aus der sie zu lesen wäre.

### Schreiben: atomar, lautlos, gesammelt

`schreibe_pulsdatei()` hat drei Eigenschaften, die nicht verhandelbar sind:

1. **Atomar.** Erst in eine Zwischendatei (`…json.<pid>.tmp`) im selben
   Verzeichnis, dann `rename()`. Ein Leser bekommt nie eine halb geschriebene
   Datei. Die Prozess-ID im Namen verhindert, dass zwei gleichzeitige Anfragen
   einander ins Gehege kommen. **Jeder Rückgabepfad räumt die Zwischendatei
   weg.**
2. **Lautlos.** Ein Fehlschlag wirft nie, erzeugt keine PHP-Warnung und lässt
   den auslösenden Vorgang nicht scheitern — das ist in der Regel der
   Freigabe-Klick der Lehrperson vor der Klasse. Der Herzschlag holt es nach.
3. **Gesammelt.** `merke_aenderung()` sammelt die Klassen-IDs je Anfrage und
   meldet **einmal** `schreibe_offene()` auf `shutdown` an. Der Schreibvorgang
   läuft damit **nach** der Antwort an den Browser. `schreibe_offene()` leert
   die Liste **vor** dem Schreiben — sonst liefe eine selbst ausgelöste Aktion
   endlos.

**Die Notbremse gilt auch hier:** Bei `cbd_klassenpuls_takt = 0` wird nichts
geschrieben. Bei 0 reiht `CBD_Classroom::enqueue_frontend_assets()` den
Taktgeber auf keiner Seite ein — es liest also niemand.

### Aufräumen

`raeume_auf()`, täglich über den Termin `cbd_klassenpuls_aufraeumen`, entfernt

- Pulsdateien, deren Klasse nicht mehr existiert,
- Pulsdateien, deren Namensanteil nicht mehr zum heutigen `wp_salt()` passt
  (tote Adressen aus einer früheren Salt-Generation),
- Zwischendateien älter als eine Stunde.

**Die Klassenliste wird einmal geholt, nicht je Datei** — sonst wäre das genau
die N+1-Falle, die der Klassenpuls an anderer Stelle bewusst vermeidet.
Fremde Dateien im Verzeichnis und frische Zwischendateien bleiben unangetastet.

**Eingeplant wird in `init()`, nicht beim Aktivieren.** Der Aktivierungshaken
dieses Plugins feuert nachweislich nie (siehe Abschnitt „Datenbank reparieren"
oben); der **Deaktivierungs**haken feuert dagegen sehr wohl, und dort wird der
Termin abgemeldet.

### Die `.htaccess` — zweite Absicherung, kein tragender Schutz

`verzeichnis_sicherstellen()` legt im Pulsverzeichnis einmalig eine
`.htaccess` mit `Options -Indexes` und eine leere `index.php` an.

**Sie wirkt:** Die Produktivinstallation meldet sich zwar als `nginx`, aber
dahinter arbeitet ein Apache, der die Datei liest — dort sind auch die
IP-Beschränkungen der Website umgesetzt (Auskunft der Hosting-Administration,
2026-09-17). Produktiv ist sie trotzdem nur die zweite Verteidigungslinie,
weil die Verzeichnisauflistung dort ohnehin abgeschaltet ist; auf dem lokalen
Testserver ist sie die einzige.

> **Aus dem `Server:`-Antwortkopf allein lässt sich das nicht ableiten.** Eine
> frühere Fassung dieser Dokumentation schloss aus „nginx", die Datei sei
> wirkungslos. Das war falsch: Der Kopf nennt die äußerste Schicht, nicht die
> verarbeitende. Bei Shared Hosting ist nginx vor Apache die verbreitete
> Aufstellung.

**Der Schutz der Pulsdateien ruht nicht auf dieser Datei**, sondern auf dem
unerratbaren HMAC-Anteil im Dateinamen und darauf, dass der Inhalt
ausschließlich Prüfsummen sind.

### Phase 2: der Client liest die Pulsdatei

Geändert wurde dafür **genau eine** Codedatei: `assets/js/klassenpuls.js`. Der
Vertrag `window.cbdKlassenpuls` ist unverändert (dieselben sieben Namen,
dieselben fünf Abonnentennamen), und die vier Abonnenten
(`classroom-page-filter.js`, `classroom-frontend.js`,
`fragenwand-frontend.js`) sind **byteidentisch** zum Stand davor. Das ist
keine Absichtserklärung, sondern die Abnahmegrundlage: Eine unbemerkte
Änderung am Vertrag würde alle vier Live-Funktionen gleichzeitig beschädigen.

**Zwei Zeitgeber statt einem.** Der schnelle fragt die Pulsdatei
(`frageDateiAb()`), der bestehende wird zum Herzschlag:

| Stufe | Takt | Aufgabe |
|---|---|---|
| **1 — Pulsdatei** | ~2 s | vier Signaturen, kein PHP |
| **0 — Herzschlag** (die REST-Route) | ~60 s | Sitzung prüfen, Takt und Dateiadresse nennen, veraltete Datei reparieren |
| **2 — Inhalte** | bei Bedarf | unverändert die bestehenden Endpunkte |

Die Basis des Herzschlags ist `Math.max(herzschlag, takt)`. Das `Math.max()`
ist nicht kosmetisch: Ein Betrieb mit `cbd_klassenpuls_takt = 300` soll durch
den Dateimodus nicht plötzlich **häufiger** abfragen als eingestellt.

**Die Signaturübernahme liegt in `uebernehmeSignaturen()` — eine Funktion für
beide Quellen.** Zwei Kopien wären zwei Gelegenheiten, Regel 1 („die erste
Antwort meldet nichts") unterschiedlich auszulegen. `verarbeiteDatei()`
übersetzt nur die Form der Datei (klassenweit, mit `seiten`-Abbildung) in die
flache Form, die die Route liefert.

**Der Takt kommt weiterhin ausschließlich aus der Route.** Das Feld `takt` in
der Pulsdatei wird gelesen, aber **nicht verwendet** — eine Autorität, nicht
zwei.

#### Der Dateitakt streut nur nach oben, der REST-Takt um den Wert herum

`dateiIntervallMs()` rechnet `taktDatei * 1000 * (1 + Zufall * 0,5)`, bei
Vorgabe 2 s also gleichverteilt 2000–3000 ms. **Bewusst nicht die Formel des
REST-Takts** (`0,75 + Zufall * 0,5` plus Klemmung): Beim kleinen Dateitakt
würde deren Untergrenze ständig erreicht, und dann landet rund die Hälfte
aller Planungen exakt auf dem Minimum — genau die Entzerrung fällt damit weg,
die die Streuung bewirken soll. Das ist der Bestandsbefund **B10** aus
`AP-1.rev` des Vorgängervorhabens, hier von Anfang an vermieden. Die Klemmung
`DATEI_INTERVALL_MIN_MS` bleibt reine Absicherung und greift nie.

#### Die Rückfallkette — der Grund, warum das ohne Risiko ist

**Drei** Fehlschläge in Folge schalten den Dateimodus für diesen Seitenaufruf
ab. Alle drei Fehlerarten münden in `behandleDateiFehler()`:

| Fehlerart | Weg |
|---|---|
| HTTP-Fehler (404 …) | `!antwort.ok` → `Promise.reject` |
| unlesbares JSON | `antwort.json()` lehnt ab |
| Netzfehler | `fetch()` lehnt ab |

Danach kehrt der Herzschlag auf `takt` zurück, und der Klassenmodus verhält
sich wie vor dem Vorhaben — **nur wieder langsamer, nie gar nicht**. Der
Rückfall meldet sich **einmal** mit `console.warn`, bewusst **nicht** hinter
`window.cbdDebug`: Sonst fiele der Ausfall des schnellen Wegs niemandem auf.

Anders als beim Rückzug aus Regel 3 wird hier **nicht verlangsamt, sondern
aufgegeben** — eine Datei ist entweder da oder nicht.

Am Testserver scharf geprüft: Pulsdatei umbenannt → im Apache-Zugriffsprotokoll
stehen **genau drei** HTTP 404, danach 42 Sekunden lang kein weiterer Abruf,
und der Herzschlag sprang von 61 s auf 12,4 s zurück.

#### Zwei Fälle, in denen `seite`/`tafel` NICHT aus der Datei kommen

1. **`seiten_unvollstaendig === true`** — die Klasse überschreitet die
   serverseitige Obergrenze, der Schlüssel `seiten` fehlt dann ganz
   (weglassen statt kürzen).
2. **Die aktuelle `seiteId` hat keinen Eintrag in `seiten`** — für diese Seite
   existiert noch kein Zeichnungsdatensatz.

In beiden Fällen zieht der nächste Herzschlag die Werte nach. **Ein Ersatzwert
wäre hier falsch:** Er müsste zeichengleich zu dem sein, was die Route für
eine leere Menge berechnet, und jede Abweichung ließe die Signatur dauerhaft
zwischen beiden Quellen hin- und herspringen — jeder Sprung kostet einen
Stufe-2-Abruf.

Ein fehlendes Feld wird gar nicht erst in die Übergabe aufgenommen. So bleibt
die `hasOwnProperty`-Prüfung in `uebernehmeSignaturen()` zeichengleich zum
Bestand, und eine beschädigte Datei kann eine bereits bekannte Signatur nicht
mit `undefined` überschreiben — was die **nächste** echte Änderung
verschluckt hätte.

#### Prüfharnisch für den Client

`node tools/test-klassenpuls-js.js` — **69 Prüfungen** ohne Browser, ohne
jsdom, ohne npm. Gruppe A fährt die ausgelieferte Datei in einem
`vm`-Kontext über ihre öffentliche Schnittstelle, Gruppe B schneidet
`uebernehmeSignaturen()` und `verarbeiteDatei()` heraus (von außen nicht
erreichbar), Gruppe C ersetzt `setTimeout` durch eine **virtuelle Uhr** —
anders sind zwei Zeitgeber im Verhältnis 1:25 nicht in ihrer echten
Verschränkung prüfbar, ohne minutenlang zu warten.

**Der Kopfkommentar listet die 20 tragenden Mutationen**, gegen die der
Harnisch geprüft ist. Wer ihn erweitert, sollte das wiederholen: Beim Bauen
haben drei Prüfungen genau daran versagt — eine war ein Münzwurf (die falsche
Streuformel überlappt die richtige zur Hälfte), eine prüfte den falschen
Zustand, eine prüfte gar nichts.

### Beim Kommentieren von `class-cbd-klassenpuls.php` beachten

**Die Wächter der Gruppe D in `tools/test-klassenpuls.php` sind textbasiert
und lesen den Quelltext samt Docblocks.** Die von ihnen verbotenen
Zeichenfolgen dürfen deshalb auch in Kommentaren nicht wörtlich vorkommen —
sonst schlägt der Wächter an, obwohl der Code in Ordnung ist. Der Bestandscode
hält diese Regel seit je stillschweigend ein (er umschreibt die Begriffe);
seit diesem Vorhaben steht sie als ausdrückliche Warnung in der Datei.

Einzige Ausnahme ist **D7**, der seit AP-1.2 auf dem per `token_get_all()`
kommentarfrei gemachten Quelltext arbeitet — er war ursprünglich so
spezifiziert, dass er nie hätte grün werden können, weil die Klasse in zwei
Bestandskommentaren zu Recht beschreibt, dass das Gate die Anfrageparameter
selbst liest.

### Prüfharnisch

`php tools/test-klassenpuls.php` — **41 Prüfungen** ohne WordPress, in sechs
Gruppen (A `baue_signatur()`, B `takt()`, C Konstanten/Registrierung, D
Wächter, E Adresse und Pfad, F Inhalt und Schreiben). Entstanden nach TDD:
roter Stand zuerst (22 grün / 19 rot), danach grün.

**Zwei Schein-Grün-Fallen wurden beim Bauen gefunden und beseitigt** — beide
hätten eine Prüfung geliefert, die gar nicht hätte fehlschlagen können:

1. F7 war grün, bevor es etwas zu prüfen gab: Ohne Pulsverzeichnis findet
   `glob()` trivialerweise keine Zwischendatei. Das Vorhandensein des
   Verzeichnisses ist jetzt **Teil der Bedingung**.
2. `dirname()` auf einen Fehlertext ergibt `'.'` — das aktuelle Verzeichnis,
   das immer existiert. Der geprüfte Pfad kam aus dem Hilfsaufruf, der bei
   fehlender Methode eine Zeichenkette zurückgibt. Der Pfad wird jetzt gegen
   `wp_upload_dir()['basedir']` plausibilisiert.

### Zwei Fallen beim Prüfen am lebenden WordPress

Beide haben während dieser Phase Zeit gekostet und sehen wie Codefehler aus:

1. **`$wp` ist das globale WordPress-Objekt.** Ein Prüfskript, das eine eigene
   Variable `$wp` auf globaler Ebene setzt, überschreibt es — WordPress stirbt
   dann an `Call to a member function add_query_var() on string`.
2. **`CBD_Classroom_Gate::sitzung()` merkt sich ihr Ergebnis für die Dauer der
   Anfrage.** Das ist richtig so: Eine HTTP-Anfrage hat genau eine Sitzung.
   Mehrere Fälle in **einem** CLI-Prozess zu prüfen geht deshalb nur mit
   `CBD_Classroom_Gate::sitzung_vergessen()` dazwischen — ohne das antwortet
   jeder weitere Fall mit der zuerst geprüften Sitzung und sieht fälschlich
   wie ein Sicherheitsloch aus.

### Phase 3: Einstellung, Messung, Feinschliff (`AP-3.1`–`AP-3.doc`, seit 2026-09-18)

Phase 3 fügt dem Vorhaben **keine neue Mechanik** hinzu. Sie macht den
Dateitakt einstellbar, misst den Nutzen auf der echten Maschine und behebt
eine Verhaltensschwäche, die erst durch den schnellen Takt sichtbar wurde.

#### Die zweite Einstellung — und ihre Rangfolge zur Notbremse

| Option | Feld im Backend | Vorgabe | Bereich | 0 bedeutet |
|---|---|---|---|---|
| `cbd_klassenpuls_takt` | „Live-Aktualisierung (Sekunden)" | 10 | 5–300 | **Notbremse:** der ganze Klassenpuls ist aus |
| `cbd_klassenpuls_takt_datei` | „Schneller Takt (Sekunden)" | 2 | 1–60 | nur die **Pulsdatei** ist aus, der REST-Takt läuft weiter |

**Die Rangfolge ist an drei unabhängigen Stellen gesichert, nicht bloß
verabredet** (vom Review `AP-3.rev` im Quelltext nachvollzogen):

1. `class-cbd-klassenpuls.php:371` — bei `takt() <= 0` wird `takt_datei` in
   der Antwort auf **0 gezwungen**;
2. `:360-368` — die Dateiadresse verlässt den Server gar nicht erst;
3. `class-cbd-classroom.php:1954` und `:2222` — `klassenpuls.js` wird bei
   Takt 0 nicht eingereiht. Das sind die **einzigen zwei**
   `wp_enqueue_script`-Aufrufe für dieses Handle im ganzen Repository.

Hinzu kommt serverseitig `schreibe_pulsdatei()` (`:1019-1022`): Bei Takt 0
kehrt sie zurück, **bevor** Pfad und Verzeichnis überhaupt bestimmt werden —
es entsteht nicht einmal das Verzeichnis. **Die zweite Option kann die erste
also nicht aushebeln.** Beide Sanitizer nehmen das deutsche Komma an
(`1,5` → 2), weil eine Eingabe wie `1,5` sonst stillschweigend zu 1 würde.

#### Die Entscheidung aus `AP-3.2`: getrennte Mindestabstände je Grund

Auf **gesperrten** Seiten lädt der Klassenmodus die Seite neu, statt Teile
nachzuziehen — und ein `MINDESTABSTAND_MS` von 60 Sekunden verhindert, dass
das Zeichnen der Lehrperson beim Schüler einen Neulade-Sturm auslöst. Unter
dem schnellen Takt wurde daraus ein Widerspruch: **Eine Freigabe, die in die
Sperrzeit fiel, wartete gemessene 55 750 ms** — das Ziel „unter 10 Sekunden"
war unerfüllbar, egal wie schnell die Pulsdatei bemerkt wurde.

Umgesetzt ist daher **Option 3: ein eigener, kürzerer Abstand je Grund** —
`ABSTAND_FREIGABE_MS = 5000` neben dem unveränderten `MINDESTABSTAND_MS =
60000`, und `ladeNeu()` wählt nach dem Grund des **neuen** Ereignisses. Damit
das auch dann greift, wenn schon ein Tafelbild-Zeitgeber läuft, wird ein
späterer Zeitgeber **vorgezogen**.

| Fall | vorher | nachher |
|---|---|---|
| Freigabe in der Sperrzeit (kopflos) | 55 750 ms | **750 ms** |
| dieselbe Freigabe im echten Browser | ≈ 58 500 ms | **3757 ms** |
| schlechtester Fall (kopflos) | 60 250 ms | **5250 ms** |
| Tafelbild nach einer Freigabe (**Gegenbeweis**) | 60 250 ms | **60 250 ms** |

Die letzte Zeile ist die wichtigste: **Der Neulade-Schutz beim Zeichnen ist
unangetastet.** Nur Freigaben sind schnell geworden. Warum 5 s und nicht 10:
Der zurückgestellte Zeitgeber feuert nach `rest + 250 ms`, dazu kommen bis zu
3 s Dateitakt — in Summe unter 8,5 s. Mit 10 s wären es rund 13 s gewesen.
**Diese Reserve ist im Harnisch festgeschrieben** (`BUDGET_MS = 10000 −
DATEI_TAKT_MAX_MS`); wer den Dateitakt im Backend hochsetzt, verbraucht mehr
davon, und die Zusicherung gilt dann nicht mehr — sie gilt für die Vorgabe.

#### Die Kernzahlen (`docs/messung-pulsdatei.md`, auf der **Produktivseite**)

| | REST-Route | Pulsdatei |
|---|---|---|
| Median roh | 64,3 ms | 26,7 ms |
| abzüglich Netzweg (24,2 ms aus der 304-Messung) | **≈ 40,1 ms** | **≈ 2,5 ms** |

**Faktor ≈ 16; betrieblich zählt die Differenz: rund 40 ms gesparte PHP-Zeit
je vermiedenem Routenaufruf.** Eine unabhängige Nachmessung des Reviews mit
anderem Werkzeug bestätigt die Größenordnung (59,8 gegen 21,3 ms Median).

Betriebsfall **eine Klasse, 25 Schüler**: REST-Anfragen sinken von 2,5/s auf
**0,42/s**, die PHP-Last von ≈ 100 auf **≈ 17 ms je Sekunde** — rund ein
Sechstel. Dafür kommen 12,5 statische Abrufe/s hinzu, die kein PHP kosten.
Die Sättigungskurve erreichte **767 Anfragen/s ohne einen einzigen
Fehlschlag auf 265 Anfragen**; der Drei-Klassen-Fall (37,5 Abrufe/s) liegt
bei **5 %** davon. **Wo der Knick liegt, sagt die Messung nicht** — die
Obergrenze 25 ist eine Auflage des Betreibers, keine gemessene Grenze.

#### Prüfharnisch der Phase 3

`node tools/test-classroom-abstand.js` — **13 Prüfungen** ohne Browser gegen
die **ausgelieferte** `classroom-page-filter.js`. `ladeNeu()` wird
herausgeschnitten und gegen eine **virtuelle Uhr** gefahren; die Frage ist
reine Zeitarithmetik, eine Minute echtes Warten je Durchgang wäre teuer und
ungenauer. Die Konstanten liest er aus der Quelle, statt sie zu wiederholen.
`CBD_FILTER_DATEI=<pfad>` lässt ihn gegen eine Kopie laufen, damit
Mutationen die Originaldatei nicht anfassen.

**Drei Prüfungen tragen mehr als die übrigen:**

- **Fall `G` ist der Gegenbeweis** — ein Tafelbild wartet weiterhin rund 60 s.
  Ohne ihn wäre auch ein Harnisch grün, der jeden Abstand abgeschafft hat.
- **Fall `D2` verdankt sich der Mutationsprobe:** Ohne ihn überlebte das
  Entfernen des Zeitgeber-Vorziehens, obwohl eine Freigabe dann weiterhin bis
  zu eine Minute gewartet hätte.
- **Prüfung `0b` und das `BUDGET_MS` in `C`/`D2`/`F` verdanken sich dem
  Review:** Vorher ließ sogar `ABSTAND_FREIGABE_MS = 9700` alle Prüfungen
  grün, obwohl das 10-Sekunden-Kriterium dann gerissen wäre — der Harnisch
  rechnete nur die Wartezeit im JavaScript, nicht die bis zu 3 s des
  Dateitakts davor.

#### Betriebsempfehlung: den Aufräumdurchlauf an einen KAS-Cronjob hängen

`raeume_auf()` (aus `AP-1.7`) entfernt verwaiste Pulsdateien einmal täglich
über `wp_schedule_event()`. **WordPress' eigener Zeitplan hängt an
Seitenaufrufen** — auf einer Seite, die nachts und in den Ferien niemand
aufruft, läuft er schlicht nicht. Cronjobs sind im Tarif verfügbar
(`docs/voraussetzungen-kas.md`, Frage 2). **Empfohlen, aber nicht
erzwungen:** im KAS einen täglichen Aufruf von `wp-cron.php` einrichten und
in der `wp-config.php` `DISABLE_WP_CRON` setzen. Ohne das ist nichts kaputt —
verwaiste Dateien enthalten nur Prüfsummen und werden beim nächsten Aufruf
mitgeräumt; es ist eine Empfehlung zur Zuverlässigkeit, **keine
Codeänderung**.

### Bekannte, bewusst akzeptierte Einschränkungen

Aus dem unabhängigen Review `AP-1.rev` (0 kritisch, 3 mittel, 5 gering — die
mittleren betrafen Buchführung und Testumgebung, nicht den Produktivcode):

1. **Zwei der acht Auslösestellen feuern ohne Prüfung des
   Datenbank-Rückgabewerts** — `ajax_save_drawing()` und
   `ajax_set_behandelt()`. **Bewusst nicht behoben:** Beide Methoden haben
   **gar keinen Fehlerpfad**, sie antworten seit jeher unbedingt mit
   `wp_send_json_success()`. Eine Rückgabewertprüfung wäre eine Änderung an
   Bestandscode. Die Fehlerrichtung ist harmlos: Wäre das Schreiben
   fehlgeschlagen, hätte sich die Datenbank nicht geändert — die Signaturen
   wären identisch, die Datei würde mit gleichem Inhalt neu geschrieben, der
   Browser sähe nichts. **Eine verpasste Meldung wäre teuer, eine überflüssige
   kostet einen Dateischreibvorgang.**
2. **Der Wächter D7 deckt nur die Zeichenfolge `$_GET` ab.** Ein indirekter
   Anfragezugriff (`$_REQUEST`, `$_COOKIE`, `filter_input(INPUT_GET, …)`,
   `$GLOBALS['_GET']`, variable Variablen) ginge daran vorbei. Alle fünf
   wurden im Review von Hand geprüft — 0 Treffer —, sind aber ungewacht.
   Kandidat für ein `D9` in einer Folgephase.
3. **Die Capability-URL bleibt nach Sitzungsende gültig.** Inhalt sind
   ausschließlich Prüfsummen; eine Rotation von `wp_salt('auth')` entwertet
   alle Adressen, und `raeume_auf()` entfernt die toten Dateien dann.
4. **Eine übersehene oder umgangene Schreibstelle verzögert die
   Aktualisierung um bis zu 120 Sekunden**, bis der Herzschlag repariert.
   Nie länger — das ist die Eigenschaft, die den Entwurf tragfähig macht.
5. **Eine Seite ohne Zeichnungsdatensatz wird erst über den Herzschlag
   aktualisiert**, nicht über die Pulsdatei: Ihre `seiteId` hat dort keinen
   Eintrag, und ein Ersatzwert ist ausgeschlossen (siehe „Zwei Fälle" oben).
   Die Verzögerung beträgt damit bis zu einen Herzschlag, also rund 60
   Sekunden — betrifft ausschließlich die **erste** Freigabe auf einer bis
   dahin unberührten Seite.

Aus dem unabhängigen Review `AP-2.rev` (0 kritisch, 1 mittel, 7 gering, 2
Prozessnotizen; alle geringen in `AP-2.fix1` abgearbeitet):

6. **Auf normalen Seiten ist die Stufe-2-Last ungebremst.** Der Zweig für
   nicht reduzierte Seiten in `classroom-page-filter.js` hängt `'seite'` und
   `'tafel'` direkt an `aktualisiere()` bzw. `aktualisiereTafelbilder()` —
   ohne Mindestabstand, ohne Entprellen. Jede gesehene Änderung kostet einen
   `cbd_get_page_classroom_data` und damit einen vollständigen
   WordPress-Bootstrap. **Gemessen:** 20 Tafelbild-Speicherungen in 60
   Sekunden ergeben **20** Stufe-2-Aufrufe im schnellen Takt gegen **9** im
   Rückfalltakt von 10 Sekunden. PHP je Schüler und Minute bei durchgehendem
   Zeichnen rund **21** gegen **15** vorher; im Regelfall dagegen **1** gegen
   **6**. **Nicht in Phase 2 behebbar**, weil die Bremse in einen der vier
   Abonnenten gehört, die das Vorhaben nicht anfassen darf — der Befund liegt
   bei Phase 3. Auf **reduzierten** Seiten greift `MINDESTABSTAND_MS`: dort
   bleibt es bei **einer** Neuladung je Minute, auch unter dem schnellen
   Takt.
7. **Die erwarteten HTTP-304-Antworten treten nie auf.** Der Browser fragt
   die Pulsdatei nicht bedingt ab (137 × 200 gegen 4 × 304 im
   Zugriffsprotokoll, alle vier 304er von `curl`). Der Server beherrscht den
   bedingten Abruf einwandfrei — `If-Modified-Since` **und**
   `If-None-Match`, auch mit `Cache-Control: max-age=0`. Vier Erklärungen
   sind gemessen und ausgeschlossen (`credentials` in drei Varianten, ein
   fehlender `Cache-Control`-Kopf, `cache: 'default'` — das liefert eine
   veraltete Datei aus dem Zwischenspeicher und scheidet aus). **Die Ursache ist
   seit dem 2026-09-18 bekannt und auf der Produktivinstallation gemessen**
   (im Zuge von `NW-1`): Apache hängt beim Komprimieren ein Suffix an den
   ETag (`"49-65bc198c1beaa-br"`), vergleicht ein `If-None-Match` aber gegen
   den **unsuffigierten** Wert. Ein Browser schickt pflichtgemäß genau den
   ETag zurück, den er bekommen hat — also den mit `-br` — und bekommt
   deshalb **nie** eine 304. Am selben Server nachgemessen:

   | gesendeter Bedingungskopf | Antwort |
   |---|---|
   | `If-None-Match` wie geliefert (`…-br`) | **200**, voller Rumpf |
   | `If-None-Match` ohne `-br`-Suffix | **304**, leerer Rumpf |
   | `If-Modified-Since` | **304**, leerer Rumpf |

   Der Server beherrscht bedingte Abrufe also einwandfrei; es ist die
   ETag-Verstümmelung der Komprimierung, die sie für einen Browser
   unerreichbar macht. Wer es je beheben will, tut das serverseitig in der
   `.htaccess`, indem er das Suffix aus `If-None-Match` entfernt, bevor
   Apache vergleicht — **nicht** im Plugin. `cache:
   'no-cache'` bleibt richtig: Nur es schließt eine veraltete Antwort aus.
   Folgen hat es keine — 128 Byte Körper, und serverseitig kostet eine 200
   auf eine statische Datei dasselbe wie eine 304.
8. **Der Klassenmodus zeigt dem Schüler weiterhin Lücken in den
   Blocknummern** (etwa 1 und 5 statt 1 und 2). `CBDRenumberBlocks()` zählt
   in Dokumentreihenfolge, nicht nach Sichtbarkeit. Vorbestehend und
   dokumentierte Absicht: Eine sichtbarkeitsabhängige Nummerierung würde die
   Nummern beim Schüler **live verschieben**, während die Lehrperson mündlich
   eine Nummer nennt.
9. **Der Term `erstanfrageErledigt &&` in der Feuerbedingung ist heute
   redundant** — `signaturen` und `erstanfrageErledigt` werden nur gemeinsam
   zurückgesetzt, weshalb der zweite Term jede Erstsichtung allein blockt. Er
   bleibt als Vorsorge stehen und wird wieder tragend, sobald jemand eine der
   beiden Marken einzeln zurücksetzt; die Prüfungen A9/A9b des
   Client-Harnischs halten genau diese Voraussetzung fest.

Aus dem unabhängigen Review `AP-3.rev` (0 kritisch, 1 mittel, 11 gering;
Urteil **auslieferbar**; die behebbaren Befunde sind in `AP-3.fix1`
abgearbeitet):

10. **Einschränkung 6 bleibt nach Phase 3 offen.** Die Bremse für die
    Stufe-2-Last gehört auf **normale** Seiten, Phase 3 hat aber nur
    **gesperrte** angefasst. Das Review hat das ausdrücklich bestätigt. Wer
    sie angeht, ändert `classroom-page-filter.js` im `else`-Zweig von
    `verdrahteKlassenpuls()` — und braucht dafür ein eigenes Vorhaben, weil
    dort ein Abonnent hängt.
11. **Auf gesperrten Seiten sind bei dichten Freigaben jetzt bis zu 12
    Neuladungen je Minute möglich** (vorher 1). Das ist die gewollte Kehrseite
    von `ABSTAND_FREIGABE_MS = 5000` und betrifft **nur** Freigaben: Für das
    Zeichnen gilt unverändert eine Neuladung je Minute, im Harnisch als Fall
    `G` gegenbewiesen. Eine Lehrperson, die zwölfmal in einer Minute eine
    Freigabe umschaltet, ist der Ausnahmefall, für den das gilt.
12. **Springt die Uhr zur Laufzeit zurück** (NTP-Korrektur, Zeitumstellung,
    Nutzer), hält die Zusicherung „unter 10 Sekunden" nicht: `verstrichen`
    ist negativ, `rest` wird auf den vollen Abstand geklemmt, und die
    Freigabe erscheint erst, wenn die Uhr aufgeholt hat. **Bestand** — der
    Kommentar an `classroom-page-filter.js:616-618` nennt die Richtung
    ausdrücklich als bewusst vorsichtig gewählt. Phase 3 verstärkt es
    insofern, als die Warteschleife für `'freigabe'` jetzt alle 5,25 s statt
    alle 60,25 s läuft — rund 11,5-mal häufiger. **Folgen: keine.** Kein
    Netzverkehr, kein Neuladen, nur ein Zeitgeberzyklus und eine
    Debug-Zeile. Beim **Laden** fängt `stelleWiederaufnahmeHer()` den Fall
    korrekt ab (`:1068`).
13. **Eine Array-Eingabe erzeugt eine PHP-Warnung.**
    `cbd_sanitize_klassenpuls_takt_datei(array('1'))` meldet „Array to string
    conversion" und gibt dann korrekt die Vorgabe zurück. Der Zwilling
    verhält sich identisch — **das Bestandsmuster wurde getreu kopiert, wie
    der Plan es verlangte.** Erreichbar nur mit gültigem Nonce und
    `manage_options` über `?klassenpuls_takt_datei[]=1`; das Ergebnis bleibt
    in jedem Fall ein gültiger Wert. Bemerkenswert nur, weil
    `CBD_Klassenpuls::liefere_puls()` (`:324-328`) genau diese Eingabeform
    mit `is_scalar()` abfängt — das Projekt kennt die Klasse also.


## Debugging-Konventionen

- **PHP:** Informations-Logs laufen über klasseneigene `debug_log()`-Helper
  bzw. `if (defined('WP_DEBUG') && WP_DEBUG)`-Gates. Echte Fehlerfälle
  (Failed/Error) loggen bewusst ungegatet via `error_log()`.
- **JavaScript (Frontend + Admin):** Alle `console.log`-Ausgaben sind hinter
  `window.cbdDebug` gegated. Zum Aktivieren in der Browser-Konsole:
  `window.cbdDebug = true` (dann Aktion wiederholen). `console.error/warn`
  bleiben immer aktiv.
- **Render-Schutz:** `CBD_Block_Registration::render_block()` fängt Throwables
  pro Block — ein kaputter Block wird mit HTML-Kommentar übersprungen statt
  die Seite mit HTTP 500 abzubrechen; die Fundstelle steht im PHP-Error-Log.
- **Betriebsregel für temporäre Testskripte/Bootstrap-Hilfen** (aus dem
  Vorhaben „Live-Aktualisierung im Klassenmodus" abgeleitet, `AP-4.doc`):
  Ein Skript, das kurzzeitig `wp-load.php` einbindet, um einen Test
  vorzubereiten oder Testdaten anzulegen, gehört **nie** in die
  WordPress-Wurzel und **nie** nach `wp-content/mu-plugins/` — beides macht
  es entweder über HTTP erreichbar (oft ohne eigene Autorisierungsprüfung)
  oder lässt es bei jedem Seitenaufruf ungefragt mitlaufen. Es gehört in ein
  projektfremdes Scratchpad-Verzeichnis und wird von dort ausschließlich per
  PHP-CLI ausgeführt (`php script.php`), nie über den Browser aufgerufen.
  **Die Entfernung nach getaner Arbeit ist nachzuprüfen (`ls`/`find` mit
  leerem Ergebnis), nicht nur zu behaupten.** In diesem Vorhaben musste der
  Orchestrator aus genau diesem Grund wiederholt nacharbeiten: ein
  mu-plugin mit `determine_current_user`-Bypass, sechs ungeschützte
  Testskripte im Webroot mit datenbankändernden `?do=`-Aktionen ohne
  Autorisierungsprüfung und eine Testklasse samt Abhängigen — teils, obwohl
  deren Entfernung zuvor bereits als erledigt gemeldet worden war.

## Important Files

### Core PHP Files
- `container-block-designer.php` - Main plugin file, bootstrap
- `includes/class-service-container.php` - Dependency injection container
- `includes/class-cbd-block-registration.php` - Block registration logic (lines 51-80 for registration flow, 545-883 for rendering)
- `includes/class-cbd-style-loader.php` - Dynamic CSS generation
- `includes/class-cbd-admin.php` - Admin interface controller
- `includes/class-cbd-ajax-handler.php` - AJAX endpoint handler
- `includes/Database/class-schema-manager.php` - Database schema management
- `includes/class-latex-parser.php` - LaTeX math formula parsing (lines 114-170 for parsing logic)

### JavaScript Files
- `assets/js/block-editor.js` - Gutenberg block editor integration
- `assets/js/interactivity-store.js` - WordPress Interactivity API integration (modern)
- `assets/js/interactivity-fallback.js` - jQuery-based fallback for interactive features
- `assets/js/floating-pdf-button.js` - Floating PDF export button
- `assets/js/latex-renderer.js` - LaTeX rendering with KaTeX
- `assets/js/html2pdf-loader.js` - PDF export functionality loader (älterer Weg; der Regelweg ist `assets/js/pdf-server-side.js`, ausgelöst über `assets/js/floating-pdf-button.js`)

### Admin Templates
- `admin/blocks-list.php` - Block management list view
- `admin/new-block.php` - Block creation form
- `admin/edit-block.php` - Block editing interface
- `admin/settings.php` - Plugin settings page
- `admin/import-export.php` - Import/export functionality

## Known Issues & Technical Debt

1. **Double Rendering Prevention:** Frontend renderer (`CBD_Consolidated_Frontend`) disabled to prevent conflicts with block registration system (lines 114-118, 244-247 in main plugin file)

2. **Block Isolation:** Nested container blocks are isolated to prevent interference (v2.7.7 fix)

3. **iOS Screenshot Compatibility:** Special handling for iOS devices documented in `IOS-SCREENSHOT-STRATEGY.md`

4. **PHP 8 Compatibility:** Compatibility layer in `includes/php8-wordpress-compatibility.php`

5. **LaTeX Parser Integration:** ~~LaTeX formulas parsed in `CBD_Block_Registration::render_block()` at line 850-853~~ — **überholt seit 3.1.88.** Das Parsen läuft nicht mehr im Block-Renderer, sondern global über zwei Filter, die `CBD_LaTeX_Parser` in seinem Konstruktor registriert: `render_block` (Priorität 5) für jeden Block und `the_content` (Priorität 11) als Sicherheitsnetz. `class-cbd-block-registration.php` sagt das an der alten Fundstelle inzwischen selbst („LaTeX parsing is now handled globally via render_block filter"). Vollständige Beschreibung im Abschnitt **„LaTeX-Formeln: Renderpfad und Wiederholrendern"**.

## Database Migrations

Managed by `CBD_Schema_Manager`:
- Current DB version: 3.1.61 (Konstante `CBD_Schema_Manager::DB_VERSION`)
- Migration history stored in `cbd_db_version` option
- Migrations run automatically on plugin activation/update
- Manual migration: `CBD_Schema_Manager::run_migrations()`

## Security Considerations

- Nonces required for all AJAX requests
- Capability checks via custom capabilities (cbd_edit_blocks, cbd_admin_blocks)
- SQL queries use `$wpdb->prepare()` for prepared statements
- Direct file access prevented via `ABSPATH` checks
- Upload directory protected with `.htaccess`

## Testing

- Test files should be in `tests/` directory (PSR-4: `ContainerBlockDesigner\Tests\`)
- Run tests via `composer test` (PHPUnit)
- Manual testing workflow:
  1. Create test block in admin
  2. Add block to page in editor
  3. Preview/publish page
  4. Test frontend features (collapse, copy, screenshot, numbering)
  5. Verify styles applied correctly

## Git Workflow

Current branch: `main` (also the main branch for PRs)

Recent fixes:
- v2.7.6: Numbering shows only top-level blocks
- v2.7.7: Fixed nested container block isolation
- v2.7.7: Repaired copy text and screenshot functions

## Additional Documentation

- **`reference_file_map.md`** — Datei-Map des Plugins: welche Datei wofür
  zuständig ist, inklusive der drei toten CSS-Dateien und der Hinweise zum
  ZIP-Bau. Navigationshilfe; die fachlichen Details stehen in dieser Datei.

  **Vor dem Schreiben in eine Datei-Map lesen — eine stille Falle.** GFM
  zerlegt eine Tabellenzeile an **jeder** nicht maskierten Pipe. Auch an
  einer, die in Backticks steht: Die Tabellenzerlegung läuft **vor** der
  Inline-Auswertung, ein Code-Span schützt hier nichts. Zellen jenseits der
  Spaltenzahl der Kopfzeile werden anschließend **ersatzlos verworfen** —
  ohne Warnung, ohne Lücke im Layout. Wer in einer zweispaltigen Tabelle ein
  Code-Beispiel wie `implode('|', …)` oder `a || b` notiert, hat damit den
  Rest der Zeile unsichtbar gemacht. **An der Datei selbst sieht man nichts**,
  im Editor steht alles da; aufgefallen ist es beide Male nur, weil ein frisch
  angehängter Absatz auf GitHub spurlos fehlte. Zweimal an der echten
  GitHub-Darstellung gemessen, nicht am Parser: erst **20 669** Zeichen in
  einer einzigen Zeile (AP-3.2 aus `PLAN-Schneller-Klassenpuls.md`), dann
  **30 150** in elf weiteren — zusammen rund ein Viertel der Datei. Die
  größte Zeile (`pdf-server-side.js`) zeigte 1 334 statt 17 748 Zeichen.

  **Die Regel beim Schreiben:**

  1. Pipe im Zelleninhalt → als `\|` maskieren. GFM ersetzt `\|` **vor** der
     Inline-Auswertung durch `|`; die Maskierung wirkt deshalb auch innerhalb
     von Backticks, wo ein Backslash sonst nichts bedeutet.
  2. Mehr Zellen, als die Kopfzeile Spalten vorsieht → den überzähligen
     Inhalt in den **Flusstext der letzten gültigen Zelle** holen, **nicht**
     löschen. Der Text ist Dokumentation, keine Formatierung.
  3. Backticks paarweise halten. Ein einzelner öffnet einen Code-Span, der
     den Rest der Zeile verschluckt — derselbe stille Fehler, andere Ursache.

  **Achtung, im Fließtext gilt Regel 1 NICHT.** Die Ersetzung von `\|` ist
  eine Eigenheit der Tabellenzerlegung. Außerhalb einer Tabelle bleibt der
  Backslash in einem Code-Span sichtbar stehen, und eine rohe Pipe ist dort
  ohnehin harmlos. Wer einen Absatz *über* die Regel schreibt, notiert die
  Beispiele also mit roher Pipe.

  **Geprüft wird das von `tools/test-datei-map-pipes.js`** (13 Prüfungen,
  Aufruf: `node tools/test-datei-map-pipes.js`). **Nach jeder Änderung an
  einer Datei-Map laufen lassen** — die Falle ist am Ergebnis nicht zu sehen,
  nur am Harnisch. Er prüft die Zellzahl gegen die Kopfzeile in beide
  Richtungen, Pipes in Code-Spans, verworfene Zeichen und die
  Backtick-Paarigkeit; **Fall F ist der Gegenbeweis** an einer erfundenen
  Tabelle, ohne den auch ein Harnisch grün wäre, der die Zerlegungsregel gar
  nicht nachbildet. Fünf tragende Mutationen sind gemessen, alle fünf sterben.

  Mit `CBD_MAP_DATEI=<pfad>` prüft derselbe Harnisch **jede** Datei-Map des
  Projekts — die Regel gilt für alle drei gleichermaßen. Stand 2026-09-18:
  CDB-Designer und Theme grün, `Plugins/Eigene WP Blocks/reference_file_map.md`
  **rot** (Zeile zu `blocks/summary-block/view.js`: die Liste der verbotenen
  Dateinamenzeichen enthält eine rohe Pipe, 101 Zeichen fallen weg). Das liegt
  in einem anderen Repository und ist dort zu beheben.

- **`docs/VERBESSERUNGSPLAN.md` bis `-4.md`** — Review-Runden 2026-07 über das
  gesamte Website-Projekt (CDB, Modular-Plugin, Theme): 42 Arbeitspakete mit
  Problem, Fundstelle, Lösung, Verifikation und Erledigt-Status; inkl.
  dokumentierter Entscheidungen (Buttons folgen Feature-Flags, PHP 7.4 bleibt,
  keine CDN-Einbindungen).
- **`docs/AENDERUNGEN-UND-UPLOAD.md`** — verständliche Gesamtübersicht der
  Änderungen + Upload-/Recovery-Anleitung.
- **`docs/archiv/`** — historische Status-/Implementierungsnotizen früherer
  Entwicklungsphasen (nicht mehr gepflegt, teils veraltet — siehe README dort).
