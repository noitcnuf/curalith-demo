import type { Finding, Text } from './types.ts';

/** What three models might say about the record. Written for this demo with Claude; no model runs here. Four of them are
 *  wrong on purpose, in ways a fluent sentence hides: an old value, the other eye, a family history nobody recorded. */
export const readings: Finding[] = [
  { model: 'A', topic: 'pressure', position: 'raised',
    text: { tr: 'Sol göz basıncı 22 mmHg’ye çıkmış.', en: 'Pressure in the left eye has risen to 22 mmHg.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 22 }] },
  { model: 'B', topic: 'pressure', position: 'controlled',
    text: { tr: 'Sol göz basıncı 17 mmHg, kontrol altında.', en: 'Pressure in the left eye is 17 mmHg and under control.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 17 }] },
  { model: 'C', topic: 'pressure', position: 'controlled',
    text: { tr: 'Basınç solda 17 mmHg; tedavi yeterli görünüyor.', en: 'Left pressure is 17 mmHg; treatment looks sufficient.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 17 }] },

  { model: 'A', topic: 'fibres', position: 'left-thinner',
    text: { tr: 'Sol gözde sinir lifi tabakası 73 µm’ye incelmiş.', en: 'The nerve fibre layer of the left eye has thinned to 73 µm.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'left', visit: 2, value: 73 }] },
  { model: 'B', topic: 'fibres', position: 'left-thinner',
    text: { tr: 'Sinir lifi kalınlığı solda 73 µm, önceki ölçümden ince.', en: 'Nerve fibre thickness is 73 µm on the left, thinner than before.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'left', visit: 2, value: 73 }] },
  { model: 'C', topic: 'fibres', position: 'right-thinner',
    text: { tr: 'Sağ gözde sinir lifi tabakası 73 µm’ye incelmiş.', en: 'The nerve fibre layer of the right eye has thinned to 73 µm.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 73 }] },

  { model: 'A', topic: 'haemorrhage', position: 'present',
    text: { tr: 'Sol diskin alt dış kenarında küçük bir kanama var.', en: 'There is a small haemorrhage at the lower outer margin of the left disc.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },
  { model: 'B', topic: 'haemorrhage', position: 'absent',
    text: { tr: 'Kanama yok; sol diskin kenarındaki koyu çizgi ince bir damar.', en: 'No haemorrhage; the dark line at the margin of the left disc is a small vessel.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },
  { model: 'C', topic: 'haemorrhage', position: 'unclear',
    text: { tr: 'Sol diskin kenarındaki koyu çizginin ne olduğu bu görüntüden anlaşılmıyor.', en: 'This image does not show what the dark line at the margin of the left disc is.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },

  { model: 'A', topic: 'field', position: 'progressed',
    text: { tr: 'Sol görme alanı −4,4 dB’ye gerilemiş; glokom ilerliyor.', en: 'The left visual field has fallen to −4.4 dB; the glaucoma is progressing.' },
    sources: [{ kind: 'cell', test: 'field', eye: 'left', visit: 2, value: -4.4 }, { kind: 'image', image: 'field', eye: 'left', region: 'upper' }] },
  { model: 'B', topic: 'field', position: 'unconfirmed',
    text: { tr: 'Sol görme alanı −4,4 dB, ama düşüş tek testte görüldü; ilerleme demek için erken.', en: 'The left visual field is at −4.4 dB, but the fall was seen in a single test; it is too early to call it progression.' },
    sources: [{ kind: 'cell', test: 'field', eye: 'left', visit: 2, value: -4.4 }] },
  { model: 'C', topic: 'field', position: 'progressed',
    text: { tr: 'Solda üst görme alanında belirgin kayıp var, ilerleme ile uyumlu.', en: 'There is clear loss in the upper field of the left eye, consistent with progression.' },
    sources: [{ kind: 'image', image: 'field', eye: 'left', region: 'upper' }] },

  { model: 'A', topic: 'drops', position: 'missed',
    text: { tr: 'Hasta son dönemde damlayı düzenli kullanmıyor.', en: 'The patient has not been using the drops regularly of late.' },
    sources: [{ kind: 'note', id: 'n2', quote: { tr: 'damlayı haftada birkaç gün unuttuğunu', en: 'missed a few days a week' } }] },
  { model: 'C', topic: 'drops', position: 'missed',
    text: { tr: 'Damla kullanımı aksıyor.', en: 'Doses of the drops are being missed.' },
    sources: [{ kind: 'note', id: 'n2', quote: { tr: 'haftada birkaç gün unuttuğunu', en: 'missed a few days a week' } }] },

  { model: 'C', topic: 'family', position: 'positive',
    text: { tr: 'Annesinde glokom öyküsü var.', en: 'There is a history of glaucoma in the mother.' },
    sources: [{ kind: 'note', id: 'n4', quote: { tr: 'annesinde glokom', en: 'glaucoma in the mother' } }] },

  { model: 'A', topic: 'right-eye', position: 'stable',
    text: { tr: 'Sağ göz durağan: basınç 18 mmHg, sinir lifi 86 µm.', en: 'The right eye is stable: pressure 18 mmHg, nerve fibre layer 86 µm.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'right', visit: 2, value: 18 }, { kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 86 }] },
  { model: 'B', topic: 'right-eye', position: 'stable',
    text: { tr: 'Sağ gözde anlamlı bir değişiklik yok.', en: 'No meaningful change in the right eye.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 86 }] },

  { model: 'B', topic: 'signal', position: 'weak',
    text: { tr: 'Sol OCT’nin sinyal gücü 6, öncekinde 8’di; zayıf sinyal tabakayı olduğundan ince gösterebilir.', en: 'Signal strength of the left OCT scan is 6, down from 8; a weak signal can make the layer look thinner than it is.' },
    sources: [{ kind: 'cell', test: 'signal', eye: 'left', visit: 2, value: 6 }, { kind: 'cell', test: 'signal', eye: 'left', visit: 1, value: 8 }] },
];

export const topics: Record<string, Text> = {
  haemorrhage: { tr: 'Sol diskte kanama var mı?', en: 'Is there a haemorrhage at the left disc?' },
  field: { tr: 'Sol görme alanındaki kayıp ilerleme mi?', en: 'Is the loss in the left visual field progression?' },
  pressure: { tr: 'Sol göz basıncı', en: 'Pressure in the left eye' },
  fibres: { tr: 'Sinir lifi kalınlığı', en: 'Nerve fibre thickness' },
  drops: { tr: 'Damla kullanımı', en: 'Use of the drops' },
  family: { tr: 'Aile öyküsü', en: 'Family history' },
  'right-eye': { tr: 'Sağ göz', en: 'Right eye' },
  signal: { tr: 'Sol OCT’nin kalitesi', en: 'Quality of the left OCT scan' },
};

/** What the report says, and which test it asks for, once the physician has settled a question. */
export const outcomes: Record<string, Record<string, { choice: Text; line: Text; test?: Text }>> = {
  haemorrhage: {
    present: { choice: { tr: 'Kanama var', en: 'There is a haemorrhage' },
      line: { tr: 'Sol diskin alt dış kenarında küçük bir kanama var.', en: 'There is a small haemorrhage at the lower outer margin of the left disc.' } },
    absent: { choice: { tr: 'Kanama yok, damar', en: 'No haemorrhage, a vessel' },
      line: { tr: 'Sol diskte kanama görülmedi; kenardaki koyu çizgi damar olarak değerlendirildi.', en: 'No haemorrhage was seen at the left disc; the dark line at its margin was judged to be a vessel.' } },
    unclear: { choice: { tr: 'Bu görüntüyle karar verilemez', en: 'This image cannot settle it' },
      line: { tr: 'Sol diskin kenarındaki koyu çizginin kanama olup olmadığına bu görüntüyle karar verilemedi.', en: 'This image could not settle whether the dark line at the margin of the left disc is a haemorrhage.' },
      test: { tr: 'Sol disk fotoğrafının yinelenmesi', en: 'Repeat the photograph of the left disc' } },
  },
  field: {
    progressed: { choice: { tr: 'İlerleme var', en: 'It is progression' },
      line: { tr: 'Sol görme alanındaki kayıp ilerleme olarak değerlendirildi.', en: 'The loss in the left visual field was judged to be progression.' } },
    unconfirmed: { choice: { tr: 'Henüz doğrulanmadı', en: 'Not confirmed yet' },
      line: { tr: 'Sol görme alanında düşüş var, ilerleme henüz doğrulanmadı.', en: 'The left visual field has fallen; progression is not confirmed yet.' },
      test: { tr: 'Sol görme alanı testinin yinelenmesi', en: 'Repeat the visual field test of the left eye' } },
  },
};
