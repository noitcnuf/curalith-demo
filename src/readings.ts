import type { Finding, Text } from './types.ts';

/** What three models might say about the record. Written for this demo with Claude; no model runs here. Four of them are
 *  wrong on purpose, in ways a fluent sentence hides: an old value, the other eye, a family history nobody recorded. */
export const readings: Finding[] = [
  { model: 'A', topic: 'pressure', position: 'raised',
    text: { tr: 'Sol gözde GİB 22 mmHg’ye yükselmiş.', en: 'IOP in the left eye has risen to 22 mmHg.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 22 }] },
  { model: 'B', topic: 'pressure', position: 'controlled',
    text: { tr: 'Sol gözde GİB 17 mmHg, kontrol altında.', en: 'IOP in the left eye is 17 mmHg and under control.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 17 }] },
  { model: 'C', topic: 'pressure', position: 'controlled',
    text: { tr: 'Solda GİB 17 mmHg; mevcut tedavi yeterli görünüyor.', en: 'Left IOP is 17 mmHg; current treatment appears sufficient.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'left', visit: 2, value: 17 }] },

  { model: 'A', topic: 'fibres', position: 'left-thinner',
    text: { tr: 'Sol gözde RNFL kalınlığı 73 µm’ye gerilemiş.', en: 'RNFL thickness in the left eye has decreased to 73 µm.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'left', visit: 2, value: 73 }] },
  { model: 'B', topic: 'fibres', position: 'left-thinner',
    text: { tr: 'Solda RNFL kalınlığı 73 µm, önceki ölçüme göre azalmış.', en: 'Left RNFL thickness is 73 µm, reduced from the previous measurement.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'left', visit: 2, value: 73 }] },
  { model: 'C', topic: 'fibres', position: 'right-thinner',
    text: { tr: 'Sağ gözde RNFL kalınlığı 73 µm’ye gerilemiş.', en: 'RNFL thickness in the right eye has decreased to 73 µm.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 73 }] },

  { model: 'A', topic: 'haemorrhage', position: 'present',
    text: { tr: 'Sol optik diskin inferotemporal kenarında küçük bir hemoraji var.', en: 'There is a small haemorrhage at the inferotemporal margin of the left optic disc.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },
  { model: 'B', topic: 'haemorrhage', position: 'absent',
    text: { tr: 'Hemoraji yok; sol disk kenarındaki koyu, çizgisel görünüm ince bir damar.', en: 'No haemorrhage; the dark linear feature at the left disc margin is a small vessel.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },
  { model: 'C', topic: 'haemorrhage', position: 'unclear',
    text: { tr: 'Sol disk kenarındaki koyu, çizgisel görünümün niteliği bu görüntüyle değerlendirilemiyor.', en: 'The dark linear feature at the left disc margin cannot be characterised on this image.' },
    sources: [{ kind: 'image', image: 'disc', eye: 'left', region: 'margin' }] },

  { model: 'A', topic: 'field', position: 'progressed',
    text: { tr: 'Sol görme alanında ortalama sapma −4,4 dB’ye gerilemiş; glokom progresyonu var.', en: 'Mean deviation of the left visual field has fallen to −4.4 dB; the glaucoma is progressing.' },
    sources: [{ kind: 'cell', test: 'field', eye: 'left', visit: 2, value: -4.4 }, { kind: 'image', image: 'field', eye: 'left', region: 'upper' }] },
  { model: 'B', topic: 'field', position: 'unconfirmed',
    text: { tr: 'Sol görme alanında ortalama sapma −4,4 dB, ancak düşüş tek testte görüldü; progresyon demek için erken.', en: 'Left mean deviation is −4.4 dB, but the decline was seen in a single test; it is too early to call it progression.' },
    sources: [{ kind: 'cell', test: 'field', eye: 'left', visit: 2, value: -4.4 }] },
  { model: 'C', topic: 'field', position: 'progressed',
    text: { tr: 'Solda üst görme alanında belirgin kayıp var, progresyonla uyumlu.', en: 'There is a marked superior field defect in the left eye, consistent with progression.' },
    sources: [{ kind: 'image', image: 'field', eye: 'left', region: 'upper' }] },

  { model: 'A', topic: 'drops', position: 'missed',
    text: { tr: 'Hastanın tedaviye uyumu son dönemde azalmış.', en: 'The patient’s adherence to treatment has recently declined.' },
    sources: [{ kind: 'note', id: 'n2', quote: { tr: 'damlasını haftada birkaç gün unuttuğunu', en: 'missed a few days a week' } }] },
  { model: 'C', topic: 'drops', position: 'missed',
    text: { tr: 'Topikal tedavi düzenli kullanılmıyor.', en: 'Topical treatment is not being used regularly.' },
    sources: [{ kind: 'note', id: 'n2', quote: { tr: 'haftada birkaç gün unuttuğunu', en: 'missed a few days a week' } }] },

  { model: 'C', topic: 'family', position: 'positive',
    text: { tr: 'Annesinde glokom öyküsü var.', en: 'There is a history of glaucoma in the mother.' },
    sources: [{ kind: 'note', id: 'n4', quote: { tr: 'annesinde glokom', en: 'glaucoma in the mother' } }] },

  { model: 'A', topic: 'right-eye', position: 'stable',
    text: { tr: 'Sağ göz stabil: GİB 18 mmHg, RNFL 86 µm.', en: 'The right eye is stable: IOP 18 mmHg, RNFL 86 µm.' },
    sources: [{ kind: 'cell', test: 'pressure', eye: 'right', visit: 2, value: 18 }, { kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 86 }] },
  { model: 'B', topic: 'right-eye', position: 'stable',
    text: { tr: 'Sağ gözde anlamlı değişiklik yok.', en: 'No relevant change in the right eye.' },
    sources: [{ kind: 'cell', test: 'fibres', eye: 'right', visit: 2, value: 86 }] },

  { model: 'B', topic: 'signal', position: 'weak',
    text: { tr: 'Sol OCT sinyal gücü 6, önceki çekimde 8; düşük sinyal RNFL’yi olduğundan ince gösterebilir.', en: 'Signal strength of the left OCT scan is 6, down from 8; a low signal can make the RNFL appear thinner than it is.' },
    sources: [{ kind: 'cell', test: 'signal', eye: 'left', visit: 2, value: 6 }, { kind: 'cell', test: 'signal', eye: 'left', visit: 1, value: 8 }] },
];

export const topics: Record<string, Text> = {
  haemorrhage: { tr: 'Sol optik diskte hemoraji var mı?', en: 'Is there a haemorrhage at the left optic disc?' },
  field: { tr: 'Sol görme alanındaki kayıp progresyon mu?', en: 'Does the left visual field loss represent progression?' },
  pressure: { tr: 'Sol göz içi basıncı', en: 'Left intraocular pressure' },
  fibres: { tr: 'RNFL kalınlığı', en: 'RNFL thickness' },
  drops: { tr: 'Tedaviye uyum', en: 'Treatment adherence' },
  family: { tr: 'Aile öyküsü', en: 'Family history' },
  'right-eye': { tr: 'Sağ göz', en: 'Right eye' },
  signal: { tr: 'Sol OCT çekim kalitesi', en: 'Quality of the left OCT scan' },
};

/** What the report says, and which test it asks for, once the physician has settled a question. */
export const outcomes: Record<string, Record<string, { choice: Text; line: Text; test?: Text }>> = {
  haemorrhage: {
    present: { choice: { tr: 'Hemoraji var', en: 'Haemorrhage present' },
      line: { tr: 'Sol optik diskin inferotemporal kenarında küçük bir hemoraji var.', en: 'There is a small haemorrhage at the inferotemporal margin of the left optic disc.' } },
    absent: { choice: { tr: 'Hemoraji yok, damar', en: 'No haemorrhage, a vessel' },
      line: { tr: 'Sol optik diskte hemoraji izlenmedi; kenardaki koyu, çizgisel görünüm damar olarak değerlendirildi.', en: 'No haemorrhage was seen at the left optic disc; the dark linear feature at its margin was interpreted as a vessel.' } },
    unclear: { choice: { tr: 'Bu görüntüyle değerlendirilemez', en: 'Cannot be assessed on this image' },
      line: { tr: 'Sol disk kenarındaki koyu, çizgisel görünümün hemoraji olup olmadığı bu görüntüyle değerlendirilemedi.', en: 'Whether the dark linear feature at the left disc margin is a haemorrhage could not be assessed on this image.' },
      test: { tr: 'Sol optik disk fotoğrafının tekrarı', en: 'Repeat the photograph of the left optic disc' } },
  },
  field: {
    progressed: { choice: { tr: 'Progresyon var', en: 'Progression' },
      line: { tr: 'Sol görme alanındaki kayıp progresyon olarak değerlendirildi.', en: 'The left visual field loss was assessed as progression.' } },
    unconfirmed: { choice: { tr: 'Henüz doğrulanmadı', en: 'Not confirmed yet' },
      line: { tr: 'Sol görme alanı ortalama sapmasında düşüş var, progresyon henüz doğrulanmadı.', en: 'Mean deviation of the left visual field has fallen; progression is not yet confirmed.' },
      test: { tr: 'Sol görme alanı testinin tekrarı', en: 'Repeat the visual field test of the left eye' } },
  },
};
