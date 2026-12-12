const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  root = $("main"),
  uid = () => crypto.randomUUID(),
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;"),
  round = (n) => (n == null ? "?" : +n.toFixed(1));
const today = () =>
    new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" }),
  date = (d) => new Date(d + "T12:00Z"),
  plus = (d, i) => new Date(+date(d) + 86400000 * i).toISOString().slice(0, 10),
  monday = (d) => plus(d, -((date(d).getUTCDay() + 6) % 7)),
  fmt = (d) =>
    date(d).toLocaleDateString("de-AT", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
const btn = (t, a, c = "") =>
    `<button class="${c}" onclick="${esc(a)}">${t}</button>`,
  input = (t, id, v = "", type = "text", extra = "") =>
    `<label>${t}<input id="${id}" type="${type}" value="${esc(v)}" ${extra}></label>`,
  num = (t, id, v = "", extra = "") =>
    input(t, id, v, "number", 'min="0" step="any" ' + extra),
  sel = (t, id, l, v = "", a = "") =>
    `<label>${t}<select id="${id}" onchange="${a}">${l.map((x, i) => `<option value="${i}" ${i == v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`,
  check = (t, id, v = false) =>
    `<label><input id="${id}" type=checkbox ${v ? "checked" : ""}>${t}</label>`,
  val = (id) => $("#" + id).value.trim(),
  n = (id) => Math.max(0, +val(id)),
  yes = (id) => $("#" + id).checked,
  box = (t, b) => `<details><summary>${t}</summary>${b}</details>`;
function pop(html) {
  modal.innerHTML = btn("✕", "modal.close()", "close") + html;
  modal.showModal();
  modal.scrollTop = 0;
}
const slots = ["Frühstück", "Mittagessen", "Abendessen", "Snack"],
  preferences = [
    "Neutral",
    "Lieblingslebensmittel",
    "Mag ich",
    "Mag ich nicht",
    "Nur gelegentlich",
    "Nicht verträglich",
    "Strikt ausgeschlossen",
  ];
const fresh = () => ({
  version: 1,
  name: "",
  foods: [],
  prefs: {},
  book: {},
  plans: [],
  logs: [],
  stock: [],
  shop: {},
  days: {},
  goal: 0,
  weight: false,
});
let s = fresh(),
  db,
  page = 0,
  week = monday(today()),
  day = today(),
  foods,
  recipes,
  edit,
  results = [],
  period = 7;
const storage = {
  async open() {
    return new Promise((ok, fail) => {
      let r = indexedDB.open("bowl-lab", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("local");
      r.onsuccess = () => {
        db = r.result;
        let q = db.transaction("local").objectStore("local").get("profile");
        q.onsuccess = () => ok(q.result);
        q.onerror = fail;
      };
      r.onerror = fail;
    });
  },
  write() {
    let tx = db.transaction("local", "readwrite");
    tx.onabort = () =>
      alert(
        "Speichern fehlgeschlagen. Bitte Backup anlegen und Speicherplatz prüfen.",
      );
    tx.objectStore("local").put(s, "profile");
  },
};
function refresh() {
  foods = [...base, ...s.foods];
  recipes = Object.values({
    ...Object.fromEntries(seed.map((r) => [r.id, r])),
    ...s.book,
  });
}
function save() {
  storage.write();
  refresh();
}
const nameOf = (i) => foods[i][1],
  parts = (r) => [...r.a, ...(dress[r.d]?.a || [])],
  sum = (a) =>
    labels.map((_, j) =>
      a.reduce(
        (t, [i, g]) =>
          t == null || foods[i][2 + j] == null
            ? null
            : t + (foods[i][2 + j] * g) / 100,
        0,
      ),
    ),
  nut = (r) => sum(parts(r)),
  scale = (a, k) => a.map(([i, g]) => [i, g * k]),
  byId = (id) => recipes.find((r) => r.id === id);
const norm = (t) =>
  t
    .toLowerCase()
    .replace(
      /\b(roh|gekocht|gegart|getrocknet|frisch|abgetropft|konserve)\b/g,
      "",
    )
    .trim();
function denied(a) {
  let banned = Object.keys(s.prefs).filter((i) => s.prefs[i] >= 5);
  return (
    banned.length &&
    a.some(
      ([i]) =>
        banned.some(
          (j) =>
            i == j ||
            [
              /milch|joghurt|skyr|quark|feta|mozzarella|käse/,
              /sesam|tahin/,
              /soja|edamame|tofu|miso/,
              /weizen|teigwaren|couscous|gluten|dinkel/,
              /kicher|hummus/,
              /broccoli|brokkoli/,
              /paprika/,
              /hühnerei/,
              /oliven/,
              /walnuss/,
              /kartoffel/,
              /reis\b/,
              /linse/,
              /quinoa/,
              /kürbis/,
              /erdnuss/,
            ].some(
              (re) => re.test(norm(nameOf(i))) && re.test(norm(nameOf(j))),
            ) ||
            norm(nameOf(i)).includes(norm(nameOf(j))) ||
            norm(nameOf(j)).includes(norm(nameOf(i))),
        ) ||
        (!simple.has(i) && !s.checked?.[i]),
    )
  );
}
const safe = (r) => !denied(parts(r)),
  stock = (i) => s.stock.filter((x) => x.i == i).reduce((t, x) => t + x.g, 0);
function metrics(v) {
  return (
    "<div class=metrics>" +
    ["kcal", "Protein · g", "Ballastst. · g"]
      .map((l, i) => `<div><b>${round(v[i])}</b><small>${l}</small></div>`)
      .join("") +
    "</div>"
  );
}
function table(v) {
  return labels
    .map(
      (l, i) => `<div class=row><span>${l}</span><b>${round(v[i])}</b></div>`,
    )
    .join("");
}
function art(r) {
  return `<img class=art alt="" src="${esc(r.photos?.[0] || illustrate(r))}">`;
}
function card(r, hero = false) {
  return `<article class="${hero ? "hero" : ""}">${art(r)}<div><small class=tag>${esc(r.cat)} · ${r.time} Min.</small><h2>${esc(r.title)}</h2><p>${esc(r.desc)}</p><p>${round(nut(r)[0])} kcal · ${round(nut(r)[1])} g Protein</p>${btn("Rezept öffnen ↗", `openRecipe('${r.id}')`, "primary")}${r.fav ? " ♥" : ""}</div></article>`;
}
function go(p = page) {
  page = p;
  modal.close();
  $("nav").innerHTML = ["Heute", "Bowls", "Planung", "Statistik", "Profil"]
    .map((t, i) =>
      btn(
        `<svg width=24 height=24 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.8 stroke-linejoin=round stroke-linecap=round><path d="${["M3 10L12 3L21 10V21H15V14H9V21H3Z", "M2 11H22Q20 21 12 21T2 11M6 8Q6 4 10 5M14 8Q14 2 20 3Q20 8 14 8", "M3 6H21V21H3ZM7 3V8M17 3V8M3 11H21M8 16H11", "M4 20V12M11 20V4M18 20V8", "M7 8A5 5 0 1 0 17 8A5 5 0 1 0 7 8M3 22Q3 15 12 15T21 22"][i]}"/></svg>${t}`,
        "go(" + i + ")",
        p == i ? "primary" : "",
      ),
    )
    .join("");
  root.innerHTML =
    [home, bowls, plan, stats, profile, shopping, generator, pantry][p]() +
    "<footer>Eat well. Feel good. Find your balance.</footer>";
  if (p == 3) plot();
  if (p == 1) gallery();
  if (p == 4) foodList();
  window.scrollTo(0, 0);
}
function done(x) {
  return s.logs.some((l) => l.plan === x.id);
}
function home() {
  let planned = s.plans
      .filter((x) => x.day === day)
      .sort((a, b) => a.slot - b.slot),
    logged = s.logs.filter((x) => x.day === day),
    v = total(logged),
    next = planned.find((x) => !done(x) && x.r),
    r =
      (next?.r ? { ...next.r, id: "upcoming" } : null) ||
      rank().find((x) => x.cat != "Frühstück");
  return `<span class=tag>${fmt(day)}</span><h1>Hallo${s.name ? ", " + esc(s.name) : ""}!</h1>
 ${!s.ready ? btn("Geschmacksprofil einrichten", "go(4)", "sun") : ""}
 ${r && safe(r) ? "<h3>" + (next ? "Als Nächstes · " + slots[next.slot] : "Eine Idee für dich") + "</h3>" + card(r, true) : ""}
 ${btn("✧ Bowl finden", "go(6)", "primary")}${btn("＋ Essen eintragen", "manual()")}${btn("Vorräte", "go(7)")}
 <h2>Gegessen</h2>${metrics(v)}${s.goal ? "Tagesziel " + esc(s.goal) + " kcal" : ""}
 ${logged.map((x) => line(x, true)).join("") || "Noch keine Einträge."}
 <h2>Geplant</h2>${planned.map((x) => line(x)).join("") || "Dein Plan ist noch offen."}
 ${btn("Zum Wochenplan", "go(2)")}${input("Tagebuchdatum", "diary", day, "date", "onchange='if(this.value){day=this.value;go()}'")}${well()}`;
}
const total = (logs) =>
  labels.map((_, j) =>
    logs.reduce((t, x) => (t == null || x.v[j] == null ? null : t + x.v[j]), 0),
  );
function bowls() {
  return `<h1>Mein Kochbuch</h1>${btn("✧ Bowl finden", "go(6)", "primary")}${btn("＋ Eigenes Rezept", "create()")}${btn("Dressings", "sauces()")}
 ${input("Suche nach Rezept oder Zutat", "query", "", "search", 'oninput="gallery()"')}<div class=pair>${sel("Sammlung", "cat", ["Alle", "♥ Favoriten", "Gespeichert", ...cats], 0, "gallery()")}${sel("Sortieren", "sort", ["Empfehlung", "Zeit ↑", "kcal ↑", "Protein ↓"], 0, "gallery()")}</div><div id=cards class=grid></div>`;
}
function gallery() {
  let l = rank().filter(
    (r) =>
      (!n("cat") ||
        (n("cat") == 1
          ? r.fav
          : n("cat") == 2
            ? s.book[r.id]
            : r.cat === cats[n("cat") - 3])) &&
      [r.title, ...parts(r).map(([i]) => nameOf(i))]
        .join(" ")
        .toLowerCase()
        .includes(val("query").toLowerCase()),
  );
  if (n("sort"))
    l.sort(
      (a, b) =>
        [0, a.time - b.time, nut(a)[0] - nut(b)[0], nut(b)[1] - nut(a)[1]][
          n("sort")
        ],
    );
  $("#cards").innerHTML =
    l.map((r) => card(r)).join("") || "Keine passenden Bowls.";
}
const picker = (id = "pick", v = "", a = "") =>
  input("Lebensmittel suchen", id, v, "search", `list="items" onchange="${a}"`);
function list() {
  let el =
    $("#items") ||
    document.body.appendChild(document.createElement("datalist"));
  el.id = "items";
  el.innerHTML = foods
    .map((f) => `<option value="${esc(f[1])}"></option>`)
    .join("");
}
const picked = (id) => foods.findIndex((x) => x[1] === val(id));
function create() {
  openRecipe(
    {
      id: uid(),
      title: "Eigene Bowl",
      cat: "Eigene",
      a: [],
      d: 0,
      time: 15,
      desc: "",
      steps: "",
    },
    true,
  );
}
function openRecipe(id, editing = false) {
  edit = structuredClone(
    id === "upcoming"
      ? (() => {
          let x = s.plans
            .filter((x) => x.day === day && !done(x) && x.r)
            .sort((a, b) => a.slot - b.slot)[0];
          return {
            ...x.r,
            portions: x.k,
            photos: byId(x.rid)?.photos || [],
            entryId: x.id,
          };
        })()
      : typeof id === "string"
        ? results.find((x) => x.id === id) || byId(id)
        : id,
  );
  edit.photos ??= [];
  edit.rate ??= [];
  renderRecipe(editing);
}
function renderRecipe(e = false) {
  let r = edit,
    logs = s.logs.filter((x) => x.rid === r.id),
    blocked = denied(parts(r));
  pop(`<h2>${esc(r.title)}</h2>${art(r)}<p>${esc(r.desc)}</p>
 ${blocked ? "<b>Gesperrt wegen Ausschluss oder ungeklärter Zusammensetzung.</b>" : ""}
 <div id=nutrition>${metrics(nut(r))}${box("Alle Nährwerte pro Portion", table(nut(r)))}</div>
 ${e ? input("Titel", "title", r.title) + input("Beschreibung", "desc", r.desc) + num("Minuten", "minutes", r.time) + input("Quelle / URL", "source", r.source) + `<label>Zubereitung<textarea rows=5 id=steps>${esc(r.steps)}</textarea></label>` : ""}
 <h3>Zutaten · 1 Portion</h3>${r.a.map(([i, g], j) => (e ? `<div class=row><span>${esc(nameOf(i))}</span><input aria-label="Gramm" type=number min=1 style="width:92px" value="${g}" onchange="edit.a[${j}][1]=Math.max(1,+this.value);this.value=edit.a[${j}][1];recalc()"> g ${btn("×", `syncEdit();edit.a.splice(${j},1);renderRecipe(true)`)}</div>` : `<p>${round(g)} g · ${esc(nameOf(i))}</p>`)).join("")}
 ${
   e
     ? picker() +
       num("Gramm", "grams", 100) +
       btn("Zutat ergänzen", "addIngredient()") +
       sel(
         "Dressing",
         "sauce",
         dress.map((x) => x.title),
         r.d,
         "syncEdit();renderRecipe(true)",
       )
     : ""
 }
 ${r.d ? `<h3>${dress[r.d].title}</h3>${ingredients(dress[r.d].a)}<p>Fein zerkleinern und cremig verrühren.</p>` : ""}
 <p>Enthält möglicherweise ${allergens(parts(r))}. Etiketten und Spuren selbst prüfen. Zusammensetzung von Fertigprodukten ungeprüft.</p>
 ${e ? "" : `<h3>Zubereitung · ${r.time} Min.</h3><p style="white-space:pre-line">${esc(r.steps)}</p><small>${esc(r.source)} · ${r.vegan ? "Vegan" : parts(r).every(([i]) => i < Object.keys(F).length) ? "Vegetarisch" : "Ernährungsform prüfen"} · Einfach · Frisch servieren. Für später Dressing getrennt kühlen.</small>`}
 ${num("Portionen zum Planen oder Eintragen", "portion", r.portions || 1, 'oninput="portionPreview()"')}<div id=preview></div>
 ${blocked || !parts(r).length ? "" : btn("Gegessen", "take(true)", "primary") + btn("Einplanen", "take(false)")}
 ${e ? "" : btn("Bearbeiten / Austauschen", "syncEdit();renderRecipe(true)")}
 ${input("Notiz", "notes", r.notes)}${check("♥ Favorit", "fav", r.fav)}
 ${box("Bewerten · 1 bis 5", ["Geschmack", "Sättigung", "Aufwand", "Verträglichkeit", "Wieder kochen?"].map((l, i) => sel(l, "rate" + i, i === 4 ? ["Offen", "Nein", "Ja"] : ["Offen", 1, 2, 3, 4, 5], r.rate[i])).join(""))}
 <small>${logs.length}× eingetragen · zuletzt ${
   logs
     .map((x) => x.day)
     .sort()
     .at(-1) || "–"
 }</small>
 <label>Foto aufnehmen oder auswählen<input type=file accept="image/*" onchange="photo(this.files[0])"></label>
 ${r.photos.map((p, i) => `<img width=90 src="${p}">${btn("Als Titelbild", `syncEdit();edit.photos.unshift(...edit.photos.splice(${i},1));renderRecipe(${e})`)}${btn("Entfernen", `syncEdit();edit.photos.splice(${i},1);renderRecipe(${e})`)}`).join("")}
 <hr>${btn("Speichern", "storeRecipe(false)", "primary")}${btn("Als Variante", "storeRecipe(true)")}${btn("PDF / Druck", "print()")}`);
  portionPreview();
}
function portionPreview() {
  let a = scale(parts(edit), n("portion"));
  $("#preview").innerHTML =
    n("portion") === 1 ? "" : metrics(sum(a)) + ingredients(a);
}
const ingredients = (a) =>
  a.map(([i, g]) => round(g) + " g " + esc(nameOf(i))).join(" · ");
function recalc() {
  $("#nutrition").innerHTML =
    metrics(nut(edit)) + box("Nährwerte", table(nut(edit)));
  portionPreview();
}
function syncEdit() {
  Object.assign(edit, {
    fav: yes("fav"),
    notes: val("notes"),
    rate: Array.from({ length: 5 }, (_, i) => n("rate" + i)),
    portions: n("portion") || 1,
  });
  if ($("#title"))
    Object.assign(edit, {
      title: val("title"),
      desc: val("desc"),
      time: n("minutes"),
      steps: val("steps"),
      source: val("source"),
      d: n("sauce"),
      vegan: isVegan([...edit.a, ...dress[n("sauce")].a]),
    });
}
function addIngredient() {
  let i = picked("pick");
  if (i < 0 || !n("grams"))
    return alert("Lebensmittel aus Liste und Menge wählen");
  syncEdit();
  edit.a.push([i, n("grams")]);
  renderRecipe(true);
}
async function photo(f) {
  if (!f) return;
  try {
    let b = await createImageBitmap(f),
      c = document.createElement("canvas"),
      k = Math.min(1, 1100 / Math.max(b.width, b.height));
    c.width = b.width * k;
    c.height = b.height * k;
    c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    syncEdit();
    edit.photos.unshift(c.toDataURL("image/jpeg", 0.78));
    renderRecipe(!!$("#title"));
  } catch {
    alert("Bitte JPEG oder PNG auswählen.");
  }
}
function storeRecipe(copy) {
  syncEdit();
  if (!edit.title || !parts(edit).length || denied(parts(edit)))
    return alert("Titel und zulässige Zutaten erforderlich.");
  if (copy) {
    edit.id = uid();
    edit.title += " · Variante";
  }
  delete edit.entryId;
  s.book[edit.id] = edit;
  results = [];
  save();
  go(1);
}
function sauces() {
  pop(
    "<h2>Dressing-Labor</h2>" +
      dress
        .slice(1)
        .filter((x) => !denied(x.a))
        .map((x) =>
          box(
            x.title,
            ingredients(x.a) +
              "<p>Fein mixen.</p>Pro Portion" +
              metrics(sum(x.a)) +
              "Pro 100 g" +
              metrics(sum(scale(x.a, 100 / x.a.reduce((t, y) => t + y[1], 0)))),
          ),
        )
        .join(""),
  );
}
function rank(useStock = false) {
  const recent = s.logs.filter((x) => x.day >= plus(today(), -7)),
    score = (r) => {
      let p = parts(r).reduce(
        (t, [i]) =>
          t +
          [0, 5, 2, -20, -3][s.prefs[i] || 0] +
          (stock(i) ? (useStock ? 25 : 3) : 0) +
          (s.stock.some(
            (x) =>
              x.i === i &&
              x.g &&
              (x.open || (x.end && x.end <= plus(today(), 3))),
          )
            ? 4
            : 0),
        0,
      );
      return (
        p +
        (r.fav ? 5 : 0) +
        (r.rate?.[0] || 0) +
        (r.rate?.[1] || 0) -
        (r.rate?.[4] === 1 ? 10 : 0) -
        recent.filter((x) => x.rid === r.id).length * 5 +
        (r.cat === "Winter" && [11, 0, 1].includes(date(today()).getUTCMonth())
          ? 2
          : 0)
      );
    };
  return recipes
    .filter(safe)
    .map((r) => [r, score(r)])
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);
}
function generator() {
  return (
    "<h1>Bowl finden</h1><div class=pair>" +
    num("kcal pro Portion", "kcal", s.bowl || 500) +
    num("Protein · g", "protein", 30) +
    num("Max. Minuten", "time", 30) +
    num("Portionen", "count", 1) +
    sel("Richtung", "flavour", ["Alle", ...cats]) +
    sel("Temperatur", "temp", ["Egal", "Warm", "Kalt"]) +
    sel("Mahlzeit", "when", ["Alle", ...slots]) +
    sel("Ernährungsform", "diet", ["Alle", "Vegetarisch", "Vegan"]) +
    "</div>" +
    input("Muss enthalten · mit Komma trennen", "must") +
    input("Weglassen · mit Komma trennen", "omit") +
    check("Vorräte bevorzugen", "use", true) +
    check("Preisbewusst · einfache Basis", "cheap") +
    check("Meal Prep · kalt", "prep") +
    check("Sättigend · ab 8 g Ballaststoffen", "fiber") +
    check("Proteinreich · ab 30 g", "high") +
    btn("Ideen anzeigen", "generate()", "primary") +
    "<p id=hint></p><div class=grid id=ideas></div>"
  );
}
function generate() {
  let target = n("kcal") || 500,
    protein = n("protein"),
    terms = (id) =>
      val(id)
        .toLowerCase()
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
  results = rank(yes("use"))
    .flatMap((r, pos) => {
      let t = parts(r)
        .map(([i]) => nameOf(i))
        .join(" ")
        .toLowerCase();
      if (
        !terms("must").every((x) => t.includes(x)) ||
        terms("omit").some((x) => t.includes(x)) ||
        (n("flavour") && r.cat !== cats[n("flavour") - 1]) ||
        (n("temp") && !!r.warm !== (n("temp") === 1)) ||
        (n("diet") === 1 &&
          parts(r).some(([i]) => i >= Object.keys(F).length)) ||
        (n("diet") === 2 && !r.vegan) ||
        (n("when") &&
          n("when") < 4 &&
          (r.cat === "Frühstück") !== (n("when") === 1)) ||
        r.time > n("time") ||
        (yes("prep") && r.warm) ||
        (yes("cheap") && !/reis|kartoffel|hafer|linse/.test(t))
      )
        return [];
      let best;
      for (let k = 7; k <= 14; k++)
        for (let m = 7; m <= 14; m++) {
          let a = r.a.map(([i, g], j) => [
              i,
              Math.max(1, Math.round((g * (j === 1 ? m : k)) / 10)),
            ]),
            [e, p, f] = sum([...a, ...dress[r.d].a]).slice(0, 3);
          if (!e || (yes("high") && p < 30) || (yes("fiber") && f < 8))
            continue;
          let cost =
            Math.abs(e - target) +
            Math.abs((p ?? 0) - protein) * 3 +
            Math.max(0, 8 - (f ?? 0)) * 2 +
            pos * 0.65;
          if (!best || best.cost > cost)
            best = { ...r, a, cost, id: uid(), portions: n("count") || 1 };
        }
      return best ? [best] : [];
    })
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 3);
  $("#hint").textContent = results.length
    ? "Nächste Treffer pro Portion. Ziele können abweichen. Als Variante speichern, um die Mengen zu behalten."
    : "Keine Treffer. Locker zuerst Zeit oder Geschmacksrichtung.";
  $("#ideas").innerHTML = results.map((x) => card(x)).join("");
}
function entryForm(d = day, slot = 1) {
  return input("Datum", "on", d, "date") + sel("Mahlzeit", "slot", slots, slot);
}
let pending;
function take(log) {
  if (
    log &&
    edit.entryId &&
    !$("#title") &&
    findPlan(edit.entryId)?.k === n("portion")
  )
    return eat(findPlan(edit.entryId));

  syncEdit();
  if (!n("portion") || !safe(edit) || !parts(edit).length)
    return alert("Menge und Ausschlüsse prüfen.");
  pending = make(edit, day, 1, n("portion"));
  pop(
    "<h2>" +
      esc(edit.title) +
      "</h2>" +
      entryForm(day, edit.cat === "Frühstück" ? 0 : 1) +
      btn(
        log ? "Jetzt eintragen" : "Planen",
        "commitEntry(" + log + ")",
        "primary",
      ),
  );
}
const make = (r, d, slot, k = 1) => ({
  id: uid(),
  day: d,
  slot,
  title: r.title,
  k,
  rid: r.id,
  r: structuredClone({ ...r, photos: [] }),
  a: scale(parts(r), k),
  v: sum(scale(parts(r), k)),
});
function commitEntry(log) {
  if (!val("on")) return;
  pending.day = val("on");
  pending.slot = n("slot");
  week = monday(pending.day);
  if (log) {
    day = pending.day;
    eat(pending);
    go(0);
  } else {
    s.plans.push(pending);
    save();
    go(2);
  }
}
function manual(d = day, slot = 3) {
  let frequent = [
    ...new Set(s.logs.flatMap((x) => x.a.map((y) => y[0]))),
  ].slice(-5);
  pop(
    "<h2>Eintragen</h2>" +
      entryForm(d, slot) +
      sel("Bowl wählen", "recipe", ["Keine", ...rank().map((x) => x.title)]) +
      num("Bowl-Portionen", "many", 1) +
      "<hr>Oder ein Lebensmittel" +
      picker() +
      frequent
        .map((i) =>
          btn(
            esc(nameOf(i)),
            `document.getElementById('pick').value=nameOf(${i})`,
          ),
        )
        .join("") +
      num("Gramm", "grams", 100) +
      "<hr>Oder freie Mahlzeit / Restaurant" +
      input("Bezeichnung", "free") +
      num("kcal geschätzt", "est") +
      btn("Gegessen", "addManual(true)", "primary") +
      btn("Nur planen", "addManual(false)"),
  );
}
function addManual(log) {
  let r = rank()[n("recipe") - 1],
    i = picked("pick");
  if (r && n("many")) pending = make(r, val("on"), n("slot"), n("many"));
  else {
    if (val("pick") && (i < 0 || !n("grams")))
      return alert("Aus Liste wählen und Gramm eintragen.");
    if (i < 0 && !val("free"))
      return alert("Eine Mahlzeit auswählen oder benennen.");
    let a = i < 0 ? [] : [[i, n("grams")]];
    if (denied(a)) return alert("Ausschluss oder Zusammensetzung ungeklärt.");
    pending = {
      id: uid(),
      title: i < 0 ? val("free") + " (geschätzt)" : nameOf(i),
      k: 1,
      a,
      v: a.length
        ? sum(a)
        : labels.map((_, j) => (!j && val("est") ? n("est") : null)),
    };
  }
  commitEntry(log);
}
function eat(x) {
  if (done(x) || denied(x.a)) return alert("Schon erfasst oder gesperrt.");
  if (x.a.some(([i]) => stock(i)) && confirm("Zutaten vom Vorrat abziehen?"))
    for (let [i, g] of x.a)
      for (let y of s.stock
        .filter((y) => y.i === i)
        .sort((a, b) => (a.end || "9999").localeCompare(b.end || "9999"))) {
        let q = Math.min(g, y.g);
        g -= q;
        y.g -= q;
      }
  let l = structuredClone(x);
  delete l.r;
  l.id = uid();
  l.plan = x.id;
  s.logs.push(l);
  save();
  go();
}
function line(x, log = false) {
  let id = "'" + x.id + "'",
    d = done(x),
    blocked = denied(x.a);
  return `<article draggable="${!log && !d && !x.lock}" ondragstart="event.dataTransfer.setData('text/plain',${id})"><small>${slots[x.slot]} · ${round(x.v[0])} kcal ${x.k !== 1 ? "· × " + x.k : ""}</small><h3>${esc(x.title)}</h3>${log ? box("Details", ingredients(x.a) + table(x.v)) : blocked ? "Gesperrt" : d ? "✓ Gegessen" : btn("Gegessen", `eat(findPlan(${id}))`, "primary") + (x.r ? btn("Rezept", `openRecipe({...findPlan(${id}).r,portions:findPlan(${id}).k,photos:byId(findPlan(${id}).rid)?.photos||[]})`) : "") + btn(x.lock ? "Entsperren" : "Sperren", `toggle(${id})`) + (x.lock ? "" : btn("Ändern", `move(${id})`))}
 ${log || (!d && !x.lock) ? btn("Entfernen", `removeEntry(${id},${log})`) : ""}</article>`;
}
const findPlan = (id) => s.plans.find((x) => x.id === id);
function removeEntry(id, log) {
  if (confirm("Eintrag entfernen? Vorräte bleiben unverändert.")) {
    let key = log ? "logs" : "plans";
    s[key] = s[key].filter((x) => x.id !== id);
    save();
    go();
  }
}
function toggle(id) {
  let x = findPlan(id);
  x.lock = !x.lock;
  save();
  go();
}
function move(id) {
  let x = findPlan(id);
  pop(
    "<h2>Plan ändern</h2>" +
      entryForm(x.day, x.slot) +
      sel("Ersetzen", "swap", ["Beibehalten", ...rank().map((r) => r.title)]) +
      num("Portionen", "factor", x.k) +
      btn("Übernehmen", `changePlan('${id}')`),
  );
}
function changePlan(id) {
  let x = findPlan(id),
    r = rank()[n("swap") - 1] || x.r;
  if (!val("on") || !n("factor")) return;
  Object.assign(
    x,
    r
      ? { ...make(r, val("on"), n("slot"), n("factor")), id }
      : { day: val("on"), slot: n("slot") },
  );
  save();
  go();
}
const days = () => Array.from({ length: 7 }, (_, i) => plus(week, i)),
  weekNav = () =>
    `<div class=row>${btn("‹", "week=plus(week,-7);go()")}<b>${week} – ${plus(week, 6).slice(5)}</b>${btn("›", "week=plus(week,7);go()")}</div>`;
function plan() {
  return (
    "<h1>Wochenplan</h1>" +
    weekNav() +
    btn("Woche füllen", "autoPlan(days())", "primary") +
    btn("Einkauf", "go(5)") +
    btn("Vorwoche übernehmen", "copyWeek()") +
    btn("PDF", "print()") +
    num("Max. Wiederholungen je Rezept", "repeat", 1) +
    days()
      .map(
        (d) =>
          `<section ondragover="event.preventDefault()" ondrop="dropMeal(event,'${d}')"><h3>${fmt(d)}</h3>${s.plans
            .filter((x) => x.day === d)
            .sort((a, b) => a.slot - b.slot)
            .map((x) => line(x))
            .join(
              "",
            )}${btn("＋ Mahlzeit", `manual('${d}',1)`)}${btn("Neu planen", `autoPlan(['${d}'])`)}</section>`,
      )
      .join("")
  );
}
function dropMeal(e, d) {
  e.preventDefault();
  let x = findPlan(e.dataTransfer.getData("text/plain"));
  if (x && !x.lock && !done(x)) {
    x.day = d;
    save();
    go();
  }
}
function copyWeek() {
  for (let x of [...s.plans])
    if (
      monday(x.day) === plus(week, -7) &&
      !denied(x.a) &&
      !s.plans.some((y) => y.day === plus(x.day, 7) && y.slot === x.slot)
    )
      s.plans.push({ ...structuredClone(x), day: plus(x.day, 7), id: uid() });
  save();
  go();
}
function autoPlan(ds) {
  let pool = rank(true),
    prior = s.plans.filter(
      (x) => !ds.includes(x.day) || x.lock || done(x) || !x.auto,
    ),
    limit = 1 + n("repeat"),
    missing = 0;
  for (let d of ds)
    for (let slot of [0, 1, 2]) {
      if (prior.some((x) => x.day === d && x.slot === slot)) continue;
      let used = prior.filter((x) => monday(x.day) === week),
        options = pool.filter(
          (r) =>
            (slot === 0) === (r.cat === "Frühstück") &&
            used.filter((x) => x.rid === r.id).length < limit &&
            !used.some((x) => x.day === d && x.rid === r.id),
        );
      let scored = options.map((r, j) => [
        r,
        j +
          Math.random() * 9 +
          used.filter((x) => x.rid === r.id).length * 35 +
          Math.abs(nut(r)[0] - (s.bowl || 500)) / 15 +
          Math.max(0, 25 - nut(r)[1]) +
          Math.max(0, 8 - nut(r)[2]),
      ]);
      let r = scored.sort((a, b) => a[1] - b[1])[0]?.[0];
      if (r) prior.push({ ...make(r, d, slot), auto: true });
      else missing++;
    }
  s.plans = prior;
  save();
  go();
  if (missing)
    alert(
      missing +
        " Plätze offen. Bitte Rezeptauswahl oder Wiederholungen prüfen.",
    );
}
function pantry() {
  return (
    "<h1>Mein Kühlschrank</h1>" +
    btn("Was kann ich heute kochen?", "go(6);generate()", "primary") +
    picker() +
    num("Menge in g · bei Konserven abgetropft", "amount") +
    input("Lagerort", "place", "Kühlschrank") +
    input("Gekauft", "purchase", today(), "date") +
    input("Mindestens haltbar bis", "end", "", "date") +
    check("Angebrochen", "opened") +
    btn("Hinzufügen", "addStock()") +
    s.stock
      .map(
        (x, j) =>
          `<article>${esc(nameOf(x.i))} · ${round(x.g)} g<p>${esc(x.place)} · ${esc(x.end)} ${x.open ? "· offen" : ""}</p>${btn("Entfernen", `s.stock.splice(${j},1);save();go()`)}</article>`,
      )
      .join("")
  );
}
function addStock() {
  let i = picked("pick");
  if (i < 0 || !n("amount"))
    return alert("Bitte Lebensmittel und Gramm wählen.");
  s.stock.push({
    i,
    g: n("amount"),
    place: val("place"),
    date: val("purchase"),
    end: val("end"),
    open: yes("opened"),
  });
  save();
  go();
}
const area = (t) =>
  /konserve|abgetropft/i.test(t)
    ? "Konserven"
    : /tiefgefroren/i.test(t)
      ? "Tiefkühlprodukte"
      : /tofu|feta|käse|skyr|quark|joghurt|mozzarella|hummus|hühnerei/i.test(t)
        ? "Kühlregal"
        : /öl|essig|sauce|senf|miso/i.test(t)
          ? "Gewürze & Öle"
          : /reis|teigwaren|flocken|quinoa|couscous|linse|bohne|kicher|sesam|walnuss/i.test(
                t,
              )
            ? "Trockenprodukte"
            : "Obst & Gemüse";
function needs() {
  let amounts = {};
  for (let x of s.plans)
    if (monday(x.day) === week && !done(x) && !denied(x.a))
      for (let [i, g] of x.a) amounts[i] = (amounts[i] || 0) + g;
  return amounts;
}
function shopRows() {
  let amounts = needs(),
    saved = s.shop[week] || {};
  return [...new Set([...Object.keys(amounts), ...Object.keys(saved)])]
    .map((key) => {
      let x = saved[key] || {},
        i = +key,
        name = x.name ?? nameOf(i),
        need = amounts[key] || 0,
        net = Math.max(0, need - stock(i)),
        pack = x.pack || 0,
        buy = x.buy ?? (pack ? Math.ceil(net / pack) * pack : Math.ceil(net));
      return {
        key,
        name,
        group: x.name ? "Sonstiges" : area(name),
        need,
        net,
        pack,
        buy,
        done: x.done,
        unit: x.unit || "g",
      };
    })
    .sort((a, b) => a.group.localeCompare(b.group));
}
function shopping() {
  let group = "",
    html = "";
  shopRows().forEach((x, j) => {
    if (group !== x.group) {
      group = x.group;
      html += "<h3>" + group + "</h3>";
    }
    html += `<article><label><input type=checkbox ${x.done ? "checked" : ""} onchange="mark(${j},this.checked)">${esc(x.name)} · <b>${round(x.buy)} ${esc(x.unit)}</b></label><small>Bedarf ${round(x.need)} · nach Vorrat ${round(x.net)} · Rest ${round(Math.max(0, x.buy - x.net))}</small> ${btn("Ändern", `adjust(${j})`)}</article>`;
  });
  return (
    "<h1>Einkauf</h1>" +
    weekNav() +
    btn("Kopieren", "copyList()", "primary") +
    btn("PDF / Druck", "print()") +
    btn("Vorräte", "go(7)") +
    "<p>Nur offene, zulässige Mahlzeiten. Gewichte wie im Rezept, auch gekocht oder abgetropft. Für trockene Ware die Ausbeute laut Packung beachten.</p>" +
    html +
    "<div class=hide>" +
    input("Extra-Produkt", "extra") +
    num("Menge", "qty", 1) +
    input("Einheit", "unit", "Stk.") +
    btn("Ergänzen", "addExtra()") +
    "</div>"
  );
}
function setItem(key, patch) {
  s.shop[week] ??= {};
  s.shop[week][key] = { ...s.shop[week][key], ...patch };
  save();
  let y = scrollY;
  go();
  scrollTo(0, y);
}
function mark(j, b) {
  let x = shopRows()[j];
  setItem(x.key, { done: b, buy: b ? x.buy : undefined });
}
function adjust(j) {
  let x = shopRows()[j];
  pop(
    "<h2>" +
      esc(x.name) +
      "</h2>" +
      num("Einkaufsmenge · leer für automatisch", "buy", x.buy) +
      num("Packungsgröße in derselben Einheit", "pack", x.pack) +
      btn(
        "Übernehmen",
        `setItem(shopRows()[${j}].key,{buy:val('buy')?n('buy'):undefined,pack:n('pack')})`,
      ) +
      (isNaN(+x.key)
        ? btn(
            "Löschen",
            `delete s.shop[week][shopRows()[${j}].key];save();go()`,
          )
        : ""),
  );
}
function addExtra() {
  if (val("extra"))
    setItem(uid(), { name: val("extra"), unit: val("unit"), buy: n("qty") });
}
async function copyList() {
  let t = shopRows()
    .map(
      (x) =>
        (x.done ? "✓ " : "□ ") + x.name + " " + round(x.buy) + " " + x.unit,
    )
    .join("\n");
  try {
    await navigator.clipboard.writeText(t);
    alert("Kopiert");
  } catch {
    pop("<textarea>" + esc(t) + "</textarea>");
  }
}
function profile() {
  return (
    "<h1>Mein Profil</h1><p>Nur in diesem Browser gespeichert. Erstelle regelmäßig ein Backup.</p>" +
    input("Vorname", "person", s.name) +
    num("Tagesziel kcal · freiwillig", "goal", s.goal || "") +
    num("Wunsch pro Bowl · kcal", "target", s.bowl || 500) +
    check("Gewicht und Körperfett anzeigen", "weight", s.weight) +
    num("Gewichtsziel kg · freiwillig", "wg", s.wg || "") +
    btn("Profil bestätigen", "settings()", "primary") +
    btn("Vorräte", "go(7)") +
    "<h2>Mein Geschmack</h2><p>Jede Auswahl wird sofort gespeichert. Bei Unverträglichkeit oder striktem Ausschluss sperren wir zusätzlich ungeklärte Produkte. Kein verlässlicher Allergieschutz. Bitte Varianten und Produktetiketten selbst prüfen.</p>" +
    input(
      "Lebensmittel suchen",
      "lookup",
      "",
      "search",
      'oninput="foodList()"',
    ) +
    "<div id=foodList></div>" +
    box(
      "Eigenes Lebensmittel",
      input("Name und Zustand", "custom") +
        labels
          .slice(0, 5)
          .map((l, i) => num(l + " je 100 g", "nut" + i))
          .join("") +
        btn("Speichern", "customFood()"),
    ) +
    "<h2>Meine Daten</h2>" +
    btn("Backup mit Fotos", 'download("bowl.json",JSON.stringify(s))') +
    btn("Tagebuch CSV", "csv(false)") +
    btn("Gewicht CSV", "csv(true)") +
    input(
      "Backup wiederherstellen",
      "restore",
      "",
      "file",
      'accept=".json" onchange="restoreData(this.files[0])"',
    ) +
    btn("Alle persönlichen Daten löschen", "erase()", "sun") +
    '<p>Max Rubner-Institut (2025) · <a href="https://doi.org/10.25826/Data20251217-134202-0">BLS 4.0</a> · Auszug, gerundet · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. ? bedeutet unbekannt. Bilder sind KI-Beispiele je Kategorie.</p>'
  );
}
function settings() {
  Object.assign(s, {
    name: val("person"),
    goal: n("goal"),
    bowl: n("target") || 500,
    weight: yes("weight"),
    wg: n("wg"),
    ready: true,
  });
  save();
  navigator.storage?.persist?.();
  go(0);
}
function foodList() {
  $("#foodList").innerHTML =
    foods
      .map((x, i) => [i, x])
      .filter(([i, x]) =>
        val("lookup")
          ? x[1].toLowerCase().includes(val("lookup").toLowerCase())
          : i < 20 || s.checked?.[i] || s.prefs[i] || i >= base.length,
      )
      .map(
        ([i, x]) =>
          sel(
            esc(x[1]),
            "pref" + i,
            preferences,
            s.prefs[i],
            `s.prefs[${i}]=+this.value;if(+this.value>=5)s.checked={};save();foodList()`,
          ) +
          (!simple.has(i) &&
          Object.values(s.prefs).some((v) => v >= 5) &&
          !(s.prefs[i] >= 5)
            ? `<label><input type=checkbox ${s.checked?.[i] ? "checked" : ""} onchange="s.checked??={};s.checked[${i}]=this.checked;save()">Zutatenliste selbst geprüft und freigegeben</label>`
            : ""),
      )
      .join("") || "Keine Treffer.";
}
function customFood() {
  if (
    !val("custom") ||
    !val("nut0") ||
    foods.some((x) => x[1] === val("custom"))
  )
    return alert("Eindeutiger Name und Energie erforderlich.");
  s.foods.push([
    uid(),
    val("custom"),
    ...labels.map((_, j) => (j < 5 && val("nut" + j) ? n("nut" + j) : null)),
  ]);
  save();
  list();
  go();
}
const fields = [
  "Wasser · ml",
  "Bewegung · Minuten",
  "Energie",
  "Hunger",
  "Sättigung",
  "Verdauung & Verträglichkeit",
  "Wohlbefinden",
  "Gewicht · kg",
  "Körperfett · %",
];
function well() {
  let x = s.days[day] || {};
  return box(
    "Wohlbefinden & Wasser",
    fields
      .slice(0, s.weight ? 9 : 7)
      .map((l, i) =>
        input(
          l,
          "w" + i,
          x[i],
          i < 2 || i > 6 ? "number" : "text",
          'step="any" min=0',
        ),
      )
      .join("") +
      check("Tag vollständig erfasst", "complete", x.complete) +
      btn("Speichern", "saveDay()"),
  );
}
function saveDay() {
  let x = (s.days[day] ??= {});
  fields.forEach((_, i) => {
    if ($("#w" + i)) x[i] = val("w" + i);
  });
  x.complete = yes("complete");
  save();
  go();
}
let start, end;
function stats() {
  let last = end || today(),
    first = start || plus(last, 1 - period);
  return (
    "<h1>Mein Verlauf</h1>" +
    [1, 7, 30, 90]
      .map((i) =>
        btn(
          i === 1 ? "Heute" : i + " Tage",
          `start=end=null;period=${i};go()`,
          i === period && !start ? "primary" : "",
        ),
      )
      .join("") +
    "<div class=pair>" +
    input("Von", "from", first, "date", 'onchange="plot()"') +
    input("Bis", "until", last, "date", 'onchange="plot()"') +
    "</div>" +
    sel(
      "Messwert",
      "metric",
      [
        ...labels,
        "Wasser · ml",
        "Bewegung · min",
        ...(s.weight ? ["Gewicht · kg (7-Tage-Mittel)", "Körperfett · %"] : []),
      ],
      0,
      "plot()",
    ) +
    "<div id=chart></div>"
  );
}
function plot() {
  start = val("from");
  end = val("until");
  let j = n("metric"),
    h = j - labels.length,
    rows = [],
    chart = $("#chart");
  if (
    !start ||
    !end ||
    end < start ||
    date(end) - date(start) > 366 * 86400000
  ) {
    chart.innerHTML = "Bitte bis zu 367 Tage wählen.";
    return;
  }
  for (let d = start; d <= end; d = plus(d, 1)) {
    let logs = s.logs.filter((x) => x.day === d),
      x = s.days[d] || {},
      v =
        h < 0
          ? logs.length
            ? total(logs)[j]
            : null
          : x[[0, 1, 7, 8][h]] || null;
    if (h === 2) {
      let z = Array.from(
        { length: 7 },
        (_, i) => +s.days[plus(d, -i)]?.[7],
      ).filter(Boolean);
      v = z.length ? z.reduce((a, b) => a + b) / z.length : null;
    }
    rows.push({ d, v: v == null ? null : +v, ok: x.complete });
  }
  let max = Math.max(0.001, ...rows.map((x) => x.v)),
    valid = rows.filter((x) => x.v != null && (h >= 0 || x.ok)),
    ids = new Set(
      s.logs
        .filter((x) => x.day >= start && x.day <= end)
        .flatMap((x) => x.a.map(([i]) => i)),
    );
  chart.innerHTML =
    "<article><h3>Ø " +
    (valid.length
      ? round(valid.reduce((a, x) => a + x.v, 0) / valid.length)
      : "–") +
    "</h3><small>Für Nährwerte zählen nur vollständige Tage. * unvollständig · ? fehlende Daten</small>" +
    rows
      .map(
        (x) =>
          `<p>${x.d}${x.ok ? "" : " *"} · ${round(x.v)}</p><div class=bar style="width:${(100 * x.v) / max}%"></div>`,
      )
      .join("") +
    "</article>" +
    ids.size +
    " verschiedene Lebensmittel dokumentiert. " +
    (!ids.has(F.li) && safe(seed[1])
      ? "Vielleicht passen diese Woche Linsen in deinen Plan."
      : "");
}
function download(name, t) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([t], {
      type: name.endsWith("csv") ? "text/csv" : "application/json",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function csv(w) {
  let rows = w
    ? [
        ["Datum", "kg", "%"],
        ...Object.entries(s.days).map(([d, x]) => [d, x[7], x[8]]),
      ]
    : [
        ["Datum", "Titel", ...labels],
        ...s.logs.map((x) => [x.day, x.title, ...x.v]),
      ];
  download(
    w ? "gewicht.csv" : "tagebuch.csv",
    "\ufeff" +
      rows
        .map((row) =>
          row
            .map(
              (x) =>
                '"' +
                String(x ?? "")
                  .replace(/^[=+@-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(";"),
        )
        .join("\n"),
  );
}
function erase() {
  if (confirm("Alle persönlichen Daten samt Fotos unwiderruflich löschen?")) {
    s = fresh();
    save();
    location.reload();
  }
}
async function restoreData(f) {
  if (!f) return;
  try {
    let b = JSON.parse(await f.text()),
      okId = (x) => typeof x === "string" && /^[a-z0-9-]+$/i.test(x),
      arr = (a) =>
        Array.isArray(a) &&
        a.every(
          ([i, g]) =>
            Number.isInteger(i) &&
            i >= 0 &&
            i < base.length + b.foods.length &&
            Number.isFinite(g) &&
            g > 0,
        ),
      validR = (r) =>
        okId(r.id) &&
        arr(r.a) &&
        Number.isInteger(r.d) &&
        dress[r.d] &&
        Number.isFinite(r.time) &&
        (r.photos || []).every((x) =>
          /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x),
        );
    if (
      b.version !== 1 ||
      !Number.isFinite(b.goal) ||
      !Object.keys(b.days).every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) ||
      !Object.values(b.prefs).every(
        (v) => Number.isInteger(v) && v >= 0 && v <= 6,
      ) ||
      !Object.values(b.shop).every((w) =>
        Object.values(w).every((x) =>
          [x.buy, x.pack].every((v) => v == null || Number.isFinite(v)),
        ),
      ) ||
      !Object.keys(fresh()).every((k) => typeof b[k] === typeof fresh()[k]) ||
      !b.foods.every(
        (x) =>
          typeof x[1] === "string" &&
          x.length === labels.length + 2 &&
          x.slice(2).every((v) => v == null || Number.isFinite(v)),
      ) ||
      !Object.values(b.book).every(validR) ||
      ![...b.logs, ...b.plans].every(
        (x) =>
          okId(x.id) &&
          Number.isFinite(x.k) &&
          Number.isInteger(x.slot) &&
          /^\d{4}-\d{2}-\d{2}$/.test(x.day) &&
          arr(x.a) &&
          Array.isArray(x.v) &&
          (!x.r || validR(x.r)),
      ) ||
      !b.stock.every(
        (x) =>
          Number.isFinite(x.g) &&
          Number.isInteger(x.i) &&
          x.i >= 0 &&
          x.i < base.length + b.foods.length,
      ) ||
      !Object.keys(b.prefs).every(
        (i) =>
          Number.isInteger(+i) && +i >= 0 && +i < base.length + b.foods.length,
      )
    )
      throw Error();
    if (confirm("Lokale Daten durch dieses Backup ersetzen?")) {
      s = b;
      save();
      list();
      go(0);
    }
  } catch {
    alert("Ungültiges Backup.");
  }
}
storage
  .open()
  .then((x) => {
    s = x || fresh();
    refresh();
    list();
    go(0);
  })
  .catch((e) => {
    console.error(e);
    root.textContent = "Start fehlgeschlagen. Bitte Browserspeicher prüfen.";
  });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
