// SEITE: Zeigt das Gespräch an und nimmt Eingaben entgegen.
// Texte kommen immer über textContent auf die Seite, nie als HTML.
// So kann niemand über das Eingabefeld fremden Code einschleusen.

import { antworte, anfrageFuerKI, begruessung, neuesGespraech, ohnePasswort, TICKET_KNOPF } from "./helfer.js";
import { frageKI } from "./ki.js";

const verlauf = document.getElementById("verlauf");
const formular = document.getElementById("formular");
const eingabe = document.getElementById("eingabe");
const sendeKnopf = formular.querySelector("button");
let gespraech = neuesGespraech();
let ausfallGemeldet = false;

function element(art, klasse, text) {
  const e = document.createElement(art);
  if (klasse) e.className = klasse;
  if (text) e.textContent = text;
  return e;
}

function zeigeBenutzer(text) {
  const blase = element("p", "benutzer", text);
  verlauf.append(blase);
  return blase;
}

function zeigeHelfer(nachricht) {
  const box = element("div", "helfer");
  if (nachricht.titel) box.append(element("h2", "", nachricht.titel));
  box.append(element("p", "", nachricht.text));
  if (nachricht.link) {
    const link = element("a", "", nachricht.link.replace("https://", ""));
    link.href = nachricht.link;
    link.target = "_blank";
    link.rel = "noopener";
    box.append(link);
  }
  if (nachricht.liste) {
    const liste = element("ul");
    nachricht.liste.forEach((punkt) => liste.append(element("li", "", punkt)));
    box.append(liste);
  }
  if (nachricht.frage) box.append(element("p", "frage", nachricht.frage));
  verlauf.append(box);
  if (nachricht.ticket) zeigeTicket(nachricht.ticket);
  if (nachricht.knoepfe) zeigeKnoepfe(nachricht.knoepfe);
}

function zeigeTicket(ticket) {
  const karte = element("section", "ticket");
  karte.append(element("h2", "", "Ticket"));
  const felder = element("dl");
  for (const [name, wert] of Object.entries(ticket)) {
    felder.append(element("dt", "", name), element("dd", name === "Priorität" ? "prioritaet" : "", wert));
  }
  karte.append(felder, element("p", "klein", "Demo: Dieses Ticket wird noch nicht gespeichert oder verschickt."));
  verlauf.append(karte);
}

function zeigeKnoepfe(texte) {
  const reihe = element("div", "knoepfe");
  texte.forEach((text) => {
    const knopf = element("button", text === TICKET_KNOPF ? "leise" : "", text);
    knopf.type = "button";
    knopf.addEventListener("click", () => sende(text));
    reihe.append(knopf);
  });
  verlauf.append(reihe);
}

// Markiert oben, bei welchem Schritt das Gespräch steht.
function zeigeSchritt(geloest) {
  let schritt = { start: 0, beschreibung: 0, angebot: 0, frage: 1, loesung: 2, fertig: 3 }[gespraech.phase];
  if (gespraech.willTicket && gespraech.phase === "frage") schritt = 3;
  document.querySelectorAll("#schritte li").forEach((li, i) => {
    if (i === schritt) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  document.getElementById("ende").textContent = gespraech.phase === "fertig" ? (geloest ? "Gelöst" : "Ticket erstellt") : "Abschluss";
}

async function sende(text) {
  const g = gespraech;
  verlauf.querySelectorAll(".knoepfe").forEach((k) => k.remove()); // alte Knöpfe entfernen
  const blase = zeigeBenutzer(ohnePasswort(text));

  const ki = await lasseVerstehen(g, text);
  if (g !== gespraech) return; // inzwischen wurde «Neu beginnen» geklickt

  const antworten = antworte(g, text, ki);
  antworten.forEach(zeigeHelfer);
  zeigeSchritt(antworten.some((a) => a.geloest));
  verlauf.scrollTop = blase.offsetTop - verlauf.offsetTop - 16; // neue Antwort von Anfang an zeigen
}

// Fragt die KI, falls es sie braucht. Ohne Ergebnis arbeitet der Helfer mit Stichwörtern.
async function lasseVerstehen(g, text) {
  const anfrage = anfrageFuerKI(g, text);
  if (!anfrage) return null;

  const warten = element("p", "helfer warten", "Ich lese Ihre Nachricht …");
  verlauf.append(warten);
  verlauf.scrollTop = verlauf.scrollHeight;
  sendeKnopf.disabled = true;
  const ki = await frageKI(anfrage);
  sendeKnopf.disabled = false;
  warten.remove();

  if (!ki && !ausfallGemeldet && g === gespraech) {
    ausfallGemeldet = true;
    zeigeHelfer({ text: "Die KI ist gerade nicht erreichbar. Ich helfe Ihnen trotzdem weiter, verstehe aber nur einfache Stichwörter." });
  }
  return ki;
}

function neuBeginnen() {
  gespraech = neuesGespraech();
  verlauf.replaceChildren();
  zeigeHelfer(begruessung());
  zeigeSchritt();
}

formular.addEventListener("submit", (ereignis) => {
  ereignis.preventDefault(); // sonst würde der Browser die Seite neu laden
  const text = eingabe.value.trim();
  if (!text || sendeKnopf.disabled) return;
  eingabe.value = "";
  sende(text);
});
document.getElementById("neu").addEventListener("click", neuBeginnen);

neuBeginnen();
