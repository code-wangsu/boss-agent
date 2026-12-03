export interface MenuItem {
  key: string;
  label: string;
  path?: string;
  icon?: string;
  children?: MenuItem[];
}

export type AdminThemeName =
  | "light-blue"
  | "mint-green"
  | "omp-blue"
  | "qin-purple";
