import type { L10n } from '../i18n/types';

/**
 * Smart Home Explorer: what each device adds, grouped into four pillars, plus everyday Omani scenarios.
 * The "smart home score" is an illustrative planning aid, not a measurement.
 */
export type PillarId = 'security' | 'comfort' | 'connect' | 'care';

export const PILLARS: { id: PillarId; weight: number; devices: string[]; name: L10n }[] = [
  {
    id: 'security',
    weight: 35,
    devices: ['smart-door-lock', 'security-cameras', 'video-doorbell'],
    name: { en: 'Security', ar: 'الأمان' },
  },
  {
    id: 'comfort',
    weight: 25,
    devices: ['smart-lighting', 'smart-ac-controller'],
    name: { en: 'Comfort & energy', ar: 'الراحة والطاقة' },
  },
  { id: 'connect', weight: 25, devices: ['wifi-network', 'iot-hub'], name: { en: 'Connectivity', ar: 'الاتصال' } },
  { id: 'care', weight: 15, devices: ['tech-repair'], name: { en: 'Device care', ar: 'العناية بالأجهزة' } },
];

/** Score 0–100 and per-pillar fill (0–1) for the devices in the plan. */
export function smartScore(plan: Set<string>) {
  const pillars = PILLARS.map((p) => ({ ...p, fill: p.devices.filter((d) => plan.has(d)).length / p.devices.length }));
  const score = Math.round(pillars.reduce((n, p) => n + p.weight * p.fill, 0));
  return { score, pillars };
}

/** Next device to suggest: from the pillar with the most weight still uncovered (ties: pillar order). */
export function nextBest(plan: Set<string>, available: string[]): string | null {
  const ranked = smartScore(plan)
    .pillars.map((p) => ({ p, gap: p.weight * (1 - p.fill) }))
    .filter((x) => x.gap > 0)
    .sort((a, b) => b.gap - a.gap);
  for (const { p } of ranked) {
    const d = p.devices.find((x) => !plan.has(x) && available.includes(x));
    if (d) return d;
  }
  return null;
}

export interface Scenario {
  id: string;
  hour: number;
  name: L10n;
  /** device → what it does in this scenario (with / without it). */
  steps: { device: string; time: string; with: L10n; without: L10n }[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'night',
    hour: 22.5,
    name: { en: 'Night at home', ar: 'ليلة في البيت' },
    steps: [
      {
        device: 'smart-door-lock',
        time: '22:30',
        with: { en: 'The door locks itself; you check it from bed.', ar: 'يُقفل الباب تلقائيًا وتتأكد منه وأنت في سريرك.' },
        without: { en: 'Someone has to walk down and check the door.', ar: 'لا بد أن ينزل أحد ليتأكد من الباب.' },
      },
      {
        device: 'smart-lighting',
        time: '22:35',
        with: {
          en: '“Good night” scene: all lights off, path light on.',
          ar: 'مشهد «تصبح على خير»: تنطفئ الأنوار ويبقى ضوء الممر.',
        },
        without: { en: 'Lights stay on in empty rooms all night.', ar: 'تبقى الأنوار مضاءة في الغرف الفارغة طوال الليل.' },
      },
      {
        device: 'security-cameras',
        time: '02:10',
        with: {
          en: 'Night vision spots movement at the gate and alerts your phone.',
          ar: 'الرؤية الليلية ترصد حركة عند البوابة وتنبّه هاتفك.',
        },
        without: { en: 'Nobody knows what happened outside until morning.', ar: 'لا أحد يعرف ما حدث في الخارج حتى الصباح.' },
      },
    ],
  },
  {
    id: 'away',
    hour: 11,
    name: { en: 'Travelling (Eid, summer)', ar: 'السفر (العيد، الصيف)' },
    steps: [
      {
        device: 'security-cameras',
        time: '11:00',
        with: { en: 'Watch the house live from anywhere.', ar: 'تشاهد البيت مباشرة من أي مكان.' },
        without: { en: 'You rely on neighbours to check the house.', ar: 'تعتمد على الجيران لتفقّد البيت.' },
      },
      {
        device: 'video-doorbell',
        time: '15:20',
        with: { en: 'A delivery arrives; you talk to the driver from abroad.', ar: 'وصلت شحنة فتكلّم السائق وأنت مسافر.' },
        without: { en: 'The parcel is left at the gate or sent back.', ar: 'تُترك الشحنة عند البوابة أو تُعاد.' },
      },
      {
        device: 'smart-lighting',
        time: '19:00',
        with: {
          en: 'Lights switch on in the evening so the house looks lived-in.',
          ar: 'تضيء الأنوار مساءً فيبدو البيت مسكونًا.',
        },
        without: { en: 'A dark house for weeks shows it is empty.', ar: 'بيت مظلم لأسابيع يكشف أنه فارغ.' },
      },
      {
        device: 'smart-door-lock',
        time: '20:30',
        with: { en: 'Give a relative a one-time code to water the plants.', ar: 'تعطي قريبك رمزًا لمرة واحدة ليسقي الزرع.' },
        without: { en: 'You leave a spare key with someone.', ar: 'تترك مفتاحًا احتياطيًا عند أحد.' },
      },
    ],
  },
  {
    id: 'summer',
    hour: 14,
    name: { en: 'Summer heat', ar: 'حرّ الصيف' },
    steps: [
      {
        device: 'smart-ac-controller',
        time: '13:30',
        with: { en: 'The AC starts 20 minutes before you get home.', ar: 'يعمل المكيّف قبل وصولك بعشرين دقيقة.' },
        without: {
          en: 'You come home to a hot house, or leave the AC on all day.',
          ar: 'تعود إلى بيت حار، أو تترك المكيّف يعمل طوال اليوم.',
        },
      },
      {
        device: 'iot-hub',
        time: '14:00',
        with: {
          en: 'One app runs AC, lights and curtains on a schedule.',
          ar: 'تطبيق واحد يشغّل المكيّف والإضاءة والستائر بجدول.',
        },
        without: { en: 'Every device needs its own app and remote.', ar: 'كل جهاز يحتاج تطبيقه وجهاز تحكمه الخاص.' },
      },
      {
        device: 'wifi-network',
        time: '14:05',
        with: { en: 'Strong Wi-Fi in every room keeps devices online.', ar: 'واي فاي قوي في كل غرفة يبقي الأجهزة متصلة.' },
        without: { en: 'Devices in far rooms drop offline.', ar: 'الأجهزة في الغرف البعيدة تنقطع.' },
      },
    ],
  },
  {
    id: 'visitor',
    hour: 17,
    name: { en: 'Visitor at the door', ar: 'زائر عند الباب' },
    steps: [
      {
        device: 'video-doorbell',
        time: '17:00',
        with: { en: 'See and talk to the visitor on your phone first.', ar: 'ترى الزائر وتكلّمه من هاتفك أولًا.' },
        without: { en: 'You open the door without knowing who it is.', ar: 'تفتح الباب دون أن تعرف من الطارق.' },
      },
      {
        device: 'smart-door-lock',
        time: '17:02',
        with: { en: 'Unlock for family from the app, even from the majlis.', ar: 'تفتح للأهل من التطبيق ولو كنت في المجلس.' },
        without: { en: 'Someone walks to the door each time.', ar: 'يمشي أحد إلى الباب في كل مرة.' },
      },
      {
        device: 'tech-repair',
        time: '17:30',
        with: {
          en: 'The TV or phone acting up? A technician fixes it at home.',
          ar: 'التلفاز أو الهاتف فيه عطل؟ يصلحه الفني في البيت.',
        },
        without: { en: 'You carry devices to a shop and wait days.', ar: 'تحمل الأجهزة إلى محل وتنتظر أيامًا.' },
      },
    ],
  },
];
