"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Activity, Heart, BookOpen, Camera, Plus, X, ChevronLeft, ChevronRight,
  Search, Sparkles, Info, Check, Sunrise, Sun, Sunset, Coffee, Flame,
  ArrowRight, Bell, Settings, Utensils, ShieldCheck, Leaf, Loader2, RefreshCw,
} from "lucide-react";

/* ============================================================
   Curo — general-wellness companion for HSV-1 / HSV-2
   Prototype. Positioned as general wellness, NOT a medical device.
   No risk scores, no predictions, no "avoid/safe" framing.
   ============================================================ */

/* ---------- Reference food data (per serving, mg) ----------
   Approximate, referenced against USDA FoodData Central. Hardcoded for the
   prototype; a real build would use a licensed DB plus a cache over scans. */
const FOODS = [
  { id: "egg", name: "Egg", emoji: "🥚", serving: "1 large (50g)", lysine: 415, arginine: 380, zinc: 0.6, category: "protein" },
  { id: "greek-yogurt", name: "Greek yogurt", emoji: "🥛", serving: "1 cup (245g)", lysine: 810, arginine: 280, zinc: 1.6, category: "dairy" },
  { id: "cottage-cheese", name: "Cottage cheese", emoji: "🧀", serving: "½ cup", lysine: 720, arginine: 320, zinc: 0.4, category: "dairy" },
  { id: "chicken", name: "Chicken breast", emoji: "🍗", serving: "100g", lysine: 2200, arginine: 1500, zinc: 0.9, category: "protein" },
  { id: "salmon", name: "Salmon, baked", emoji: "🐟", serving: "100g", lysine: 2000, arginine: 1300, zinc: 0.6, category: "protein" },
  { id: "cod", name: "Cod, baked", emoji: "🐠", serving: "100g", lysine: 1900, arginine: 1000, zinc: 0.5, category: "protein" },
  { id: "beef", name: "Beef, lean", emoji: "🥩", serving: "100g", lysine: 2300, arginine: 1640, zinc: 4.8, category: "protein" },
  { id: "tofu", name: "Tofu, firm", emoji: "🥡", serving: "100g", lysine: 530, arginine: 580, zinc: 1.6, category: "protein" },
  { id: "lentils", name: "Lentils, cooked", emoji: "🫘", serving: "1 cup", lysine: 1240, arginine: 1380, zinc: 2.5, category: "legume" },
  { id: "chickpeas", name: "Chickpeas, cooked", emoji: "🫛", serving: "1 cup", lysine: 900, arginine: 1130, zinc: 2.5, category: "legume" },
  { id: "quinoa", name: "Quinoa, cooked", emoji: "🌾", serving: "1 cup", lysine: 440, arginine: 530, zinc: 2.0, category: "grain" },
  { id: "oats", name: "Oats, cooked", emoji: "🥣", serving: "1 cup", lysine: 250, arginine: 470, zinc: 2.3, category: "grain" },
  { id: "bread-whole", name: "Whole grain bread", emoji: "🍞", serving: "1 slice", lysine: 80, arginine: 130, zinc: 0.5, category: "grain" },
  { id: "rice-brown", name: "Brown rice, cooked", emoji: "🍚", serving: "1 cup", lysine: 170, arginine: 360, zinc: 1.2, category: "grain" },
  { id: "almonds", name: "Almonds", emoji: "🌰", serving: "28g (~23 nuts)", lysine: 170, arginine: 720, zinc: 0.9, category: "nut" },
  { id: "walnuts", name: "Walnuts", emoji: "🌰", serving: "28g (14 halves)", lysine: 120, arginine: 660, zinc: 0.9, category: "nut" },
  { id: "peanut-butter", name: "Peanut butter", emoji: "🥜", serving: "2 tbsp", lysine: 290, arginine: 990, zinc: 0.9, category: "nut" },
  { id: "dark-chocolate", name: "Dark chocolate (70%)", emoji: "🍫", serving: "28g (1 oz)", lysine: 80, arginine: 390, zinc: 0.9, category: "sweet" },
  { id: "coffee", name: "Coffee, black", emoji: "☕", serving: "1 cup", lysine: 5, arginine: 10, zinc: 0.0, category: "drink" },
  { id: "spinach", name: "Spinach, cooked", emoji: "🥬", serving: "1 cup", lysine: 290, arginine: 250, zinc: 1.4, category: "veg" },
  { id: "broccoli", name: "Broccoli, steamed", emoji: "🥦", serving: "1 cup", lysine: 200, arginine: 230, zinc: 0.7, category: "veg" },
  { id: "avocado", name: "Avocado", emoji: "🥑", serving: "½ fruit", lysine: 95, arginine: 110, zinc: 0.5, category: "fruit" },
  { id: "apple", name: "Apple", emoji: "🍎", serving: "1 medium", lysine: 15, arginine: 10, zinc: 0.1, category: "fruit" },
  { id: "banana", name: "Banana", emoji: "🍌", serving: "1 medium", lysine: 70, arginine: 60, zinc: 0.2, category: "fruit" },
];

const REF = { lysine: 2100, arginine: 4500, zinc: 9.5 };

const MEAL_ORDER = ["breakfast", "lunch", "dinner", "snack"];
const MEAL_ICONS = { breakfast: Sunrise, lunch: Sun, dinner: Sunset, snack: Coffee };
const MEAL_LABELS = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

const staticFood = (id) => FOODS.find((f) => f.id === id);
// A logged meal carries a snapshot of the food, so scanned foods never need to
// mutate a shared array (a bug in the earlier build) and everything persists cleanly.
const toSnapshot = (f) => ({
  id: f.id, name: f.name, emoji: f.emoji, serving: f.serving,
  lysine: f.lysine, arginine: f.arginine, zinc: f.zinc || 0,
});

function buildInitialMeals() {
  const seed = [
    ["greek-yogurt", "breakfast", "8:15 AM"],
    ["oats", "breakfast", "8:15 AM"],
    ["banana", "breakfast", "8:15 AM"],
    ["chicken", "lunch", "12:30 PM"],
    ["quinoa", "lunch", "12:30 PM"],
    ["spinach", "lunch", "12:30 PM"],
    ["coffee", "snack", "3:00 PM"],
  ];
  return seed.map(([id, mealType, time], i) => ({
    id: i + 1, mealType, time, food: toSnapshot(staticFood(id)),
  }));
}

/* ---------- L:A band (the locked three-band system) ----------
   Thresholds are a product decision, not a clinical one. The band describes the
   food's balance; it is never a directive to the user. */
function getBand(ratio) {
  if (ratio >= 1.2) return { key: "lysine", label: "Lysine-leaning", color: "var(--moss)", tint: "var(--moss-tint)", ink: "var(--moss-deep)" };
  if (ratio >= 0.8) return { key: "balanced", label: "Balanced", color: "var(--sand)", tint: "#f2ecdd", ink: "#7a6d43" };
  return { key: "arginine", label: "Arginine-leaning", color: "var(--clay)", tint: "var(--clay-tint)", ink: "var(--clay-deep)" };
}

/* ---------- Deterministic 8-week sample (seeded, never reshuffles) ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const HEATMAP = (() => {
  const r = mulberry32(20260715);
  return Array.from({ length: 8 }, () =>
    Array.from({ length: 7 }, () => {
      const logged = r() > 0.1;
      const ratio = 0.4 + r() * 1.25;
      const sleepLow = r() < 0.22;
      let p = 0.04;
      if (ratio < 0.8) p += 0.26;
      if (sleepLow) p += 0.3;
      const event = logged && r() < p;
      return { logged, ratio, sleepLow, event };
    })
  );
})();
const HEAT_STATS = (() => {
  let flare = 0, flareSleepLow = 0;
  HEATMAP.flat().forEach((c) => {
    if (c.event) { flare += 1; if (c.sleepLow) flareSleepLow += 1; }
  });
  return { flare, flareSleepLow };
})();

function ratioColor(r) {
  if (r < 0.7) return "#be7c58";
  if (r < 0.9) return "#ce9a76";
  if (r < 1.15) return "#c9bd9a";
  if (r < 1.45) return "#8a9770";
  return "#5d6b4b";
}

/* ---------- Client-side image compression before upload ---------- */
async function fileToCompressedDataUrl(file, maxDim = 1280, quality = 0.85) {
  const dataUrl = await new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result);
    reader.onerror = () => rej(new Error("read failed"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error("decode failed"));
    im.src = dataUrl;
  });
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const s = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * s);
    height = Math.round(height * s);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

/* ---------- SSR-safe local persistence ---------- */
function usePersistentState(key, initial) {
  const [state, setState] = useState(initial);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw != null) setState(JSON.parse(raw));
    } catch { /* ignore */ }
    setHydrated(true);
  }, [key]);
  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(key, JSON.stringify(state)); } catch { /* ignore */ }
  }, [key, state, hydrated]);
  return [state, setState];
}

const todayKey = () => new Date().toISOString().slice(0, 10);
const ALIASES_A = ["Quiet", "Still", "Bright", "Open", "Soft", "Steady", "Kind", "Calm", "Warm", "Clear"];
const ALIASES_B = ["Harbor", "Meadow", "River", "Grove", "Field", "Tide", "Pine", "Willow", "Cove", "Fern"];
const makeAlias = () =>
  `${ALIASES_A[Math.floor(Math.random() * ALIASES_A.length)]} ${ALIASES_B[Math.floor(Math.random() * ALIASES_B.length)]}`;

/* ---------- Outbreak logging ----------
   Logging what already happened is retrospective by definition. Severity is the
   user's own read of their own experience — it is never scored, ranked, or fed
   into anything that projects forward. */
const SEVERITY = [
  { key: "mild", label: "Mild", note: "Barely there", color: "#c9bd9a" },
  { key: "moderate", label: "Moderate", note: "Noticeable", color: "#ce9a76" },
  { key: "significant", label: "Significant", note: "Hard day", color: "var(--clay)" },
];

const daysAgoISO = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const SAMPLE_OUTBREAKS = [
  { id: 1, date: daysAgoISO(19), severity: "moderate", days: 6, note: "Deadline week, slept badly." },
  { id: 2, date: daysAgoISO(47), severity: "mild", days: 3, note: "" },
];

/* ---------- Community ----------
   Posts carry a nature alias, never a name. Reactions say "this helped me"
   rather than "like" — the point is usefulness, not popularity. */
const SEED_POSTS = [
  { id: 1, alias: "Quiet Harbor", when: "2 days ago", cat: "Routine", body: "When work gets heavy I protect sleep first and keep meals boring and steady. I log every day even when nothing's happening — the boring days are what make the patterns readable later.", helped: 34 },
  { id: 2, alias: "Steady Meadow", when: "4 days ago", cat: "Talking about it", body: "I keep it short, factual, and early. What helped me most was practicing the words out loud once before the conversation. This place made that feel less lonely.", helped: 58 },
  { id: 3, alias: "Clear Fern", when: "1 week ago", cat: "Routine", body: "Started logging before I changed anything at all. Six weeks of just watching. Turns out my worst stretches line up with travel, not food. I'd never have guessed that.", helped: 41 },
  { id: 4, alias: "Warm Cove", when: "2 weeks ago", cat: "Encouragement", body: "First month here. Reading these threads did more for me than any article did. Thank you for being honest without being grim.", helped: 27 },
];

/* Longest run of consecutive days ending today, from a set of ISO date strings. */
function currentStreak(dateSet) {
  let n = 0;
  for (let i = 0; i < 400; i++) {
    if (dateSet.has(daysAgoISO(i))) n += 1;
    else if (i > 0) break;
  }
  return n;
}

/* ---------- Tiers ----------
   Seed → Root → Blossom is a growth arc, not a price ladder. Believer breaks the
   metaphor deliberately: it isn't a bigger plant, it's a different kind of person. */
const TIERS = [
  {
    id: "seed",
    name: "Seed",
    price: 2.99,
    tag: null,
    blurb: "You believe in this. You don't need the app to be part of it.",
    features: [
      "Full educational library",
      "Foundation ledger — see exactly where the money goes",
      "Upgrade to Root any time, your account carries over",
    ],
    seedOnly: true, // supporter tier — Learn + Support only
  },
  {
    id: "root",
    name: "Root",
    price: 5.99,
    tag: "Most popular",
    blurb: "Full access to everything. You're in.",
    features: [
      "Food scanner & daily log",
      "Your patterns over time",
      "Full community",
      "Curo Talks — monthly live sessions",
      "Foundation updates",
    ],
    seedOnly: false,
  },
  {
    id: "blossom",
    name: "Blossom",
    price: 10.99,
    tag: null,
    blurb: "Same as Root. You're just giving a little more.",
    features: [
      "Everything in Root — no extra gates",
      "Curo Talks & Foundation updates",
      "You're part of the structure now",
    ],
    seedOnly: false,
  },
  {
    id: "believer",
    name: "Believer",
    price: null,
    tag: "Open amount",
    blurb: "You're not buying a tier. You're funding the work.",
    features: [
      "Everything Root and Blossom members get — same app, same access",
      "Direct line to Foundation news and research milestones",
      "Invitations to Curo Talks",
    ],
    seedOnly: false,
  },
];

/* ---------- Identity ----------
   Anonymity is the default and the point. Sharing more is always the user's
   choice, always per-purpose, always reversible. */
const IDENTITY_MODES = [
  { key: "anon", label: "Anonymous", note: "Only your username. Nobody sees more." },
  { key: "first", label: "First name", note: "Shown to the Foundation, never in community." },
  { key: "full", label: "Full name", note: "For trials and Foundation contact, if you want it." },
];

/* Looks-like-a-real-name / contact-info nudge. Never a block — just a pause. */
function identityRisk(name) {
  const v = (name || "").trim();
  if (!v) return null;
  if (/@|\.(com|ca|net|org)\b/i.test(v)) return "That looks like an email address.";
  if (/\d{3}[\s.-]?\d{3,4}[\s.-]?\d{4}/.test(v)) return "That looks like a phone number.";
  if (/^[A-Za-z]+[\s._-]+[A-Za-z]+\d*$/.test(v) && v.length > 6) return "That looks like your real name.";
  return null;
}

const USERNAME_TAKEN = ["curo", "admin", "quietharbor", "steadymeadow", "michael", "support"];
function usernameState(v) {
  const s = (v || "").trim();
  if (!s) return { ok: false, msg: "" };
  if (s.length < 3) return { ok: false, msg: "A bit longer — 3 characters or more." };
  if (s.length > 20) return { ok: false, msg: "Keep it under 20 characters." };
  if (!/^[A-Za-z0-9 _-]+$/.test(s)) return { ok: false, msg: "Letters, numbers, spaces, - and _ only." };
  if (USERNAME_TAKEN.includes(s.toLowerCase().replace(/\s/g, ""))) return { ok: false, msg: "That one's taken." };
  return { ok: true, msg: "Available", warn: identityRisk(s) };
}

/* ---------- Notifications ----------
   Everything lives inside the app. Nothing is pushed at anyone. */
const NOTIF_TYPES = [
  { key: "foundation", label: "Foundation news", note: "Grants, milestones, the R&D centre." },
  { key: "trials", label: "Clinical trials", note: "Studies you might be eligible for." },
  { key: "talks", label: "Curo Talks", note: "Monthly live sessions." },
  { key: "community", label: "Community replies", note: "When someone responds to your post." },
  { key: "newsletter", label: "Newsletter", note: "Occasional, never salesy." },
];

const SEED_NOTIFS = [
  { id: 1, type: "foundation", when: "2 days ago", title: "The Foundation funded its first grant", body: "A university immunology lab received $25,000 toward therapeutic research. The full ledger is on the Support tab.", unread: true },
  { id: 2, type: "trials", when: "1 week ago", title: "A study is recruiting in Ontario", body: "An HSV therapeutic trial opened enrolment. Eligibility and contact details are in the Library.", unread: true },
  { id: 3, type: "talks", when: "2 weeks ago", title: "Curo Talks: sleep and stress", body: "This month's session covered what the research does and doesn't support. Recording available.", unread: false },
];

/* ============================================================
   Root
   ============================================================ */
export default function CuroApp() {
  const [screen, setScreen] = useState("log");
  const [meals, setMeals] = usePersistentState("curo.meals.v3", buildInitialMeals());
  const [scanned, setScanned] = usePersistentState("curo.scanned.v3", []); // snapshots of scanned foods, re-addable
  const [checkin, setCheckin] = usePersistentState("curo.checkin.v3", { date: "", done: false, sleep: 7, stress: 2, prodrome: false });

  // Account & identity — anonymous by default, on purpose.
  const [onboarded, setOnboarded] = usePersistentState("curo.onboarded.v3", false);
  const [alias, setAlias] = usePersistentState("curo.alias.v3", "");
  const [account, setAccount] = usePersistentState("curo.account.v3", { email: "", linked: false, appLock: true });
  const [identity, setIdentity] = usePersistentState("curo.identity.v3", { mode: "anon", firstName: "", lastName: "", reachable: false });

  // History
  const [outbreaks, setOutbreaks] = usePersistentState("curo.outbreaks.v3", SAMPLE_OUTBREAKS);
  const [checkinDates, setCheckinDates] = usePersistentState("curo.checkinDates.v3", []);
  const [posts, setPosts] = usePersistentState("curo.posts.v3", []);

  // Notifications — in-app only, nothing pushed.
  const [notifs, setNotifs] = usePersistentState("curo.notifs.v3", SEED_NOTIFS);
  const [notifPrefs, setNotifPrefs] = usePersistentState("curo.notifPrefs.v3", { foundation: true, trials: true, talks: true, community: true, newsletter: false });

  // Water tracking — glasses per day, resets daily
  const [water, setWater] = usePersistentState("curo.water.v3", { date: "", glasses: 0 });
  const waterToday = water.date === todayKey() ? water.glasses : 0;
  const logWater = (n) => setWater({ date: todayKey(), glasses: Math.max(0, Math.min(16, (water.date === todayKey() ? water.glasses : 0) + n)) });

  const [pickerMeal, setPickerMeal] = useState(null);
  const [detailFood, setDetailFood] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [outbreakOpen, setOutbreakOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifsOpen, setNotifsOpen] = useState(false);

  const checkinDone = checkin.done && checkin.date === todayKey();
  const streak = useMemo(() => currentStreak(new Set(checkinDates)), [checkinDates]);
  // Only count notifications the user still wants to hear about.
  const unread = useMemo(() => notifs.filter((n) => n.unread && notifPrefs[n.type]).length, [notifs, notifPrefs]);

  const totals = useMemo(
    () =>
      meals.reduce(
        (a, m) => {
          a.lysine += m.food.lysine;
          a.arginine += m.food.arginine;
          a.zinc += m.food.zinc || 0;
          return a;
        },
        { lysine: 0, arginine: 0, zinc: 0 }
      ),
    [meals]
  );
  const ratioNum = totals.arginine > 0 ? totals.lysine / totals.arginine : 0;
  const ratio = totals.arginine > 0 ? ratioNum.toFixed(2) : "—";

  const mealsByType = useMemo(() => {
    const g = { breakfast: [], lunch: [], dinner: [], snack: [] };
    meals.forEach((m) => g[m.mealType]?.push(m));
    return g;
  }, [meals]);

  const nowTime = () =>
    new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  const logFood = (foodLike, mealType) => {
    setMeals((m) => [...m, { id: Date.now(), mealType, time: nowTime(), food: toSnapshot(foodLike) }]);
  };
  const rememberScanned = (foodLike) => {
    setScanned((s) => (s.some((x) => x.name === foodLike.name) ? s : [toSnapshot(foodLike), ...s].slice(0, 30)));
  };
  const removeMeal = (id) => setMeals((m) => m.filter((x) => x.id !== id));

  const logOutbreak = (entry) => setOutbreaks((o) => [{ id: Date.now(), ...entry }, ...o]);
  const removeOutbreak = (id) => setOutbreaks((o) => o.filter((x) => x.id !== id));
  const addPost = (body, cat, postAlias) =>
    setPosts((p) => [{ id: Date.now(), alias: postAlias, when: "Just now", cat, body, helped: 0, mine: true }, ...p]);

  const resetEverything = () => {
    setMeals([]);
    setScanned([]);
    setOutbreaks([]);
    setCheckinDates([]);
    setPosts([]);
    setNotifs([]);
    setWater({ date: "", glasses: 0 });
    setCheckin({ date: "", done: false, sleep: 7, stress: 2, prodrome: false });
    setAccount({ email: "", linked: false, appLock: true });
    setIdentity({ mode: "anon", firstName: "", lastName: "", reachable: false });
    setAlias("");
    setOnboarded(false);
    setProfileOpen(false);
    setSettingsOpen(false);
    setScreen("log");
  };

  const signOut = () => {
    // Signs out without deleting data — data stays on device, returns to auth screen.
    setOnboarded(false);
    setProfileOpen(false);
    setSettingsOpen(false);
    setScreen("log");
  };

  const markAllRead = () => setNotifs((ns) => ns.map((n) => ({ ...n, unread: false })));

  // Not signed in yet — auth comes before anything else.
  if (!onboarded) {
    return (
      <main
        className="min-h-[100dvh] w-full flex items-stretch lg:items-center lg:justify-center lg:py-8"
        style={{ background: "radial-gradient(ellipse at top, #ece5d4 0%, #dfd7bf 55%, #d2cab0 100%)" }}
      >
        <Device>
          <AuthFlow
            onDone={({ username, email, linked, appLock }) => {
              setAlias(username);
              setAccount({ email, linked, appLock });
              setOnboarded(true);
            }}
          />
        </Device>
      </main>
    );
  }

  return (
    <main
      className="min-h-[100dvh] w-full flex items-stretch lg:items-center lg:justify-center lg:py-8"
      style={{ background: "radial-gradient(ellipse at top, #ece5d4 0%, #dfd7bf 55%, #d2cab0 100%)" }}
    >
      <Device>
        <div
          className="absolute inset-0 overflow-y-auto scrollbar-hide"
          style={{ paddingBottom: "calc(88px + env(safe-area-inset-bottom))" }}
        >
          {screen === "log" && (
            <LogScreen
              totals={totals}
              ratio={ratio}
              ratioNum={ratioNum}
              meals={meals}
              mealsByType={mealsByType}
              checkinDone={checkinDone}
              unread={unread}
              waterToday={waterToday}
              onWater={logWater}
              onCheckin={() => setCheckinOpen(true)}
              onAddFood={(mt) => setPickerMeal(mt)}
              onRemoveMeal={removeMeal}
              onTapFood={(f) => setDetailFood({ food: f, mealType: null })}
              onSettings={() => setSettingsOpen(true)}
              onNotifs={() => setNotifsOpen(true)}
            />
          )}
          {screen === "track" && (
            <TrackScreen
              streak={streak}
              ratioNum={ratioNum}
              outbreaks={outbreaks}
              checkinDates={checkinDates}
              unread={unread}
              onLogOutbreak={() => setOutbreakOpen(true)}
              onSettings={() => setSettingsOpen(true)}
              onNotifs={() => setNotifsOpen(true)}
            />
          )}
          {screen === "support" && <SupportScreen unread={unread} onSettings={() => setSettingsOpen(true)} onNotifs={() => setNotifsOpen(true)} />}
          {screen === "learn" && (
            <LearnScreen alias={alias} posts={posts} onPost={addPost} unread={unread} onSettings={() => setSettingsOpen(true)} onNotifs={() => setNotifsOpen(true)} />
          )}
        </div>

        <BottomNav screen={screen} setScreen={setScreen} onScan={() => setScannerOpen(true)} />

        {settingsOpen && (
          <SettingsScreen
            alias={alias}
            account={account}
            identity={identity}
            notifPrefs={notifPrefs}
            streak={streak}
            meals={meals}
            outbreaks={outbreaks}
            checkinDates={checkinDates}
            onClose={() => setSettingsOpen(false)}
            onProfile={() => { setSettingsOpen(false); setProfileOpen(true); }}
            onShuffle={() => setAlias(makeAlias())}
            onSetAlias={setAlias}
            onSetIdentity={setIdentity}
            onSetNotifPrefs={setNotifPrefs}
            onSetAccount={setAccount}
            onSignOut={signOut}
            onReset={resetEverything}
          />
        )}

        {notifsOpen && (
          <NotificationsScreen
            notifs={notifs.filter((n) => notifPrefs[n.type])}
            onClose={() => setNotifsOpen(false)}
            onMarkAllRead={markAllRead}
            onSettings={() => { setNotifsOpen(false); setSettingsOpen(true); }}
          />
        )}

        {scannerOpen && (
          <ScannerModal
            onClose={() => setScannerOpen(false)}
            onLog={(food, mealType) => {
              rememberScanned(food);
              logFood(food, mealType);
              setScannerOpen(false);
            }}
          />
        )}

        {pickerMeal && (
          <FoodPicker
            mealType={pickerMeal}
            scanned={scanned}
            onClose={() => setPickerMeal(null)}
            onSelect={(f) => setDetailFood({ food: f, mealType: pickerMeal })}
          />
        )}

        {detailFood && (
          <FoodDetail
            food={detailFood.food}
            onClose={() => setDetailFood(null)}
            onAdd={() => {
              const mt = detailFood.mealType || "snack";
              logFood(detailFood.food, mt);
              setDetailFood(null);
              setPickerMeal(null);
            }}
          />
        )}

        {checkinOpen && (
          <CheckinModal
            initial={checkin}
            onClose={() => setCheckinOpen(false)}
            onComplete={(vals) => {
              const d = todayKey();
              setCheckin({ ...vals, date: d, done: true });
              setCheckinDates((ds) => (ds.includes(d) ? ds : [...ds, d]));
              setCheckinOpen(false);
            }}
          />
        )}

        {outbreakOpen && (
          <OutbreakModal
            outbreaks={outbreaks}
            onClose={() => setOutbreakOpen(false)}
            onLog={(entry) => {
              logOutbreak(entry);
              setOutbreakOpen(false);
            }}
            onRemove={removeOutbreak}
          />
        )}

        {profileOpen && (
          <ProfileScreen
            alias={alias}
            account={account}
            identity={identity}
            streak={streak}
            meals={meals}
            outbreaks={outbreaks}
            checkinDates={checkinDates}
            posts={posts}
            onClose={() => setProfileOpen(false)}
            onShuffle={() => setAlias(makeAlias())}
            onSetAlias={setAlias}
            onSetIdentity={setIdentity}
            onSignOut={signOut}
            onSettings={() => { setProfileOpen(false); setSettingsOpen(true); }}
          />
        )}
      </Device>
    </main>
  );
}

/* ============================================================
   AUTH — sign up / sign in. No passwords, on purpose.
   ============================================================ */
function AuthFlow({ onDone }) {
  const [mode, setMode] = useState("choose"); // choose | signup | signin | why | sent
  return (
    <div className="absolute inset-0 flex flex-col fade-in" style={{ background: "var(--paper)" }}>
      {mode === "choose" && <AuthChoose onPick={setMode} />}
      {mode === "why" && <WhyNoPasswords onBack={() => setMode("choose")} />}
      {mode === "signup" && <SignUp onBack={() => setMode("choose")} onWhy={() => setMode("why")} onDone={onDone} />}
      {mode === "signin" && <SignIn onBack={() => setMode("choose")} onDone={onDone} />}
    </div>
  );
}

function AuthChoose({ onPick }) {
  return (
    <div className="flex-1 flex flex-col px-6 pt-20 pb-10">
      <div className="rounded-2xl flex items-center justify-center" style={{ width: 54, height: 54, background: "var(--moss-tint)" }}>
        <Leaf size={26} style={{ color: "var(--moss)" }} />
      </div>
      <h1 className="font-display mt-6" style={{ fontSize: 36, fontWeight: 400, color: "var(--ink)", lineHeight: 1.02, letterSpacing: "-0.02em" }}>
        This is <span style={{ fontStyle: "italic", color: "var(--moss)" }}>Curo</span>.
      </h1>
      <p className="mt-4 leading-relaxed" style={{ fontSize: 15, color: "var(--ink-soft)" }}>
        A quiet place to track what you eat, log how you feel, and — after a few weeks — see what your own history actually says.
      </p>
      <p className="mt-3 leading-relaxed" style={{ fontSize: 14, color: "var(--muted)" }}>
        No scores. No predictions. No one telling you what to do.
      </p>

      <div className="flex-1" />

      <button onClick={() => onPick("signup")} className="w-full rounded-2xl text-white font-semibold flex items-center justify-center gap-2" style={{ height: 54, background: "var(--moss)", fontSize: 15 }}>
        Create an account <ArrowRight size={17} />
      </button>
      <button onClick={() => onPick("signin")} className="w-full mt-2 rounded-2xl font-semibold" style={{ height: 50, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink-soft)", fontSize: 14 }}>
        I already have one
      </button>
      <p className="text-xs mt-5 text-center leading-relaxed" style={{ color: "var(--muted-soft)" }}>
        General-wellness software. Not a medical device.<br />It doesn&apos;t diagnose, treat, or predict anything.
      </p>
    </div>
  );
}

function WhyNoPasswords({ onBack }) {
  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 pt-14 pb-3 flex items-center" style={{ borderBottom: "1px solid var(--line)" }}>
        <button onClick={onBack} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-hide px-6 py-6">
        <h1 className="font-display" style={{ fontSize: 28, fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
          Why there&apos;s <span style={{ fontStyle: "italic", color: "var(--moss)" }}>no password</span>
        </h1>
        <p className="mt-4 leading-relaxed" style={{ fontSize: 15, color: "var(--ink-soft)" }}>
          A password is a thing we&apos;d have to keep. And anything kept can leak.
        </p>
        <p className="mt-3 leading-relaxed" style={{ fontSize: 15, color: "var(--ink-soft)" }}>
          For most apps a leak means passwords get out. For an app like this one, it would mean a list of people. That is not a risk worth taking to save you a few seconds.
        </p>
        <p className="mt-3 leading-relaxed" style={{ fontSize: 15, color: "var(--ink-soft)" }}>
          So we never hold one. You sign in once with a link. After that your face unlocks it, the same way your bank works — and unlike a password, nobody can watch you type it.
        </p>

        <div className="mt-6 space-y-3">
          {[
            ["What we store", "An email address, if you give one. That's it."],
            ["Getting in the first time", "A one-time link, sent to you."],
            ["Every time after", "Face ID or your passcode."],
            ["If someone picks up your phone", "They still can't open Curo."],
          ].map(([k, v], i) => (
            <div key={i} className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
              <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>{k}</p>
              <p className="text-sm mt-1" style={{ color: "var(--ink)" }}>{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl p-4 flex items-start gap-2" style={{ background: "var(--moss-tint)", border: "1px solid #dde3ce" }}>
          <ShieldCheck size={15} style={{ color: "var(--moss)", flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            You can skip the email entirely and use Curo with just a username. Nothing leaves your device in that case — but your history won&apos;t follow you to another one.
          </p>
        </div>
      </div>
      <div className="px-6 pb-10 pt-3">
        <button onClick={onBack} className="w-full rounded-2xl text-white font-semibold" style={{ height: 52, background: "var(--moss)", fontSize: 15 }}>
          Got it
        </button>
      </div>
    </div>
  );
}

function SignUp({ onBack, onWhy, onDone }) {
  const [step, setStep] = useState(0);
  const [username, setUsername] = useState(makeAlias());
  const [email, setEmail] = useState("");
  const [appLock, setAppLock] = useState(true);
  const [sent, setSent] = useState(false);

  const uState = usernameState(username);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const finish = (withEmail) =>
    onDone({ username: username.trim(), email: withEmail ? email.trim() : "", linked: !!withEmail, appLock });

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 pt-14 pb-3 flex items-center justify-between">
        <button onClick={() => (step === 0 ? onBack() : setStep(step - 1))} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-full" style={{ width: 22, height: 3, background: i <= step ? "var(--moss)" : "var(--line)" }} />
          ))}
        </div>
        <div style={{ width: 52 }} />
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-6 pt-6">
        {/* 1 — username */}
        {step === 0 && (
          <div className="fade-in">
            <h1 className="font-display" style={{ fontSize: 28, fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              Pick a <span style={{ fontStyle: "italic", color: "var(--moss)" }}>username</span>
            </h1>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              This is the only name anyone here will see. Make one up, or take a nature name.
            </p>

            <div className="mt-5 rounded-2xl flex items-center gap-2 px-4" style={{ background: "var(--surface)", border: `1px solid ${uState.msg && !uState.ok ? "var(--clay)" : "var(--line)"}`, height: 54 }}>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your username"
                autoCapitalize="none"
                className="flex-1 outline-none bg-transparent"
                style={{ color: "var(--ink)", fontSize: 15 }}
              />
              <button onClick={() => setUsername(makeAlias())} aria-label="Suggest a name" className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 32, height: 32, background: "var(--moss-tint)" }}>
                <RefreshCw size={14} style={{ color: "var(--moss)" }} />
              </button>
            </div>

            {uState.msg && (
              <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: uState.ok ? "var(--moss)" : "var(--clay-deep)" }}>
                {uState.ok ? <Check size={12} /> : <Info size={12} />} {uState.msg}
              </p>
            )}

            {uState.ok && uState.warn && (
              <div className="mt-3 rounded-2xl p-3.5 flex items-start gap-2 fade-in" style={{ background: "#f7ebe2", border: "1px solid #e8cdb8" }}>
                <Info size={14} style={{ color: "var(--clay-deep)", flexShrink: 0, marginTop: 1 }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: "var(--clay-deep)" }}>{uState.warn}</p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--muted)" }}>
                    You can absolutely use it. Just checking you meant to — most people here would rather not be findable.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2 — how you get in */}
        {step === 1 && (
          <div className="fade-in">
            <h1 className="font-display" style={{ fontSize: 28, fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              No passwords here.<br /><span style={{ fontStyle: "italic", color: "var(--moss)" }}>On purpose.</span>
            </h1>
            <p className="text-sm mt-3 leading-relaxed" style={{ color: "var(--ink-soft)" }}>
              We never hold one, so there&apos;s nothing to leak. Add an email and we&apos;ll send a one-time link when you need to sign in.
            </p>
            <button onClick={onWhy} className="mt-2 text-xs font-semibold underline" style={{ color: "var(--moss)" }}>
              Why does this matter?
            </button>

            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full mt-5 rounded-2xl px-4 outline-none"
              style={{ height: 54, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 15 }}
            />
            <p className="text-xs mt-2" style={{ color: "var(--muted-soft)" }}>
              Only ever used to bring your log back. Never shown in the community.
            </p>

            <div className="mt-5 rounded-2xl p-4 flex items-center justify-between gap-3" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Lock Curo with Face ID</p>
                <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--muted)" }}>
                  If someone picks up your phone, they still can&apos;t open this.
                </p>
              </div>
              <Toggle on={appLock} onClick={() => setAppLock((v) => !v)} />
            </div>
          </div>
        )}

        {/* 3 — confirm */}
        {step === 2 && (
          <div className="fade-in">
            {sent ? (
              <div className="text-center pt-6">
                <div className="rounded-full flex items-center justify-center mx-auto" style={{ width: 60, height: 60, background: "var(--moss-tint)" }}>
                  <Check size={28} style={{ color: "var(--moss)" }} />
                </div>
                <h1 className="font-display mt-5" style={{ fontSize: 24, fontWeight: 500, color: "var(--ink)" }}>Check your email</h1>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
                  We sent a sign-in link to <span style={{ fontWeight: 600, color: "var(--ink)" }}>{email}</span>. It works once, then expires.
                </p>
                <p className="text-xs mt-4" style={{ color: "var(--muted-soft)" }}>Prototype — no email is actually sent.</p>
              </div>
            ) : (
              <>
                <h1 className="font-display" style={{ fontSize: 28, fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                  You&apos;re <span style={{ fontStyle: "italic", color: "var(--moss)" }}>anonymous</span> here.
                </h1>
                <div className="mt-5 space-y-3">
                  {[
                    `In the community you are ${username.trim() || "your username"} — nothing else.`,
                    "No real name unless you choose to add one later.",
                    "No social login. That would out you to a platform you didn't pick.",
                    "Delete everything, any time, in one tap.",
                  ].map((t, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ width: 20, height: 20, background: "var(--moss-tint)" }}>
                        <Check size={12} style={{ color: "var(--moss)" }} />
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>{t}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-2xl p-4 flex items-start gap-2" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
                  <Info size={14} style={{ color: "var(--muted-soft)", flexShrink: 0, marginTop: 2 }} />
                  <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                    Want to share your name — for a trial, or so the Foundation can reach you? That&apos;s in Settings, whenever you feel like it. Never required.
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="px-6 pb-10 pt-4">
        {step === 0 && (
          <button onClick={() => uState.ok && setStep(1)} disabled={!uState.ok} className="w-full rounded-2xl text-white font-semibold flex items-center justify-center gap-2"
            style={{ height: 54, background: uState.ok ? "var(--moss)" : "#cdc6b6", fontSize: 15 }}>
            Continue <ArrowRight size={17} />
          </button>
        )}
        {step === 1 && (
          <>
            <button onClick={() => setStep(2)} disabled={email.length > 0 && !emailValid} className="w-full rounded-2xl text-white font-semibold"
              style={{ height: 54, background: email.length > 0 && !emailValid ? "#cdc6b6" : "var(--moss)", fontSize: 15 }}>
              {emailValid ? "Continue" : "Skip — just use a username"}
            </button>
            {emailValid && (
              <p className="text-xs mt-3 text-center" style={{ color: "var(--muted-soft)" }}>Your history will follow you to any device.</p>
            )}
          </>
        )}
        {step === 2 && !sent && (
          <button
            onClick={() => {
              if (emailValid) { setSent(true); setTimeout(() => finish(true), 1400); }
              else finish(false);
            }}
            className="w-full rounded-2xl text-white font-semibold"
            style={{ height: 54, background: "var(--moss)", fontSize: 15 }}
          >
            {emailValid ? "Send my sign-in link" : "Start tracking"}
          </button>
        )}
      </div>
    </div>
  );
}

function SignIn({ onBack, onDone }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 pt-14 pb-3 flex items-center">
        <button onClick={onBack} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
      </div>
      <div className="flex-1 px-6 pt-8">
        {sent ? (
          <div className="text-center pt-8 fade-in">
            <div className="rounded-full flex items-center justify-center mx-auto" style={{ width: 60, height: 60, background: "var(--moss-tint)" }}>
              <Check size={28} style={{ color: "var(--moss)" }} />
            </div>
            <h1 className="font-display mt-5" style={{ fontSize: 24, fontWeight: 500, color: "var(--ink)" }}>Check your email</h1>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              A sign-in link is on its way to <span style={{ fontWeight: 600, color: "var(--ink)" }}>{email}</span>.
            </p>
            <p className="text-xs mt-4" style={{ color: "var(--muted-soft)" }}>Prototype — no email is actually sent.</p>
          </div>
        ) : (
          <>
            <h1 className="font-display" style={{ fontSize: 28, fontWeight: 400, color: "var(--ink)", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              Welcome <span style={{ fontStyle: "italic", color: "var(--moss)" }}>back</span>
            </h1>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              Enter your email and we&apos;ll send a one-time link. No password to remember.
            </p>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full mt-5 rounded-2xl px-4 outline-none"
              style={{ height: 54, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 15 }}
            />
          </>
        )}
      </div>
      {!sent && (
        <div className="px-6 pb-10 pt-4">
          <button
            onClick={() => { if (emailValid) { setSent(true); setTimeout(() => onDone({ username: makeAlias(), email: email.trim(), linked: true, appLock: true }), 1400); } }}
            disabled={!emailValid}
            className="w-full rounded-2xl text-white font-semibold"
            style={{ height: 54, background: emailValid ? "var(--moss)" : "#cdc6b6", fontSize: 15 }}
          >
            Send my sign-in link
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   AppHeader — gear + bell, on every screen
   ============================================================ */
function AppHeader({ eyebrow, title, italic, unread, onSettings, onNotifs }) {
  return (
    <div className="flex items-start justify-between">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>{eyebrow}</p>
        <h1 className="font-display mt-1" style={{ fontSize: 30, fontWeight: 400, color: "var(--ink)", lineHeight: 1.05, letterSpacing: "-0.02em" }}>
          {title}{italic && <> <span style={{ fontStyle: "italic", color: "var(--moss)" }}>{italic}</span></>}
        </h1>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        <button onClick={onNotifs} aria-label="Notifications" className="rounded-full flex items-center justify-center relative" style={{ width: 38, height: 38, background: "var(--surface)", border: "1px solid var(--line)" }}>
          <Bell size={17} style={{ color: "var(--ink-soft)" }} />
          {unread > 0 && (
            <span className="absolute rounded-full flex items-center justify-center" style={{ top: -3, right: -3, minWidth: 17, height: 17, background: "var(--clay)", border: "2px solid var(--paper)", padding: "0 4px" }}>
              <span className="text-white font-bold" style={{ fontSize: 9 }}>{unread}</span>
            </span>
          )}
        </button>
        <button onClick={onSettings} aria-label="Settings" className="rounded-full flex items-center justify-center" style={{ width: 38, height: 38, background: "var(--surface)", border: "1px solid var(--line)" }}>
          <Settings size={17} style={{ color: "var(--ink-soft)" }} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   PROFILE — who you are here
   ============================================================ */
function ProfileScreen({ alias, account, identity, streak, meals, outbreaks, checkinDates, posts, onClose, onShuffle, onSetAlias, onSetIdentity, onSignOut, onSettings }) {
  const [editing, setEditing] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [draft, setDraft] = useState(alias);
  const uState = usernameState(draft);

  const avgRatio = useMemo(() => {
    const t = meals.reduce((a, m) => { a.l += m.food.lysine; a.a += m.food.arginine; return a; }, { l: 0, a: 0 });
    return t.a > 0 ? (t.l / t.a).toFixed(2) : "\u2014";
  }, [meals]);

  const displayName =
    identity.mode === "full" && identity.firstName ? `${identity.firstName} ${identity.lastName}`.trim()
    : identity.mode === "first" && identity.firstName ? identity.firstName
    : alias;

  const monthsSubscribed = 7;
  const given = (5.99 * 0.25 * monthsSubscribed).toFixed(2);

  return (
    <div className="absolute inset-0 z-[75] flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <div className="px-5 pt-14 pb-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--line)" }}>
        <button onClick={onClose} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.08em" }}>Profile</p>
        <button onClick={onSettings} aria-label="Settings" className="rounded-full flex items-center justify-center" style={{ width: 32, height: 32 }}>
          <Settings size={17} style={{ color: "var(--moss)" }} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-5">
        {/* Identity card */}
        <div className="rounded-3xl p-5" style={{ background: "linear-gradient(135deg, var(--moss-mid) 0%, var(--moss-deep) 100%)" }}>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 52, height: 52, background: "rgba(255,255,255,0.16)" }}>
              <Leaf size={24} color="#fff" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase font-semibold" style={{ color: "var(--moss-on)", letterSpacing: "0.08em" }}>
                {identity.mode === "anon" ? "You post as" : "Your name"}
              </p>
              <p className="font-display text-white truncate" style={{ fontSize: 24, fontWeight: 500 }}>{displayName}</p>
            </div>
          </div>

          {editing ? (
            <div className="mt-4 fade-in">
              <div className="rounded-2xl flex items-center gap-2 px-3" style={{ background: "rgba(255,255,255,0.14)", height: 46 }}>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoCapitalize="none"
                  className="flex-1 outline-none bg-transparent text-white"
                  style={{ fontSize: 15 }}
                />
                <button onClick={() => setDraft(makeAlias())} aria-label="Suggest" className="flex-shrink-0">
                  <RefreshCw size={14} color="#fff" />
                </button>
              </div>
              {uState.msg && (
                <p className="text-xs mt-2" style={{ color: uState.ok ? "var(--moss-on)" : "#f0c4a8" }}>{uState.msg}</p>
              )}
              {uState.ok && uState.warn && (
                <p className="text-xs mt-1" style={{ color: "#f0c4a8" }}>{uState.warn} You can still use it.</p>
              )}
              <div className="flex gap-2 mt-3">
                <button onClick={() => { setDraft(alias); setEditing(false); }} className="flex-1 rounded-xl text-xs font-semibold" style={{ height: 40, background: "rgba(255,255,255,0.14)", color: "#fff" }}>
                  Cancel
                </button>
                <button onClick={() => { if (uState.ok) { onSetAlias(draft.trim()); setEditing(false); } }} className="flex-1 rounded-xl text-xs font-semibold" style={{ height: 40, background: "#fff", color: "var(--moss-deep)" }}>
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2 mt-4">
              <button onClick={() => { setDraft(alias); setEditing(true); }} className="flex-1 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5" style={{ height: 38, background: "rgba(255,255,255,0.16)", color: "#fff" }}>
                Change username
              </button>
              <button onClick={onShuffle} aria-label="Shuffle" className="rounded-xl flex items-center justify-center px-3" style={{ height: 38, background: "rgba(255,255,255,0.16)" }}>
                <RefreshCw size={13} color="#fff" />
              </button>
            </div>
          )}

          <p className="text-xs mt-3" style={{ color: "var(--moss-on)" }}>
            {identity.mode === "anon"
              ? "Anonymous. Only your username is ever shown."
              : "Your community posts still show only your username."}
          </p>
        </div>

        {/* How you appear */}
        <p className="text-xs font-semibold uppercase mt-6 mb-3" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>How you appear</p>
        <div className="rounded-3xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          {IDENTITY_MODES.map((m, i) => (
            <button key={m.key} onClick={() => onSetIdentity({ ...identity, mode: m.key })} className="w-full p-4 flex items-center justify-between gap-3 text-left"
              style={{ borderBottom: i < IDENTITY_MODES.length - 1 ? "1px solid var(--line-soft)" : "none" }}>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{m.label}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{m.note}</p>
              </div>
              {identity.mode === m.key && (
                <div className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 20, height: 20, background: "var(--moss)" }}>
                  <Check size={12} color="#fff" />
                </div>
              )}
            </button>
          ))}
        </div>

        {identity.mode !== "anon" && (
          <div className="mt-3 space-y-2 fade-in">
            <input
              value={identity.firstName}
              onChange={(e) => onSetIdentity({ ...identity, firstName: e.target.value })}
              placeholder="First name"
              className="w-full rounded-2xl px-4 outline-none"
              style={{ height: 50, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 15 }}
            />
            {identity.mode === "full" && (
              <input
                value={identity.lastName}
                onChange={(e) => onSetIdentity({ ...identity, lastName: e.target.value })}
                placeholder="Last name"
                className="w-full rounded-2xl px-4 outline-none"
                style={{ height: 50, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 15 }}
              />
            )}
            <div className="rounded-2xl p-4 flex items-center justify-between gap-3" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Let the Foundation reach me</p>
                <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--muted)" }}>About trials, research, or Curo Talks. Never marketing.</p>
              </div>
              <Toggle on={identity.reachable} onClick={() => onSetIdentity({ ...identity, reachable: !identity.reachable })} />
            </div>
            <div className="rounded-2xl p-3.5 flex items-start gap-2" style={{ background: "#f7ebe2", border: "1px solid #e8cdb8" }}>
              <Info size={13} style={{ color: "var(--clay-deep)", flexShrink: 0, marginTop: 2 }} />
              <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                Sharing your name here links it to a health condition. That is a real thing to weigh. It stays out of the community either way, and you can go back to anonymous whenever you like.
              </p>
            </div>
          </div>
        )}

        {/* Stats */}
        <p className="text-xs font-semibold uppercase mt-6 mb-3" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Your history</p>
        <div className="grid grid-cols-2 gap-3">
          <ProfileStat icon={Check} label="Days tracked" value={checkinDates.length} sub={checkinDates.length === 0 ? "start today" : "check-ins logged"} />
          <ProfileStat icon={Flame} label="Current streak" value={streak} sub={streak === 1 ? "day" : "days"} accent />
          <ProfileStat icon={Activity} label="Average L:A" value={avgRatio} sub="across your log" />
          <ProfileStat icon={BookOpen} label="Posts shared" value={posts.length} sub="in the community" />
        </div>

        {/* Giving */}
        <p className="text-xs font-semibold uppercase mt-6 mb-3" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Your giving</p>
        <div className="rounded-3xl p-5" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs" style={{ color: "var(--muted)" }}>Sent to the Curo Foundation</p>
              <p className="font-display mt-1" style={{ fontSize: 28, fontWeight: 600, color: "var(--gold)", lineHeight: 1 }}>${given}</p>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "#f2ecdd", color: "#7a6d43" }}>Illustrative</span>
          </div>
          <p className="text-xs mt-3 leading-relaxed" style={{ color: "var(--muted)" }}>
            25% of every subscription, measured on gross. This is a subscription, not a tax-deductible donation.
          </p>
        </div>

        <p className="text-xs mt-6 text-center leading-relaxed" style={{ color: "var(--muted-soft)" }}>
          General-wellness software. Not a medical device.<br />It doesn&apos;t diagnose, treat, or predict anything.
        </p>

        {/* Sign out */}
        <div className="mt-5">
          {!confirmSignOut ? (
            <button onClick={() => setConfirmSignOut(true)} className="w-full rounded-2xl flex items-center justify-center gap-2" style={{ height: 50, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--moss)", fontSize: 14, fontWeight: 600 }}>
              Sign out
            </button>
          ) : (
            <div className="rounded-2xl p-4 fade-in" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
              <p className="text-sm font-semibold text-center" style={{ color: "var(--ink)" }}>Sign out?</p>
              <p className="text-xs mt-1 text-center" style={{ color: "var(--muted)" }}>Your log stays on this device.</p>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setConfirmSignOut(false)} className="flex-1 rounded-xl text-sm font-semibold" style={{ height: 44, background: "var(--surface-warm)", border: "1px solid var(--line)", color: "var(--ink-soft)" }}>
                  Stay
                </button>
                <button onClick={onSignOut} className="flex-1 rounded-xl text-sm font-semibold" style={{ height: 44, background: "var(--moss)", color: "#fff" }}>
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileStat({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={13} style={{ color: accent ? "var(--clay)" : "var(--muted-soft)" }} />
        <p className="text-xs font-medium" style={{ color: "var(--muted)" }}>{label}</p>
      </div>
      <p className="font-display" style={{ fontSize: 24, fontWeight: 500, color: accent ? "var(--clay-deep)" : "var(--ink)", lineHeight: 1 }}>{value}</p>
      <p className="text-xs mt-1" style={{ color: "var(--muted-soft)" }}>{sub}</p>
    </div>
  );
}

function Toggle({ on, onClick }) {
  return (
    <button onClick={onClick} role="switch" aria-checked={on} className="rounded-full flex-shrink-0 transition-colors" style={{ width: 46, height: 27, background: on ? "var(--moss)" : "#d6cfbb", padding: 3 }}>
      <span className="block rounded-full bg-white transition-transform" style={{ width: 21, height: 21, transform: on ? "translateX(19px)" : "translateX(0)" }} />
    </button>
  );
}

/* ============================================================
   SETTINGS
   ============================================================ */
function SettingsScreen({ alias, account, identity, notifPrefs, onClose, onProfile, onSetNotifPrefs, onSetAccount, onSignOut, onReset }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const allOff = Object.values(notifPrefs).every((v) => !v);

  return (
    <div className="absolute inset-0 z-[78] flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <div className="px-5 pt-14 pb-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--line)" }}>
        <button onClick={onClose} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Done</span>
        </button>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.08em" }}>Settings</p>
        <div style={{ width: 52 }} />
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-5">
        {/* Account */}
        <button onClick={onProfile} className="w-full rounded-3xl p-4 flex items-center gap-3 text-left" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 44, height: 44, background: "var(--moss-tint)" }}>
            <Leaf size={20} style={{ color: "var(--moss)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{alias}</p>
            <p className="text-xs truncate" style={{ color: "var(--muted)" }}>
              {account.linked ? account.email : "No account \u2014 this device only"}
            </p>
          </div>
          <ChevronRight size={18} style={{ color: "var(--muted-soft)" }} />
        </button>

        {/* Notifications */}
        <div className="flex items-center justify-between mt-6 mb-2">
          <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Notifications</p>
          <button
            onClick={() => onSetNotifPrefs(Object.fromEntries(NOTIF_TYPES.map((t) => [t.key, allOff])))}
            className="text-xs font-semibold"
            style={{ color: "var(--moss)" }}
          >
            {allOff ? "Turn all on" : "Silence all"}
          </button>
        </div>
        <div className="rounded-2xl p-3.5 mb-2 flex items-start gap-2" style={{ background: "var(--moss-tint)", border: "1px solid #dde3ce" }}>
          <ShieldCheck size={13} style={{ color: "var(--moss)", flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            Everything stays inside Curo. Nothing is ever pushed to your lock screen, and nothing lands in your inbox unless you ask for it.
          </p>
        </div>
        <div className="rounded-3xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          {NOTIF_TYPES.map((t, i) => (
            <div key={t.key} className="p-4 flex items-center justify-between gap-3" style={{ borderBottom: i < NOTIF_TYPES.length - 1 ? "1px solid var(--line-soft)" : "none" }}>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{t.label}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{t.note}</p>
              </div>
              <Toggle on={!!notifPrefs[t.key]} onClick={() => onSetNotifPrefs({ ...notifPrefs, [t.key]: !notifPrefs[t.key] })} />
            </div>
          ))}
        </div>

        {/* Security */}
        <p className="text-xs font-semibold uppercase mt-6 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Security</p>
        <div className="rounded-3xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          <div className="p-4 flex items-center justify-between gap-3" style={{ borderBottom: "1px solid var(--line-soft)" }}>
            <div className="flex-1">
              <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Lock with Face ID</p>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--muted)" }}>Someone picks up your phone, they still can&apos;t open Curo.</p>
            </div>
            <Toggle on={!!account.appLock} onClick={() => onSetAccount({ ...account, appLock: !account.appLock })} />
          </div>
          <div className="p-4">
            <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>No password, by design</p>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--muted)" }}>
              We never hold one, so there&apos;s nothing to leak. Sign-in is a one-time link, then your face.
            </p>
          </div>
        </div>

        {/* Privacy */}
        <p className="text-xs font-semibold uppercase mt-6 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Privacy</p>
        <div className="rounded-3xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
          <button className="w-full p-4 flex items-center justify-between text-left" style={{ borderBottom: "1px solid var(--line-soft)" }}>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Export my data</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>Take everything with you, any time.</p>
            </div>
            <ChevronRight size={17} style={{ color: "var(--muted-soft)" }} />
          </button>
          <div className="p-4">
            {!confirmReset ? (
              <button onClick={() => setConfirmReset(true)} className="w-full text-left">
                <p className="text-sm font-semibold" style={{ color: "var(--clay-deep)" }}>Delete everything</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>Erase your log, your posts, and your account.</p>
              </button>
            ) : (
              <div className="fade-in">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Delete everything?</p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--muted)" }}>This erases your whole history and can&apos;t be undone.</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => setConfirmReset(false)} className="flex-1 rounded-xl text-sm font-semibold" style={{ height: 44, background: "var(--surface-warm)", border: "1px solid var(--line)", color: "var(--ink-soft)" }}>
                    Keep it
                  </button>
                  <button onClick={onReset} className="flex-1 rounded-xl text-sm font-semibold text-white" style={{ height: 44, background: "var(--clay-deep)" }}>
                    Delete everything
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-xs mt-6 text-center leading-relaxed" style={{ color: "var(--muted-soft)" }}>
          Curo \u00b7 Purpose over profit<br />General-wellness software. Not a medical device.
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   NOTIFICATIONS — in-app only
   ============================================================ */
function NotificationsScreen({ notifs, onClose, onMarkAllRead, onSettings }) {
  const icons = { foundation: Leaf, trials: ShieldCheck, talks: BookOpen, community: Heart, newsletter: Bell };
  return (
    <div className="absolute inset-0 z-[78] flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <div className="px-5 pt-14 pb-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--line)" }}>
        <button onClick={onClose} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.08em" }}>Updates</p>
        <button onClick={onSettings} aria-label="Notification settings" className="rounded-full flex items-center justify-center" style={{ width: 32, height: 32 }}>
          <Settings size={16} style={{ color: "var(--moss)" }} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-5">
        {notifs.length === 0 ? (
          <div className="text-center pt-16">
            <div className="rounded-full flex items-center justify-center mx-auto" style={{ width: 56, height: 56, background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
              <Bell size={24} style={{ color: "var(--muted-soft)" }} />
            </div>
            <p className="font-display mt-4" style={{ fontSize: 19, fontWeight: 500, color: "var(--ink)" }}>Nothing right now</p>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              Updates live here, and only here. Nothing gets pushed at you.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs" style={{ color: "var(--muted)" }}>Everything stays in the app.</p>
              <button onClick={onMarkAllRead} className="text-xs font-semibold" style={{ color: "var(--moss)" }}>Mark all read</button>
            </div>
            <div className="space-y-3">
              {notifs.map((n) => {
                const Icon = icons[n.type] || Bell;
                return (
                  <div key={n.id} className="rounded-3xl p-4 flex gap-3" style={{ background: "var(--surface)", border: `1px solid ${n.unread ? "#dde3ce" : "var(--line)"}` }}>
                    <div className="rounded-xl flex items-center justify-center flex-shrink-0" style={{ width: 36, height: 36, background: n.unread ? "var(--moss-tint)" : "var(--surface-warm)" }}>
                      <Icon size={16} style={{ color: n.unread ? "var(--moss)" : "var(--muted-soft)" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{n.title}</p>
                        {n.unread && <span className="rounded-full flex-shrink-0" style={{ width: 6, height: 6, background: "var(--clay)" }} />}
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--ink-soft)" }}>{n.body}</p>
                      <p className="text-xs mt-2" style={{ color: "var(--muted-soft)" }}>{n.when}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   OUTBREAK LOG — retrospective by definition
   ============================================================ */
function OutbreakModal({ outbreaks, onClose, onLog, onRemove }) {
  const [when, setWhen] = useState(0); // days ago
  const [severity, setSeverity] = useState("mild");
  const [days, setDays] = useState(4);
  const [note, setNote] = useState("");

  const fmt = (iso) =>
    new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <Sheet onClose={onClose} title="Log a day" minHeight={560}>
      <div className="px-6 pt-2 pb-2 overflow-y-auto scrollbar-hide" style={{ maxHeight: "62vh" }}>
        <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          Recording what already happened. This is your own account of your own experience — nothing here is scored or projected forward.
        </p>

        <p className="text-xs font-semibold uppercase mt-5 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>When did it start?</p>
        <div className="grid grid-cols-3 gap-2">
          {[{ v: 0, l: "Today" }, { v: 1, l: "Yesterday" }, { v: 2, l: "2 days ago" }].map((o) => (
            <button key={o.v} onClick={() => setWhen(o.v)} className="rounded-2xl py-3 text-sm font-medium"
              style={{ background: when === o.v ? "var(--moss)" : "var(--surface)", color: when === o.v ? "#fff" : "var(--ink-soft)", border: `1px solid ${when === o.v ? "var(--moss)" : "var(--line)"}` }}>
              {o.l}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold uppercase mt-5 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>How would you describe it?</p>
        <div className="space-y-2">
          {SEVERITY.map((s) => (
            <button key={s.key} onClick={() => setSeverity(s.key)} className="w-full rounded-2xl p-3.5 flex items-center gap-3 text-left"
              style={{ background: severity === s.key ? "var(--moss-tint)" : "var(--surface)", border: `1px solid ${severity === s.key ? "var(--moss)" : "var(--line)"}` }}>
              <span className="rounded-full flex-shrink-0" style={{ width: 10, height: 10, background: s.color }} />
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{s.label}</p>
                <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{s.note}</p>
              </div>
              {severity === s.key && <Check size={16} style={{ color: "var(--moss)" }} />}
            </button>
          ))}
        </div>

        <div className="flex items-baseline justify-between mt-5 mb-1">
          <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>How many days did it last?</p>
          <span className="font-display" style={{ fontSize: 20, fontWeight: 500, color: "var(--moss)" }}>{days}</span>
        </div>
        <input type="range" min="1" max="21" value={days} onChange={(e) => setDays(parseInt(e.target.value, 10))} className="w-full" />

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Anything you noticed? (optional)"
          className="w-full mt-4 rounded-2xl p-3.5 outline-none resize-none"
          style={{ background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 14 }}
        />

        {outbreaks.length > 0 && (
          <>
            <p className="text-xs font-semibold uppercase mt-6 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>Previously logged</p>
            <div className="space-y-2">
              {outbreaks.map((o) => {
                const s = SEVERITY.find((x) => x.key === o.severity) || SEVERITY[0];
                return (
                  <div key={o.id} className="rounded-2xl p-3 flex items-center gap-3" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                    <span className="rounded-full flex-shrink-0" style={{ width: 8, height: 8, background: s.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{fmt(o.date)} · {s.label}</p>
                      <p className="text-xs truncate" style={{ color: "var(--muted-soft)" }}>{o.days} days{o.note ? ` · ${o.note}` : ""}</p>
                    </div>
                    <button onClick={() => onRemove(o.id)} aria-label="Remove" className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 24, height: 24, background: "var(--surface-warm)" }}>
                      <X size={12} style={{ color: "var(--muted)" }} />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="px-6 pt-3">
        <button onClick={() => onLog({ date: daysAgoISO(when), severity, days, note: note.trim() })} className="w-full rounded-2xl text-white font-semibold flex items-center justify-center gap-2" style={{ height: 54, background: "var(--moss)", fontSize: 15 }}>
          <Check size={18} /> Save to my log
        </button>
      </div>
    </Sheet>
  );
}

/* ============================================================
   Device shell — full-bleed on phones, framed on desktop
   ============================================================ */
function Device({ children }) {
  return (
    <div
      className="relative w-full h-[100dvh] overflow-hidden lg:w-[400px] lg:h-[840px] lg:rounded-[46px] lg:border lg:border-black/5"
      style={{
        background: "var(--paper)",
        boxShadow: "0 50px 100px -34px rgba(50,42,26,0.45), 0 24px 48px -24px rgba(0,0,0,0.25)",
      }}
    >
      {children}
    </div>
  );
}

/* ============================================================
   TRACK
   ============================================================ */
function LogScreen({ totals, ratio, ratioNum, meals, mealsByType, checkinDone, unread, waterToday, onWater, onCheckin, onAddFood, onRemoveMeal, onTapFood, onSettings, onNotifs }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const band = getBand(ratioNum);
  const loggedToday = meals.length;

  return (
    <div className="px-5 pt-14 pb-6 fade-in">
      <AppHeader eyebrow={dateLabel} title={`${greeting}.`} unread={unread} onSettings={onSettings} onNotifs={onNotifs} />

      {/* Check-in */}
      {!checkinDone ? (
        <button onClick={onCheckin} className="w-full mt-5 rounded-3xl p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.98]"
          style={{ background: "var(--moss-tint)", border: "1px solid #dde3ce" }}>
          <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 46, height: 46, background: "var(--surface)" }}>
            <Sparkles size={22} style={{ color: "var(--moss)" }} />
          </div>
          <div className="flex-1">
            <p className="font-display text-lg leading-tight" style={{ fontWeight: 500, color: "var(--ink)" }}>How are you today?</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>30 seconds. Builds your own pattern history.</p>
          </div>
          <ArrowRight size={20} style={{ color: "var(--moss)" }} />
        </button>
      ) : (
        <div className="w-full mt-5 rounded-3xl p-4 flex items-center gap-3" style={{ background: "var(--moss-tint)", border: "1px solid #cfe6df" }}>
          <div className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 34, height: 34, background: "var(--moss)" }}>
            <Check size={17} color="#fff" />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Today&apos;s check-in is saved</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>Come back tomorrow to keep your history going.</p>
          </div>
        </div>
      )}

      {/* Today's ratio */}
      <div className="mt-4 rounded-3xl p-5" style={{ background: "linear-gradient(135deg, #ffffff 0%, var(--surface-warm) 100%)", border: "1px solid var(--line)", boxShadow: "0 2px 16px rgba(60,40,20,0.05)" }}>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase font-semibold" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Today&apos;s L : A ratio</p>
            <p className="font-display mt-1" style={{ fontSize: 40, fontWeight: 500, color: "var(--ink)", lineHeight: 1 }}>{ratio}</p>
          </div>
          {totals.arginine > 0 && <BandChip band={band} />}
        </div>

        <div className="mt-4">
          <AminoBar lysine={totals.lysine} arginine={totals.arginine} />
        </div>

        <div className="mt-5 space-y-3">
          <NutrientRow label="Lysine" mg={totals.lysine} refv={REF.lysine} color="var(--moss)" />
          <NutrientRow label="Arginine" mg={totals.arginine} refv={REF.arginine} color="var(--clay)" />
          <NutrientRow label="Zinc" mg={totals.zinc} refv={REF.zinc} unit="mg" decimals={1} color="var(--gold)" />
        </div>

        <div className="mt-4 pt-4 flex items-start gap-2" style={{ borderTop: "1px solid var(--line)" }}>
          <Info size={13} style={{ color: "var(--muted-soft)", flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
            Informational only. Curo doesn&apos;t predict outbreaks. Any patterns are surfaced from <span style={{ fontWeight: 600 }}>your own data</span>, over time.
          </p>
        </div>
      </div>

      {/* Water */}
      <WaterTracker glasses={waterToday} onAdd={() => onWater(1)} onRemove={() => onWater(-1)} />

      {/* Meals */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Today&apos;s food</p>
        <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{loggedToday} item{loggedToday === 1 ? "" : "s"}</p>
      </div>
      <div className="mt-3 space-y-4">
        {MEAL_ORDER.map((mt) => (
          <MealBlock key={mt} mealType={mt} meals={mealsByType[mt]} onAdd={() => onAddFood(mt)} onRemove={onRemoveMeal} onTapFood={onTapFood} />
        ))}
      </div>

      <p className="text-xs mt-6 text-center" style={{ color: "var(--muted-soft)" }}>
        Tap <span style={{ fontWeight: 600, color: "var(--moss)" }}>Scan</span> below to add food with your camera.
      </p>
    </div>
  );
}

/* ============================================================
   TRACK — patterns only. What your history says.
   ============================================================ */
function TrackScreen({ streak, ratioNum, outbreaks, checkinDates, unread, onLogOutbreak, onSettings, onNotifs }) {
  return (
    <div className="px-5 pt-14 pb-6 fade-in">
      <AppHeader eyebrow="Your patterns" title="What your" italic="history says" unread={unread} onSettings={onSettings} onNotifs={onNotifs} />

      {/* Snapshot */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        <TrackStat icon={Flame} label="Streak" value={streak} sub={streak === 1 ? "day" : "days"} accent />
        <TrackStat icon={Check} label="Tracked" value={checkinDates.length} sub="days" />
        <TrackStat icon={Activity} label="Today" value={ratioNum > 0 ? ratioNum.toFixed(2) : "\u2014"} sub="L:A" />
      </div>

      <PatternsSection outbreaks={outbreaks} onLogOutbreak={onLogOutbreak} />
    </div>
  );
}

function TrackStat({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="rounded-2xl p-3.5" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
      <Icon size={13} style={{ color: accent ? "var(--clay)" : "var(--muted-soft)" }} />
      <p className="font-display mt-2" style={{ fontSize: 22, fontWeight: 500, color: accent ? "var(--clay-deep)" : "var(--ink)", lineHeight: 1 }}>{value}</p>
      <p className="text-xs mt-1" style={{ color: "var(--muted-soft)" }}>{label} \u00b7 {sub}</p>
    </div>
  );
}

function PatternsSection({ outbreaks, onLogOutbreak }) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Eight weeks</p>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "#efe7d6", color: "var(--muted)" }}>Sample data</span>
      </div>

      {/* Insight — retrospective, count-based, no prediction */}
      <div className="mt-3 rounded-3xl p-5" style={{ background: "linear-gradient(135deg, var(--moss-mid) 0%, var(--moss-deep) 100%)", boxShadow: "0 8px 24px -10px rgba(83,97,66,0.35)" }}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} color="#f0ead9" />
          <p className="text-xs font-semibold uppercase" style={{ color: "var(--moss-on)", letterSpacing: "0.08em" }}>What the log shows</p>
        </div>
        <p className="font-display text-white" style={{ fontSize: 18, lineHeight: 1.35, fontWeight: 400 }}>
          {HEAT_STATS.flareSleepLow} of your {HEAT_STATS.flare} logged prodrome days fell on nights you slept{" "}
          <span style={{ fontStyle: "italic", textDecoration: "underline", textDecorationColor: "var(--gold)", textUnderlineOffset: 4 }}>under 6 hours</span>.
        </p>
        <p className="text-xs mt-3" style={{ color: "var(--moss-on)" }}>This describes your history \u2014 it isn&apos;t a forecast of what happens next.</p>
      </div>

      {/* Heatmap */}
      <div className="mt-4 rounded-3xl p-5" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>L:A ratio by day</p>
          <p className="text-xs flex items-center gap-1" style={{ color: "var(--muted-soft)" }}>
            <span className="inline-block rounded-full" style={{ width: 6, height: 6, background: "var(--clay)" }} /> logged prodrome
          </p>
        </div>
        <div className="flex gap-1.5 mb-2 pl-8">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <div key={i} className="flex-1 text-center" style={{ color: "var(--muted-soft)", fontSize: 10 }}>{d}</div>
          ))}
        </div>
        {HEATMAP.map((week, wi) => (
          <div key={wi} className="flex items-center gap-1.5 mb-1.5">
            <div className="w-7 text-right font-medium" style={{ color: "var(--muted-soft)", fontSize: 10 }}>w{wi + 1}</div>
            {week.map((day, di) => (
              <div key={di} className="flex-1 relative" style={{ aspectRatio: "1" }}>
                <div className="absolute inset-0 rounded-md" style={{ background: day.logged ? ratioColor(day.ratio) : "#ece5d4", opacity: day.logged ? 1 : 0.7 }} />
                {day.event && (
                  <div className="absolute rounded-full" style={{ width: 6, height: 6, background: "var(--clay-deep)", top: "50%", left: "50%", transform: "translate(-50%,-50%)", boxShadow: "0 0 0 1.5px #fff" }} />
                )}
              </div>
            ))}
          </div>
        ))}
        <div className="flex items-center gap-2 mt-4 pt-3" style={{ borderTop: "1px solid var(--line)" }}>
          <span style={{ color: "var(--muted-soft)", fontSize: 10 }}>arginine-leaning</span>
          <div className="flex-1 flex gap-0.5">
            {["#be7c58", "#ce9a76", "#c9bd9a", "#8a9770", "#5d6b4b"].map((c, i) => (
              <div key={i} className="flex-1 rounded-sm" style={{ height: 8, background: c }} />
            ))}
          </div>
          <span style={{ color: "var(--muted-soft)", fontSize: 10 }}>lysine-leaning</span>
        </div>
      </div>

      {/* Foods most present on prodrome weeks */}
      <div className="mt-4 rounded-3xl p-5" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.06em" }}>Foods that show up most on prodrome weeks</p>
        <div className="mt-3 space-y-2.5">
          {[
            { emoji: "\u{1F330}", name: "Almonds", count: "8 of 12 prodrome days" },
            { emoji: "\u{1F36B}", name: "Dark chocolate", count: "6 of 12 prodrome days" },
            { emoji: "\u{1F95C}", name: "Peanut butter", count: "5 of 12 prodrome days" },
          ].map((f, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span style={{ fontSize: 20 }}>{f.emoji}</span>
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{f.name}</span>
              </div>
              <span className="text-xs" style={{ color: "var(--muted-soft)" }}>{f.count}</span>
            </div>
          ))}
        </div>
        <p className="text-xs mt-4 italic" style={{ color: "var(--muted-soft)" }}>Correlation only. Talk with your clinician before changing your diet.</p>
      </div>

      {/* Outbreak log */}
      <button onClick={onLogOutbreak} className="w-full mt-4 rounded-3xl p-5 flex items-center gap-4 text-left transition-transform active:scale-[0.98]"
        style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
        <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 44, height: 44, background: "var(--clay-tint)" }}>
          <Flame size={20} style={{ color: "var(--clay-deep)" }} />
        </div>
        <div className="flex-1">
          <p className="font-display text-base leading-tight" style={{ fontWeight: 500, color: "var(--ink)" }}>Log a day</p>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
            {outbreaks.length === 0 ? "Record an outbreak when one happens." : `${outbreaks.length} logged so far.`}
          </p>
        </div>
        <ChevronRight size={18} style={{ color: "var(--muted-soft)" }} />
      </button>
    </div>
  );
}

/* ============================================================
   SUPPORT — ledger first, tiers, then the fund-flow explainer
   ============================================================ */
function SupportScreen({ unread, onSettings, onNotifs }) {
  const [detail, setDetail] = useState(null);
  return (
    <div className="px-5 pt-14 pb-6 fade-in">
      <AppHeader eyebrow="Support the mission" title="Purpose" italic="over profit." unread={unread} onSettings={onSettings} onNotifs={onNotifs} />

      {/* Ledger — top of the page, because it's the proof */}
      <FoundationLedger />

      {/* Tiers */}
      <p className="text-xs font-semibold uppercase mt-6 mb-3" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>Choose your tier</p>
      <div className="space-y-3">
        {TIERS.map((t) => (
          <TierCard key={t.id} tier={t} onOpen={() => setDetail(t)} />
        ))}
      </div>

      {/* Where it goes — the explainer, at the bottom */}
      <div className="mt-6 rounded-3xl p-5" style={{ background: "linear-gradient(135deg, #ffffff 0%, var(--surface-warm) 100%)", border: "1px solid var(--line)" }}>
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} style={{ color: "var(--gold)" }} />
          <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.06em" }}>Where your subscription goes</p>
        </div>
        <p className="font-display mt-2" style={{ fontSize: 18, fontWeight: 500, color: "var(--ink)", lineHeight: 1.35 }}>
          <span style={{ color: "var(--moss)" }}>25%</span> of every subscription — measured on gross, before our costs — goes to the Curo Foundation, and it&apos;s published publicly.
        </p>
        <div className="mt-4 flex rounded-full overflow-hidden" style={{ height: 12 }}>
          <div style={{ width: "25%", background: "var(--gold)" }} />
          <div style={{ width: "30%", background: "var(--clay)" }} />
          <div style={{ width: "45%", background: "var(--moss)" }} />
        </div>
        <div className="mt-3 flex items-center justify-between text-xs" style={{ color: "var(--muted)" }}>
          <span className="flex items-center gap-1.5"><span className="rounded-full" style={{ width: 7, height: 7, background: "var(--gold)", display: "inline-block" }} /> Foundation</span>
          <span className="flex items-center gap-1.5"><span className="rounded-full" style={{ width: 7, height: 7, background: "var(--clay)", display: "inline-block" }} /> App store</span>
          <span className="flex items-center gap-1.5"><span className="rounded-full" style={{ width: 7, height: 7, background: "var(--moss)", display: "inline-block" }} /> Operations</span>
        </div>
        <p className="text-xs mt-4 leading-relaxed" style={{ color: "var(--muted)" }}>
          Curo is a subscription, not a tax-deductible donation. We commit a fixed share of revenue rather than &ldquo;profits,&rdquo; so the number is transparent and can&apos;t be quietly reduced by expenses.
        </p>
      </div>

      <p className="text-xs mt-5 leading-relaxed" style={{ color: "var(--muted-soft)" }}>
        Prototype: subscription buttons don&apos;t charge yet, and the ledger figures are illustrative until the live accounting is connected.
      </p>

      {detail && <TierDetailModal tier={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function TierCard({ tier, onOpen }) {
  const popular = tier.tag === "Most popular";
  const believer = tier.id === "believer";
  const seed = tier.id === "seed";
  const accent = believer ? "var(--gold)" : popular ? "var(--clay)" : seed ? "var(--muted-soft)" : "var(--line)";
  const Icon = believer ? Sparkles : popular ? Heart : seed ? Heart : Leaf;

  return (
    <button onClick={onOpen} className="w-full rounded-3xl p-5 text-left transition-transform active:scale-[0.99] relative overflow-hidden"
      style={{ background: seed ? "var(--surface-warm)" : "var(--surface)", border: `1.5px solid ${popular || believer ? accent : seed ? "#d6cfbb" : "var(--line)"}`, boxShadow: "0 2px 12px rgba(60,40,20,0.05)" }}>
      {tier.tag && (
        <span className="absolute text-[10px] font-bold uppercase px-2.5 py-1" style={{ top: 0, right: 0, background: accent, color: "#fff", letterSpacing: "0.04em", borderBottomLeftRadius: 12 }}>
          {popular ? "\u2605 Most popular" : tier.tag}
        </span>
      )}
      {seed && (
        <span className="absolute text-[10px] font-bold uppercase px-2.5 py-1" style={{ top: 0, right: 0, background: "#d6cfbb", color: "var(--ink-soft)", letterSpacing: "0.04em", borderBottomLeftRadius: 12 }}>
          Supporter
        </span>
      )}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl flex items-center justify-center flex-shrink-0" style={{ width: 40, height: 40, background: believer ? "#f5efe0" : popular ? "var(--clay-tint)" : seed ? "#ece5d4" : "var(--moss-tint)" }}>
            <Icon size={17} style={{ color: believer ? "var(--gold)" : popular ? "var(--clay-deep)" : seed ? "var(--muted)" : "var(--moss)" }} />
          </div>
          <div>
            <p className="font-display" style={{ fontSize: 19, fontWeight: 500, color: seed ? "var(--ink-soft)" : "var(--ink)" }}>
              {tier.name}{" "}
              <span style={{ color: believer ? "var(--gold)" : popular ? "var(--clay)" : seed ? "var(--muted)" : "var(--moss)", fontWeight: 600 }}>
                {tier.price ? `\u00b7 $${tier.price}` : "\u00b7 You choose"}
              </span>
              {tier.price && <span className="text-xs" style={{ color: "var(--muted-soft)" }}>/mo</span>}
            </p>
            <p className="text-xs mt-0.5 pr-4" style={{ color: "var(--muted)" }}>{tier.blurb}</p>
          </div>
        </div>
        <ChevronRight size={18} style={{ color: "var(--muted-soft)", flexShrink: 0, marginTop: 4 }} />
      </div>
      {seed ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-block text-xs font-medium rounded-full px-3 py-1.5" style={{ background: "#ece5d4", color: "var(--muted)" }}>
            Resources only \u00b7 no app access
          </span>
          <span className="inline-block text-xs font-medium rounded-full px-3 py-1.5" style={{ background: "var(--moss-tint)", color: "var(--moss)" }}>
            ${(tier.price * 0.25).toFixed(2)}/mo to Foundation
          </span>
        </div>
      ) : (
        <span className="inline-block mt-3 text-xs font-medium rounded-full px-3 py-1.5" style={{ background: "var(--moss-tint)", color: "var(--moss)" }}>
          {tier.price ? `$${(tier.price * 0.25).toFixed(2)}/mo to Foundation` : "25% of whatever you give"}
        </span>
      )}
    </button>
  );
}

function TierDetailModal({ tier, onClose }) {
  const believer = tier.id === "believer";
  const seed = tier.id === "seed";
  const [amount, setAmount] = useState(200);
  const price = believer ? amount : tier.price;

  // Real math from the price — stays consistent if pricing ever changes.
  const foundation = price * 0.25;
  const appStore = price * 0.30;
  const operations = price - foundation - appStore; // 45%
  const rows = [
    { label: "Curo Foundation", value: foundation, pctLabel: "25%", color: "var(--gold)", note: "Published publicly." },
    { label: "App store fee", value: appStore, pctLabel: "30%", color: "var(--clay)", note: "Apple / Google." },
    { label: "Building & running Curo", value: operations, pctLabel: "45%", color: "var(--moss)", note: "Product, hosting, support." },
  ];

  return (
    <Sheet onClose={onClose} title={seed ? "Seed \u00b7 $2.99/mo" : believer ? "Believer \u00b7 you choose" : `${tier.name} \u00b7 $${tier.price}/mo`} minHeight={believer ? 560 : undefined}>
      <div className="px-6 pt-2 overflow-y-auto scrollbar-hide" style={{ maxHeight: "70vh" }}>
        {seed && (
          <div className="mb-4 rounded-2xl p-4 fade-in" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
            <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>This isn&apos;t the app. It&apos;s the belief.</p>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              You&apos;re a partner, a family member, or just someone who thinks this matters. You get the educational library and the Foundation ledger. That&apos;s it — and that&apos;s the point.
            </p>
            <p className="text-xs mt-3 leading-relaxed" style={{ color: "var(--muted-soft)" }}>
              Any time you want full access, upgrade to Root. Your account carries over — nothing lost.
            </p>
          </div>
        )}
        {believer ? (
          <>
            <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              You&apos;re not buying a tier. You&apos;re funding the work. Pick whatever feels right — you can change or stop it any time.
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[100, 200, 350, 500].map((v) => (
                <button key={v} onClick={() => setAmount(v)} className="rounded-2xl py-3 text-sm font-semibold"
                  style={{ background: amount === v ? "var(--gold)" : "var(--surface)", color: amount === v ? "#fff" : "var(--ink-soft)", border: `1px solid ${amount === v ? "var(--gold)" : "var(--line)"}` }}>
                  ${v}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-2xl flex items-center px-4" style={{ background: "var(--surface)", border: "1px solid var(--line)", height: 54 }}>
              <span className="font-display" style={{ fontSize: 20, color: "var(--muted-soft)" }}>$</span>
              <input
                type="number"
                inputMode="decimal"
                min="1"
                value={amount}
                onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
                className="flex-1 outline-none bg-transparent ml-1 font-display"
                style={{ color: "var(--ink)", fontSize: 20, fontWeight: 500 }}
              />
              <span className="text-sm" style={{ color: "var(--muted-soft)" }}>/ month</span>
            </div>
          </>
        ) : (
          !seed && <p className="text-sm" style={{ color: "var(--muted)" }}>Here&apos;s exactly where one month of ${tier.price} goes.</p>
        )}

        {/* Stacked bar */}
        <div className="mt-4 flex rounded-full overflow-hidden" style={{ height: 14 }}>
          <div style={{ width: "25%", background: "var(--gold)" }} />
          <div style={{ width: "30%", background: "var(--clay)" }} />
          <div style={{ width: "45%", background: "var(--moss)" }} />
        </div>

        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-block rounded-full" style={{ width: 10, height: 10, background: r.color }} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{r.label}</p>
                  <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{r.note}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-display font-semibold" style={{ fontSize: 15, color: "var(--ink)" }}>${r.value.toFixed(2)}</p>
                <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{r.pctLabel}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl p-3" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
          <p className="text-sm font-semibold mb-2" style={{ color: "var(--ink)" }}>What&apos;s included</p>
          {tier.features.map((f, i) => (
            <div key={i} className="flex items-center gap-2 py-0.5">
              <Check size={15} style={{ color: "var(--moss)" }} />
              <span className="text-sm" style={{ color: "var(--ink-soft)" }}>{f}</span>
            </div>
          ))}
        </div>

        <button className="w-full mt-4 rounded-2xl flex items-center justify-center gap-2" style={{ height: 54, background: seed ? "var(--moss-mid)" : believer ? "var(--gold)" : "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600 }}
          onClick={onClose}>
          {seed ? "Back the mission \u00b7 $2.99/mo" : believer ? `Give $${amount}/month` : `Start with ${tier.name}`}
        </button>
        <p className="text-xs mt-3 mb-2 text-center" style={{ color: "var(--muted-soft)" }}>
          Prototype — no charge is made. A subscription, not a tax-deductible donation.
        </p>
      </div>
    </Sheet>
  );
}

function FoundationLedger() {
  const grants = [
    { label: "HSV therapeutic-vaccine research", who: "University immunology lab", amt: "$25,000" },
    { label: "Antiviral mechanism study", who: "Independent research fund", amt: "$40,000" },
    { label: "Plain-language patient education", who: "Patient education coalition", amt: "$15,000" },
  ];
  return (
    <div className="mt-5 rounded-3xl p-5" style={{ background: "linear-gradient(135deg, var(--moss-mid) 0%, var(--moss-deep) 100%)", boxShadow: "0 10px 28px -14px rgba(83,97,66,0.5)" }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={15} color="#d9dfcb" />
          <p className="text-xs font-semibold uppercase" style={{ color: "#d9dfcb", letterSpacing: "0.06em" }}>Public Foundation ledger</p>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "rgba(255,255,255,0.18)", color: "#eff2e5" }}>Illustrative</span>
      </div>
      <div className="flex items-start gap-8">
        <div>
          <p className="text-xs" style={{ color: "var(--moss-on)" }}>This month</p>
          <p className="font-display text-white" style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1 }}>$12,847</p>
        </div>
        <div>
          <p className="text-xs" style={{ color: "var(--moss-on)" }}>All-time raised</p>
          <p className="font-display text-white" style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1 }}>$284,512</p>
        </div>
      </div>

      <div className="mt-4 pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.16)" }}>
        <p className="text-xs font-semibold uppercase mb-3" style={{ color: "var(--moss-on)", letterSpacing: "0.06em" }}>Recent grants</p>
        <div className="space-y-3">
          {grants.map((g, i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{g.label}</p>
                <p className="text-xs truncate" style={{ color: "var(--moss-on)" }}>{g.who}</p>
              </div>
              <span className="text-sm font-semibold text-white flex-shrink-0">{g.amt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   LEARN — resource vault (general education, not medical advice)
   ============================================================ */
const CATEGORIES = ["All", "Nutrition", "Research", "FAQ", "Community"];
const RESOURCES = [
  { cat: "Nutrition", title: "Lysine and arginine, in plain terms", read: "3 min", author: "Curo editorial",
    body: "Both are amino acids found across everyday foods. Some people who track their diet like to watch the balance between the two. Curo shows you that balance as a simple ratio so you can see it at a glance — nothing more is implied about any single meal." },
  { cat: "Nutrition", title: "Reading a plate for balance", read: "4 min", author: "Curo editorial",
    body: "Dairy and many lean proteins tend to sit on the lysine side; nuts, seeds, and chocolate tend to sit on the arginine side. Most plates are a mix. The point of the log isn't any one food — it's the picture across a day and a week." },
  { cat: "Research", title: "What the evidence actually says about lysine", read: "5 min", author: "Curo editorial",
    body: "Honestly: it's mixed. Reviews of the research have not found consistent, strong support for lysine as a preventive supplement. That's exactly why Curo doesn't make claims or predictions. It gives you a clear view of your own logging and leaves conclusions to you and your clinician." },
  { cat: "Research", title: "Why Curo shows patterns, not predictions", read: "3 min", author: "Curo editorial",
    body: "A pattern is a description of what already happened in your log. A prediction is a claim about the future. Curo only does the first. You'll never see a risk score or an \"outbreak likelihood\" here — that would be a different kind of product, and a regulated one." },
  { cat: "FAQ", title: "Is Curo a medical device?", read: "2 min", author: "Curo editorial",
    body: "No. Curo is general-wellness software. It doesn't diagnose, treat, or predict anything, and it isn't a substitute for care from a licensed professional. For prescriptions or medical questions, talk to a clinician." },
  { cat: "FAQ", title: "Where does my subscription go?", read: "2 min", author: "Curo editorial",
    body: "25% of every subscription — measured on gross revenue — goes to the Curo Foundation and is published publicly. Your subscription is a subscription, not a tax-deductible donation. The Support tab breaks down the rest to the cent." },
  { cat: "Community", title: "My routine on high-stress weeks", read: "3 min", author: "Quiet Harbor",
    body: "Shared by a community member: \"When work gets heavy I try to protect sleep first and keep meals boring and steady. I log every day even when nothing's happening — the boring days are the ones that make the patterns readable later.\"" },
  { cat: "Community", title: "How I talk to a new partner", read: "4 min", author: "Steady Meadow",
    body: "Shared by a community member: \"I keep it short, factual, and early. What helped me most was practicing the words out loud once before the conversation. This community made that feel less lonely.\"" },
];

function LearnScreen({ alias, posts, onPost, unread, onSettings, onNotifs }) {
  const [view, setView] = useState("library"); // library | community
  const [cat, setCat] = useState("All");
  const [reading, setReading] = useState(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const list = cat === "All" ? RESOURCES : RESOURCES.filter((r) => r.cat === cat);
  const feed = [...posts, ...SEED_POSTS];

  return (
    <div className="px-5 pt-14 pb-6 fade-in">
      <AppHeader eyebrow="Resource vault" title="Learn at your" italic="own pace" unread={unread} onSettings={onSettings} onNotifs={onNotifs} />
      <p className="text-xs mt-2" style={{ color: "var(--muted)" }}>General wellness education, not medical advice. For care, talk with a clinician.</p>

      {/* Library / Community */}
      <div className="mt-4 flex gap-1 rounded-2xl p-1" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
        {[{ k: "library", l: "Library" }, { k: "community", l: "Community" }].map((t) => {
          const on = view === t.k;
          return (
            <button key={t.k} onClick={() => setView(t.k)} className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-colors"
              style={{ background: on ? "var(--surface)" : "transparent", color: on ? "var(--moss)" : "var(--muted)", boxShadow: on ? "0 1px 4px rgba(60,40,20,0.07)" : "none" }}>
              {t.l}
            </button>
          );
        })}
      </div>

      {view === "library" ? (
        <>
          {/* Chips */}
          <div className="mt-4 flex gap-2 overflow-x-auto scrollbar-hide -mx-5 px-5">
            {CATEGORIES.map((c) => {
              const on = c === cat;
              return (
                <button key={c} onClick={() => setCat(c)} className="flex-shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors"
                  style={{ background: on ? "var(--moss)" : "var(--surface)", color: on ? "#fff" : "var(--ink-soft)", border: `1px solid ${on ? "var(--moss)" : "var(--line)"}` }}>
                  {c}
                </button>
              );
            })}
          </div>

          {/* Articles */}
          <div className="mt-4 space-y-3">
            {list.map((r, i) => (
              <button key={i} onClick={() => setReading(r)} className="w-full rounded-3xl p-4 text-left transition-transform active:scale-[0.99]"
                style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: r.cat === "Community" ? "var(--clay-tint)" : "var(--moss-tint)", color: r.cat === "Community" ? "var(--clay-deep)" : "var(--moss-deep)", letterSpacing: "0.04em" }}>{r.cat}</span>
                  <span className="text-xs" style={{ color: "var(--muted-soft)" }}>{r.read} read</span>
                </div>
                <p className="font-display" style={{ fontSize: 17, fontWeight: 500, color: "var(--ink)", lineHeight: 1.25 }}>{r.title}</p>
                <p className="text-xs mt-1.5" style={{ color: "var(--muted-soft)" }}>{r.cat === "Community" ? `From the community · ${r.author}` : r.author}</p>
              </button>
            ))}
          </div>

          {/* Care handoff — Curo educates, clinicians treat */}
          <TelehealthCard />
        </>
      ) : (
        <>
          {/* Post prompt */}
          <div className="mt-4 rounded-3xl p-5" style={{ background: "linear-gradient(135deg, var(--surface-warm) 0%, #f2ece0 100%)", border: "1px solid var(--line)" }}>
            <p className="text-xs font-semibold uppercase" style={{ color: "var(--moss)", letterSpacing: "0.06em" }}>Building community with unity</p>
            <p className="font-display mt-1.5" style={{ fontSize: 18, fontWeight: 500, color: "var(--ink)" }}>Share what&apos;s working for you</p>
            <p className="text-xs mt-1.5" style={{ color: "var(--muted)" }}>
              You post as <span style={{ fontWeight: 600, color: "var(--moss)" }}>{alias || "Quiet Harbor"}</span>. Never your own name.
            </p>
            <button onClick={() => setSubmitOpen(true)} className="w-full mt-3 rounded-2xl flex items-center justify-center gap-2" style={{ height: 48, background: "var(--surface)", border: "1px solid var(--line)", color: "var(--moss)", fontSize: 14, fontWeight: 600 }}>
              <Plus size={16} /> Write a post
            </button>
          </div>

          {/* Feed */}
          <div className="mt-4 space-y-3">
            {feed.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>

          <p className="text-xs mt-5 text-center leading-relaxed" style={{ color: "var(--muted-soft)" }}>
            Everything here is one person&apos;s experience, not medical advice.<br />Posts are moderated before they appear.
          </p>
        </>
      )}

      {reading && <ArticleReader article={reading} onClose={() => setReading(null)} />}
      {submitOpen && <SubmitModal alias={alias} onPost={onPost} onClose={() => setSubmitOpen(false)} />}
    </div>
  );
}

function PostCard({ post }) {
  const [helped, setHelped] = useState(false);
  return (
    <div className="rounded-3xl p-4" style={{ background: "var(--surface)", border: `1px solid ${post.mine ? "#dde3ce" : "var(--line)"}` }}>
      <div className="flex items-center gap-2.5">
        <div className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 32, height: 32, background: "var(--moss-tint)" }}>
          <Leaf size={14} style={{ color: "var(--moss)" }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{post.alias}</p>
            {post.mine && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ background: "var(--moss-tint)", color: "var(--moss)" }}>You</span>}
          </div>
          <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{post.when} · {post.cat}</p>
        </div>
      </div>
      <p className="mt-3 leading-relaxed" style={{ fontSize: 14, color: "var(--ink-soft)" }}>{post.body}</p>
      <button
        onClick={() => setHelped((v) => !v)}
        className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors"
        style={{ background: helped ? "var(--moss-tint)" : "var(--surface-warm)", border: `1px solid ${helped ? "#dde3ce" : "var(--line)"}` }}
      >
        <Heart size={12} style={{ color: helped ? "var(--moss)" : "var(--muted-soft)" }} fill={helped ? "var(--moss)" : "none"} />
        <span className="text-xs font-semibold" style={{ color: helped ? "var(--moss)" : "var(--muted)" }}>
          This helped me · {post.helped + (helped ? 1 : 0)}
        </span>
      </button>
    </div>
  );
}

function TelehealthCard() {
  return (
    <div className="mt-5 rounded-3xl p-5" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
      <div className="flex items-center gap-2">
        <ShieldCheck size={15} style={{ color: "var(--clay-deep)" }} />
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.06em" }}>Need care, not information?</p>
      </div>
      <p className="font-display mt-2" style={{ fontSize: 18, fontWeight: 500, color: "var(--ink)", lineHeight: 1.3 }}>
        Curo doesn&apos;t prescribe. <span style={{ fontStyle: "italic", color: "var(--moss)" }}>Clinicians do.</span>
      </p>
      <p className="text-xs mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
        Antivirals need a licensed prescriber. We can point you to telehealth providers who treat HSV, so you don&apos;t have to start from a search engine.
      </p>
      <button className="w-full mt-4 rounded-2xl flex items-center justify-center gap-2" style={{ height: 48, background: "var(--clay)", color: "#fff", fontSize: 14, fontWeight: 600 }}>
        Find a provider <ArrowRight size={15} />
      </button>
      <p className="text-xs mt-3 leading-relaxed" style={{ color: "var(--muted-soft)" }}>
        Curo may earn a referral fee if you book through a partner. It never changes who we show you, and we don&apos;t receive your medical information. Prototype — no partners are connected yet.
      </p>
    </div>
  );
}

function ArticleReader({ article, onClose }) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <div className="px-5 pt-14 pb-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--line)" }}>
        <button onClick={onClose} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Library</span>
        </button>
        <span className="text-xs" style={{ color: "var(--muted-soft)" }}>{article.read} read</span>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-hide px-6 py-6">
        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: "var(--moss-tint)", color: "var(--moss-deep)", letterSpacing: "0.04em" }}>{article.cat}</span>
        <h2 className="font-display mt-3" style={{ fontSize: 26, fontWeight: 500, color: "var(--ink)", lineHeight: 1.15 }}>{article.title}</h2>
        <p className="text-xs mt-2" style={{ color: "var(--muted-soft)" }}>{article.cat === "Community" ? `From the community · ${article.author}` : article.author}</p>
        <p className="mt-5 leading-relaxed" style={{ fontSize: 15, color: "var(--ink-soft)" }}>{article.body}</p>
        <div className="mt-6 rounded-2xl p-4 flex items-start gap-2" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
          <Info size={14} style={{ color: "var(--muted-soft)", flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>This is general information, not medical advice, and it hasn&apos;t been individually reviewed for your situation. Talk with a clinician about anything specific to you.</p>
        </div>
      </div>
    </div>
  );
}

function SubmitModal({ alias: accountAlias, onPost, onClose }) {
  const [alias, setAlias] = useState(accountAlias || makeAlias());
  const [text, setText] = useState("");
  const [cat, setCat] = useState("Routine");
  const [sent, setSent] = useState(false);

  return (
    <Sheet onClose={onClose} title="Write a post" minHeight={440}>
      <div className="px-6 pt-2">
        {sent ? (
          <div className="py-8 text-center">
            <div className="rounded-full flex items-center justify-center mx-auto" style={{ width: 56, height: 56, background: "var(--moss-tint)" }}>
              <Check size={26} style={{ color: "var(--moss)" }} />
            </div>
            <p className="font-display mt-4" style={{ fontSize: 20, fontWeight: 500, color: "var(--ink)" }}>Thanks for sharing</p>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
              Your post is on the feed under <span style={{ fontWeight: 600, color: "var(--moss)" }}>{alias}</span>. In this prototype it lives on your device only — real posting goes through a moderated, anonymous queue before launch.
            </p>
            <button onClick={onClose} className="w-full mt-6 rounded-2xl" style={{ height: 50, background: "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600 }}>Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-2xl p-3" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
              <div className="flex items-center gap-2.5">
                <div className="rounded-full flex items-center justify-center" style={{ width: 34, height: 34, background: "var(--moss-tint)" }}>
                  <Leaf size={16} style={{ color: "var(--moss)" }} />
                </div>
                <div>
                  <p className="text-xs" style={{ color: "var(--muted-soft)" }}>Posting as</p>
                  <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{alias}</p>
                </div>
              </div>
              <button onClick={() => setAlias(makeAlias())} className="flex items-center gap-1.5 rounded-full px-3 py-1.5" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                <RefreshCw size={13} style={{ color: "var(--moss)" }} />
                <span className="text-xs font-semibold" style={{ color: "var(--moss)" }}>Shuffle</span>
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              {["Routine", "Talking about it", "Encouragement"].map((c) => {
                const on = c === cat;
                return (
                  <button key={c} onClick={() => setCat(c)} className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors"
                    style={{ background: on ? "var(--moss)" : "var(--surface)", color: on ? "#fff" : "var(--ink-soft)", border: `1px solid ${on ? "var(--moss)" : "var(--line)"}` }}>
                    {c}
                  </button>
                );
              })}
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share a routine, a coping strategy, or something that helped…"
              rows={5}
              className="w-full mt-3 rounded-2xl p-4 outline-none resize-none"
              style={{ background: "var(--surface)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: 14, lineHeight: 1.5 }}
            />
            <p className="text-xs mt-2" style={{ color: "var(--muted-soft)" }}>Please keep it general. Don&apos;t share anything that could identify you or anyone else.</p>

            <button
              onClick={() => {
                if (!text.trim()) return;
                onPost?.(text.trim(), cat, alias);
                setSent(true);
              }}
              disabled={!text.trim()}
              className="w-full mt-3 rounded-2xl"
              style={{ height: 52, background: text.trim() ? "var(--moss)" : "#cdc6b6", color: "#fff", fontSize: 15, fontWeight: 600, cursor: text.trim() ? "pointer" : "default" }}
            >
              Post anonymously
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ============================================================
   SCANNER
   ============================================================ */
function ScannerModal({ onClose, onLog }) {
  const [state, setState] = useState("idle"); // idle | processing | success | error
  const [result, setResult] = useState(null);
  const [demo, setDemo] = useState(false);
  const [mealType, setMealType] = useState(defaultMealForNow());
  const inputRef = useRef(null);

  function defaultMealForNow() {
    const h = new Date().getHours();
    if (h < 10) return "breakfast";
    if (h < 15) return "lunch";
    if (h < 20) return "dinner";
    return "snack";
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setState("processing");
    setDemo(false);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setState("error");
        return;
      }
      setDemo(!!data.demo_fallback);
      setResult(data);
      setState("success");
    } catch {
      setState("error");
    }
  };

  const band = result ? getBand((result.arginine_mg > 0 ? result.lysine_mg / result.arginine_mg : 0)) : null;
  const foodForLog = result
    ? { id: `scan-${Date.now()}`, name: result.name, emoji: result.emoji, serving: result.serving, lysine: result.lysine_mg, arginine: result.arginine_mg, zinc: result.zinc_mg }
    : null;

  return (
    <div className="absolute inset-0 z-[70] flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={onFile} className="hidden" />

      {/* Header */}
      <div className="px-5 pt-14 pb-3 flex items-center justify-between">
        <button onClick={onClose} className="rounded-full flex items-center justify-center" style={{ width: 36, height: 36, background: "var(--surface)", border: "1px solid var(--line)" }}>
          <X size={18} style={{ color: "var(--ink-soft)" }} />
        </button>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.08em" }}>Scan a food</p>
        <div style={{ width: 36 }} />
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-6">
        {state === "idle" && (
          <div className="flex flex-col items-center justify-center text-center h-full pb-24">
            <div className="rounded-full flex items-center justify-center" style={{ width: 96, height: 96, background: "var(--clay-tint)" }}>
              <Camera size={40} style={{ color: "var(--clay-deep)" }} />
            </div>
            <h2 className="font-display mt-6" style={{ fontSize: 24, fontWeight: 500, color: "var(--ink)", lineHeight: 1.15 }}>Point at a meal or a label</h2>
            <p className="text-sm mt-2 leading-relaxed max-w-[260px]" style={{ color: "var(--muted)" }}>
              Curo reads the food and estimates its lysine, arginine, and zinc — no barcode needed.
            </p>
            <button onClick={() => inputRef.current?.click()} className="mt-8 rounded-2xl flex items-center justify-center gap-2 px-8" style={{ height: 54, background: "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600, boxShadow: "0 8px 20px -8px rgba(93,107,75,0.5)" }}>
              <Camera size={18} /> Open camera
            </button>
            <p className="text-xs mt-4" style={{ color: "var(--muted-soft)" }}>You can also pick a photo from your library.</p>
          </div>
        )}

        {state === "processing" && (
          <div className="flex flex-col items-center justify-center text-center h-full pb-24">
            <Loader2 size={44} className="spin" style={{ color: "var(--moss)" }} />
            <p className="font-display mt-6" style={{ fontSize: 20, fontWeight: 500, color: "var(--ink)" }}>Reading your food…</p>
            <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>Estimating amino acids from the photo.</p>
          </div>
        )}

        {state === "error" && (
          <div className="flex flex-col items-center justify-center text-center h-full pb-24">
            <div className="rounded-full flex items-center justify-center" style={{ width: 72, height: 72, background: "var(--clay-tint)" }}>
              <X size={30} style={{ color: "var(--clay-deep)" }} />
            </div>
            <p className="font-display mt-5" style={{ fontSize: 20, fontWeight: 500, color: "var(--ink)" }}>That didn&apos;t work</p>
            <p className="text-sm mt-2 max-w-[260px]" style={{ color: "var(--muted)" }}>Something went wrong reading the photo. Try again in better light, or add the food by hand.</p>
            <button onClick={() => setState("idle")} className="mt-6 rounded-2xl px-8" style={{ height: 50, background: "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600 }}>Try again</button>
          </div>
        )}

        {state === "success" && result && (
          <div className="pb-8 fade-in">
            {demo && (
              <div className="rounded-2xl p-3 mb-3 flex items-start gap-2" style={{ background: "#f2ecdd", border: "1px solid #e6dcc0" }}>
                <Info size={14} style={{ color: "#7a6d43", flexShrink: 0, marginTop: 1 }} />
                <p className="text-xs leading-relaxed" style={{ color: "#7a6d43" }}>Demo mode — no API key is set, so this is a representative result rather than a reading of your photo.</p>
              </div>
            )}

            <div className="rounded-3xl p-5" style={{ background: "var(--surface)", border: "1px solid var(--line)", boxShadow: "0 2px 16px rgba(60,40,20,0.06)" }}>
              <div className="flex items-center gap-4">
                <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 60, height: 60, background: "var(--surface-warm)", fontSize: 32, border: "1px solid var(--line)" }}>{result.emoji}</div>
                <div className="flex-1">
                  <h2 className="font-display" style={{ fontSize: 22, fontWeight: 500, color: "var(--ink)", lineHeight: 1.1 }}>{result.name}</h2>
                  <p className="text-sm" style={{ color: "var(--muted)" }}>{result.serving}</p>
                </div>
              </div>

              {result.arginine_mg > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <BandChip band={band} />
                    <span className="text-xs" style={{ color: "var(--muted-soft)" }}>confidence: {result.confidence}</span>
                  </div>
                  <AminoBar lysine={result.lysine_mg} arginine={result.arginine_mg} />
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2">
                <MiniStat label="Lysine" value={result.lysine_mg} unit="mg" color="var(--moss)" />
                <MiniStat label="Arginine" value={result.arginine_mg} unit="mg" color="var(--clay)" />
                <MiniStat label="Zinc" value={result.zinc_mg} unit="mg" color="var(--gold)" decimals={1} />
              </div>

              {result.note && (
                <p className="text-xs mt-3 leading-relaxed" style={{ color: "var(--muted)" }}>{result.note}</p>
              )}
            </div>

            {/* Meal selector */}
            <p className="text-xs font-semibold uppercase mt-5 mb-2" style={{ color: "var(--muted-soft)", letterSpacing: "0.06em" }}>Add to</p>
            <div className="grid grid-cols-4 gap-2">
              {MEAL_ORDER.map((mt) => {
                const on = mt === mealType;
                const Icon = MEAL_ICONS[mt];
                return (
                  <button key={mt} onClick={() => setMealType(mt)} className="rounded-2xl py-3 flex flex-col items-center gap-1 transition-colors"
                    style={{ background: on ? "var(--moss)" : "var(--surface)", border: `1px solid ${on ? "var(--moss)" : "var(--line)"}` }}>
                    <Icon size={16} style={{ color: on ? "#fff" : "var(--muted)" }} />
                    <span className="text-xs font-medium" style={{ color: on ? "#fff" : "var(--ink-soft)" }}>{MEAL_LABELS[mt]}</span>
                  </button>
                );
              })}
            </div>

            <button onClick={() => onLog(foodForLog, mealType)} className="w-full mt-5 rounded-2xl flex items-center justify-center gap-2" style={{ height: 54, background: "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600, boxShadow: "0 6px 18px -6px rgba(93,107,75,0.5)" }}>
              <Plus size={18} /> Add to today&apos;s log
            </button>
            <button onClick={() => setState("idle")} className="w-full mt-2 rounded-2xl" style={{ height: 46, background: "transparent", color: "var(--muted)", fontSize: 14, fontWeight: 600 }}>Scan another</button>

            <p className="text-xs mt-3 text-center italic" style={{ color: "var(--muted-soft)" }}>Estimated values, informational only.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   FOOD PICKER + DETAIL (manual add)
   ============================================================ */
function FoodPicker({ mealType, scanned, onClose, onSelect }) {
  const [query, setQuery] = useState("");
  const merged = [...scanned.map((f) => ({ ...f, _scanned: true })), ...FOODS];
  const filtered = merged.filter(
    (f) => f.name.toLowerCase().includes(query.toLowerCase()) || (f.category || "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="absolute inset-0 z-[60] flex flex-col slide-up" style={{ background: "var(--paper)" }}>
      <div className="px-5 pt-14 pb-3 flex items-center justify-between">
        <button onClick={onClose} className="flex items-center gap-1.5">
          <ChevronLeft size={20} style={{ color: "var(--moss)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--moss)" }}>Back</span>
        </button>
        <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted)", letterSpacing: "0.08em" }}>Add to {MEAL_LABELS[mealType]}</p>
        <div style={{ width: 52 }} />
      </div>

      <div className="px-5 pb-3">
        <div className="rounded-2xl flex items-center gap-2 px-4" style={{ background: "var(--surface)", border: "1px solid var(--line)", height: 48 }}>
          <Search size={18} style={{ color: "var(--muted-soft)" }} />
          <input type="text" placeholder="Search foods…" value={query} onChange={(e) => setQuery(e.target.value)} className="flex-1 outline-none bg-transparent" style={{ color: "var(--ink)", fontSize: 14 }} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 pb-6">
        {filtered.length === 0 ? (
          <p className="text-center text-sm mt-8" style={{ color: "var(--muted-soft)" }}>No foods found</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((f, i) => {
              const r = f.lysine / Math.max(f.arginine, 1);
              const b = getBand(r);
              return (
                <button key={f.id + i} onClick={() => onSelect(f)} className="w-full rounded-2xl p-3 flex items-center gap-3 text-left transition-transform active:scale-[0.98]" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                  <div className="rounded-xl flex items-center justify-center flex-shrink-0" style={{ width: 44, height: 44, background: "var(--surface-warm)", fontSize: 22 }}>{f.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{f.name}</p>
                      {f._scanned && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full" style={{ background: "var(--clay-tint)", color: "var(--clay-deep)" }}>scanned</span>}
                    </div>
                    <p className="text-xs" style={{ color: "var(--muted-soft)" }}>{f.serving}</p>
                  </div>
                  <div className="flex-shrink-0" style={{ width: 8, height: 32, borderRadius: 4, background: b.color }} title={b.label} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function FoodDetail({ food, onClose, onAdd }) {
  if (!food) return null;
  const r = food.lysine / Math.max(food.arginine, 1);
  const band = getBand(r);
  return (
    <div className="absolute inset-0 z-[65] flex items-end fade-in" style={{ background: "rgba(41,38,31,0.42)" }} onClick={onClose}>
      <div className="w-full slide-up" style={{ background: "var(--paper)", borderRadius: "32px 32px 0 0", paddingBottom: "calc(24px + env(safe-area-inset-bottom))", boxShadow: "0 -20px 60px rgba(0,0,0,0.25)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1"><div className="rounded-full" style={{ width: 40, height: 4, background: "#d9cfb8" }} /></div>
        <div className="px-6 pt-3">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl flex items-center justify-center flex-shrink-0" style={{ width: 62, height: 62, background: "var(--surface)", fontSize: 32, border: "1px solid var(--line)" }}>{food.emoji}</div>
            <div className="flex-1">
              <h2 className="font-display" style={{ fontSize: 23, fontWeight: 500, color: "var(--ink)", lineHeight: 1.1 }}>{food.name}</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{food.serving}</p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl p-4" style={{ background: band.tint, border: `1px solid ${band.color}33` }}>
            <p className="text-xs font-semibold uppercase" style={{ color: band.ink, letterSpacing: "0.06em" }}>{band.label} · L:A {r.toFixed(2)}</p>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--ink-soft)" }}>
              {band.key === "lysine" && "This food adds more lysine than arginine to your daily total."}
              {band.key === "balanced" && "This food is fairly balanced between lysine and arginine."}
              {band.key === "arginine" && "This food adds more arginine than lysine to your daily total."}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label="Lysine" value={food.lysine} unit="mg" color="var(--moss)" />
            <MiniStat label="Arginine" value={food.arginine} unit="mg" color="var(--clay)" />
            <MiniStat label="Zinc" value={food.zinc || 0} unit="mg" color="var(--gold)" decimals={1} />
          </div>

          <button onClick={onAdd} className="w-full mt-5 rounded-2xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]" style={{ height: 54, background: "var(--moss)", color: "#fff", fontSize: 15, fontWeight: 600, boxShadow: "0 4px 16px -4px rgba(93,107,75,0.45)" }}>
            <Plus size={18} /> Add to today
          </button>
          <p className="text-xs mt-3 text-center italic" style={{ color: "var(--muted-soft)" }}>Approximate. Source: USDA FoodData Central.</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   CHECK-IN
   ============================================================ */
function CheckinModal({ initial, onClose, onComplete }) {
  const [step, setStep] = useState(0);
  const [sleep, setSleep] = useState(initial?.sleep ?? 7);
  const [stress, setStress] = useState(initial?.stress ?? 2);
  const [prodrome, setProdrome] = useState(initial?.prodrome ?? false);

  return (
    <Sheet onClose={onClose} title={`Daily check-in · ${step + 1}/3`} minHeight={470}>
      {step === 0 && (
        <div className="px-6 pt-2">
          <h2 className="font-display" style={{ fontSize: 24, fontWeight: 400, color: "var(--ink)", lineHeight: 1.15 }}>
            How did you <span style={{ fontStyle: "italic", color: "var(--moss)" }}>sleep</span> last night?
          </h2>
          <div className="mt-8">
            <div className="flex items-baseline justify-between mb-3">
              <span className="font-display" style={{ fontSize: 48, fontWeight: 500, color: "var(--moss)", lineHeight: 1 }}>{sleep}</span>
              <span className="text-sm" style={{ color: "var(--muted)" }}>hours</span>
            </div>
            <input type="range" min="0" max="12" step="0.5" value={sleep} onChange={(e) => setSleep(parseFloat(e.target.value))} className="w-full" />
            <div className="flex justify-between text-xs mt-1" style={{ color: "var(--muted-soft)" }}><span>0h</span><span>6h</span><span>12h</span></div>
          </div>
          <button onClick={() => setStep(1)} className="w-full mt-12 rounded-2xl text-white font-semibold" style={{ background: "var(--moss)", height: 54, fontSize: 15 }}>Next</button>
        </div>
      )}

      {step === 1 && (
        <div className="px-6 pt-2">
          <h2 className="font-display" style={{ fontSize: 24, fontWeight: 400, color: "var(--ink)", lineHeight: 1.15 }}>
            How would you describe your <span style={{ fontStyle: "italic", color: "var(--moss)" }}>stress</span> today?
          </h2>
          <div className="mt-6 space-y-2">
            {["Very low", "Low", "Moderate", "High", "Very high"].map((label, i) => (
              <button key={i} onClick={() => setStress(i)} className="w-full rounded-2xl p-4 text-left flex items-center justify-between"
                style={{ background: stress === i ? "var(--moss)" : "var(--surface)", color: stress === i ? "#fff" : "var(--ink)", border: `1px solid ${stress === i ? "var(--moss)" : "var(--line)"}`, fontWeight: 500, fontSize: 14 }}>
                {label}{stress === i && <Check size={16} />}
              </button>
            ))}
          </div>
          <button onClick={() => setStep(2)} className="w-full mt-6 rounded-2xl text-white font-semibold" style={{ background: "var(--moss)", height: 54, fontSize: 15 }}>Next</button>
        </div>
      )}

      {step === 2 && (
        <div className="px-6 pt-2">
          <h2 className="font-display" style={{ fontSize: 24, fontWeight: 400, color: "var(--ink)", lineHeight: 1.15 }}>
            Any <span style={{ fontStyle: "italic", color: "var(--moss)" }}>prodrome</span> signs today?
          </h2>
          <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>Tingling, itching, or other early signs you notice.</p>
          <div className="mt-6 space-y-2">
            {[{ v: false, label: "No signs today" }, { v: true, label: "Yes, I noticed something" }].map((opt, i) => (
              <button key={i} onClick={() => setProdrome(opt.v)} className="w-full rounded-2xl p-4 text-left flex items-center justify-between"
                style={{ background: prodrome === opt.v ? "var(--moss)" : "var(--surface)", color: prodrome === opt.v ? "#fff" : "var(--ink)", border: `1px solid ${prodrome === opt.v ? "var(--moss)" : "var(--line)"}`, fontWeight: 500, fontSize: 14 }}>
                {opt.label}{prodrome === opt.v && <Check size={16} />}
              </button>
            ))}
          </div>
          <button onClick={() => onComplete({ sleep, stress, prodrome })} className="w-full mt-6 rounded-2xl text-white font-semibold flex items-center justify-center gap-2" style={{ background: "var(--moss)", height: 54, fontSize: 15 }}>
            <Check size={18} /> Save check-in
          </button>
        </div>
      )}
    </Sheet>
  );
}

/* ============================================================
   Shared bits
   ============================================================ */
function Sheet({ children, onClose, title, minHeight }) {
  return (
    <div className="absolute inset-0 z-[70] flex items-end fade-in" style={{ background: "rgba(41,38,31,0.5)" }} onClick={onClose}>
      <div className="w-full slide-up" style={{ background: "var(--paper)", borderRadius: "32px 32px 0 0", paddingBottom: "calc(24px + env(safe-area-inset-bottom))", minHeight: minHeight ? `${minHeight}px` : undefined, boxShadow: "0 -20px 60px rgba(0,0,0,0.25)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1"><div className="rounded-full" style={{ width: 40, height: 4, background: "#d9cfb8" }} /></div>
        <div className="px-6 pt-3 pb-1 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase" style={{ color: "var(--muted-soft)", letterSpacing: "0.08em" }}>{title}</p>
          <button onClick={onClose} className="rounded-full" style={{ background: "var(--surface)", border: "1px solid var(--line)", padding: 6 }}>
            <X size={14} style={{ color: "var(--muted)" }} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function BandChip({ band }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1" style={{ background: band.tint, border: `1px solid ${band.color}44` }}>
      <span className="inline-block rounded-full" style={{ width: 7, height: 7, background: band.color }} />
      <span className="text-xs font-semibold" style={{ color: band.ink }}>{band.label}</span>
    </span>
  );
}

function AminoBar({ lysine, arginine }) {
  const total = lysine + arginine;
  const lPct = total > 0 ? (lysine / total) * 100 : 50;
  const aPct = 100 - lPct;
  return (
    <div>
      <div className="flex items-center" style={{ height: 34 }}>
        <div className="h-full flex items-center pl-3" style={{ width: `${lPct}%`, background: "linear-gradient(90deg, var(--moss) 0%, #6e7b59 100%)", borderRadius: "12px 0 0 12px", color: "#fff", fontSize: 12, fontWeight: 700 }}>
          {lPct > 22 && `${Math.round(lPct)}%`}
        </div>
        <div className="h-full flex items-center justify-end pr-3" style={{ width: `${aPct}%`, background: "linear-gradient(90deg, #c68a69 0%, var(--clay) 100%)", borderRadius: "0 12px 12px 0", color: "#fff", fontSize: 12, fontWeight: 700 }}>
          {aPct > 22 && `${Math.round(aPct)}%`}
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1.5">
          <div className="rounded-full" style={{ width: 10, height: 10, background: "var(--moss)" }} />
          <span className="text-xs font-medium" style={{ color: "var(--ink)" }}>Lysine</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium" style={{ color: "var(--ink)" }}>Arginine</span>
          <div className="rounded-full" style={{ width: 10, height: 10, background: "var(--clay)" }} />
        </div>
      </div>
    </div>
  );
}

function NutrientRow({ label, mg, refv, color, unit = "mg", decimals = 0 }) {
  const percentage = Math.min((mg / refv) * 100, 100);
  const displayMg = decimals === 0 ? Math.round(mg).toLocaleString() : mg.toFixed(decimals);
  const displayRef = decimals === 0 ? refv.toLocaleString() : refv.toFixed(decimals);
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{label}</span>
        <div className="text-xs" style={{ color: "var(--muted)" }}>
          <span className="font-display font-semibold" style={{ fontSize: 15, color: "var(--ink)" }}>{displayMg}</span>
          <span style={{ color: "var(--muted-soft)" }}> / {displayRef} {unit}</span>
          <span className="font-semibold ml-2" style={{ color }}>{Math.round(percentage)}%</span>
        </div>
      </div>
      <div className="w-full rounded-full overflow-hidden" style={{ height: 6, background: "#eae3d2" }}>
        <div className="h-full rounded-full" style={{ width: `${percentage}%`, background: color, transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function MiniStat({ label, value, unit, color, decimals = 0 }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "var(--surface-warm)", border: "1px solid var(--line)" }}>
      <p style={{ color: "var(--muted-soft)", fontSize: 10 }}>{label}</p>
      <p className="font-display font-semibold mt-0.5" style={{ fontSize: 17, color }}>
        {decimals === 0 ? Math.round(value).toLocaleString() : Number(value).toFixed(decimals)}
        <span className="text-xs ml-0.5" style={{ color: "var(--muted-soft)" }}>{unit}</span>
      </p>
    </div>
  );
}

function MealBlock({ mealType, meals, onAdd, onRemove, onTapFood }) {
  const Icon = MEAL_ICONS[mealType];
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={16} style={{ color: "var(--moss)" }} />
          <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{MEAL_LABELS[mealType]}</p>
          {meals.length > 0 && <span className="text-xs" style={{ color: "var(--muted-soft)" }}>· {meals.length} item{meals.length > 1 ? "s" : ""}</span>}
        </div>
        <button onClick={onAdd} aria-label={`Add to ${MEAL_LABELS[mealType]}`} className="rounded-full flex items-center justify-center" style={{ width: 26, height: 26, background: "var(--moss)" }}>
          <Plus size={15} color="#fff" />
        </button>
      </div>
      <div className="space-y-2">
        {meals.length === 0 ? (
          <button onClick={onAdd} className="w-full rounded-2xl p-3 text-left" style={{ background: "var(--surface-warm)", border: "1px dashed #d6cbb1", color: "var(--muted-soft)", fontSize: 13 }}>Add a food</button>
        ) : (
          meals.map((m) => {
            const f = m.food;
            const b = getBand(f.lysine / Math.max(f.arginine, 1));
            return (
              <div key={m.id} className="rounded-2xl p-3 flex items-center gap-3" style={{ background: "var(--surface)", border: "1px solid var(--line)" }}>
                <button onClick={() => onTapFood(f)} className="flex items-center gap-3 flex-1 text-left min-w-0">
                  <div className="rounded-xl flex items-center justify-center flex-shrink-0" style={{ width: 40, height: 40, background: "var(--surface-warm)", fontSize: 20 }}>{f.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{f.name}</p>
                    <p className="text-xs truncate" style={{ color: "var(--muted-soft)" }}>{f.serving}</p>
                  </div>
                  <div className="flex-shrink-0" style={{ width: 6, height: 30, borderRadius: 3, background: b.color }} title={b.label} />
                </button>
                <button onClick={() => onRemove(m.id)} aria-label="Remove" className="rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 24, height: 24, background: "var(--surface-warm)" }}>
                  <X size={12} style={{ color: "var(--muted)" }} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ============================================================
   WATER TRACKER
   ============================================================ */
function WaterTracker({ glasses, onAdd, onRemove }) {
  const GOAL = 8;
  const full = glasses >= GOAL;

  return (
    <div className="mt-4 rounded-3xl p-5" style={{ background: "var(--surface)", border: `1px solid ${full ? "#cfe6df" : "var(--line)"}` }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span style={{ fontSize: 22, flexShrink: 0 }}>💧</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>Water today</p>
            <p className="text-xs leading-snug" style={{ color: "var(--muted)" }}>Staying hydrated supports your kidneys and overall wellness.</p>
          </div>
        </div>
        <div className="text-right flex-shrink-0 ml-4">
          <p className="font-display font-semibold" style={{ fontSize: 26, color: full ? "var(--moss)" : "var(--ink)", lineHeight: 1 }}>{glasses}</p>
          <p className="text-xs" style={{ color: "var(--muted-soft)" }}>of {GOAL}</p>
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex items-center gap-1.5 mt-4">
        {Array.from({ length: GOAL }).map((_, i) => (
          <div key={i} className="flex-1 rounded-full transition-all" style={{ height: 8, background: i < glasses ? "var(--moss)" : "var(--line)" }} />
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mt-4">
        <button onClick={onRemove} disabled={glasses === 0} aria-label="Remove a glass"
          className="rounded-2xl flex items-center justify-center font-bold transition-colors"
          style={{ width: 46, height: 46, background: glasses === 0 ? "var(--surface-warm)" : "var(--moss-tint)", color: glasses === 0 ? "var(--muted-soft)" : "var(--moss)", border: "1px solid var(--line)", fontSize: 22 }}>
          −
        </button>
        <button onClick={onAdd} disabled={glasses >= 16}
          className="flex-1 rounded-2xl flex items-center justify-center gap-2 font-semibold transition-colors"
          style={{ height: 46, background: full ? "var(--moss-tint)" : "var(--moss)", color: full ? "var(--moss)" : "#fff", fontSize: 14 }}>
          💧 {full ? "Goal reached!" : "Add a glass"}
        </button>
      </div>

      <div className="flex items-start gap-2 mt-3 pt-3" style={{ borderTop: "1px solid var(--line-soft)" }}>
        <Info size={12} style={{ color: "var(--muted-soft)", flexShrink: 0, marginTop: 2 }} />
        <p className="text-xs leading-relaxed" style={{ color: "var(--muted-soft)" }}>
          If you&apos;re taking prescription antivirals, your prescriber may have specific hydration guidance. Check with them.
        </p>
      </div>
    </div>
  );
}

function BottomNav({ screen, setScreen, onScan }) {
  const left = [
    { id: "log", icon: Utensils, label: "Log" },
    { id: "track", icon: Activity, label: "Track" },
  ];
  const right = [
    { id: "support", icon: Heart, label: "Support" },
    { id: "learn", icon: BookOpen, label: "Learn" },
  ];

  const Tab = ({ t }) => {
    const Icon = t.icon;
    const active = screen === t.id;
    return (
      <button onClick={() => setScreen(t.id)} className="flex-1 flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95" style={{ padding: "8px 0" }}>
        <Icon size={21} style={{ color: active ? "var(--moss)" : "var(--muted-soft)" }} strokeWidth={active ? 2.4 : 1.8} />
        <span style={{ color: active ? "var(--moss)" : "var(--muted-soft)", fontWeight: active ? 600 : 500, fontSize: 10.5 }}>{t.label}</span>
      </button>
    );
  };

  return (
    <div className="absolute left-0 right-0 z-40 flex items-start"
      style={{ bottom: 0, height: "88px", background: "rgba(244,241,231,0.94)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderTop: "1px solid rgba(60,40,20,0.06)", paddingTop: 8, paddingBottom: "calc(18px + env(safe-area-inset-bottom))" }}>
      {left.map((t) => <Tab key={t.id} t={t} />)}

      {/* Scan — its own action, files itself into the right meal */}
      <div className="flex flex-col items-center" style={{ width: 74 }}>
        <button
          onClick={onScan}
          aria-label="Scan a food"
          className="rounded-2xl flex items-center justify-center transition-transform active:scale-95"
          style={{ width: 52, height: 52, marginTop: -18, background: "linear-gradient(135deg, var(--moss-mid) 0%, var(--moss-deep) 100%)", boxShadow: "0 8px 20px -6px rgba(83,97,66,0.55)", border: "3px solid var(--paper)" }}
        >
          <Camera size={22} color="#f4f1e7" />
        </button>
        <span style={{ color: "var(--muted-soft)", fontWeight: 600, fontSize: 10.5, marginTop: 3 }}>Scan</span>
      </div>

      {right.map((t) => <Tab key={t.id} t={t} />)}
    </div>
  );
}
