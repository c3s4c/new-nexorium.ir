// Admin icon components — every icon comes from IconMCP (see src/shared/iconmcp.tsx).
// Names mirror the previous icon API so call sites only change their import path.
import { SvgIcon, type SvgIconProps } from '../shared/iconmcp';

export type AdminIconProps = Omit<SvgIconProps, 'name'>;

function make(name: string, displayName: string) {
  function IconComponent(props: AdminIconProps) {
    return <SvgIcon name={name} {...props} />;
  }
  IconComponent.displayName = displayName;
  return IconComponent;
}

export const Activity = make('activity', 'Activity');
export const AlertTriangle = make('alert', 'AlertTriangle');
export const Archive = make('archive', 'Archive');
export const ArrowRight = make('arrow-right', 'ArrowRight');
export const Bold = make('bold', 'Bold');
export const Check = make('check', 'Check');
export const CheckCheck = make('delivery-ticks', 'CheckCheck');
export const CheckCircle2 = make('circle-check', 'CheckCircle2');
export const ChevronLeft = make('chevron-left', 'ChevronLeft');
export const ChevronRight = make('chevron-right', 'ChevronRight');
export const Code = make('code', 'Code');
export const Columns2 = make('columns-2', 'Columns2');
export const Copy = make('copy', 'Copy');
export const ExternalLink = make('external-link', 'ExternalLink');
export const Eye = make('eye', 'Eye');
export const EyeOff = make('eye-off', 'EyeOff');
export const FilePenLine = make('file-edit', 'FilePenLine');
export const FilePlus2 = make('file-plus', 'FilePlus2');
export const FileText = make('file-text', 'FileText');
export const FolderKanban = make('kanban', 'FolderKanban');
export const FolderPlus = make('folder-plus', 'FolderPlus');
export const Globe = make('globe', 'Globe');
export const Heading2 = make('heading-2', 'Heading2');
export const Heading3 = make('heading-3', 'Heading3');
export const ImageOff = make('image-off', 'ImageOff');
export const ImagePlus = make('image-plus', 'ImagePlus');
export const Images = make('gallery-horizontal', 'Images');
export const Inbox = make('inbox-tray', 'Inbox');
export const Info = make('info', 'Info');
export const Italic = make('italic', 'Italic');
export const KeyRound = make('key', 'KeyRound');
export const Laptop = make('laptop', 'Laptop');
export const LayoutDashboard = make('layout-dashboard', 'LayoutDashboard');
export const Link = make('link', 'Link');
export const Link2 = make('link', 'Link2');
export const List = make('list', 'List');
export const ListOrdered = make('list-ordered', 'ListOrdered');
export const Loader2 = make('loader', 'Loader2');
export const LogIn = make('log-in', 'LogIn');
export const LogOut = make('log-out', 'LogOut');
export const Mail = make('mail', 'Mail');
export const Menu = make('menu', 'Menu');
export const Minus = make('minus', 'Minus');
export const Package = make('box', 'Package');
export const Pencil = make('edit', 'Pencil');
export const Phone = make('phone-call', 'Phone');
export const Plus = make('plus', 'Plus');
export const Quote = make('quote', 'Quote');
export const RefreshCw = make('refresh', 'RefreshCw');
export const Save = make('save', 'Save');
export const Search = make('search', 'Search');
export const Settings = make('settings', 'Settings');
export const ShieldCheck = make('shield-check', 'ShieldCheck');
export const Sparkles = make('sparkles', 'Sparkles');
export const Star = make('star', 'Star');
export const Table = make('table', 'Table');
export const Tags = make('tag', 'Tags');
export const Trash2 = make('trash', 'Trash2');
export const Upload = make('upload', 'Upload');
export const User = make('user', 'User');
export const UserCog = make('user-cog', 'UserCog');
export const X = make('close', 'X');
export const XCircle = make('x-circle', 'XCircle');
