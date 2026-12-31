export type Label = 'released' | 'developing' | 'planned';

export interface Bilingual {
  ja: string;
  en: string;
}

/** 空欄なら画像（なければジャケット）の色から自動で決める */
export interface Colors {
  background?: string | null;
  accent?: string | null;
}

/** 管理画面（/admin）は空欄を "" で保存する。空欄は「なし」として扱う */
export interface Project {
  id: string;
  name: string;
  label: Label;
  /** true の作品は表示しない */
  hold?: boolean;
  description: Bilingual;
  tags?: string[];
  links?: { site?: string | null; github?: string | null };
  /** 例: /src/assets/works/dentya.webp */
  image?: string | null;
  /** 一覧に出るジャケット。icon がないときは文字（1〜2文字）を出す */
  cover?: { icon?: string | null; text?: string | null; color?: string | null };
  colors?: Colors;
}

export interface Profile {
  name: string;
  bio: Bilingual;
  email: string;
  github: string;
  image?: string | null;
  /** 一覧と再生バーに出る正方形の画像。空なら image の中央 */
  icon?: string | null;
  colors?: Colors;
}
