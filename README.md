# Klavierzimmer

Übungs-App fürs Digitalpiano. `index.html` ist die App, `verovio.js` zeichnet die Noten, der Ordner `lesen` enthält die Notenerkennung.

Die Erkennung nutzt [homr](https://github.com/liebharc/homr) (AGPL-3.0). Der angepasste Quelltext liegt in `lesen/homr_zip0.zip`, `lesen/arbeiter.js` verbindet ihn mit der App. Die Modelle stehen unter CC BY-SA 4.0 (Gewichte teils mit halber Genauigkeit gespeichert). Außerdem enthalten: Pyodide, NumPy, OpenCV, Pillow, ONNX Runtime Web, PDF.js, Verovio.
