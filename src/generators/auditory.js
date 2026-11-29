/**
 * Sesli Hikaye & İşitsel Bellek (Gerçek BİLSEM Dinlediğini Anlama / Pasaj Soruları)
 * 10-15 saniyelik bol betimlemeli kısa çocuk hikayesi okunur, ardından pasajdaki
 * isim, şehir, araç, renk, hayvan, eşya veya kişi detaylarından biri sorulur.
 */
import {
  pick,
  pickDistinct,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

const NAMES = [
  'Elif', 'Kerem', 'Defne', 'Mert', 'Zeynep', 'Arda', 'Mira', 'Tuna', 'Selin', 'Ege',
];

const DAYS = [
  'Güneşli bir cumartesi sabahı',
  'Serin bir pazar öğleden sonra',
  'Yağmurlu bir salı sabahı',
  'Rüzgarlı bir cuma günü',
  'Güzel bir ilkbahar sabahı',
  'Ilık bir sonbahar günü',
];

const CITIES = [
  { nom: 'İzmir', to: "İzmir'e" },
  { nom: 'Antalya', to: "Antalya'ya" },
  { nom: 'Bursa', to: "Bursa'ya" },
  { nom: 'Konya', to: "Konya'ya" },
  { nom: 'Trabzon', to: "Trabzon'a" },
  { nom: 'Ankara', to: "Ankara'ya" },
  { nom: 'Eskişehir', to: "Eskişehir'e" },
  { nom: 'Mersin', to: "Mersin'e" },
];

const VEHICLES = [
  { nom: 'Tren', by: 'trene' },
  { nom: 'Vapur', by: 'vapura' },
  { nom: 'Otobüs', by: 'otobüse' },
  { nom: 'Uçak', by: 'uçağa' },
  { nom: 'Tramvay', by: 'tramvaya' },
  { nom: 'Minibüs', by: 'minibüse' },
];

const COLORS = [
  { nom: 'Mavi', adj: 'mavi' },
  { nom: 'Kırmızı', adj: 'kırmızı' },
  { nom: 'Sarı', adj: 'sarı' },
  { nom: 'Yeşil', adj: 'yeşil' },
  { nom: 'Mor', adj: 'mor' },
  { nom: 'Turuncu', adj: 'turuncu' },
];

const ITEMS = [
  { nom: 'sırt çantasını', title: 'sırt çantası' },
  { nom: 'şemsiyesini', title: 'şemsiye' },
  { nom: 'şapkasını', title: 'şapka' },
  { nom: 'suluğunu', title: 'suluk' },
  { nom: 'defterini', title: 'defter' },
  { nom: 'atkısını', title: 'atkı' },
];

const COMPANIONS = [
  { nom: 'Dedesi', with: 'dedesiyle' },
  { nom: 'Halası', with: 'halasıyla' },
  { nom: 'Teyzesi', with: 'teyzesiyle' },
  { nom: 'Ağabeyi', with: 'ağabeyiyle' },
  { nom: 'Kuzeni', with: 'kuzeniyle' },
  { nom: 'Anneannesi', with: 'anneannesiyle' },
];

const ANIMALS = [
  { nom: 'Kedi', phrase: 'küçük bir kedi' },
  { nom: 'Köpek', phrase: 'benekli bir köpek' },
  { nom: 'Sincap', phrase: 'sevimli bir sincap' },
  { nom: 'Kuş', phrase: 'renkli bir kuş' },
  { nom: 'Tavşan', phrase: 'beyaz bir tavşan' },
  { nom: 'Kaplumbağa', phrase: 'minik bir kaplumbağa' },
];

const SNACKS = [
  { nom: 'Elmalı kek', phrase: 'elmalı kek' },
  { nom: 'Çilekli dondurma', phrase: 'çilekli dondurma' },
  { nom: 'Peynirli poğaça', phrase: 'peynirli poğaça' },
  { nom: 'Muzlu süt', phrase: 'muzlu süt' },
  { nom: 'Cevizli kurabiye', phrase: 'cevizli kurabiye' },
  { nom: 'Portakal suyu', phrase: 'portakal suyu' },
];

function makeWordCardSvg(text) {
  const fontSize = text.length > 13 ? 13 : (text.length > 9 ? 15 : 18);
  return wrapSvg(
    `<text x="50" y="56" text-anchor="middle" font-size="${fontSize}" font-weight="800" fill="#0F172A">${text}</text>`,
    100,
    100,
    'text-option-svg'
  );
}

export function generateAuditoryQuestion(rng, difficulty = 'orta') {
  const childName = pick(rng, NAMES);
  const day = pick(rng, DAYS);
  const city = pick(rng, CITIES);
  const vehicle = pick(rng, VEHICLES);
  const [itemColor, vehicleColor] = pickDistinct(rng, COLORS, 2);
  const item = pick(rng, ITEMS);
  const companion = pick(rng, COMPANIONS);
  const animal = pick(rng, ANIMALS);
  const snack = pick(rng, SNACKS);

  let passage = '';
  let askable = [];

  if (difficulty === 'kolay') {
    passage = `${day}, ${childName} ${companion.with} birlikte ${city.to} gitmek için yola çıktı. Yanına ${itemColor.adj} ${item.nom} aldı. Birlikte ${vehicle.by} bindiler ve pencereden dışarıyı izlediler.`;
    askable = ['name', 'city', 'vehicle', 'itemColor', 'companion'];
  } else if (difficulty === 'zor') {
    passage = `${day}, ${childName} ${companion.with} birlikte ${city.to} gitmek için yola çıktı. Yanına ${itemColor.adj} ${item.nom} ve biraz ${snack.phrase} aldı. İstasyonda ${vehicleColor.adj} bir ${vehicle.by} bindiler. Yol kenarındaki parkta ${animal.phrase} görünce çok mutlu oldular.`;
    askable = ['name', 'city', 'vehicle', 'itemColor', 'vehicleColor', 'companion', 'animal', 'snack'];
  } else {
    passage = `${day}, ${childName} ${companion.with} birlikte ${city.to} gitmek için yola çıktı. Yanına ${itemColor.adj} ${item.nom} ve ${snack.phrase} aldı. Birlikte ${vehicle.by} bindiler. Yolculuk sırasında durakta ${animal.phrase} gördüler ve gülümsediler.`;
    askable = ['name', 'city', 'vehicle', 'itemColor', 'companion', 'animal', 'snack'];
  }

  const targetType = pick(rng, askable);
  let prompt = '';
  let correctText = '';
  let poolTexts = [];

  switch (targetType) {
    case 'name':
      prompt = '🎧 Dinlediğin hikayedeki çocuğun adı neydi?';
      correctText = childName;
      poolTexts = NAMES;
      break;
    case 'city':
      prompt = '🎧 Hikayede hangi şehre gidiyorlardı?';
      correctText = city.nom;
      poolTexts = CITIES.map((c) => c.nom);
      break;
    case 'vehicle':
      prompt = '🎧 Yolculukta hangi araca bindiler?';
      correctText = vehicle.nom;
      poolTexts = VEHICLES.map((v) => v.nom);
      break;
    case 'itemColor':
      prompt = `🎧 Yanına aldığı ${item.title} hangi renkteydi?`;
      correctText = itemColor.nom;
      poolTexts = COLORS.map((c) => c.nom);
      break;
    case 'vehicleColor':
      prompt = `🎧 Bindikleri ${vehicle.nom.toLowerCase()} hangi renkteydi?`;
      correctText = vehicleColor.nom;
      poolTexts = COLORS.map((c) => c.nom);
      break;
    case 'companion':
      prompt = `🎧 ${childName} kiminle birlikte yola çıkmıştı?`;
      correctText = companion.nom;
      poolTexts = COMPANIONS.map((c) => c.nom);
      break;
    case 'animal':
      prompt = '🎧 Yolculuk sırasında hangi hayvanı gördüler?';
      correctText = animal.nom;
      poolTexts = ANIMALS.map((a) => a.nom);
      break;
    case 'snack':
      prompt = '🎧 Yanına hangi yiyeceği / içeceği almıştı?';
      correctText = snack.nom;
      poolTexts = SNACKS.map((s) => s.nom);
      break;
    default:
      prompt = '🎧 Hikayede hangi şehre gidiyorlardı?';
      correctText = city.nom;
      poolTexts = CITIES.map((c) => c.nom);
  }

  const distractors = pickDistinct(
    rng,
    poolTexts.filter((t) => t !== correctText),
    3
  ).map((t) => ({ key: t, svg: makeWordCardSvg(t), label: t }));

  const correct = { key: correctText, svg: makeWordCardSvg(correctText), label: correctText };
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'auditory',
    audioPrompt: passage,
    prompt,
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Hikayede şöyle geçiyordu: "${passage}" Doğru cevap "${correctText}" olmalıdır.`,
  };
}
