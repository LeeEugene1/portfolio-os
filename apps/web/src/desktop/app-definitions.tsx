import {
  BriefcaseBusiness,
  Calculator,
  FileText,
  Mail,
  Rss,
  Newspaper,
  ShoppingBag,
  Timer,
  type LucideIcon,
} from "lucide-react";
import {
  BlogApp,
  CalculatorApp,
  ContactApp,
  GeekNewsApp,
  PomodoroApp,
  PortfolioApp,
  ResumeApp,
  StoreApp,
  type AppContentProps,
} from "@/apps/app-content";

export type AppId =
  | "portfolio"
  | "store"
  | "resume"
  | "contact"
  | "calculator"
  | "pomodoro"
  | "blog"
  | "geeknews";

export type DesktopApp = {
  id: AppId;
  label: string;
  title: string;
  icon: LucideIcon;
  defaultSize: {
    width: number;
    height: number;
  };
  defaultPosition: {
    x: number;
    y: number;
  };
  content: React.ComponentType<AppContentProps>;
};

export const desktopApps: DesktopApp[] = [
  {
    id: "portfolio",
    label: "Portfolio",
    title: "Portfolio",
    icon: BriefcaseBusiness,
    defaultSize: { width: 820, height: 560 },
    defaultPosition: { x: 310, y: 30 },
    content: PortfolioApp,
  },
  {
    id: "store",
    label: "Store",
    title: "Store",
    icon: ShoppingBag,
    defaultSize: { width: 720, height: 520 },
    defaultPosition: { x: 430, y: 148 },
    content: StoreApp,
  },
  {
    id: "resume",
    label: "Resume",
    title: "Resume",
    icon: FileText,
    defaultSize: { width: 620, height: 540 },
    defaultPosition: { x: 500, y: 100 },
    content: ResumeApp,
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact",
    icon: Mail,
    defaultSize: { width: 380, height: 190 },
    defaultPosition: { x: 610, y: 190 },
    content: ContactApp,
  },
  {
    id: "calculator",
    label: "Calculator",
    title: "Calculator",
    icon: Calculator,
    defaultSize: { width: 300, height: 500 },
    defaultPosition: { x: 760, y: 84 },
    content: CalculatorApp,
  },
  {
    id: "pomodoro",
    label: "Pomodoro",
    title: "Pomodoro",
    icon: Timer,
    defaultSize: { width: 640, height: 500 },
    defaultPosition: { x: 700, y: 132 },
    content: PomodoroApp,
  },
  {
    id: "blog",
    label: "Blog",
    title: "Blog",
    icon: Rss,
    defaultSize: { width: 760, height: 620 },
    defaultPosition: { x: 410, y: 74 },
    content: BlogApp,
  },
  {
    id: "geeknews",
    label: "GeekNews",
    title: "GeekNews",
    icon: Newspaper,
    defaultSize: { width: 760, height: 560 },
    defaultPosition: { x: 440, y: 86 },
    content: GeekNewsApp,
  },
];

export const appsById = new Map(desktopApps.map((app) => [app.id, app]));
