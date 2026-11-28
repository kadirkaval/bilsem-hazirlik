/**
 * Günlük Koçluk Planı & Ağırlık Ayarları
 * Her gün veli raporuna göre bu dosya güncellenerek
 * ertesi günün test dağılımı ve odak alanları kişiselleştirilir.
 */

export const DAILY_PLAN = {
  updatedAt: '2026-11-28',
  coachNote: 'İlk gün tanıma seti: 7 BİLSEM becerisinden dengeli sorular seni bekliyor!',
  // Her kategorinin günlük görevdeki ağırlığı (1 = normal, 2-3 = öncelikli odak)
  categoryWeights: {
    matrix: 1,
    sequence: 1,
    analogy: 1,
    cipher: 1,
    spatial: 1,
    memory: 1,
    odd: 1,
  },
  // İsteğe bağlı: Belirli kategoriler için özel zorluk ('kolay' | 'orta' | 'zor')
  categoryDifficulty: {},
};
