import { Music, Palette, Trophy, GraduationCap, Utensils, Users, Moon, CalendarDays } from 'lucide-react'
import { categoryLabel, normalizeCategory } from '../../utils/eventCategories'
import Icon from '../ui/Icon/Icon'
import styles from './CategoryBadge.module.css'

const icons = { musica: Music, cultura: Palette, deportes: Trophy, educacion: GraduationCap, gastronomia: Utensils, comunidad: Users, nocturna: Moon, otros: CalendarDays }

export default function CategoryBadge({ category }) {
  return <span className={styles.badge}><Icon icon={icons[normalizeCategory(category)]} size={14} />{categoryLabel(category)}</span>
}
