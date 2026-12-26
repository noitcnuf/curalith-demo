import type { PatientRecord } from './types.ts';

/** A sample case. No line here comes from a real patient. */
export const record: PatientRecord = {
  visits: ['2025-01-14', '2025-10-21', '2026-11-17'],
  note: [
    { id: 'n1', text: {
      tr: '64 yaşında. Ocak 2025’te her iki gözde primer açık açılı glokom tanısı konmuş, topikal tedavi başlanmış.',
      en: '64 years old. Primary open-angle glaucoma was diagnosed in both eyes in January 2025 and topical treatment was started.' } },
    { id: 'n2', text: {
      tr: 'Son iki aydır damlasını haftada birkaç gün unuttuğunu belirtiyor.',
      en: 'Reports that for the last two months the drops have been missed a few days a week.' } },
    { id: 'n3', text: { tr: 'Ağrı, kızarıklık veya ani görme kaybı yok.', en: 'No pain, redness or sudden loss of vision.' } },
    { id: 'n4', text: { tr: 'Ailede glokom öyküsü bilinmiyor.', en: 'Family history of glaucoma is unknown.' } },
    { id: 'n5', text: {
      tr: 'Antihipertansif ilaç kullanıyor, adını hatırlamıyor.',
      en: 'Takes an antihypertensive drug but does not recall its name.' } },
  ],
  measurements: {
    pressure: { right: [24, 17, 18], left: [23, 17, 22] },
    fibres: { right: [88, 87, 86], left: [84, 80, 73] },
    field: { right: [-0.8, -1.0, -0.9], left: [-2.1, -2.6, -4.4] },
    signal: { right: [8, 8, 8], left: [8, 8, 6] },
    acuity: { right: [1.0, 1.0, 1.0], left: [1.0, 1.0, 0.9] },
  },
  regions: { disc: { right: ['disc'], left: ['disc', 'margin'] }, field: { right: ['whole'], left: ['whole', 'upper'] } },
};

/** The last visual field, point by point: the departure from normal in dB, on the 24-2 grid (54 points, 6 degrees apart).
 *  The left eye has the loss above fixation that goes with thinning of the lower nerve fibres. */
const ROWS = [21, 15, 9, 3, -3, -9, -15, -21];
export const fieldPoints = (eye: 'right' | 'left'): { x: number; y: number; value: number | null }[] => {
  const toNose = eye === 'left' ? 1 : -1;                     // the nose is on the right of a left eye's field, as printed
  const points = ROWS.flatMap(y => {
    const reach = { 21: 9, 15: 15, 9: 21, 3: 21 }[Math.abs(y)]!;
    const xs = Array.from({ length: (reach + 3) / 3 }, (_, i) => -reach + 6 * i);
    if (Math.abs(y) === 3) xs.push(27);
    return xs.map(x => ({ x: x * toNose, y, along: x }));
  });
  return points.map(({ x, y, along }) => {
    if (along === -15 && Math.abs(y) === 3) return { x, y, value: null };          // the blind spot
    const ripple = ((Math.abs(x * 7 + y * 13) % 5) - 2) * 0.4;
    if (eye === 'right') return { x, y, value: round1(-0.9 + ripple) };
    const arc = y > 0 && y < 21 && along > -12 ? (along > 0 ? -11.8 : -6.3) : 0;
    return { x, y, value: round1(-1.2 + ripple + arc * (y === 3 ? 0.8 : 1)) };
  });
};
export const round1 = (n: number): number => Math.round(n * 10) / 10 + 0;
