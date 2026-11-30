/**
 * Günlük Koçluk Planı, Ağırlık Ayarları ve Haftalık Görev Sırası (Nadire için — 1. Aşama Odaklı)
 * 2026-11-29: Şifreleme 10/10 sonrası 'orta' seviyeye yükseldi.
 * 21 Aralık Ön Değerlendirme'ye kadar %100 1. Aşama görsel & mantık konularına odaklanıyoruz.
 */

export const DAILY_PLAN = {
  updatedAt: '2026-12-01',
  defaultStudentName: 'Nadire',
  coachNote: 'Harikasın Nadire! Zorunlu testte %80, Görsel Hafızada 8/10 yaptın! 🎉 Hafıza artık ORTA seviyeye yükseldi; bugün Dikkat ve Sayı-Terazi Mantığını güçlendiriyoruz.',
  // Her 1. Aşama kategorisinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    odd: 3,
    logic: 3,
    memory: 2,
    cipher: 2,
    shadow: 1,
    matrix: 1,
    spatial: 1,
    sequence: 1,
    analogy: 1,
  },
  // Görsel Hafıza 8/10 sonrası 'orta' seviyeye yükseldi! Dikkat ve Mantık temel güçlendirme için 'kolay'
  categoryDifficulty: {
    cipher: 'orta',
    memory: 'orta',
    odd: 'kolay',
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
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'shadow', label: 'Gölge & Parça-Bütün', detail: '10 soru · günün odağı', icon: '🖼️' },
      ],
    },
    4: {
      dayName: 'Perşembe',
      tasks: [
        { type: 'daily', label: 'Bugünün Zorunlu Testi', detail: '15 soru · 1. aşama karma', icon: '🚀' },
        { type: 'category', categoryId: 'logic', label: 'Sayı & Terazi Mantığı', detail: '10 soru · günün odağı', icon: '⚖️' },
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
        { type: 'exam', label: 'Süreli Mini Deneme (Gerçek Sınav Provası)', detail: '20 soru · soru başı 45 sn · geri dönüşsüz', icon: '⏱️' },
      ],
    },
  },
};
