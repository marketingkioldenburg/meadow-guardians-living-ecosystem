# Prüf- und Änderungsprotokoll

## 2026-11-29 – Codex

Ausgangscommit: `d9f5692dd1057a52f268d29bc0e9b148b7b64d75`.

Befund: Nach einer gelungenen Wiederherstellung blieb `restoredOk` dauerhaft wahr. Auch wenn anschließend alle Populationen auf null fielen, konnte die Aufgabe erfolgreich abgeschlossen werden. Die positive Rückmeldung blieb ebenfalls stehen.

Reparatur: Den Erfolgsstatus bei jeder Aktualisierung aus dem aktuellen Modell berechnen und überholte positive Rückmeldungen ausblenden. Vorhandene Schwellenwerte und sonstigen Abschlussregeln erhalten.

Prüfung: `node tests/test-ecosystem.js`: 17 bestehende Modellprüfungen bestanden. `node tests/test-restore.cjs`: 3 Regressionstests bestanden; davon scheiterten die beiden Kollapsfälle vor der Reparatur. Tatsächliche UI-Funktionen und Ereignishandler in Node VM mit DOM-Fixtures ausgeführt. `node --check js/app.js` und `git diff --check` bestanden.

Grenzen: Keine Browser-, visuelle oder Barrierefreiheitsprüfung. Das Ökosystem bleibt das vorhandene vereinfachte Lehrmodell; keine naturwissenschaftliche Validierung oder allgemeine Veröffentlichungsfreigabe.
