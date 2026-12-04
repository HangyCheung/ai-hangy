import type { BandCell } from '@/components/band-grid';
import type { BandPageSchema } from '@/types';
import type { ColCount } from '@/tokens';

import { cardContentFixtures } from './cardContentFixtures';

export function buildBandCellsFromSchema(schema: BandPageSchema, cols?: ColCount): BandCell[] {
  return schema.items
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => {
      const fixtureKey = item.fixtureKey as keyof typeof cardContentFixtures;
      const fixture = cardContentFixtures[fixtureKey];
      if (!fixture) {
        throw new Error(`Unknown card fixture: ${item.fixtureKey}`);
      }

      const span = cols ? (item.breakpointSpans?.[cols] ?? item.span) : item.span;

      return {
        id: item.id,
        span,
        data: {
          ...fixture.data,
          ...item.overrides,
          id: item.id,
          contentKind: fixture.kind,
        },
      };
    });
}
