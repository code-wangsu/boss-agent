import type { MenuItem } from "@/types/menu";

/**
 * 后台管理系统菜单树：
 * 1. 系统管理：文件管理、用户管理、字典管理、角色管理
 * 2. 产品管理：产品列表
 */
export const ADMIN_MENUS: MenuItem[] = [
  {
    key: "system",
    label: "系统管理",
    icon: "Setting",
    children: [
      {
        key: "system-files",
        label: "文件管理",
        path: "/system/files",
        icon: "FolderOpened",
      },
      {
        key: "system-users",
        label: "用户管理",
        path: "/system/users",
        icon: "User",
      },
      {
        key: "system-dicts",
        label: "字典管理",
        path: "/system/dicts",
        icon: "Collection",
      },
      {
        key: "system-roles",
        label: "角色管理",
        path: "/system/roles",
        icon: "Avatar",
      },
    ],
  },
  {
    key: "product",
    label: "产品管理",
    icon: "Goods",
    children: [
      {
        key: "product-list",
        label: "产品列表",
        path: "/product/list",
        icon: "Tickets",
      },
    ],
  },
];
