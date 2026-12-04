import type { CardSpan } from './band-grid';
import type { ColCount } from '../tokens';
import type { CardData } from './card-content';

export interface BandPageSchemaItem {
  id: string;
  span: CardSpan;
  fixtureKey: string;
  order?: number;
  breakpointSpans?: Partial<Record<ColCount, CardSpan>>;
  overrides?: Partial<CardData>;
}

export interface BandPageSchema {
  id: string;
  title: string;
  items: BandPageSchemaItem[];
}
