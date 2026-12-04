import styles from './ui.module.css';

export type BtnState = 'default' | 'downloading' | 'installed' | 'reserve' | 'disabled' | 'update' | 'minigame';
export type BtnSize = 'sm' | 'lg' | 'xl';

interface AppButtonProps {
  label: string;
  state?: BtnState;
  size?: BtnSize;
  onClick?: () => void;
}

export function AppButton({ label, state = 'default', size = 'lg', onClick }: AppButtonProps) {
  return (
    <button
      className={`${styles.appBtn} ${styles[`appBtn--${size}`]} ${styles[`appBtn--${state}`]}`}
      onClick={onClick}
      disabled={state === 'disabled'}
    >
      {label}
    </button>
  );
}

// ─── Tag ─────────────────────────────────────────────────────────────────────

export type TagVariant = 'gold' | 'sign' | 'review' | 'risk' | 'normal';

interface TagProps {
  label: string;
  variant?: TagVariant;
}

export function Tag({ label, variant = 'normal' }: TagProps) {
  return (
    <span className={`${styles.tag} ${styles[`tag--${variant}`]}`}>{label}</span>
  );
}

// ─── StarRating ───────────────────────────────────────────────────────────────

interface StarRatingProps {
  value: number; // 0-5
}

export function StarRating({ value }: StarRatingProps) {
  const display = value.toFixed(1);
  return (
    <span className={styles.starRating}>
      <span className={styles.starRating__star}>★</span>
      {display}
    </span>
  );
}
