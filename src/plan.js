/**
 * Günlük Koçluk Planı, Ağırlık Ayarları ve Haftalık Görev Sırası (Nadire için — 1. Aşama Odaklı)
 * 2026-11-29: Şifreleme 10/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-01: Görsel Hafıza 8/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-02: İlk 20 soruluk görevde %75 (15/20) ve Dikkat'te %77 (17/22) sonrası Dikkat 'orta' seviyeye yükseldi.
 *             İpuçları kaldırıldı; odak Sayı & Terazi Mantığı (%50), Görsel Hafıza (%60) ve Görsel Benzeşim (%67).
 * 21 Aralık Ön Değerlendirme'ye kadar %100 1. Aşama görsel & mantık konularına odaklanıyoruz (Sesli Hikaye hariç).
 */

export const DAILY_PLAN = {
  updatedAt: '2026-12-02',
  defaultStudentName: 'Nadire',
  ramp: {
    enabled: true,
    startDate: '2026-12-01',
    startCount: 20,
    stepEveryDays: 2,
    stepAmount: 5,
    maxCount: 70,
  },
  coachNote: 'Süpersin Nadire! 20 soruluk görevde %75 yaptın, Dikkat %77 ile ORTA seviyeye çıktı, Gölge %100! 🌟 Artık ipuçsuz, gerçek sınav gibi çözüyoruz; bugünün odağı Sayı-Terazi Mantığı ve Görsel Hafıza.',
  // Her 1. Aşama kategorisinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    logic: 3,
    memory: 3,
    analogy: 2,
    odd: 2,
    cipher: 2,
    shadow: 1,
    matrix: 1,
    spatial: 1,
    sequence: 1,
  },
  // Dikkat (odd) %77 sonrası 'orta' seviyeye yükseldi! Sayı & Terazi Mantığı (%50) temel güçlendirme için 'kolay'
  categoryDifficulty: {
    cipher: 'orta',
    memory: 'orta',
    odd: 'orta',
    logic: 'kolay',
    shadow: 'orta',
    matrix: 'orta',
    spatial: 'orta',
    sequence: 'orta',
    analogy: 'orta',
  },
  // Haftanın günlerine göre Nadire'nin 1. Aşama günlük çalışma sırası (0=Pazar .. 6=Cumartesi)
  weeklySchedule: {
    0: {
      dayName: 'Pazar',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'cipher', label: 'Şifreleme & Kodlama', detail: '10 soru · günün odağı', icon: '🔐' },
      ],
    },
    1: {
      dayName: 'Pazartesi',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'memory', label: 'Görsel Hafıza', detail: '10 soru · günün odağı', icon: '👀' },
      ],
    },
    2: {
      dayName: 'Salı',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'odd', label: 'Farklı Olanı Bul (Dikkat)', detail: '10 soru · günün odağı', icon: '🔎' },
      ],
    },
    3: {
      dayName: 'Çarşamba',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '20 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'logic', label: 'Sayı & Terazi Mantığı', detail: '10 soru · günün odağı', icon: '⚖️' },
      ],
    },
    4: {
      dayName: 'Perşembe',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '25 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'memory', label: 'Görsel Hafıza', detail: '10 soru · günün odağı', icon: '👀' },
      ],
    },
    5: {
      dayName: 'Cuma',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'spatial', label: 'Küp, Kuşbakışı & Simetri', detail: '10 soru · günün odağı', icon: '🧊' },
      ],
    },
    6: {
      dayName: 'Cumartesi',
      tasks: [
        { type: 'exam', label: 'Süreli Mini Deneme (Gerçek Sınav Provası)', detail: 'soru başı 45 sn · geri dönüşsüz', icon: '⏱️' },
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
