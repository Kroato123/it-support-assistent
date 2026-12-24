// HELFER: Entscheidet, was als Nächstes gesagt wird.
// Die KI (server/index.js) hilft nur beim Verstehen von frei geschriebenem Text.
// Was danach passiert, bestimmen immer die Regeln in dieser Datei.
// Ohne KI funktioniert alles weiter, dann zählen nur die Stichwörter.

import { WISSEN, THEMEN_REIHENFOLGE, PRIORITAETS_FRAGEN, HILFE_FRAGE, PRIORITAET, SCHADSOFTWARE, VERDACHT } from "./wissen.js";

const MAX_FRAGEN = 3;
const MAX_LOESUNGEN = 3;
const BEGRUESSUNG = "Guten Tag, ich bin der IT-Helfer. Womit haben Sie ein Problem? Wählen Sie ein Thema oder beschreiben Sie es in eigenen Worten.";
const NEU = "Neues Problem melden";
export const TICKET_KNOPF = "Lieber gleich ein Ticket";

const GRUSS = /^(hallo|hi|hey|guten (tag|morgen|abend)|grüezi)[\s!.,]*$/i;

// Das Gedächtnis eines Gesprächs.
export function neuesGespraech() {
  return {
    phase: "start",   // start, frage, loesung, angebot, beschreibung oder fertig
    thema: null,      // zum Beispiel "drucker"
    problem: "",      // was der Benutzer am Anfang geschrieben hat
    fakten: {},       // gemerkte Antworten, zum Beispiel { wlanOrt: "buero" }
    angaben: [],      // dieselben Antworten als Text für das Ticket
    anzahlFragen: 0,
    versuche: [],     // bereits versuchte Lösungen mit Ergebnis
    aktuell: null,    // die Frage oder Lösung, auf die wir eine Antwort erwarten
    willTicket: false,
    fehlermeldung: "keine",
  };
}

export function begruessung() {
  return { text: BEGRUESSUNG, knoepfe: Object.values(WISSEN).map((t) => t.knopf) };
}

// ---------- Braucht es die KI? ----------

// Gibt zurück, was die KI verstehen soll, oder null, wenn die Regeln genügen.
// Knöpfe sind immer eindeutig. So sparen wir Zeit und das Tageslimit der KI.
export function anfrageFuerKI(g, eingabe) {
  const text = ohnePasswort(eingabe.trim());
  const knoepfe = [NEU, TICKET_KNOPF, ...Object.values(WISSEN).map((t) => t.knopf)];
  if (knoepfe.includes(text) || GRUSS.test(text) || istSicherheitsfall(text)) return null;

  const frage = { frage: g.aktuell, loesung: HILFE_FRAGE }[g.phase];
  if (frage) {
    const istKnopf = frage.antworten.some((a) => a.text.toLowerCase() === text.toLowerCase());
    return istKnopf ? null : { text, frage: frage.id };
  }
  if (g.phase === "angebot" && /^(ja|nein)\b/i.test(text)) return null;
  return { text };
}

// ---------- Die Hauptfunktion: eine Eingabe hinein, Nachrichten hinaus ----------

// "ki" ist das Ergebnis der KI. Es fehlt bei Knöpfen oder wenn die KI nicht erreichbar ist.
//   thema      = zum Beispiel "drucker", oder null für andere Themen
//   fakten     = was schon gesagt wurde, zum Beispiel { wlanOrt: "buero" }
//   antwort    = die Antwort auf die gestellte Frage, oder null
//   sicherheit = "keine", "verdacht" oder "schadsoftware"
//   ticket     = true, wenn der Benutzer ein Ticket möchte
export function antworte(g, eingabe, ki = null) {
  const text = ohnePasswort(eingabe.trim());
  const warnung = text === eingabe.trim() ? [] : [
    { text: "Bitte schreiben Sie nie ein Passwort in den Chat. Ich habe es entfernt. Ändern Sie dieses Passwort zur Sicherheit." },
  ];
  return [...warnung, ...entscheide(g, text, ki)];
}

function entscheide(g, text, ki) {
  if (g.phase === "fertig") Object.assign(g, neuesGespraech());
  if (text === NEU) return [begruessung()];

  // 1. Sicherheit geht immer vor. Die KI kann einen Verdacht melden, aber keinen aufheben.
  if (istSicherheitsfall(text) || (ki && ki.sicherheit !== "keine")) return sicherheitsfall(g, text, ki);

  // 2. Wer ein Ticket möchte, bekommt es.
  const ticketGewuenscht = ki ? ki.ticket : /\bticket\b/i.test(text) && !/kein ticket/i.test(text);
  if (!g.willTicket && ticketGewuenscht) return ticketWunsch(g, text, ki);

  // 3. Sonst kommt es darauf an, wo wir im Gespräch stehen.
  if (g.phase === "frage") return antwortAufFrage(g, text, ki);
  if (g.phase === "loesung") return antwortAufLoesung(g, text, ki);
  if (g.phase === "angebot") return antwortAufAngebot(g, text, ki);
  return neuesProblem(g, text, ki);
}

// ---------- Was in den einzelnen Phasen passiert ----------

function neuesProblem(g, text, ki) {
  if (GRUSS.test(text)) return [begruessung()];

  g.problem = text;
  g.thema = ki ? ki.thema : erkenneThema(text);
  merkeAusText(g, PRIORITAETS_FRAGEN, text);
  const zitat = text.match(/[«"„]([^»"“]+)[»"“]/);
  if (zitat) g.fehlermeldung = zitat[1];

  const verstanden = ki && g.thema ? [merkeVonKI(g, ki.fakten)] : [];

  if (g.thema || g.willTicket) return [...verstanden, ...weiter(g)];

  g.phase = "angebot";
  return [{
    text: "Dafür kenne ich leider keine Lösungen. Ich helfe bei Passwort, Drucker, WLAN, Outlook und langsamen Computern. Soll ich ein Ticket für den Support erstellen?",
    knoepfe: ["Ja, bitte", "Nein"],
  }];
}

function antwortAufFrage(g, text, ki) {
  const frage = g.aktuell;
  const antwort = ki ? frage.antworten.find((a) => a.wert === ki.antwort) : findeAntwort(frage, text);

  if (!antwort && !frage.frei) {
    return [{ ...alsNachricht(g, frage), text: "Das habe ich nicht verstanden. Bitte wählen Sie eine Antwort. " + frage.text }];
  }
  g.fakten[frage.id] = antwort ? antwort.wert : "andere";
  if (frage.kurz) g.angaben.push({ id: frage.id, text: `${frage.kurz}: ${text}` });

  if (frage.istFehlermeldung && g.fakten[frage.id] !== "keine") g.fehlermeldung = text;
  folgere(g);
  if (!antwort) merkeAusText(g, PRIORITAETS_FRAGEN, text);
  return weiter(g);
}

function antwortAufLoesung(g, text, ki) {
  const nein = ki ? ki.antwort === "nein" : /nein|nicht|immer noch|kein/i.test(text);
  const ja = ki ? ki.antwort === "ja" : /^ja\b|geht wieder|funktioniert|klappt|geholfen|gelöst/i.test(text);

  if (!nein && !ja) {
    return [{ text: HILFE_FRAGE.text, knoepfe: ["Ja", "Nein", TICKET_KNOPF] }];
  }
  if (nein) {
    g.versuche.push({ titel: g.aktuell.titel, ergebnis: "kein Erfolg" });
    g.aktuell = null;
    return weiter(g);
  }
  g.phase = "fertig";
  return [{ text: "Schön, dass ich Ihnen helfen konnte. Ihr Problem ist damit gelöst. Einen schönen Tag noch!", knoepfe: [NEU], geloest: true }];
}

function antwortAufAngebot(g, text, ki) {
  if (/^ja\b/i.test(text)) {
    g.willTicket = true;
    return weiter(g);
  }
  if (/^nein\b/i.test(text)) {
    Object.assign(g, neuesGespraech());
    return [{ ...begruessung(), text: "In Ordnung, ich erstelle kein Ticket. Kann ich Ihnen bei einem dieser Themen helfen?" }];
  }
  return neuesProblem(g, text, ki);
}

function ticketWunsch(g, text, ki) {
  offeneLoesungNotieren(g);
  g.willTicket = true;
  if (g.problem) return weiter(g);
  if (ki ? ki.thema : erkenneThema(text)) return neuesProblem(g, text, ki);
  g.phase = "beschreibung";
  return [{ text: "Gerne. Was funktioniert nicht, und seit wann?" }];
}

function istSicherheitsfall(text) {
  return SCHADSOFTWARE.test(text) || VERDACHT.test(text);
}

function sicherheitsfall(g, text, ki) {
  offeneLoesungNotieren(g);
  const schadsoftware = SCHADSOFTWARE.test(text) || ki?.sicherheit === "schadsoftware";
  g.thema = themaDesVerdachts(text) || ki?.thema || g.thema || (schadsoftware ? "langsam" : null);
  if (g.problem !== text) g.problem = [g.problem, text].filter(Boolean).join(" / ");

  const hinweise = ["Öffnen Sie keine verdächtigen Links oder Anhänge mehr.", "Geben Sie am betroffenen Computer keine Passwörter mehr ein."];
  if (schadsoftware) hinweise.push("Trennen Sie den Computer vom Netzwerk: WLAN ausschalten und Netzwerkkabel ausstecken.");
  return [
    { text: "Das könnte ein Sicherheitsfall sein. Bitte beachten Sie jetzt:", liste: hinweise },
    ...ticketErstellen(g, "Hoch, weil ein Sicherheitsverdacht besteht"),
  ];
}

// ---------- Der nächste Schritt: Frage, Lösung oder Ticket ----------

function weiter(g) {
  if (g.willTicket) return ticketVorbereiten(g);

  const thema = WISSEN[g.thema];
  merkeAusText(g, thema.fragen, g.problem);

  const regel = thema.sofortTicket.find((r) => r.wenn(g.fakten, g.versuche));
  if (regel) return ticketVorbereiten(g, regel.hinweis);

  if (thema.wechsel && thema.wechsel.wenn(g.fakten)) {
    g.thema = thema.wechsel.zu;
    g.anzahlFragen = 0;
    return [{ text: thema.wechsel.text }, ...weiter(g)];
  }

  const frage = offeneFrage(g, thema.fragen);
  if (frage && g.anzahlFragen < MAX_FRAGEN) {
    g.anzahlFragen++;
    return stelleFrage(g, frage);
  }

  const versucht = g.versuche.map((v) => v.titel);
  const loesung = thema.loesungen.find((l) => !versucht.includes(l.titel) && (!l.passt || l.passt(g.fakten)));
  if (loesung && g.versuche.length < MAX_LOESUNGEN) {
    g.phase = "loesung";
    g.aktuell = loesung;
    return [{ titel: loesung.titel, text: loesung.text, link: loesung.link, frage: HILFE_FRAGE.text, knoepfe: ["Ja", "Nein", TICKET_KNOPF] }];
  }
  return ticketVorbereiten(g, "Schade, dass das nicht geholfen hat. Ich gebe den Fall an den Support weiter.");
}

function offeneFrage(g, fragen) {
  return fragen.find((f) => g.fakten[f.id] === undefined && (!f.nurWenn || f.nurWenn(g.fakten)));
}

function stelleFrage(g, frage) {
  g.phase = "frage";
  g.aktuell = frage;
  return [alsNachricht(g, frage)];
}

function alsNachricht(g, frage) {
  const knoepfe = frage.antworten.map((a) => a.text);
  return { text: frage.text, knoepfe: g.willTicket ? knoepfe : [...knoepfe, TICKET_KNOPF] };
}

// ---------- Ticket ----------

function ticketVorbereiten(g, hinweis) {
  g.willTicket = true;
  const vorher = hinweis ? [{ text: hinweis }] : [];
  const frage = offeneFrage(g, PRIORITAETS_FRAGEN);
  if (frage) return [...vorher, ...stelleFrage(g, frage)];

  const { arbeit, betroffen } = g.fakten;
  const gruende = { ja: "Arbeiten möglich ist und es nur stört", eingeschraenkt: "Arbeiten nur eingeschränkt geht", nein: "Arbeiten nicht möglich ist" };
  const zusatz = betroffen === "mehrere" ? " und mehrere Personen betroffen sind" : "";
  return [...vorher, ...ticketErstellen(g, `${PRIORITAET[betroffen][arbeit]}, weil ${gruende[arbeit]}${zusatz}`)];
}

function ticketErstellen(g, prioritaet) {
  g.phase = "fertig";
  const betroffen = { eine: "eine Person", mehrere: "mehrere Personen" }[g.fakten.betroffen] || "unbekannt";
  return [{
    text: "Ich habe ein Ticket erstellt. Der Support kann damit direkt weitermachen.",
    ticket: {
      Zusammenfassung: zusammenfassung(g),
      Kategorie: g.thema ? WISSEN[g.thema].name : "Sonstiges",
      Priorität: prioritaet,
      Betroffen: betroffen,
      "Bereits versucht": g.versuche.map((v) => `${v.titel}: ${v.ergebnis}.`).join(" ") || "keine",
      Fehlermeldung: g.fehlermeldung,
    },
    knoepfe: [NEU],
  }];
}

function zusammenfassung(g) {
  const satz = /[.!?]$/.test(g.problem) ? g.problem : g.problem + ".";
  const angaben = g.angaben.map((a) => a.text);
  const zeitBekannt = /\bseit\b/i.test(g.problem) || g.angaben.some((a) => a.id === "seitWann");
  if (!zeitBekannt) angaben.push("Seit wann: unbekannt");
  return angaben.length ? `${satz} ${angaben.join("; ")}.` : satz;
}

function offeneLoesungNotieren(g) {
  if (g.phase === "loesung") g.versuche.push({ titel: g.aktuell.titel, ergebnis: "Ergebnis unbekannt" });
}

// ---------- Text verstehen ohne KI: einfache Suche nach Stichwörtern ----------

function erkenneThema(text) {
  if (/(passwort|kennwort) vergessen/i.test(text)) return "passwort";
  return THEMEN_REIHENFOLGE.find((id) => WISSEN[id].muster.test(text)) || null;
}

function themaDesVerdachts(text) {
  if (SCHADSOFTWARE.test(text)) return "langsam";
  if (/mail|link|anhang/i.test(text)) return "outlook";
  return erkenneThema(text);
}

function findeAntwort(frage, text) {
  const klein = text.toLowerCase();
  return frage.antworten.find((a) => a.text.toLowerCase() === klein)
    || frage.antworten.find((a) => a.muster && a.muster.test(text))
    || frage.antworten.find((a) => /^ja\b/i.test(text) && /^ja\b/i.test(a.text))
    || frage.antworten.find((a) => /^nein\b/i.test(text) && /^nein\b/i.test(a.text));
}

// ---------- Merken: Was der Benutzer schon gesagt hat, fragen wir nicht noch einmal ----------

function merkeAusText(g, fragen, text) {
  for (const frage of fragen) merke(g, frage, frage.antworten.find((a) => a.muster && a.muster.test(text)));
}

// Merkt sich, was die KI erkannt hat, und zeigt es dem Benutzer zur Kontrolle.
function merkeVonKI(g, fakten) {
  const thema = WISSEN[g.thema];
  const erkannt = [];
  for (const frage of [...PRIORITAETS_FRAGEN, ...thema.fragen]) {
    const antwort = frage.antworten.find((a) => a.wert === fakten[frage.id]);
    if (merke(g, frage, antwort) && frage.kurz) erkannt.push(`${frage.kurz}: ${antwort.text}`);
  }
  folgere(g);
  const details = erkannt.length ? ` (${erkannt.join("; ")})` : "";
  return { text: `Ich habe verstanden: Es geht um das Thema «${thema.name}»${details}. Stimmt das nicht, klicken Sie auf «Neu beginnen».` };
}

function merke(g, frage, antwort) {
  if (!antwort || g.fakten[frage.id] !== undefined) return false;
  g.fakten[frage.id] = antwort.wert;
  if (frage.istFehlermeldung && g.fehlermeldung === "keine") g.fehlermeldung = antwort.text;
  return true;
}

// Aus manchen Antworten folgt gleich noch etwas anderes.
function folgere(g) {
  if (g.fakten.wlanAnderesGeraet === "mehrere" || g.fakten.druckerAndere === "nein") g.fakten.betroffen = "mehrere";
  const meldungOhneText = g.fakten.druckerProblem === "meldung" || g.fakten.wlanAnzeige === "fehler";
  if (meldungOhneText && g.fehlermeldung === "keine") g.fehlermeldung = "unbekannt";
}

// Ersetzt ein mitgeschicktes Passwort, zum Beispiel in «mein Passwort ist Sommer2026».
// Erkennt nur typische Schreibweisen, darum steht unter dem Eingabefeld zusätzlich ein Hinweis.
export function ohnePasswort(text) {
  return text.replace(/\b(passwort|kennwort|pin|bestätigungscode)(\s+(?:ist|lautet|war)\s*:?\s*|\s*:\s*|\s+)(\S+)/gi, (alles, wort, mitte, wert) => {
    const nurAbstand = !mitte.trim();
    const siehtGeheimAus = nurAbstand
      ? /\d/.test(wert) && !/365|^\d{1,2}[.:]?$/.test(wert)
      : /lautet|:/i.test(mitte) || /\d|[^\wäöüÄÖÜß.,!?»"]/.test(wert);
    return siehtGeheimAus ? `${wort}${mitte}[entfernt]` : alles;
  });
}
