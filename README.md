# KI-gestützter IT-Support-Assistent

Eine Demo auf Deutsch: Der Benutzer beschreibt sein IT-Problem, der Helfer fragt nach, schlägt Lösungen vor und erstellt sonst ein Ticket. Er kennt fünf Themen: Passwort vergessen, Drucker, WLAN, Outlook und langsamer Computer.

Tickets werden im Moment nur angezeigt, noch nicht gespeichert.

## So funktioniert es

1. Der Benutzer schreibt im Browser eine Nachricht.
2. Der Browser schickt sie an den Server bei Cloudflare. Bei einem Klick auf einen Knopf ist das nicht nötig, weil die Antwort schon eindeutig ist.
3. Der Server fragt die KI: Um welches Thema geht es, und was ist schon bekannt? Die KI darf nur aus festen Listen auswählen.
4. Der Server prüft das Ergebnis und wirft alles weg, was nicht auf der Liste steht.
5. Feste Regeln bestimmen die nächste Frage, die nächste Lösung oder das Ticket mit seiner Priorität.

Die KI versteht also den Text, aber sie erfindet keine Anleitungen. Ist sie nicht erreichbar, arbeitet der Helfer mit Stichwörtern weiter.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `webseite/index.html`, `stil.css` | Aufbau und Aussehen der Seite |
| `webseite/seite.js` | zeigt das Gespräch an |
| `webseite/helfer.js` | Regeln: Was passiert als Nächstes? |
| `webseite/wissen.js` | Fragen, Lösungen und Prioritäten |
| `webseite/ki.js` | schickt Nachrichten an den Server |
| `server/index.js` | spricht mit der KI und prüft ihr Ergebnis |
| `wrangler.jsonc` | Einstellungen für Cloudflare |
| `tests/` | automatische Tests |

## Sicherheit

- Der Browser hat keinen Zugang zur KI, nur der Server. Es gibt keinen Schlüssel im Code.
- Typische Passwort-Angaben werden im Browser und auf dem Server entfernt, bevor die KI den Text sieht.
- Bei einem Sicherheitsverdacht entsteht sofort ein Ticket mit Priorität Hoch. Die KI kann einen Verdacht melden, aber keinen aufheben.
- Pro Besucher sind etwa 15 KI-Anfragen pro Minute möglich.

## Tests

Mit installiertem [Node.js](https://nodejs.org):

```
npm test
```

Die Tests verwenden eine nachgebaute KI. Sie prüfen die Regeln, nicht wie gut die echte KI Texte versteht.
