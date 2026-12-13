/**
 * Günlük Koçluk Planı, Ağırlık Ayarları ve Haftalık Görev Sırası (Nadire için — 1. Aşama Odaklı)
 * 2026-11-29: Şifreleme 10/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-01: Görsel Hafıza 8/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-02: Sayı & Terazi Mantığı 4/4 (%70), Dikkat 3/3 (%80), Matris 2/2 (%90), Gölge %100!
 * 2026-12-03: 25 soruluk yeni hedef + ipuçsuz gerçek sınav modu. Odak: Görsel Hafıza (%55), Görsel Benzeşim (%57) ve Şekil Örüntüsü (%67).
 * 2026-12-05: Bugünkü görevde 25/30 (%83) harika sıçrama! Benzeşim %81'e, Matris %94'e çıktı. Bu hafta süreli denemeler telaş azaltmak için soru başı 60 sn; odak: Görsel Hafıza (%63), Şekil Örüntüsü (%67) ve Dikkat (3 yanlış).
 * 2026-12-06: Toplam 40 soruda 36 doğru (%90)! Bugünün görevi 26/30 (%87), Şifreleme 14/14 (%81), Hafıza 4/4 (%68), Örüntü 3/3 (%73), Mantık 2/2 (%78 -> 'orta'ya yükseldi). 4 yanlışın tamamı Dikkat (2) ve Benzeşim (2); yeni odak: Görsel Hafıza (%68), Dikkat (%72) ve Benzeşim.
 * 2026-12-07: 35 soruluk yeni hedef + 8 yeni soru tipinde 29/35 (%83)! Görsel Hafıza 14/16 (%88) ile %74'e sıçradı -> 'orta'ya yükseldi! Küp & Simetri 4/4 (%83), Şifreleme 5/5 (son 2 gün 19/19!). Tek %70 altı alan Dikkat (%69, 3/6); Salı odak: Dikkat + Mantık.
 * 2026-12-13: Öğretmenin gönderdiği 45 soruluk açıklamasız 3. Sınıf BİLSEM denemesinde 40/45 (%89)! 5 yanlış: Ortak çizgi çıkarma/XOR (Q12, Q30), oval döndürme-yansıma (Q9), renk kaydırma (Q22) ve blok dilimleme (Q28). Bu soru tipleri + açıklamasız gerçek sınav modu eklendi! Son 1 hafta odak: Matris (XOR), Dikkat (döndürme/yansıma) ve Örüntü (dilimleme/kaydırma).
 * 21 Aralık Ön Değerlendirme'ye kadar %100 1. Aşama görsel & mantık konularına odaklanıyoruz (Sesli Hikaye hariç).
 */

export const DAILY_PLAN = {
  updatedAt: '2026-12-13',
  defaultStudentName: 'Nadire',
  defaultQuestionTimerSec: 60,
  defaultHideVisualPrompts: true,
  ramp: {
    enabled: true,
    startDate: '2026-12-01',
    startCount: 20,
    stepEveryDays: 2,
    stepAmount: 5,
    maxCount: 70,
  },
  coachNote: 'Harikasın Nadir! 45 soruluk gerçek tarzda BİLSEM denemesinde 40/45 (%89) muhteşem bir sonuç! 🌟 Son 1 haftada gerçek sınav gibi açıklamasız modda ortak çizgi çıkarma (XOR), döndürme-yansıma ve dilimleme örüntülerini pekiştiriyoruz.',
  // Her 1. Aşama kategorisinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    matrix: 3,
    odd: 3,
    sequence: 3,
    analogy: 2,
    logic: 2,
    cipher: 1,
    memory: 1,
    spatial: 1,
    shadow: 1,
  },
  // Artık tüm 1. Aşama kategorileri 'orta' seviyede!
  categoryDifficulty: {
    cipher: 'orta',
    memory: 'orta',
    odd: 'orta',
    logic: 'orta',
    shadow: 'orta',
    matrix: 'orta',
    spatial: 'orta',
    sequence: 'orta',
    analogy: 'orta',
  },
  // Haftanın günlerine göre 21 Aralık öncesi son hafta 1. Aşama çalışma sırası (0=Pazar .. 6=Cumartesi)
  weeklySchedule: {
    0: {
      dayName: 'Pazar',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma · yeni XOR & örüntüler', icon: '🚀' },
        { type: 'category', categoryId: 'matrix', label: 'Matris & Ortak Çizgi Çıkarma (XOR)', detail: '10 soru · Q12 & Q30 odağı', icon: '🧩' },
      ],
    },
    1: {
      dayName: 'Pazartesi',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'odd', label: 'Farklı Olanı Bul (Döndürme / Yansıma)', detail: '10 soru · Q9 odağı', icon: '🔎' },
      ],
    },
    2: {
      dayName: 'Salı',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'sequence', label: 'Şekil Örüntüsü (Dilimleme & Kaydırma)', detail: '10 soru · Q22 & Q28 odağı', icon: '🔄' },
      ],
    },
    3: {
      dayName: 'Çarşamba',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'matrix', label: 'Matris & Ortak Çizgi Çıkarma (XOR)', detail: '10 soru · kalemsiz pratik', icon: '🧩' },
      ],
    },
    4: {
      dayName: 'Perşembe',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'analogy', label: 'Görsel Benzeşim (Renk Tersine Çevirme)', detail: '10 soru · yeni analoji tipleri', icon: '🔗' },
      ],
    },
    5: {
      dayName: 'Cuma',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi (Açıklamasız)', detail: '1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'odd', label: 'Farklı Olanı Bul (Dikkat)', detail: '10 soru · son tekrar', icon: '🔎' },
      ],
    },
    6: {
      dayName: 'Cumartesi',
      tasks: [
        { type: 'exam', label: 'Süreli Mini Deneme (Gerçek Sınav Provası)', detail: 'açıklamasız · soru başı 60 sn · geri dönüşsüz', icon: '⏱️' },
      ],
    },
  },
};

/**
 * Computes today's progressive question count (+5 every 2 days up to 70 by Dec 21).
 */
export function getTargetQuestionCount(dateStr) {
  const r = DAILY_PLAN.ramp;
  if (!r?.enabled) return 15;
  const start = new Date(`${r.startDate}T00:00:00`);
  const cur = new Date(`${dateStr}T00:00:00`);
  const diffDays = Math.floor((cur - start) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 15;
  const steps = Math.floor(diffDays / r.stepEveryDays);
  return Math.min(r.maxCount, r.startCount + steps * r.stepAmount);
}
