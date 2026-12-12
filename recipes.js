const cats = [
  "Mediterran",
  "Asiatisch",
  "Orientalisch",
  "Italienisch",
  "Mexikanisch",
  "Winter",
  "Schnell",
  "Sport",
  "Frühstück",
];
const parse = (t) =>
  t ? t.split(" ").map((x) => [F[x.slice(0, 2)], Number(x.slice(2))]) : [];
const dress = [
  ["Ohne", ""],
  ["Zitronen-Tahini", "ta16 zi18"],
  ["Joghurt-Kräuter", "jo65 pe5 zi8"],
  ["Balsamico-Senf", "ba15 se6 oe8"],
  ["Sesam-Ingwer", "os7 in4 lm15 sm4"],
  ["Erdnuss-Limette", "eg16 lm18 in3"],
  ["Hummus-Zitrone", "hu40 zi15"],
  ["Basilikumpesto", "bs10 wa8 oe6 kn2"],
  ["Paprika", "pa55 oe8 zi10"],
  ["Knoblauch-Zitrone", "kn3 zi18 oe9"],
  ["Avocado-Limette", "av55 lm16"],
  ["Curry-Joghurt", "jo60 cu15"],
  ["Miso-Sesam", "mi12 sm6 lm12 os4"],
  ["Orange-Senf", "or35 se8 oe6"],
  ["Kräuter-Topfen", "tq75 pe6 zi12"],
  ["Soja-Limette", "so14 lm18 os6"],
].map(([title, t]) => ({ title, a: parse(t) }));
const simple = new Set(
  "ki li ei br zu me ch pa gu sp hb hi er kw wa re qu co ka bo ma ro ru tu av ap bi ha zi pe in lm bs kn or sm oe os ts sk tq jo ta eg"
    .split(" ")
    .map((k) => F[k]),
);
const allergens = (a) =>
  Object.entries({
    Milch: "fe sk mo jo tq",
    Ei: "ei",
    Soja: "to so mi ed",
    Gluten: "ha co nu so mi",
    Sesam: "ta sm os hu",
    Erdnuss: "eg",
    Walnuss: "wa",
    Senf: "se",
    Sulfite: "ba",
  })
    .filter(([_, t]) => a.some(([i]) => t.split(" ").some((k) => F[k] === i)))
    .map((x) => x[0])
    .join(", ") || "weitere Allergene";
const isVegan = (a) =>
  a.every(
    ([i]) =>
      !["fe", "sk", "mo", "jo", "tq", "ei"].some((k) => F[k] === i) &&
      i < Object.keys(F).length,
  );
const illustrate = (r) => "bowl" + Math.max(0, cats.indexOf(r.cat)) + ".webp";
const menu = [
  `Ägäis|2|qu110 ki100 gu110 pa90 fe55 ol15
Zitronenhain|9|ka160 li150 ru50 zu120 ei60
Kreta|14|co120 ki100 gu90 pa110 ol25 fe35
Bunte Riviera|3|qu100 li130 ts120 ru40 mo65
Sonnenbucht|6|re120 to125 zu130 pa80 ol20
Garten auf Naxos|1|li150 ei100 gu110 ma90 pe6
Sizilianische Linse|13|ka150 li130 me130 sp60 fe50
Olivenhain|8|co110 to145 gu100 ru45 ol25
Abend in Split|2|qu145 ei110 pa120 sp60 wa12
Zypern|9|bo135 fe55 gu100 ts100 co95`,
  `Kyoto Sesam|4|re135 to145 br150 ma60
Saigon Crunch|5|re110 ed130 ro90 gu100 to60
Miso-Garten|12|qu130 to130 ch120 sp65 sm7
Ingwergrün|15|re140 ei110 br140 ed55
Bangkok Limette|5|qu100 to150 pa90 ma100
Osaka|12|re110 ed120 zu120 ch90 ei55
Sesamrot|4|qu110 li135 ro90 ma80 to70
Jade|15|re130 to130 gu120 sp60 av45`,
  `Marrakesch|1|co110 ki130 ma100 sp55 pe8
Goldene Hügel|6|qu120 li120 tu150 fe45
Beirut|9|co125 li150 gu100 ts100 pe15 wa10
Safrangarten|11|re110 to150 me140 pa80 sm8
Damaszener Minze|2|ki130 ei100 gu130 ma70 ta8
Tahini & Kürbis|1|qu110 li140 tu140 ru45 fe25
Levante|6|co110 to135 zu130 me100
Atlas|13|ka130 ki110 ro90 ma80 fe40`,
  `Caprese Verde|7|nu130 mo85 ts130 ru40
Toskana|3|nu135 bo125 zu150 bs8 fe30
Siena|7|li150 mo75 ts130 sp60
Amalfi|9|nu140 ki100 me140 ru40 mo35
Genova|7|ka180 bo130 ch120 sp60 ei55
Florenz|3|qu125 mo80 zu120 pa80 ol18`,
  `Lima Verde|10|re100 bo145 pa110 gu80 ei55
Baja|8|qu110 bo120 av50 ts110 fe45
Fiesta|10|ka135 to135 pa110 ro85 bo55
Sonora|9|re110 bo150 ts120 gu100 fe40
Veracruz|10|qu115 ei110 bo90 pa100
Oaxaca|8|li145 to100 av50 ro90 ma80`,
  `Hüttenzauber|14|ka200 li140 tu150 sp60 wa10
Winterwald|3|qu110 to140 ch140 ro90
Kürbisgold|1|re100 ki120 tu140 br100
Bergluft|14|ka180 ei110 ch140 sp70 oe8
Dezemberrot|13|li145 fe55 ro110 ap85 ka100
Wurzelwärme|9|qu120 bo145 ma120 tu120 ei55`,
  `Mittagspause|14|qu130 ei110 gu120 pa90
Grüner Blitz|6|co120 to140 gu110 sp55
Fünf Farben|3|li155 mo80 ts120 ru50
Satt & frisch|2|ki140 fe60 gu120 pa90 wa8
Pausenglück|10|re110 bo140 gu110 ei60
Expressgarten|8|co130 ei100 sp60 ma90 fe35`,
  `Gipfeltour|15|re100 to165 ed85 br110
Rückenwind|14|ka160 ei110 li120 sp60
Alpenpass|2|qu100 to155 ki80 gu120
Kraftquelle|14|nu120 bo125 ch110 fe45
Seerunde|4|qu115 ed100 to130 ma80`,
  `Beerenmorgen|0|ha55 sk210 hi110 wa15
Kiwi-Crunch|0|ha50 sk200 kw120 sm8 wa12
Apfelgarten|0|ha50 tq200 ap140 wa14
Heidelbeertraum|0|ha55 sk200 hb110 eg17
Birne & Erdbeere|0|ha45 sk210 bi100 er100 wa14`,
];
const seed = menu.flatMap((group, c) =>
  group.split("\n").map((line, j) => {
    let [title, d, t] = line.split("|"),
      a = parse(t),
      extra = dress[d].a,
      energy = (rows) =>
        rows.reduce((v, [i, g]) => v + (base[i][2] * g) / 100, 0),
      k = (500 - energy(extra)) / energy(a);
    a = a.map(([i, g]) => [i, Math.round(g * k)]);
    let sweet = c === 8,
      warm = c === 5 || (!sweet && c !== 6 && j % 2 === 0),
      time = sweet ? 6 : c === 6 ? 10 : warm ? 20 : 15;
    let desc = sweet
      ? "Cremig mit frischem Obst und feinem Biss."
      : base[a[0][0]][1].split(/[, (]/)[0] +
        " mit " +
        base[a[1][0]][1].split(/[, (]/)[0] +
        " und " +
        dress[d].title +
        "-Dressing.";
    let steps = sweet
      ? "Obst waschen und mundgerecht schneiden. Haferflocken mit der Creme verrühren und kurz quellen lassen. Das Obst darauf verteilen und mit dem zerkleinerten Topping abschließen."
      : "1. Gegarte Zutaten fertig abwiegen. Die Zeit gilt bei vorbereiteten Komponenten. Frisches Gemüse waschen, in feine Streifen schneiden und Blätter trocken tupfen.\n" +
        (warm
          ? "2. Gegarte Komponenten mit einem Schluck Wasser zugedeckt 5–8 Minuten gründlich erhitzen. Rohkost und Käse separat lassen."
          : "2. Die vorbereitete Basis mit der Hälfte des Dressings vermengen und kurz ziehen lassen.") +
        "\n3. " +
        (t.includes("to")
          ? "Tofu würfeln und in einer beschichteten Pfanne ohne zusätzliches Öl goldbraun rösten. "
          : "") +
        (t.includes("ei") ? "Ei schälen und vierteln. " : "") +
        "Alle Komponenten nebeneinander anrichten und mit " +
        (warm ? "dem" : "dem übrigen") +
        " Dressing abschließen.";
    return {
      id: "r" + c + j,
      title: title
        .replace("Safrangarten", "Currygarten")
        .replace("Damaszener Minze", "Damaskus"),
      cat: cats[c],
      a,
      d: +d,
      time,
      desc,
      steps,
      warm,
      vegan: isVegan([...a, ...extra]),
      source:
        "Eigene Variante · Konzept nach https://www.loveandlemons.com/buddha-bowl-recipe/ · 12.12.2026",
    };
  }),
);
