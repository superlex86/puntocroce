# Punto Croce Web

Un'applicazione web leggera, moderna e totalmente client-side per creare, modificare e convertire immagini in schemi per punto croce con tavolozza colori DMC.

Il progetto è ottimizzato per essere ospitato gratuitamente su **GitHub Pages**. Nel nostro caso è possibile trovarlo su:
[https://superlex86.github.io/puntocroce/](https://superlex86.github.io/puntocroce/)

## 🚀 Caratteristiche

* **Editor Griglia Grafico con Righelli**:
  * Disegno su Canvas con griglia guidata ed evidenziazione visiva ogni 10 punti.
  * Righelli graduati su tutti e 4 i lati dell'area di lavoro per un conteggio rapido dei punti.
  * Controlli di zoom integrati (`+`, `-`, reset/fit automatico allo schermo).
  * Gestione personalizzata delle dimensioni della griglia (fino a 10.000 punti totali).
* **Modalità di Visualizzazione Punti**:
  * **Quadratini pieni**: Anteprima a blocchi di colore pulita e uniforme.
  * **Croci colorate**: Visualizzazione realistica a crocette (spessore di linea a 3px e tratti arrotondati).
* **Modalità di modifica dello schema**: la barra flottante in basso a destra, a sinistra dei controlli zoom, offre **Aggiungi**, **Rimuovi** e **Seleziona**. In Seleziona, tocchi/click aggiungono o deselezionano singole celle e il trascinamento seleziona un rettangolo; **Riempi** applica il colore DMC attivo (sostituendo quelli presenti), mentre **Svuota** rimuove i punti selezionati. La selezione è temporanea e non compare nei file esportati.
* **Personalizzazione Tela di Sfondo**: Possibilità di impostare il colore della tela (Bianco, Giallo Chiaro, Grigio, Nero).
* **Tema chiaro o scuro**: Pulsante Sole/Luna nella barra **Strumenti**. La preferenza viene ricordata localmente anche dopo aver chiuso e riaperto la pagina o la PWA; cambia solo l'interfaccia e non modifica tela, griglia o esportazioni.
* **Tavolozza Filati DMC**: il pulsante compatto con il campione colore, accanto a **Aggiungi**, apre il menu con 29 tonalità DMC, codici identificativi e denominazioni; il campione mostra il colore attivo.
* **Aggiunta immagini allo schema**: Nella sezione **Azioni**, clicca **Aggiungi immagine...** e scegli una foto dal tuo dispositivo oppure uno dei quattro esempi inclusi (Casa, Fiori, Gatto e Volpe); imposta la coordinata X/Y dell'angolo in alto a sinistra e larghezza/altezza in punti, mantenendo le proporzioni. L'immagine viene convertita nei colori DMC e sovrapposta allo schema esistente: i punti sotto la parte opaca vengono sostituiti, quelli fuori dall'area restano invariati e le parti oltre il bordo vengono tagliate. Gli esempi sono disponibili anche offline dopo la prima installazione/visita.
* **Autosalvataggio & Gestione Stato**:
  * Autosalvataggio automatico dello stato di lavoro nel `localStorage` del browser.
  * Gestione dei cambi nome dello schema e rilevamento delle modifiche non ancora esportate.
  * Avviso di conferma in caso di creazione di un nuovo schema o chiusura pagina con modifiche non salvate.
* **Importazione ed Esportazione Avanzata**:
  * **Formato `.json`**: Salvataggio e caricamento nativo dello schema (con supporto alla Web Share API su dispositivi mobile iOS/Android).
  * **Immagine `.png`**: Esportazione dell'anteprima grafica ad alta fedeltà.
  * **Documento `.pdf`**: Generazione di un documento A4 professionale contenente l'immagine dello schema in alta risoluzione e una legenda compattata a 2 colonne dei filati DMC usati (con codici, nomi e conteggio punti totali).
* **100% Client-Side**: Nessun server backend o database richiesto. Funziona interamente nel browser.
* **Installabile e utilizzabile offline (PWA)**: L'interfaccia e l'editor vengono memorizzati nella cache del browser; lo schema continua a essere salvato localmente.

### Installazione e uso offline

Apri il sito tramite HTTPS (GitHub Pages lo fornisce automaticamente) e usa il comando **Installa app** del browser, oppure **Aggiungi alla schermata Home** su mobile. Dopo la prima visita, l'interfaccia principale è disponibile anche senza connessione.

La scelta del tema viene salvata nel browser per questo indirizzo dell'app e resta disponibile tra le aperture della pagina e della PWA. Cancellando i dati del sito o utilizzando un altro browser/dispositivo, la preferenza potrebbe non essere mantenuta.

Google Drive e la generazione PDF dipendono da servizi/librerie online e potrebbero non essere disponibili offline. La versione PWA si trova in `app-config.js`: incrementa `APP_VERSION` a ogni aggiornamento per creare una nuova cache e sostituire quella precedente.

## 📁 Struttura del Progetto

```text
index.html            # Interfaccia utente principale e finestre modali
app-config.js         # Versione app usata nel footer e nella cache PWA
manifest.json         # Metadati per installazione della PWA
sw.js                 # Wrapper per il service worker
icons/
  icon.svg            # Icona della PWA
css/
  style.css           # Stili UI, layout responsive, righelli e modali
js/
  sw.js               # Cache offline con versione derivata da APP_VERSION
  editor.js           # Gestione Canvas, righelli, zoom, stili di resa e autosave
  image_converter.js  # Algoritmo di conversione da immagine a schema DMC
  storage_local.js    # Import/Export file .json, esportazione PNG e PDF con legenda
```

---

## 🌐 Pubblicazione su GitHub Pages

1. Fai il push di questo repository su **GitHub**.
2. Vai nelle **Settings** del repository su GitHub.
3. Seleziona la voce **Pages** dal menu laterale sinistro.
4. Sotto **Build and deployment**:
   * **Source**: `Deploy from a branch`
   * **Branch**: `main` (o `master`) / cartella `/ (root)`
5. Clicca su **Save**.

Il sito sarà raggiungibile in un paio di minuti all'indirizzo:  
`https://tuo-username.github.io/nome-repository/`

---

## 📄 Licenza

Questo progetto è distribuito sotto licenza MIT. Libero di utilizzarlo, modificarlo e distribuirlo.