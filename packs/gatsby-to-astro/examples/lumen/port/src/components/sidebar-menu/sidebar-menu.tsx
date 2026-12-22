import React, { type FC } from "react";

import { Link } from "@/components/link";

import * as styles from "./sidebar-menu.module.scss";

type SidebarMenuProps = {
  menu: Array<{
    title: string;
    url: string;
  }>;
  currentPath?: string;
};

const SidebarMenu: FC<SidebarMenuProps> = ({ menu, currentPath }) => (
  <nav className={styles.sidebarMenu}>
    <ul className={styles.list}>
      {menu.map((item) => (
        <li className={styles.item} key={item.url}>
          <Link
            to={item.url}
            className={styles.link}
            activeClassName={styles.active}
            currentPath={currentPath}
          >
            {item.title}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

export { SidebarMenu };
