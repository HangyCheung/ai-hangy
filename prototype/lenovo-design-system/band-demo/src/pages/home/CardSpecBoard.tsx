import { Card1x2, Card2x4 } from '@/components/band-grid';
import { cardContentFixtures, cardSpecRows } from '@/utils/cardContentFixtures';

import styles from './CardSpecBoard.module.css';

function renderFixture(fixtureKey: keyof typeof cardContentFixtures) {
  const fixture = cardContentFixtures[fixtureKey];
  const item = fixture.data;

  switch (fixture.span) {
    case '1x2':
      return <Card1x2 item={item} badge="" />;
    case '2x4':
      return <Card2x4 item={item} badge="" />;
  }
}

function slotSizeClass(slot: 's' | 'm'): string {
  switch (slot) {
    case 's':
      return styles.previewS;
    case 'm':
      return styles.previewM;
  }
}

export function CardSpecBoard() {
  return (
    <section className={styles.board}>
      <div className={styles.cornerCell} />
      <div className={styles.headerCell}>S</div>
      <div className={styles.headerCell}>M</div>

      {cardSpecRows.map((row) => (
        <div key={row.label} className={styles.row}>
          <div className={styles.labelCell}>{row.label}</div>
          {(['s', 'm'] as const).map((slot) => {
            const examples = row[slot];
            return (
              <div key={`${row.label}-${slot}`} className={styles.contentCell}>
                <div className={`${styles.previewStack} ${slot === 'm' ? styles.previewStackWide : ''}`}>
                  {examples?.map((entry) => (
                    <div
                      key={entry.fixtureKey}
                      className={`${styles.previewFrame} ${slotSizeClass(slot)}`}
                    >
                      {renderFixture(entry.fixtureKey)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}