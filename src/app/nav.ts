import type { LucideIcon } from 'lucide-react'
import { JLPT_LEVELS } from '@/schemas/common'
import {
  BarChart3,
  BookOpenText,
  BookText,
  GraduationCap,
  Headphones,
  Languages,
  LayoutDashboard,
  Library,
  MessagesSquare,
  PenLine,
  Info,
  Repeat,
  Settings,
  SpellCheck2,
  Type,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  /** Japanese label shown as a subtle accent in the sidebar. */
  jp?: string
  icon: LucideIcon
  /** Match this route exactly (used for the dashboard index route). */
  end?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

// JLPT_LEVELS is imported from @/schemas/common (single source of truth).

// Single source of truth for the app's navigation AND its route table (see router.tsx).
export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', jp: 'ホーム', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Learn',
    items: [
      { to: '/hiragana', label: 'Hiragana', jp: 'ひらがな', icon: Type },
      { to: '/katakana', label: 'Katakana', jp: 'カタカナ', icon: Type },
      { to: '/kanji', label: 'Kanji', jp: '漢字', icon: PenLine },
      { to: '/vocab', label: 'Vocabulary', jp: '単語', icon: Library },
      { to: '/grammar', label: 'Grammar', jp: '文法', icon: BookText },
    ],
  },
  {
    label: 'Practice',
    items: [
      { to: '/reading', label: 'Reading', jp: '読解', icon: BookOpenText },
      { to: '/listening', label: 'Listening', jp: '聴解', icon: Headphones },
      { to: '/everyday', label: 'Everyday', jp: '日常', icon: MessagesSquare },
      { to: '/translate', label: 'Translate', jp: '翻訳', icon: Languages },
    ],
  },
  {
    label: 'JLPT',
    items: [
      { to: '/jlpt', label: 'JLPT Home', jp: '試験', icon: GraduationCap },
      ...JLPT_LEVELS.map(
        (level): NavItem => ({
          to: `/jlpt/${level.toLowerCase()}`,
          label: level,
          icon: SpellCheck2,
        }),
      ),
    ],
  },
  {
    label: 'Progress',
    items: [
      { to: '/review', label: 'Review', jp: '復習', icon: Repeat },
      { to: '/stats', label: 'Stats', jp: '統計', icon: BarChart3 },
    ],
  },
  {
    label: 'App',
    items: [
      { to: '/settings', label: 'Settings', jp: '設定', icon: Settings },
      { to: '/about', label: 'About', icon: Info },
    ],
  },
]

/** Flat list of every navigable route, derived from the groups. */
export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items)
