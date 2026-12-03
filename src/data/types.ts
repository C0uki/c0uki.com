export type Label = 'released' | 'developing' | 'planned';

export interface Project {
  id: string;
  name: string;
  label: Label;
  description: { ja: string; en: string };
  tags: string[];
  links: { github: string | null; site: string | null };
  /** true の作品は表示しない */
  hold?: boolean;
}
