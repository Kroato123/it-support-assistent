// Prüft den Server mit einer nachgebauten KI. Start: npm test
import assert from "node:assert";
import server, { baueAuftrag, pruefe } from "../server/index.js";
import { WISSEN } from "../webseite/wissen.js";

let auftrag;
const umgebung = (antwortDerKI, erlaubt = true) => ({
  BREMSE: { limit: async () => ({ success: erlaubt }) },
  AI: { run: async (modell, daten) => { auftrag = daten; if (antwortDerKI instanceof Error) throw antwortDerKI; return { response: antwortDerKI }; } },
});
const schicke = (daten, env, methode = "POST", pfad = "/api/verstehen") =>
  server.fetch(new Request("https://test" + pfad, { method: methode, body: methode === "POST" ? JSON.stringify(daten) : undefined }), env);
const gut = { thema: "drucker", fakten: ["druckerProblem=offline"], sicherheit: "keine", ticket: false };

const faelle = {
  "Gute Antwort kommt geprüft zurück": async () => {
    const a = await schicke({ text: "Drucker offline" }, umgebung(gut));
    assert.equal(a.status, 200);
    assert.deepEqual(await a.json(), { sicherheit: "keine", ticket: false, thema: "drucker", fakten: { druckerProblem: "offline" } });
  },
  "KI-Antwort als Text geht auch": () => assert.equal(pruefe(JSON.stringify(gut)).thema, "drucker"),
  "Erfundenes wird weggeworfen": () => {
    const r = pruefe({ ...gut, thema: "kaffee", fakten: ["wlanOrt=mond", "wlanOrt=buero", "arbeit=nein", 7] });
    assert.equal(r.thema, null); assert.deepEqual(r.fakten, { arbeit: "nein" });
    assert.throws(() => pruefe({ thema: "drucker" }));
    assert.throws(() => pruefe("kein JSON"));
  },
  "Antwort auf eine Frage": async () => {
    const env = umgebung({ antwort: "ja", sicherheit: "keine", ticket: false });
    assert.equal((await (await schicke({ text: "läuft", frage: "geholfen" }, env)).json()).antwort, "ja");
    assert.match(auftrag.messages[0].content, /Hat das geholfen/);
    const frage = WISSEN.passwort.fragen[0];
    assert.equal(pruefe({ antwort: "fremd", sicherheit: "keine" }, frage).sicherheit, "verdacht");
    assert.equal(pruefe({ antwort: "unklar", sicherheit: "keine" }, frage).antwort, null);
  },
  "Passwort geht nicht an die KI": async () => {
    await schicke({ text: "Mein Passwort ist Sommer2026!" }, umgebung(gut));
    assert.ok(!JSON.stringify(auftrag).includes("Sommer2026"));
  },
  "Ungültige Anfragen": async () => {
    const env = umgebung(gut);
    for (const d of [{}, null, { text: "" }, { text: 5 }, { text: "x".repeat(501) }, { text: "a", frage: "gibtsnicht" }]) assert.equal((await schicke(d, env)).status, 400);
    assert.equal((await schicke({}, env, "GET")).status, 405);
    assert.equal((await schicke({}, env, "GET", "/geheim")).status, 404);
  },
  "Bremse und Tageslimit": async () => {
    assert.equal((await schicke({ text: "a" }, umgebung(gut, false))).status, 429);
    assert.equal((await schicke({ text: "a" }, umgebung(new Error("limit")))).status, 503);
    assert.equal((await schicke({ text: "a" }, umgebung("Unsinn"))).status, 503);
  },
  "Auftrag nennt alle Themen": () => {
    const text = baueAuftrag({ text: "a" }).messages[0].content;
    Object.keys(WISSEN).forEach((id) => assert.ok(text.includes(`"${id}"`)));
    console.log(`     Auftrag: ${text.length} Zeichen`);
  },
};
let fehler = 0;
for (const [name, pruefeFall] of Object.entries(faelle)) {
  try { await pruefeFall(); console.log("OK    " + name); } catch (e) { fehler++; console.log("FEHLER " + name + "\n" + e.message); }
}
process.exit(fehler ? 1 : 0);
