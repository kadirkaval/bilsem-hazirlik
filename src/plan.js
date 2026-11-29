/**
 * Günlük Koçluk Planı, Ağırlık Ayarları ve Haftalık Görev Sırası (Nadire için)
 * 2026-11-28 Seviye Belirleme (11/21) sonucuna göre güncellendi.
 */

export const DAILY_PLAN = {
  updatedAt: '2026-11-30',
  defaultStudentName: 'Nadire',
  coachNote: 'Şifrelemede 10/10 yaparak harika bir başarı gösterdin Nadire! 🎉 Bugün Görsel Hafıza ve Dikkat (Farklı Olanı Bul) konularını güçlendiriyoruz.',
  // Her kategorinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    odd: 3,
    memory: 3,
    auditory: 2,
    cipher: 1,
    matrix: 1,
    spatial: 1,
    sequence: 1,
    analogy: 1,
  },
  // Şifreleme 10/10 sonrası 'orta' seviyeye yükseldi! Hafıza ve Dikkat temel güçlendirme için 'kolay'
  categoryDifficulty: {
    cipher: 'orta',
    memory: 'kolay',
    odd: 'kolay',
    auditory: 'kolay',
    matrix: 'orta',
    spatial: 'orta',
    sequence: 'orta',
    analogy: 'orta',
  },
  // Haftanın günlerine göre Nadire'nin günlük çalışma sırası (0=Pazar .. 6=Cumartesi)
  weeklySchedule: {
    0: {
      dayName: 'Pazar',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'cipher', label: 'Şifreleme & Kodlama', detail: '10 soru · günün odağı', icon: '🔐' },
      ],
    },
    1: {
      dayName: 'Pazartesi',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'memory', label: 'Görsel Hafıza', detail: '10 soru · günün odağı', icon: '👀' },
      ],
    },
    2: {
      dayName: 'Salı',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'odd', label: 'Farklı Olanı Bul (Dikkat)', detail: '10 soru · günün odağı', icon: '🔎' },
      ],
    },
    3: {
      dayName: 'Çarşamba',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'auditory', label: 'Sesli Hafıza & Dinleme', detail: '10 soru · günün odağı', icon: '🎧' },
      ],
    },
    4: {
      dayName: 'Perşembe',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'spatial', label: 'Küp Sayma & Simetri', detail: '10 soru · günün odağı', icon: '🧊' },
      ],
    },
    5: {
      dayName: 'Cuma',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · karma', icon: '🚀' },
        { type: 'category', categoryId: 'matrix', label: 'Matris Tamamlama', detail: '10 soru · günün odağı', icon: '🧩' },
      ],
    },
    6: {
      dayName: 'Cumartesi',
      tasks: [
        { type: 'exam', label: 'Süreli Mini Deneme (Sınav Provası)', detail: '20 soru · soru başı 45 sn', icon: '⏱️' },
      ],
    },
  },
};
