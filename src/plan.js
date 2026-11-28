/**
 * Günlük Koçluk Planı & Ağırlık Ayarları
 * 2026-11-28 Seviye Belirleme (11/21) sonucuna göre güncellendi.
 * Güçlü: Benzeşim (3/3), Örüntü (3/3), Matris (2/3), Küp & Simetri (2/3)
 * Odak: Görsel Hafıza (0/3), Farklı Olanı Bul/Dikkat (0/3), Şifreleme (1/3)
 */

export const DAILY_PLAN = {
  updatedAt: '2026-11-29',
  coachNote: 'Benzeşim ve Örüntüde harikasın! Bugün acele etmeden Hafıza, Dikkat, Şifreleme ve yeni Sesli Dinleme sorularına odaklanıyoruz.',
  // Her kategorinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    memory: 3,
    odd: 3,
    cipher: 3,
    auditory: 2,
    matrix: 1,
    spatial: 1,
    sequence: 1,
    analogy: 1,
  },
  // Öncelikli konularda önce temel oturtmak için 'kolay' seviye ile başlıyoruz
  categoryDifficulty: {
    memory: 'kolay',
    cipher: 'kolay',
    auditory: 'kolay',
    odd: 'orta',
    matrix: 'orta',
    spatial: 'orta',
    sequence: 'orta',
    analogy: 'orta',
  },
};
