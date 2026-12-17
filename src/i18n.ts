/*
 * Single translations object (DE). English copy lives in the client/content
 * JSON as before; German lives here and is applied at runtime by the i18n
 * script in BaseLayout (elements carry data-de / data-de-segs attributes,
 * .sr split-text rebuilds from these strings, React islands receive DE_COPY
 * as copyDe). Initial language is resolved in <head> by resolveLang()
 * (?lang=, then localStorage "dt-lang", then navigator.languages; English fallback).
 */

/** German copy-slots, keyed by the same slot names as the EN copy. */
export const DE_COPY: Record<string, string> = {
  // hero / buttons
  heroSubtitle:
    "Bootsausflüge zu den Inseln, Tauchen, Wüstensafaris und Touren nach Luxor und Kairo. Hotelabholung und Rücktransfer inklusive.",
  btnHero: "Ausflüge entdecken",
  btnProjects: "Die Orte entdecken",
  btnEstimate: "Trip planen",
  btnCta: "Meinen Trip planen",
  btnSub: "Diesen Trip anfragen",
  btnAbout: "Mehr über uns",
  btnInspection: "Alle Ausflüge ansehen",
  // stats
  stat1Label: "Auf der Liste",
  stat2Label: "Niedrigster Preis",
  stat3Label: "Tage zur Wahl",
  stat4Label: "Transfer inklusive",
  stat1Suffix: " Ausflüge",
  stat3Suffix: " Tage",
  // trips head
  tripsEyebrow: "Ausflüge",
  tripsIntro:
    "Wählen Sie nach Ihrem Wunsch: Strand, Riff, Wüste oder die Tempel am Nil.",
  // about
  aboutP1:
    "Dream Trips ist ein lokales Team in Hurghada. Wir kennen die Boote, die Riffe, die Fahrer und die Guides und stellen den Tag für Sie zusammen, damit Sie es nicht tun müssen.",
  aboutP2:
    "Die meisten unserer Gäste kommen an dieselbe Strandbar zurück und fragen nach demselben Kapitän. Wir halten die Gruppen klein, die Preise klar und die Abholung an Ihrem Hotel.",
  // how it works
  howEyebrow: "So funktioniert es",
  howSub: "Fragen zu Terminen, Hotel oder was Sie mitbringen sollten? Fragen Sie einfach. Unser lokales Team antwortet direkt im Chat.",
  howClosing: "Vom Abholen bis zum letzten Stopp: Wir kümmern uns um den ganzen Tag.",
  howCtaLabel: "Per WhatsApp schreiben",
  step1Title: "Senden Sie uns",
  step1Desc: "Ihr Datum, Hotel und den gewünschten Ausflug.",
  step1Fact: "Ein klarer Preis",
  step2Title: "Wir bestätigen",
  step2Desc: "die Tour, den Preis und die Abholzeit.",
  step2Fact: "Lokaler Kapitän",
  step3Title: "Wir holen Sie ab",
  step3Desc:
    "und bringen Sie zurück. Hin- und Rücktransfer inklusive.",
  step3Fact: "Transfer inklusive",
  // reviews
  reviewsEyebrow: "Gästestimmen",
  reviewsIntro: "Kurze Notizen von Gästen, die einen Tag mit uns verbracht haben.",
  // faq
  faqIntro: "Klare Antworten zu Preisen, Abholung, Booten und was Sie mitbringen sollten.",
  // cta
  ctaTitle: "Sagen Sie uns, welche Art von Tag Sie möchten.",
  ctaSub:
    "Senden Sie uns eine kurze Nachricht. Wir antworten innerhalb von {{reply}} mit den passenden Ausflügen, dem Preis und den Leistungen.",
  ctaNote: "Transfer in Hurghada inklusive. Preise pro Person, sofern beim Ausflug nicht anders angegeben.",
  // footer
  footerLine:
    "Inseln, Riffe, Wüste und der Nil, organisiert ab Hurghada. Transfer inklusive, ein klarer Preis.",
  footerAboutTitle: "Planen",
  footerContactTitle: "Kontakt",
  footerTripsTitle: "Ausflüge",
  footerCopyright: "© 2026 Dream Trips Hurghada",
  footerPrivacyLabel: "Datenschutz",
  footerTermsLabel: "AGB",
  // contact page (travel.json defaults)
  contactTitleA: "Trip",
  contactTitleB: " planen",
  contactIntro:
    "Nennen Sie uns Ihre Daten, Ihr Hotel und Ihre Wünsche. Wir antworten mit Ausflug, Preis und Abholzeit.",
  contactFormTitle: "Senden Sie uns eine Nachricht",
  contactFormIntro:
    "Das Formular läuft in Ihrem Browser auf dieser statischen Seite. Für einen Ausflug am selben Tag schreiben Sie uns bitte per WhatsApp.",
  contactPhoneLabel: "WhatsApp",
  contactEmailLabel: "E-Mail",
  contactAddressLabel: "Stützpunkt",
  contactHoursLabel: "Zeiten",
  contactDirectionsLabel: "Route anzeigen",
  contactEmergencyTitle: "Ausflug noch heute?",
  contactEmailNote: "Sie können uns auch direkt schreiben.",
  // modal + forms (form* slots)
  formDialogLabel: "Trip planen",
  formStepWord: "Schritt",
  formStepOf: "von",
  formStep1Heading: "Welche Art von Tag darf es sein?",
  formStep2Heading: "Wo übernachten Sie?",
  formStep3Heading: "Wann und wie viele Personen?",
  formStep4Heading: "Ihre Angaben",
  formTripAria: "Ausflugskategorie",
  formTimingAria: "Reisezeitraum",
  formNojsTitle: "Trip planen",
  formNojsIntro:
    "Diese statische Seite hat keinen Server. Schreiben Sie uns per WhatsApp oder E-Mail und nennen Sie uns Ihren Wunschausflug.",
  formNameLabel: "Ihr Name",
  formPhoneLabel: "Telefon / WhatsApp",
  formEmailLabel: "E-Mail",
  formZipLabel: "Hotel oder Stadtteil",
  formZipPlaceholder: "Hotelname oder Stadtteil",
  formChooseOne: "Bitte wählen",
  formTripLabel: "Ausflugskategorie",
  formHomeLabel: "Wo Sie übernachten",
  formHome1: "Hotel",
  formHome2: "Resort",
  formHome3: "Villa",
  formHome4: "Kreuzfahrtschiff",
  formAgeLabel: "Wie viele Personen?",
  formAge1: "1 bis 2",
  formAge2: "3 bis 5",
  formAge3: "6 bis 10",
  formAge4: "Mehr als 10",
  formTimingLabel: "Wann",
  formTiming1: "Nächste Woche",
  formTiming2: "Diesen Monat",
  formTiming3: "Nächsten Monat",
  formTiming4: "Noch in Planung",
  formTimingNote: "Termine sind flexibel möglich",
  formNotesLabel: "Sonst noch etwas?",
  formClaimLabel: "Ich benötige den Hoteltransfer",
  formConsentLine: "Wir verwenden Ihre Angaben nur, um Ihre Anfrage zu beantworten.",
  formErrorTitle: "Ihre Anfrage konnte nicht gesendet werden.",
  formErrorBefore:
    "Bitte prüfen Sie Ihre Verbindung und versuchen Sie es erneut. Wenn es weiterhin nicht klappt, schreiben Sie uns per WhatsApp an ",
  formErrorAfter: ".",
  formThanksTitle: "Vielen Dank",
  formThanksLead:
    "Wir haben Ihre Nachricht erhalten. Wir antworten Ihnen mit Ausflug, Preis und Abholzeit.",
  formNextLabel: "So geht es weiter",
  formNextStep1: "Wir lesen Ihre Nachricht und prüfen die Ausflüge.",
  formNextStep2: "Wir prüfen Boot und Wetter.",
  formNextStep3: "Sie erhalten den Preis und die Abholzeit.",
  formUnavailableText: "Diese Website ist derzeit nicht verfügbar.",
  formErrTrip: "Bitte wählen Sie eine Ausflugskategorie.",
  formErrZip: "Bitte nennen Sie Ihr Hotel oder Ihren Stadtteil.",
  formErrHome: "Bitte wählen Sie Ihre Unterkunftsart.",
  formErrAge: "Bitte wählen Sie die Personenzahl.",
  formErrTiming: "Bitte wählen Sie Ihren Reisezeitraum.",
  formErrName: "Bitte geben Sie Ihren Namen ein.",
  formErrPhone: "Bitte geben Sie eine Telefonnummer mit mindestens 10 Ziffern ein.",
  formErrEmail: "Bitte prüfen Sie die E-Mail-Adresse.",
  formErrNotes: "Bitte halten Sie die Nachricht unter 2000 Zeichen.",
  formSendingLabel: "Wird gesendet …",
  formHeldLabel: "Anfrage gespeichert",
  formHeldTitle: "Anfrage gespeichert",
  formHeldLead: "Ihre Anfrage ist gespeichert.",
  formHeldText:
    "Dieses Formular kann Ihnen derzeit nicht antworten. Schreiben Sie uns bitte direkt per WhatsApp für die schnellste Antwort.",
  formUnavailableLabel: "Nicht verfügbar",
  formUnavailableTitle: "Dieses Formular ist nicht verfügbar.",
  formUnavailableText2:
    "Dieses Unternehmen nimmt über dieses Formular derzeit keine Anfragen entgegen. Bitte schreiben Sie uns direkt per WhatsApp.",
  formRecapTrip: "Ausflug: ",
  formRecapProperty: "Übernachtung: ",
  formRecapZip: " · ",
  formRecapAge: "Personen: ",
  formRecapStart: "Wann: ",
  formRecapClaim: " · Transfer",
  formRecapPhone: "Telefon: ",
  formThanksTemplate: "Danke, %name%.",
  formThanksDefault: "Danke.",
  formDuplicateText: "Wir haben diese Nachricht bereits erhalten und antworten einmal.",
  formStatusDuplicate: "Bereits gesendet",
  formStatusSent: "Gesendet",
  formOfflineTitle: "Keine Verbindung",
  formRetryLabel: "Erneut versuchen",
  btnContinue: "Weiter",
  btnBack: "Zurück",
  btnSend: "Anfrage senden",
  btnStartOver: "Neu starten",
  btnClose: "Schließen",
  trip1Title: "Inseln & Strände",
  trip1Hint: "Strand- und Bootstag",
  trip2Title: "Meer & Tauchen",
  trip2Hint: "Riffe und Meeresleben",
  trip3Title: "Wüste & Safari",
  trip3Hint: "Dünen und Camp",
  trip4Title: "Kultur & Stadt",
  trip4Hint: "Tempel und Straßen",
};

/** Segmented (A / .hl B / C) headings: DE segments aligned to the EN ones. */
export const DE_SEGMENTS: Record<string, string[]> = {
  heroTitle: ["Unvergessliche Tagesausflüge in", "Hurghada"],
  tripsTitle: ["Für jede Art", "von Tag", "ab Hurghada"],
  howTitle: ["So wird Ihr Tag", "auf dem Roten Meer"],
  reviewsTitle: ["Was", "unsere Gäste", "sagen"],
  faqTitle: ["Fragen, die", "Gäste stellen", ""],
  contactTitle: ["Trip", "planen"],
};

/** Trips explorer DE strings. */
export const EXPLORE_DE = {
  searchPlaceholder: "Ausflüge suchen, z. B. Safari oder Orange …",
  sortLabel: "Sortieren",
  sortOptions: [
    { value: "featured", label: "Beliebt" },
    { value: "price-asc", label: "Preis aufsteigend" },
    { value: "price-desc", label: "Preis absteigend" },
    { value: "name", label: "Name A–Z" },
  ],
  all: "Alle",
  perPerson: "pro Person",
  transferNote: "Hin- und Rücktransfer inklusive",
  emptyTitle: "Kein Ausflug gefunden",
  emptyText: "Versuchen Sie einen anderen Suchbegriff.",
  book: "Anfragen",
};

/** Category labels by explorer key. */
export const CATS_DE: Record<string, string> = {
  islands: "Inseln & Meer",
  safari: "Safari & Abenteuer",
  diving: "Tauchen & Wasser",
  culture: "Kultur & Stadt",
  wellness: "Wellness & Specials",
};

/** DE trip titles/descriptions by slug (proper nouns stay; Sie form). */
export const TRIPS_DE: Record<string, { title: string; desc: string }> = {
  "orange-bay-island": {
    title: "Orange Bay Island",
    desc: "Weißer Sand, türkisfarbenes Wasser und ein Tag unter Palmen. Der Klassiker vor Hurghada.",
  },
  "hula-hula-island": {
    title: "Hula Hula Island",
    desc: "Entspannte Inselstimmung mit flachem, klarem Wasser zum Schwimmen und Schnorcheln.",
  },
  "super-safari-baby-lion": {
    title: "Super Safari mit Baby-Löwe",
    desc: "Quad-Tour in die Wüste, Beduinen-Camp und Zeit mit einem Baby-Löwen.",
  },
  "super-safari": {
    title: "Super Safari",
    desc: "Wüstenfahrt, Beduinen-Atmosphäre und ein Abend unter freiem Himmel.",
  },
  "private-safari": {
    title: "Private Safari",
    desc: "Die gleiche Wüstenroute, aber in Ihrer eigenen Gruppe und in Ihrem Tempo.",
  },
  "horse-riding": {
    title: "Horse Riding (privat)",
    desc: "Geführter Ausritt am Strand in der goldenen Stunde.",
  },
  "diving-two-dives": {
    title: "Diving Trip: 2 Tauchgänge",
    desc: "Zwei Tauchgänge an den Riffen vor Hurghada, mit Ausrüstung und Guide.",
  },
  "diving-four-dives": {
    title: "Diving Trip: 4 Tauchgänge",
    desc: "Ein längerer Tag: vier Tauchgänge, mehr Riff, Mittagessen an Bord.",
  },
  "scuba-diving": {
    title: "Scuba Diving",
    desc: "Ein erster Tauchgang mit Instruktor. Keine Erfahrung nötig.",
  },
  parasailing: {
    title: "Parasailing",
    desc: "Ein kurzer Flug über die Bucht, mit Gurtzeug und Bootscrew inklusive.",
  },
  "cairo-trip": {
    title: "Cairo Trip",
    desc: "Pyramiden, Museum und die Stadt, mit Guide und einem langen Tag unterwegs.",
  },
  "luxor-karnak-hatshepsut": {
    title: "Luxor Trip (Karnak & Hatschepsut)",
    desc: "Die Tempel am Nil an einem Tag, mit Guide.",
  },
  "luxor-balloon": {
    title: "Luxor Trip (Heißluftballon)",
    desc: "Sonnenaufgang im Heißluftballon über dem Nil, danach die Tempel.",
  },
  "eden-island": {
    title: "Eden Island",
    desc: "Eine ruhige Insel mit Lagunenflair und viel Platz zum Entspannen.",
  },
  "mahmya-island": {
    title: "Mahmya Island",
    desc: "Der lange Strandtag: weißer Sand, klares Wasser und Mittagessen.",
  },
  "private-speed-boat": {
    title: "Private Speed Boat",
    desc: "Ihr eigenes Boot, Ihre eigene Route: Orange Bay, Eden, Hula Hula, Delfine und White Island.",
  },
  "speed-boat-trip": {
    title: "Speed Boat Trip",
    desc: "Delfine beobachten und schnorcheln, schnell hinaus zum Riff.",
  },
  "massage-program": {
    title: "Massage Full Program",
    desc: "Spa, Sauna, Jacuzzi, Hammam, Maske und Massage.",
  },
  "romantic-wedding": {
    title: "Romantic Wedding",
    desc: "Eine intime Hochzeit am Strand, organisiert mit Ihrem Hotel.",
  },
  "hurghada-city-tour": {
    title: "Hurghada City Tour",
    desc: "Neue Stadt, Altstadt, Marina, Moschee, Kirche sowie Obst- und Fischmarkt.",
  },
};

/** Home FAQ DE pairs, aligned to the flattened EN faqGroups order. */
export const FAQ_DE = [
  {
    q: "Was kostet ein Ausflug?",
    a: "Die Preise beginnen bei 25 € und gehen bis 300 € für einen privaten Tag oder die Hochzeit. Jeder Ausflug auf dieser Seite zeigt seinen eigenen Preis, und der Transfer in Hurghada ist inklusive.",
  },
  {
    q: "Ist der Hoteltransfer inklusive?",
    a: "Ja, für Hotels in Hurghada. Wenn Sie außerhalb der Stadt übernachten, sagen Sie uns Bescheid. Wir prüfen Entfernung und Preis.",
  },
  {
    q: "Brauche ich Taucherfahrung?",
    a: "Nein. Der erste Tauchgang wird von einem Instruktor begleitet. Erfahrene Taucher können die Ausflüge mit zwei oder vier Tauchgängen buchen.",
  },
  {
    q: "Was passiert bei rauem Meer?",
    a: "Der Kapitän beobachtet das Meer. Falls das Boot nicht auslaufen kann, verschieben wir den Ausflug auf einen anderen Tag oder erstatten den Betrag.",
  },
  {
    q: "Was soll ich mitbringen?",
    a: "Ein Handtuch, Sonnencreme, einen Hut und Ihren Reisepass für Kairo oder Luxor. Wasser und Mittagessen an Bord sind inklusive, wo der Ausflug es nennt.",
  },
  {
    q: "Kann ich ein privates Boot buchen?",
    a: "Ja. Das private Speedboot gehört Ihnen für den ganzen Tag, mit eigener Route: Orange Bay, Eden, Hula Hula, die Delfine und White Island.",
  },
];

/** Review quotes DE, aligned to the reviews order. */
export const REVIEWS_DE = [
  "Das Boot fuhr pünktlich los und der Guide kannte jedes Riff beim Namen.",
  "Luxor ist ein langer Tag, aber der Guide hat die Tempel verständlich gemacht.",
  "Drei Ausflüge in einer Woche, jeder mit klarem Preis und Abholung am Hotel.",
  "Unsere Kinder liebten die Safari. Das Abendessen in der Wüste war das Beste.",
  "Ich war noch nie tauchen. Der Instruktor blieb die ganze Zeit bei mir.",
];

/** How-it-works headline (DE) and the example WhatsApp chat (EN/DE). */
export const HOW_HEADLINE_DE = "Buchen per WhatsApp: so einfach geht's.";
export const CHAT_DE = {
  tag: "Beispielgespräch",
  guest1:
    "Hallo! Wir möchten am Freitag auf die Orange Bay Island. 2 Personen, wir wohnen im Sunrise Resort.",
  team:
    "Hallo Lena! Orange Bay Island am Freitag für 2 Personen kostet 25 € pro Person. Wir holen Sie um 8:30 Uhr am Sunrise Resort ab. Soll ich den Ausflug für Sie reservieren?",
  guest2: "Ja, gerne. Vielen Dank!",
};

/** Header navigation (max 5): EN/DE labels + homepage anchor ids. */
export const NAV_ITEMS = [
  { en: "Trips", de: "Ausflüge", anchor: "trips" },
  { en: "How it works", de: "Ablauf", anchor: "how-we-work" },
  { en: "Reviews", de: "Reviews", anchor: "reviews" },
  { en: "FAQ", de: "FAQ", anchor: "faq" },
  { en: "About", de: "Über uns", anchor: "about" },
];

/** Meta per language (home). */
export const META_DE = {
  title: "Hurghada Ausflüge | Dream Trips Hurghada",
  description:
    "Bootsausflüge zu den Inseln, Tauchen, Wüstensafaris und Luxor- & Kairo-Touren ab Hurghada. Hotelabholung & Rücktransfer inklusive. Buchung per WhatsApp.",
};
