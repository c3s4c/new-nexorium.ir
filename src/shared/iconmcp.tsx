import type { CSSProperties, SVGProps } from 'react';
import { ICONMCP_BODIES, type IconMcpName } from './iconmcp-data';

export type { IconMcpName };

/** Maps legacy icon keys (previously lucide-style names) and aliases to IconMCP icon names. */
export const ICON_ALIASES: Record<string, IconMcpName> = {
  // public site legacy keys
  code: 'code',
  cpu: 'cpu',
  car: 'antique-car',
  smartphone: 'smartphone',
  layers: 'layers',
  settings: 'settings',
  compass: 'compass',
  sparkles: 'sparkles',
  handshake: 'handshake',
  phone: 'phone-call',
  message: 'message',
  instagram: 'camera',
  send: 'send',
  globe: 'globe',
  whatsapp: 'message',
  chat: 'message',
  mail: 'mail',
  'map-pin': 'pin',
  'arrow-left': 'arrow-left',
  'arrow-up-left': 'arrow-up-left',
  'arrow-right': 'arrow-right',
  check: 'check',
  'check-circle': 'circle-check',
  'circle-check': 'circle-check',
  'chevron-left': 'chevron-left',
  'chevron-right': 'chevron-right',
  'chevron-down': 'chevron-down',
  search: 'search',
  calendar: 'calendar',
  clock: 'clock',
  user: 'user',
  tag: 'tag',
  tags: 'tag',
  folder: 'folder',
  menu: 'menu',
  x: 'close',
  close: 'close',
  home: 'home',
  shield: 'shield-check',
  'shield-check': 'shield-check',
  zap: 'bolt',
  bolt: 'bolt',
  alert: 'alert',
  info: 'info',
  wrench: 'wrench',
  target: 'target',
  inbox: 'inbox-tray',
  image: 'image',
  layout: 'layout-template',
  'file-text': 'file-text',
  palette: 'palette',
  gauge: 'dashboard',
  radio: 'radio',
  grid: 'grid',
  rocket: 'rocket',
  eye: 'eye',
  'eye-off': 'eye-off',
  'pen-line': 'edit',
  edit: 'edit',
  trash: 'trash',
  plus: 'plus',
  upload: 'upload',
  link: 'link',
  // admin PascalCase names
  Activity: 'activity',
  AlertTriangle: 'alert',
  Archive: 'archive',
  ArrowRight: 'arrow-right',
  Bold: 'bold',
  Check: 'check',
  CheckCheck: 'delivery-ticks',
  CheckCircle2: 'circle-check',
  ChevronLeft: 'chevron-left',
  ChevronRight: 'chevron-right',
  Code: 'code',
  Columns2: 'columns-2',
  Copy: 'copy',
  ExternalLink: 'external-link',
  Eye: 'eye',
  EyeOff: 'eye-off',
  FilePenLine: 'file-edit',
  FilePlus2: 'file-plus',
  FileText: 'file-text',
  FolderKanban: 'kanban',
  FolderPlus: 'folder-plus',
  Globe: 'globe',
  Heading2: 'heading-2',
  Heading3: 'heading-3',
  ImageOff: 'image-off',
  ImagePlus: 'image-plus',
  Images: 'gallery-horizontal',
  Inbox: 'inbox-tray',
  Info: 'info',
  Italic: 'italic',
  KeyRound: 'key',
  Laptop: 'laptop',
  LayoutDashboard: 'layout-dashboard',
  Link: 'link',
  Link2: 'link',
  List: 'list',
  ListOrdered: 'list-ordered',
  Loader2: 'loader',
  LogIn: 'log-in',
  LogOut: 'log-out',
  Mail: 'mail',
  Menu: 'menu',
  Minus: 'minus',
  Package: 'box',
  Pencil: 'edit',
  Phone: 'phone-call',
  Plus: 'plus',
  Quote: 'quote',
  RefreshCw: 'refresh',
  Save: 'save',
  Search: 'search',
  Settings: 'settings',
  ShieldCheck: 'shield-check',
  Sparkles: 'sparkles',
  Star: 'star',
  Table: 'table',
  Tags: 'tag',
  Trash2: 'trash',
  Upload: 'upload',
  User: 'user',
  UserCog: 'user-cog',
  X: 'close',
  XCircle: 'x-circle',
};

export function resolveIconName(name: string): IconMcpName {
  if (name in ICONMCP_BODIES) return name as IconMcpName;
  return ICON_ALIASES[name] ?? 'info';
}

/** Standalone SVG markup for the given icon (server-rendered pages, inline HTML). */
export function iconSvg(name: string, className = ''): string {
  const body = ICONMCP_BODIES[resolveIconName(name)];
  const cls = className ? `icon ${className}` : 'icon';
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="0.833" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export interface SvgIconProps extends Omit<SVGProps<SVGSVGElement>, 'name' | 'ref'> {
  /** IconMCP icon name or legacy alias (e.g. "home", "arrow-left", "AlertTriangle"). */
  name: string;
  /** Rendered square size in px or CSS length. Defaults to 24. */
  size?: number | string;
  /** Stroke width in screen px at `size`. Defaults to 1.25 (library default). */
  strokeWidth?: number;
}

/** React icon component backed by an IconMCP outline icon. Inherits `currentColor`. */
export function SvgIcon({ name, size = 24, className, strokeWidth, style, ...rest }: SvgIconProps) {
  const body = ICONMCP_BODIES[resolveIconName(name)];
  const stroke = strokeWidth ?? 1.25;
  const styles: CSSProperties = { display: 'inline-block', flex: 'none', verticalAlign: 'middle', ...style };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={Number(((stroke * 16) / Number(size) || 0.833).toFixed(3))}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ? `astryx-ic ${className}` : 'astryx-ic'}
      style={styles}
      dangerouslySetInnerHTML={{ __html: body }}
      {...rest}
    />
  );
}

export const ICONMCP_ICON_COUNT = Object.keys(ICONMCP_BODIES).length;
