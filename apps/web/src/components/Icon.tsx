import {
  Activity, Antenna, BarChart3, BookOpen, Building2, Cable, ClipboardCheck, Cpu, Database, Factory, FileText, GitBranch, GraduationCap, HardHat,
  History, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Lock, Map, MessagesSquare, Mountain, Network, Radio, RadioTower, Rocket, Satellite, Scale,
  Share2, ShieldAlert, ShieldCheck, Signal, Siren, TrendingUp, Tv, Users, Waypoints, Wifi, Circle, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Activity, Antenna, BarChart3, BookOpen, Building2, Cable, ClipboardCheck, Cpu, Database, Factory, FileText, GitBranch, GraduationCap, HardHat,
  History, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Lock, Map, MessagesSquare, Mountain, Network, Radio, RadioTower, Rocket, Satellite, Scale,
  Share2, ShieldAlert, ShieldCheck, Signal, Siren, TrendingUp, Tv, Users, Waypoints, Wifi,
};

export function Icon({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  const C = ICONS[name] ?? Circle;
  return <C size={size} className={className} aria-hidden />;
}
