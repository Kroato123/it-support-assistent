// WISSEN: Alles, was der Helfer weiss. Quelle ist das Wissensdokument.
// Hier stehen nur Texte und Regeln. Wie das Gespräch abläuft, steht in helfer.js.
//
// Aufbau einer Frage:   id = Name, unter dem die Antwort gemerkt wird
//                       antworten = die Knöpfe; "wert" wird gemerkt,
//                       "muster" erkennt die Antwort auch in frei geschriebenem Text
// Aufbau einer Lösung:  passt = Regel, wann die Lösung sinnvoll ist (fehlt sie: immer)
// sofortTicket:         Regeln, bei denen nicht weiter probiert wird
// In den Regeln ist "f" die Sammlung der gemerkten Antworten (Fakten).

export const WISSEN = {
  passwort: {
    name: "Passwort",
    knopf: "Passwort vergessen",
    muster: /passwort|kennwort|anmeld|einlogg|konto/i,
    fragen: [
      {
        id: "anmeldeOrt",
        kurz: "Anmeldung",
        text: "Wo möchten Sie sich anmelden?",
        antworten: [
          { text: "Am Computer", wert: "computer", muster: /am (computer|pc|laptop)|windows/i },
          { text: "Geschäftskonto von Microsoft 365", wert: "geschaeft", muster: /(microsoft|office) ?365|geschäftskonto|firmenkonto/i },
          { text: "Privates Microsoft-Konto", wert: "privat", muster: /privat|hotmail/i },
          { text: "Anderes Programm", wert: "anderes" },
          { text: "Jemand Fremdes könnte mein Passwort kennen", wert: "fremd" },
        ],
      },
      {
        id: "passwortMeldung",
        kurz: "Meldung",
        text: "Welche Meldung erscheint? Sie können den Text auch abschreiben.",
        frei: true,
        istFehlermeldung: true,
        antworten: [
          { text: "Kennwort falsch", wert: "falsch", muster: /(kennwort|passwort) (ist )?falsch/i },
          { text: "Konto gesperrt", wert: "gesperrt", muster: /gesperrt/i },
          { text: "Wenden Sie sich an Ihren Administrator", wert: "admin", muster: /administrator/i },
          { text: "Keine Meldung", wert: "keine" },
        ],
      },
      {
        id: "handy",
        kurz: "Handy für die Bestätigung dabei",
        text: "Haben Sie das Handy dabei, mit dem Sie Anmeldungen sonst bestätigen?",
        nurWenn: (f) => f.anmeldeOrt === "geschaeft",
        antworten: [
          { text: "Ja", wert: "ja" },
          { text: "Nein", wert: "nein" },
        ],
      },
    ],
    sofortTicket: [
      { wenn: (f) => f.passwortMeldung === "gesperrt", hinweis: "Ein gesperrtes Konto kann nur der Support wieder freigeben." },
      { wenn: (f) => f.passwortMeldung === "admin", hinweis: "Bei dieser Meldung muss der Support helfen." },
      { wenn: (f) => f.anmeldeOrt === "geschaeft" && f.handy === "nein", hinweis: "Ohne das Handy können Sie das Passwort nicht selbst zurücksetzen." },
      { wenn: (f) => f.anmeldeOrt === "anderes", hinweis: "Bei diesem Programm muss der Support das Passwort zurücksetzen." },
    ],
    loesungen: [
      { titel: "Tippfehler ausschliessen", text: "Schalten Sie die Feststelltaste aus und prüfen Sie die Tastatursprache. Bei falscher Sprache sind zum Beispiel Y und Z vertauscht. Versuchen Sie danach die Anmeldung noch einmal." },
      {
        titel: "Geschäftskonto zurücksetzen",
        text: "Öffnen Sie auf einem Gerät mit Internet die Seite unten und wählen Sie «Anmelden». Klicken Sie auf «Kann nicht auf Ihr Konto zugreifen?» und folgen Sie den Anweisungen. Das geht nur, wenn Ihre Firma diese Funktion eingeschaltet hat und Ihr Handy vorher eingerichtet wurde.",
        link: "https://mysignins.microsoft.com/security-info",
        passt: (f) => f.anmeldeOrt === "geschaeft",
      },
      { titel: "Privates Microsoft-Konto zurücksetzen", text: "Wählen Sie bei der Anmeldung «Kennwort vergessen?» und bestätigen Sie Ihre Identität.", passt: (f) => f.anmeldeOrt === "privat" },
    ],
  },

  drucker: {
    name: "Drucker",
    knopf: "Drucker",
    muster: /druck/i,
    fragen: [
      {
        id: "druckerProblem",
        kurz: "Problem",
        text: "Was passiert genau?",
        antworten: [
          { text: "Es kommt nichts heraus", wert: "nichts", muster: /kommt nichts|druckt nicht/i },
          { text: "Der Drucker ist offline", wert: "offline", muster: /offline/i },
          { text: "Er zeigt eine Meldung", wert: "meldung", muster: /zeigt eine meldung|fehlermeldung/i },
          { text: "Der Ausdruck sieht schlecht aus", wert: "schlecht", muster: /streifen|blass|verschmiert|sieht schlecht/i },
          { text: "Papier steckt fest und geht nicht heraus", wert: "papier", muster: /papierstau|steckt fest/i },
          { text: "Defekt, Brandgeruch oder ungewohnte Geräusche", wert: "defekt", muster: /defekt|verbrannt|brandgeruch|geräusch/i },
        ],
      },
      {
        id: "druckerAndere",
        kurz: "Andere können drucken",
        text: "Können andere Personen auf diesem Drucker drucken?",
        antworten: [
          { text: "Ja", wert: "ja" },
          { text: "Nein, niemand", wert: "nein", muster: /niemand/i },
          { text: "Weiss ich nicht", wert: "unbekannt" },
        ],
      },
      {
        id: "druckerVerbindung",
        kurz: "Verbindung",
        text: "Ist der Drucker mit einem Kabel oder über das Netzwerk verbunden?",
        antworten: [
          { text: "Kabel", wert: "kabel", muster: /kabel|usb/i },
          { text: "Netzwerk oder WLAN", wert: "netzwerk", muster: /netzwerk|wlan/i },
          { text: "Weiss ich nicht", wert: "unbekannt" },
        ],
      },
    ],
    sofortTicket: [
      { wenn: (f) => f.druckerProblem === "defekt", hinweis: "Bitte schalten Sie den Drucker aus und probieren Sie nicht weiter." },
      { wenn: (f) => f.druckerProblem === "papier", hinweis: "Bitte ziehen Sie nicht mit Gewalt am Papier. Darum kümmert sich der Support." },
      { wenn: (f, versuche) => f.druckerAndere === "nein" && versuche.length > 0, hinweis: "Wenn niemand drucken kann und der Neustart nicht hilft, liegt es am Drucker selbst." },
    ],
    loesungen: [
      { titel: "Drucker prüfen und neu starten", text: "Prüfen Sie Papier, Toner und Meldungen am Drucker. Schalten Sie ihn aus, trennen Sie ihn vom Strom, warten Sie 30 Sekunden und schalten Sie ihn wieder ein." },
      { titel: "Verbindung prüfen", text: "Sitzt das Kabel fest? Bei WLAN: Sind Computer und Drucker im selben Netz?", passt: (f) => f.druckerProblem === "offline" },
      { titel: "Richtigen Drucker wählen", text: "Öffnen Sie Einstellungen > Bluetooth & Geräte > Drucker & Scanner. Klicken Sie den Drucker an und wählen Sie «Als Standard festlegen».", passt: (f) => ["offline", "nichts"].includes(f.druckerProblem) },
      { titel: "Hängende Aufträge löschen", text: "Wählen Sie am gleichen Ort «Druckwarteschlange öffnen», brechen Sie Ihre eigenen Aufträge ab und drucken Sie neu.", passt: (f) => ["offline", "nichts"].includes(f.druckerProblem) },
    ],
  },

  wlan: {
    name: "WLAN",
    knopf: "WLAN",
    muster: /wlan|wifi|wi-fi|internet|netzwerk/i,
    fragen: [
      {
        id: "wlanOrt",
        kurz: "Ort",
        text: "Sind Sie im Büro oder zu Hause?",
        antworten: [
          { text: "Im Büro", wert: "buero", muster: /büro|firma/i },
          { text: "Zu Hause", wert: "zuhause", muster: /zu ?hause|daheim|homeoffice/i },
        ],
      },
      {
        id: "wlanAnderesGeraet",
        kurz: "Anderes Gerät hat WLAN",
        text: "Funktioniert das WLAN auf einem anderen Gerät, zum Beispiel auf dem Handy?",
        antworten: [
          { text: "Ja", wert: "ja" },
          { text: "Nein", wert: "nein" },
          { text: "Nein, mehrere Personen haben kein WLAN", wert: "mehrere" },
        ],
      },
      {
        id: "wlanAnzeige",
        kurz: "Anzeige",
        text: "Was sehen Sie am Computer?",
        antworten: [
          { text: "Kein WLAN in der Liste", wert: "leer" },
          { text: "Fehlermeldung beim Verbinden", wert: "fehler", muster: /fehlermeldung/i },
          { text: "«Verbunden», aber keine Webseite öffnet sich", wert: "verbunden", muster: /verbunden/i },
          { text: "Der WLAN-Schalter fehlt oder geht nicht an", wert: "schalter", muster: /schalter/i },
        ],
      },
    ],
    sofortTicket: [
      { wenn: (f) => f.wlanOrt === "buero" && f.betroffen === "mehrere", hinweis: "Wenn mehrere Personen betroffen sind, liegt es kaum an Ihrem Computer." },
      { wenn: (f) => f.wlanAnzeige === "schalter", hinweis: "Das muss sich der Support am Computer ansehen." },
    ],
    loesungen: [
      { titel: "WLAN einschalten", text: "Klicken Sie unten rechts auf das Netzwerksymbol. WLAN muss eingeschaltet und der Flugzeugmodus ausgeschaltet sein.", passt: (f) => f.wlanAnzeige === "leer" },
      { titel: "Computer neu starten", text: "Klicken Sie auf Start > Ein/Aus > Neu starten." },
      { titel: "Neu verbinden", text: "Nur wenn Sie das WLAN-Passwort kennen: Öffnen Sie Einstellungen > Netzwerk & Internet > WLAN > Bekannte Netzwerke verwalten. Wählen Sie bei Ihrem Netz «Vergessen» und verbinden Sie sich neu. Kennen Sie das Passwort nicht, wählen Sie einfach «Nein».", passt: (f) => f.wlanAnzeige !== "leer" },
      { titel: "Router neu starten", text: "Trennen Sie den Router vom Strom, warten Sie mindestens 30 Sekunden und stecken Sie ihn wieder ein. Warten Sie dann einige Minuten. Das Internet fällt solange für alle im Haushalt aus.", passt: (f) => f.wlanOrt === "zuhause" },
    ],
  },

  outlook: {
    name: "Outlook",
    knopf: "Outlook",
    muster: /outlook|e-?mail|\bmails?\b|postausgang|posteingang/i,
    fragen: [
      {
        id: "outlookProblem",
        kurz: "Problem",
        text: "Was klappt nicht?",
        antworten: [
          { text: "Outlook startet nicht oder hängt", wert: "start", muster: /startet nicht|hängt|öffnet nicht/i },
          { text: "E-Mails gehen nicht raus", wert: "senden", muster: /postausgang|nicht (raus|senden|verschick)/i },
          { text: "Es kommen keine E-Mails an", wert: "empfangen", muster: /kommen keine|keine (neuen )?(e-?)?mails/i },
          { text: "Outlook fragt immer nach dem Passwort", wert: "passwort", muster: /fragt.*(passwort|kennwort)/i },
          { text: "E-Mails sind verschwunden", wert: "weg", muster: /verschwunden/i },
        ],
      },
      {
        id: "outlookVersion",
        kurz: "«Datei» oben links",
        text: "Steht oben links im Fenster «Datei»?",
        antworten: [
          { text: "Ja", wert: "klassisch" },
          { text: "Nein", wert: "neu" },
          { text: "Weiss ich nicht", wert: "unbekannt" },
        ],
      },
      {
        id: "webseiten",
        kurz: "Webseiten öffnen sich",
        text: "Öffnen sich Webseiten im Browser normal?",
        antworten: [
          { text: "Ja", wert: "ja" },
          { text: "Nein", wert: "nein" },
        ],
      },
    ],
    // Kein Internet? Dann ist Outlook nicht die Ursache.
    wechsel: { wenn: (f) => f.webseiten === "nein", zu: "wlan", text: "Wenn sich auch keine Webseiten öffnen, liegt es nicht an Outlook. Wir schauen uns das WLAN an." },
    sofortTicket: [
      { wenn: (f) => f.betroffen === "mehrere", hinweis: "Wenn mehrere Personen das gleiche Problem haben, liegt es kaum an Ihrem Computer." },
      { wenn: (f) => f.outlookProblem === "weg", hinweis: "Verschwundene E-Mails soll der Support suchen, damit nichts verloren geht." },
    ],
    loesungen: [
      { titel: "Outlook neu starten", text: "Schliessen Sie Outlook ganz, warten Sie kurz und öffnen Sie es wieder." },
      { titel: "Offline-Modus ausschalten", text: "Klicken Sie auf «Senden/Empfangen». Ist «Offline arbeiten» farbig hervorgehoben, klicken Sie einmal darauf.", passt: (f) => f.outlookVersion === "klassisch" && ["senden", "empfangen"].includes(f.outlookProblem) },
      { titel: "Grossen Anhang entfernen", text: "Öffnen Sie im Postausgang die hängende E-Mail und entfernen Sie Anhänge über 20 MB. Senden Sie besser einen Link zur Datei.", passt: (f) => f.outlookProblem === "senden" },
      { titel: "Neues Passwort eingeben", text: "Haben Sie Ihr Passwort kürzlich geändert? Dann geben Sie das neue ein, wenn Outlook danach fragt. Schreiben Sie es nie hier in den Chat.", passt: (f) => f.outlookProblem === "passwort" },
      { titel: "Outlook abgesichert starten", text: "Drücken Sie die Windows-Taste + R, geben Sie outlook.exe /safe ein und drücken Sie Enter. Schliessen Sie Outlook danach und öffnen Sie es normal.", passt: (f) => f.outlookVersion === "klassisch" && f.outlookProblem === "start" },
    ],
  },

  langsam: {
    name: "Langsamer Computer",
    knopf: "Langsamer Computer",
    muster: /langsam|träge|ruckelt|hängt|stürzt/i,
    fragen: [
      {
        id: "langsamWas",
        kurz: "Betrifft",
        text: "Ist alles langsam oder nur ein bestimmtes Programm?",
        antworten: [
          { text: "Alles ist langsam", wert: "alles", muster: /alles/i },
          { text: "Nur ein Programm", wert: "programm", muster: /nur (ein|das) programm|excel|word|teams/i },
          { text: "Er wird sehr heiss, ist laut oder stürzt ab", wert: "defekt", muster: /heiss|geräusch|stürzt/i },
          { text: "Es erscheinen fremde Fenster oder Drohungen", wert: "fremd" },
        ],
      },
      {
        id: "seitWann",
        kurz: "Beginn",
        text: "Seit wann ist das so, und war vorher etwas anders, zum Beispiel ein neues Programm?",
        frei: true,
        antworten: [
          { text: "Seit heute", wert: "heute" },
          { text: "Seit ein paar Tagen", wert: "tage" },
          { text: "Schon länger", wert: "laenger" },
        ],
      },
      {
        id: "letzterNeustart",
        kurz: "Letzter Neustart",
        text: "Wann haben Sie den Computer zuletzt neu gestartet?",
        antworten: [
          { text: "Heute", wert: "heute", muster: /heute|gerade/i },
          { text: "Vor ein paar Tagen", wert: "tage", muster: /tag|gestern/i },
          { text: "Schon länger her oder weiss ich nicht", wert: "laenger", muster: /woche|monat|länger|weiss/i },
        ],
      },
    ],
    sofortTicket: [
      { wenn: (f) => f.langsamWas === "defekt", hinweis: "Das könnte am Gerät selbst liegen. Das muss sich der Support ansehen." },
    ],
    loesungen: [
      { titel: "Neu starten", text: "Speichern Sie offene Dateien und klicken Sie auf Start > Ein/Aus > Neu starten. Wichtig ist «Neu starten», denn beim Herunterfahren behält Windows oft einen Teil im Speicher.", passt: (f) => f.letzterNeustart !== "heute" },
      { titel: "Programme schliessen", text: "Schliessen Sie Programme und Browser-Tabs, die Sie gerade nicht brauchen." },
      { titel: "Speicherplatz schaffen", text: "Öffnen Sie Einstellungen > System > Speicher > Temporäre Dateien. Prüfen Sie, dass bei «Downloads» kein Häkchen gesetzt ist, sonst werden eigene Dateien gelöscht. Wählen Sie dann «Dateien entfernen».", passt: (f) => f.langsamWas === "alles" },
      { titel: "Weniger Programme beim Start", text: "Drücken Sie Ctrl + Shift + Esc und öffnen Sie links die Start-Apps. Deaktivieren Sie bekannte, nicht benötigte Programme mit der rechten Maustaste. Ändern Sie Virenschutz und Unbekanntes nicht.", passt: (f) => f.langsamWas === "alles" },
      { titel: "Updates installieren", text: "Öffnen Sie Einstellungen > Windows Update, suchen Sie nach Updates und starten Sie danach neu." },
    ],
  },
};

// Reihenfolge beim Erkennen: Das genauere Thema kommt zuerst.
// «Outlook ist langsam» ist zum Beispiel ein Outlook-Problem.
export const THEMEN_REIHENFOLGE = ["outlook", "drucker", "wlan", "passwort", "langsam"];

// Diese zwei Fragen bestimmen die Priorität. Sie kommen erst vor dem Ticket.
export const PRIORITAETS_FRAGEN = [
  {
    id: "arbeit",
    text: "Können Sie im Moment arbeiten?",
    antworten: [
      { text: "Ja, es stört nur", wert: "ja", muster: /ich nehme solange|stört nur|(trotzdem|normal|weiter) ?arbeiten/i },
      { text: "Nur eingeschränkt", wert: "eingeschraenkt", muster: /mühsam|eingeschränkt|teilweise/i },
      { text: "Nein, gar nicht", wert: "nein", muster: /nichts? (mehr )?arbeiten/i },
    ],
  },
  {
    id: "betroffen",
    text: "Sind nur Sie betroffen oder auch andere?",
    antworten: [
      { text: "Nur ich", wert: "eine", muster: /nur (ich|bei mir)/i },
      { text: "Auch andere", wert: "mehrere", muster: /ganze\w* (büro|team|abteilung|firma)|mehrere (personen|leute|kolleg|mitarbeit)|alle (kolleg|mitarbeit|haben|sind)|bei allen|niemand|andere auch/i },
    ],
  },
];

// Diese Frage folgt nach jeder Lösung.
export const HILFE_FRAGE = {
  id: "geholfen",
  text: "Hat das geholfen?",
  antworten: [
    { text: "Ja", wert: "ja" },
    { text: "Nein", wert: "nein" },
  ],
};

// Die Tabelle aus dem Wissensdokument: PRIORITAET[betroffen][arbeit]
export const PRIORITAET = {
  eine: { ja: "Niedrig", eingeschraenkt: "Mittel", nein: "Hoch" },
  mehrere: { ja: "Mittel", eingeschraenkt: "Hoch", nein: "Hoch" },
};

// Sicherheitsfälle haben Vorrang vor allem anderen.
export const SCHADSOFTWARE = /\b(virus|trojaner|schadsoftware|malware|ransomware|bitcoin)\b|lösegeld|erpress|drohung|geldforderung|fremde\w* fenster/i;
export const VERDACHT = /phishing|gehackt|(komisch|verdächtig|seltsam|merkwürdig|dubios|fremd|unbekannt)\w*\s+(\S+\s+)?(e-?mail|mail|link|nachricht|anhang|sms)|link.*(passwort|kennwort|daten).*eingegeben|(passwort|kennwort).*gestohlen|jemand.*(passwort|kennwort).*(kennen|kennt|weiss|gesehen)/i;
