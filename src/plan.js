/**
 * Günlük Koçluk Planı, Ağırlık Ayarları ve Haftalık Görev Sırası (Nadire için — 1. Aşama Odaklı)
 * 2026-11-29: Şifreleme 10/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-01: Görsel Hafıza 8/10 sonrası 'orta' seviyeye yükseldi.
 * 2026-12-02: Sayı & Terazi Mantığı 4/4 (%70), Dikkat 3/3 (%80), Matris 2/2 (%90), Gölge %100!
 * 2026-12-03: 25 soruluk yeni hedef + ipuçsuz gerçek sınav modu. Odak: Görsel Hafıza (%55), Görsel Benzeşim (%57) ve Şekil Örüntüsü (%67).
 * 2026-12-05: Bugünkü görevde 25/30 (%83) harika sıçrama! Benzeşim %81'e, Matris %94'e çıktı. Bu hafta süreli denemeler telaş azaltmak için soru başı 60 sn; odak: Görsel Hafıza (%63), Şekil Örüntüsü (%67) ve Dikkat (3 yanlış).
 * 2026-12-06: Toplam 40 soruda 36 doğru (%90)! Bugünün görevi 26/30 (%87), Şifreleme 14/14 (%81), Hafıza 4/4 (%68), Örüntü 3/3 (%73), Mantık 2/2 (%78 -> 'orta'ya yükseldi). 4 yanlışın tamamı Dikkat (2) ve Benzeşim (2); yeni odak: Görsel Hafıza (%68), Dikkat (%72) ve Benzeşim.
 * 21 Aralık Ön Değerlendirme'ye kadar %100 1. Aşama görsel & mantık konularına odaklanıyoruz (Sesli Hikaye hariç).
 */

export const DAILY_PLAN = {
  updatedAt: '2026-12-06',
  defaultStudentName: 'Nadire',
  defaultQuestionTimerSec: 60,
  ramp: {
    enabled: true,
    startDate: '2026-12-01',
    startCount: 20,
    stepEveryDays: 2,
    stepAmount: 5,
    maxCount: 70,
  },
  coachNote: 'Şahanesin Nadire! 2 gün seri ve 444 yıldız! 🌟 Bugün 26/30 (%87) ve Şifreleme 14/14 tam isabet, Hafıza 4/4, Örüntü 3/3 oldu! Mantık artık Orta seviyede; yarın Görsel Hafıza ve Dikkatle daha da güçleniyoruz.',
  // Her 1. Aşama kategorisinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    memory: 3,
    odd: 3,
    sequence: 2,
    analogy: 2,
    logic: 1,
    cipher: 1,
    spatial: 1,
    matrix: 1,
    shadow: 1,
  },
  // Sayı & Terazi Mantığı %78 (son 2 günde tam isabet) ile 'orta'ya yükseldi! Hafıza Pazartesi 10'lu odak seti için 1 gün daha 'kolay'
  categoryDifficulty: {
    cipher: 'orta',
    memory: 'kolay',
    odd: 'orta',
    logic: 'orta',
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
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '25 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'analogy', label: 'Görsel Benzeşim', detail: '10 soru · günün odağı', icon: '🔗' },
      ],
    },
    6: {
      dayName: 'Cumartesi',
      tasks: [
        { type: 'exam', label: 'Süreli Mini Deneme (Gerçek Sınav Provası)', detail: 'soru başı 60 sn · geri dönüşsüz', icon: '⏱️' },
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
