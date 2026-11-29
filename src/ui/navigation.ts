import type { Href } from 'expo-router';
import type { IconName } from './Icon';

export const navigation: { label: string; short: string; icon: IconName; href: Href }[] = [
  { label: 'Today', short: 'Today', icon: 'home', href: '/' },
  { label: 'Project 180', short: 'Project 180', icon: 'target', href: '/goals' },
  { label: 'Fitness & Mobility', short: 'Fitness', icon: 'fitness', href: '/sections/fitness' },
  { label: 'Nutrition & Kitchen', short: 'Nutrition', icon: 'food', href: '/sections/nutrition' },
  { label: 'Communication', short: 'Practice', icon: 'voice', href: '/sections/communication' },
  { label: 'Personal Development', short: 'Development', icon: 'book', href: '/sections/development' },
  { label: 'Recovery & Health', short: 'Recovery', icon: 'moon', href: '/sections/recovery' },
  { label: 'Progress & Analytics', short: 'Progress', icon: 'analytics', href: '/sections/analytics' },
  { label: 'AI Companion', short: 'AI', icon: 'sparkle', href: '/sections/companion' },
  { label: 'Seven-day Program', short: 'Program', icon: 'target', href: '/program' },
];
