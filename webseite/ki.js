// KI: Schickt eine Nachricht an unseren Server und holt das Ergebnis der KI ab.
// Hier steht kein geheimer Schlüssel. Nur der Server darf mit der KI sprechen.

const HOECHSTENS_WARTEN = 10000; // Millisekunden

export async function frageKI(anfrage) {
  try {
    const antwort = await fetch("/api/verstehen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(anfrage),
      signal: AbortSignal.timeout(HOECHSTENS_WARTEN),
    });
    return antwort.ok ? await antwort.json() : null;
  } catch {
    return null; // kein Internet, zu langsam oder Fehler: weiter ohne KI
  }
}
