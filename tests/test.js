// Prüft die Beispielfälle aus dem Wissensdokument. Start: node tests/test.js
import assert from "node:assert";
import { antworte, anfrageFuerKI, neuesGespraech, ohnePasswort } from "../webseite/helfer.js";
import { WISSEN } from "../webseite/wissen.js";

// Eine Eingabe ist ein Text oder [Text, Ergebnis der KI].
function spiele(...eingaben) {
  const g = neuesGespraech();
  const alle = eingaben.flatMap((e) => Array.isArray(e) ? antworte(g, ...e) : antworte(g, e));
  return { g, alle, letzte: alle.at(-1), ticket: alle.at(-1).ticket, loesungen: alle.filter((n) => n.titel).map((n) => n.titel) };
}
// So sieht ein Ergebnis der KI aus. Hier ist es erfunden, damit die Tests ohne KI laufen.
const ki = (angaben) => ({ sicherheit: "keine", ticket: false, thema: null, fakten: {}, antwort: null, ...angaben });

const faelle = {
  "Konto gesperrt": () => {
    const r = spiele("Mein Konto ist gesperrt, ich kann nicht arbeiten.", "Nur ich");
    assert.equal(r.ticket.Kategorie, "Passwort"); assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.loesungen.length, 0);
  },
  "Drucker offline": () => {
    const r = spiele("Der Drucker ist offline. Ich nehme solange den im 2. Stock.", "Ja", "Netzwerk oder WLAN", "Nein", "Nein", "Nein", "Nur ich");
    assert.equal(r.ticket.Kategorie, "Drucker"); assert.match(r.ticket.Priorität, /^Niedrig/); assert.equal(r.loesungen.length, 3);
  },
  "WLAN im ganzen Büro": () => {
    const r = spiele("Im ganzen Büro geht das WLAN nicht, wir arbeiten mühsam über das Handy.");
    assert.equal(r.ticket.Kategorie, "WLAN"); assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.ticket.Betroffen, "mehrere Personen");
  },
  "E-Mail im Postausgang": () => {
    const r = spiele("Meine E-Mail bleibt im Postausgang.", "Nein", "Ja", "Nein", "Ja");
    assert.equal(r.loesungen.at(-1), "Grossen Anhang entfernen"); assert.ok(r.letzte.geloest); assert.ok(!r.ticket);
  },
  "Alles langsam": () => {
    const r = spiele("Alles ist langsam, ich komme nur mühsam voran.", "Seit Montag", "Schon länger her oder weiss ich nicht", "Nein", "Nein", "Nein", "Nur ich");
    assert.equal(r.ticket.Kategorie, "Langsamer Computer"); assert.match(r.ticket.Priorität, /^Mittel/); assert.match(r.ticket.Zusammenfassung, /Montag/);
  },
  "Excel rechnet falsch": () => {
    const r = spiele("Excel rechnet falsch.", "Ja, bitte", "Nur eingeschränkt", "Auch andere");
    assert.equal(r.ticket.Kategorie, "Sonstiges"); assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.loesungen.length, 0);
  },
  "Verdächtiger Link": () => {
    const r = spiele("Ich habe in einer komischen E-Mail auf den Link geklickt und mein Passwort eingegeben.");
    assert.equal(r.ticket.Kategorie, "Outlook"); assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.alle[0].liste.length, 2);
  },
  "Sicherheitsverdacht mitten im Gespräch": () => {
    const r = spiele("Computer ist langsam", "Es erscheinen fremde Fenster oder Drohungen");
    assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.alle.at(-2).liste.length, 3);
  },
  "Fremde Person kennt Passwort": () => {
    const r = spiele("Passwort vergessen", "Jemand Fremdes könnte mein Passwort kennen");
    assert.equal(r.ticket.Kategorie, "Passwort"); assert.match(r.ticket.Priorität, /^Hoch/);
  },
  "Ticket auf Wunsch": () => {
    const r = spiele("Drucker", "Lieber gleich ein Ticket", "Ja, es stört nur", "Auch andere");
    assert.match(r.ticket.Priorität, /^Mittel/); assert.equal(r.loesungen.length, 0);
  },
  "Outlook ohne Internet wird WLAN": () => {
    const r = spiele("Outlook", "Es kommen keine E-Mails an", "Ja", "Nein", "Zu Hause");
    assert.equal(r.g.thema, "wlan");
  },
  "Niemand kann drucken": () => {
    const r = spiele("Drucker", "Es kommt nichts heraus", "Nein, niemand", "Kabel", "Nein", "Nur eingeschränkt");
    assert.equal(r.loesungen.length, 1); assert.match(r.ticket.Priorität, /^Hoch/);
  },
  "Passwort im Chat kommt nicht ins Ticket": () => {
    const r = spiele("Mein Passwort ist Sommer2026! und das Konto ist gesperrt", "Nein, gar nicht", "Nur ich");
    assert.ok(!JSON.stringify(r).includes("Sommer2026")); assert.match(r.alle[0].text, /nie ein Passwort/);
    assert.equal(spiele("Mein Passwort ist falsch").alle.length, 1);
  },
  "Passwort ohne «ist» wird auch entfernt": () => {
    assert.equal(ohnePasswort("Mein Passwort Sommer2026 geht nicht"), "Mein Passwort [entfernt] geht nicht");
    assert.equal(ohnePasswort("Passwort Microsoft365 vergessen"), "Passwort Microsoft365 vergessen");
    assert.equal(ohnePasswort("Passwort seit 2 Tagen vergessen"), "Passwort seit 2 Tagen vergessen");
  },
  "KI erkennt Thema und Fakten ohne Stichwort": () => {
    const r = spiele(["Beim Öffnen der Post dreht sich nur das Rädchen", ki({ thema: "outlook", fakten: { outlookProblem: "start" } })]);
    assert.equal(r.g.thema, "outlook"); assert.match(r.alle[0].text, /Outlook startet nicht/);
    assert.match(r.letzte.text, /«Datei»/); // die erste Frage ist schon beantwortet
  },
  "KI meldet anderes Thema": () => {
    const r = spiele(["Ich brauche ein neues Konto für die Kaffeemaschine", ki()]);
    assert.equal(r.g.phase, "angebot");
  },
  "KI meldet Sicherheitsverdacht": () => {
    const r = spiele(["Ein rotes Bild sagt, ich soll 500 Franken zahlen", ki({ sicherheit: "schadsoftware" })]);
    assert.match(r.ticket.Priorität, /^Hoch/); assert.equal(r.alle[0].liste.length, 3);
  },
  "KI kann einen Sicherheitsverdacht nicht aufheben": () => {
    const r = spiele(["Ich wurde gehackt", ki({ thema: "passwort" })]);
    assert.match(r.ticket.Priorität, /^Hoch/);
  },
  "KI versteht freie Antworten": () => {
    const r = spiele("Drucker", ["Da tut sich überhaupt nix", ki({ antwort: "nichts" })], "Ja", "Kabel", ["Das Blatt liegt jetzt im Fach", ki({ antwort: "ja" })]);
    assert.ok(r.letzte.geloest);
    assert.match(spiele("WLAN", ["Banane", ki()]).letzte.text, /nicht verstanden/);
  },
  "KI erkennt den Wunsch nach einem Ticket": () => {
    const r = spiele("Drucker", ["Kann das bitte jemand für mich übernehmen?", ki({ ticket: true })], "Ja, es stört nur", "Nur ich");
    assert.match(r.ticket.Priorität, /^Niedrig/);
  },
  "KI wird nur bei freiem Text gefragt": () => {
    const g = neuesGespraech();
    assert.equal(anfrageFuerKI(g, "Hallo!"), null);
    assert.equal(anfrageFuerKI(g, "Ich habe einen Virus"), null);
    assert.equal(anfrageFuerKI(g, "Drucker"), null);
    assert.equal(anfrageFuerKI(g, "Mein Passwort ist Sommer2026!").text, "Mein Passwort ist [entfernt]");
    antworte(g, "Drucker");
    assert.equal(anfrageFuerKI(g, "Der Drucker ist offline"), null);
    assert.equal(anfrageFuerKI(g, "Lieber gleich ein Ticket"), null);
    assert.equal(anfrageFuerKI(g, "er macht nix").frage, "druckerProblem");
  },
  // Probiert alle Knopf-Wege durch: Jeder muss mit Lösung oder vollständigem Ticket enden.
  "Alle Knopf-Wege": () => {
    let wege = 0;
    const lauf = (pfad) => {
      const r = spiele(...pfad);
      if (r.g.phase === "fertig") {
        wege++;
        assert.ok(r.letzte.geloest || Object.keys(r.ticket).length === 6 && Object.values(r.ticket).every(Boolean), pfad.join(" > "));
        assert.ok(r.loesungen.length <= 3);
        return;
      }
      assert.ok(pfad.length < 15, "Endlos: " + pfad.join(" > "));
      assert.ok(!/nicht verstanden/.test(r.letzte.text), pfad.join(" > "));
      r.letzte.knoepfe.forEach((k) => lauf([...pfad, k]));
    };
    Object.values(WISSEN).forEach((t) => lauf([t.knopf]));
    console.log(`     ${wege} Wege geprüft`);
  },
};
let fehler = 0;
for (const [name, pruefe] of Object.entries(faelle)) {
  try { pruefe(); console.log("OK    " + name); } catch (e) { fehler++; console.log("FEHLER " + name + "\n" + e.message); }
}
process.exit(fehler ? 1 : 0);
