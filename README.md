# Klavierzimmer

Übungs-App fürs Digitalpiano. `index.html` ist die App (Aufbau, Aussehen und Programm in einer Datei), `verovio.js` zeichnet die Noten, der Ordner `lesen` enthält die Notenerkennung.

Die Erkennung nutzt [homr](https://github.com/liebharc/homr) (AGPL-3.0). Der angepasste Quelltext liegt in `lesen/homr_zip0.zip`, `lesen/arbeiter.js` verbindet ihn mit der App. Die Modelle stehen unter CC BY-SA 4.0 (Gewichte teils mit halber Genauigkeit gespeichert). Außerdem enthalten: Pyodide, NumPy, OpenCV, Pillow, ONNX Runtime Web, PDF.js, Verovio.

Bluetooth-Klaviere verbindet die App im MIDIWeb Browser über `window.midiweb.openBluetoothMIDI()` ([Anleitung](https://midiweb.app/developers/)).

`lesen/umsetzen.js` macht aus MIDI-Dateien, Videos mit farbigen Balken und Klavieraufnahmen Noten: Töne finden, Schläge und Taktart schätzen, MusicXML schreiben. Für Aufnahmen wird [Basic Pitch](https://github.com/spotify/basic-pitch-ts) von Spotify mit TensorFlow.js benutzt (beide Apache-2.0, `lesen/ton.js` und `lesen/ton/`).

`lesen/ueben.js` enthält die Reihenfolge der Takte bei Wiederholungen, die Fingersatz-Vorschläge, die leichteren Griffe und Arpeggios, die Akkordsymbole, die Zeilen fürs Blattspiel und fürs Gehörtraining sowie die Auswertung von Rhythmus und Lautstärke.
