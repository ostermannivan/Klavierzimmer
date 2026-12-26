# Klavierzimmer

Übungs-App fürs Digitalpiano. `index.html` ist die App (Aufbau, Aussehen und Programm in einer Datei), `verovio.js` zeichnet die Noten, der Ordner `lesen` enthält die Notenerkennung.

Die Erkennung nutzt [homr](https://github.com/liebharc/homr) (AGPL-3.0). Der angepasste Quelltext liegt in `lesen/homr_zip0.zip`, `lesen/arbeiter.js` verbindet ihn mit der App. Die Modelle stehen unter CC BY-SA 4.0 (Gewichte teils mit halber Genauigkeit gespeichert). Außerdem enthalten: Pyodide, NumPy, OpenCV, Pillow, ONNX Runtime Web, PDF.js, Verovio.

Bluetooth-Klaviere verbindet die App im MIDIWeb Browser über `window.midiweb.openBluetoothMIDI()` ([Anleitung](https://midiweb.app/developers/)).

`lesen/umsetzen.js` macht aus MIDI-Dateien, Videos mit farbigen Balken und Klavieraufnahmen Noten: Töne finden, Schläge und Taktart schätzen, MusicXML schreiben. Für Aufnahmen wird [Basic Pitch](https://github.com/spotify/basic-pitch-ts) von Spotify mit TensorFlow.js benutzt (beide Apache-2.0, `lesen/ton.js` und `lesen/ton/`).

`lesen/ueben.js` enthält die Reihenfolge der Takte bei Wiederholungen, die Fingersatz-Vorschläge, die leichteren Griffe und Arpeggios, die Akkordsymbole, die Zeilen fürs Blattspiel und fürs Gehörtraining sowie die Auswertung von Rhythmus und Lautstärke.

`lesen/hoeren.js` hört über das Mikrofon auf ein akustisches Klavier. Im Warten-Modus sind die nächsten Töne bekannt, deshalb wird nach jedem Anschlag nur geprüft, ob sie im Klang stecken. Der Ton bleibt auf dem Gerät und wird nicht gespeichert.

`lesen/stufen.js` rechnet die Schwierigkeitsstufen aus: Leicht (Melodie und einzelne Basstöne) und Mittel (höchstens zwei Töne pro Hand, ohne Verzierungen). Jede Stufe hat ihren eigenen Lernstand.

Der Ordner `noten` enthält freie Klassiker für „Stück hinzufügen“ > „Klassiker“. Herkunft, Lizenz und Korrekturen stehen in [noten/README.md](noten/README.md).
