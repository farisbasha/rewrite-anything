// The original turns every <i data-lucide="name"> into an <svg> with lucide.createIcons() (Lucide 0.424.0, vendored). The same
// version's icon data drawn here, with the attributes and classes createIcons writes (asset.03).
import { createElement, type HTMLAttributes } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CircleCheck,
  Clock,
  DollarSign,
  Facebook,
  Folder,
  Instagram,
  Laptop,
  Lightbulb,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Search,
  Twitter,
  User,
  Users,
} from 'lucide';

type IconNode = [string, Record<string, string | number>, [string, Record<string, string | number>][]?];

const ICONS: Record<string, IconNode> = {
  award: Award as IconNode,
  'book-open': BookOpen as IconNode,
  calendar: Calendar as IconNode,
  'check-circle': CircleCheck as IconNode,
  clock: Clock as IconNode,
  'dollar-sign': DollarSign as IconNode,
  facebook: Facebook as IconNode,
  folder: Folder as IconNode,
  instagram: Instagram as IconNode,
  laptop: Laptop as IconNode,
  lightbulb: Lightbulb as IconNode,
  linkedin: Linkedin as IconNode,
  mail: Mail as IconNode,
  'map-pin': MapPin as IconNode,
  phone: Phone as IconNode,
  search: Search as IconNode,
  twitter: Twitter as IconNode,
  user: User as IconNode,
  users: Users as IconNode,
};

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
const props = (attrs: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k.startsWith('data-') || k.startsWith('aria-') ? k : camel(k), String(v)]));

export function Icon({ name, className, ...rest }: { name: string } & HTMLAttributes<HTMLElement>) {
  const node = ICONS[name];
  if (!node) return createElement('i', { 'data-lucide': name, className, ...rest });
  const [tag, attrs, children = []] = node;
  const classes = ['lucide', `lucide-${name}`, ...(className ?? '').split(' ')].map((c) => c.trim()).filter(Boolean);
  return createElement(
    tag,
    { ...props(attrs), 'data-lucide': name, ...rest, className: [...new Set(classes)].join(' ') },
    ...children.map(([t, a], i) => createElement(t, { key: i, ...props(a) })),
  );
}
