import styles from './layout.module.css';

// ─── TopBar ───────────────────────────────────────────────────────────────────

const TABS = ['推荐', '游戏', '应用', '排行', '专题'];

interface TopBarProps {
  activeTab?: number;
  onTabChange?: (idx: number) => void;
}

export function TopBar({ activeTab = 0, onTabChange }: TopBarProps) {
  const now = new Date();
  const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  return (
    <div className={styles.topBar}>
      {/* 状态栏 */}
      <div className={styles.statusBar}>
        <span className={styles.statusBar__time}>{time}</span>
        <div className={styles.statusBar__icons}>
          <span>●●●</span>
          <span>WiFi</span>
          <span>🔋</span>
        </div>
      </div>

      {/* 搜索栏 */}
      <div className={styles.searchRow}>
        <div className={styles.searchBox}>
          <span className={styles.searchBox__icon}>🔍</span>
          <span className={styles.searchBox__placeholder}>搜索应用、游戏</span>
        </div>
        <div className={styles.topBar__action}>⋯</div>
      </div>

      {/* Tab 导航 */}
      <div className={styles.tabNav}>
        {TABS.map((tab, idx) => (
          <div
            key={tab}
            className={`${styles.tabItem} ${idx === activeTab ? styles['tabItem--active'] : ''}`}
            onClick={() => onTabChange?.(idx)}
          >
            {tab}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── BottomNav ────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { icon: '🏠', label: '首页' },
  { icon: '🎮', label: '游戏' },
  { icon: '📱', label: '应用' },
  { icon: '👤', label: '我的' },
];

interface BottomNavProps {
  active?: number;
  onSelect?: (idx: number) => void;
}

export function BottomNav({ active = 0, onSelect }: BottomNavProps) {
  return (
    <nav className={styles.bottomNav}>
      {NAV_ITEMS.map((item, idx) => (
        <div
          key={item.label}
          className={`${styles.navItem} ${idx === active ? styles['navItem--active'] : ''}`}
          onClick={() => onSelect?.(idx)}
        >
          <span className={styles.navItem__icon}>{item.icon}</span>
          <span className={styles.navItem__label}>{item.label}</span>
        </div>
      ))}
    </nav>
  );
}
