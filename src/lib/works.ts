// projects.json と profile.json を、画面で使う形にまとめる
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import type { Label, Profile, Project } from '../data/types';
import projectsJson from '../data/projects.json';
import profileJson from '../data/profile.json';
import { cssVars, inkOn, makePalette, safeHex } from './palette';

const files = import.meta.glob<{ default: ImageMetadata }>(
  ['/src/assets/works/*.{png,jpg,jpeg,webp,avif}', '/src/assets/icons/*.{svg,png,jpg,jpeg,webp,avif}'],
  { eager: true },
);

/** 画像が見つからないときはビルドを止めず、画像なしとして表示する */
function findImage(src?: string | null): { file?: string; image?: ImageMetadata } {
  if (!src) return {};
  const key = src.startsWith('/') ? src : `/${src}`;
  const file = path.join(process.cwd(), key);
  if (!files[key] || !existsSync(file)) {
    console.warn(`[works] 画像が見つかりません: ${src}`);
    return {};
  }
  return { file, image: files[key].default };
}

/** 一覧と再生バーに出す小さな絵の URL。SVG はそのまま、写真などは正方形に縮める */
async function thumb(image?: ImageMetadata): Promise<string | null> {
  if (!image) return null;
  if (image.format === 'svg') return image.src;
  return (await getImage({ src: image, width: 168, height: 168, fit: 'cover' })).src;
}

export const PROFILE_ID = 'profile';
export const labels: Record<Label, { ja: string; en: string }> = {
  released: { ja: '公開中', en: 'Released' },
  developing: { ja: '開発中', en: 'In development' },
  planned: { ja: '構想中', en: 'Planned' },
};
export const labelOrder = Object.keys(labels) as Label[];

// 並び順: ラベルごと（公開中 → 開発中 → 構想中）、同じラベルの中は projects.json に書いた順
const shown = (projectsJson.projects as Project[])
  .filter((p) => !p.hold)
  .sort((a, b) => labelOrder.indexOf(a.label) - labelOrder.indexOf(b.label)); // sort は安定ソート

const used = new Set<string>([PROFILE_ID]);
function uniqueId(id: string) {
  let out = id;
  for (let n = 2; used.has(out); n++) out = `${id}-${n}`;
  used.add(out);
  return out;
}

export const works = await Promise.all(
  shown.map((p) => ({ ...p, id: uniqueId(p.id) })).map(async (p, i) => {
    const { file, image } = findImage(p.image);
    const color = safeHex(p.cover?.color, '#46546B');
    const { image: icon } = findImage(p.cover?.icon);
    const site = p.links?.site || null;
    const github = p.links?.github || null;
    return {
      id: p.id,
      no: i + 1,
      name: p.name,
      label: p.label,
      description: p.description,
      tags: (p.tags ?? []).filter((t) => t.trim()),
      site,
      github,
      play: site ?? github,
      hint: site ? 'site' : github ? 'github' : 'none',
      image,
      icon,
      cover: { src: await thumb(icon), text: p.cover?.text || [...p.name][0], color, ink: inkOn(color) },
      style: cssVars(await makePalette({ file, cover: color, background: p.colors?.background, accent: p.colors?.accent })),
    };
  }),
);
export type Work = (typeof works)[number];

const me = profileJson as Profile;
const { file, image } = findImage(me.image);
export const profile = {
  ...me,
  id: PROFILE_ID,
  image,
  // 画像がなければ、favicon と同じ「C」の輪
  cover: { src: (await thumb(findImage(me.icon).image ?? image)) ?? '/favicon.svg', text: [...me.name][0], color: '#0F4A49', ink: '#ffffff' },
  style: cssVars(
    await makePalette({
      file,
      cover: '#0F4A49',
      // 画像がないときは「C」の輪の絵に合わせた色
      background: me.colors?.background || (image ? null : '#0F4A49'),
      accent: me.colors?.accent || (image ? null : '#F4C64F'),
    }),
  ),
};
