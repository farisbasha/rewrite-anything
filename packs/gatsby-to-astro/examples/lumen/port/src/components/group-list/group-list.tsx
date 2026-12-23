// The list of lumen's tags-template.tsx and categories-template.tsx, kept as the original's JSX and rendered by React on the
// server (pack rule islands.08). React writes `{name} ({count})` as four text nodes (`<!-- -->` between them); Chrome lays out each
// text node on its own and adds their widths, so the same words written by an Astro template as one text node end 1/64 px
// earlier and the count's glyphs are drawn at another subpixel offset (PORT-LOG.md, entry 18).
import React, { type FC } from "react";

import { Link } from "@/components/link";
import { toKebabCase } from "@/utils/to-kebab-case";

interface GroupListProps {
  path: "tag" | "category";
  groups: Array<{ fieldValue: string; totalCount: number }>;
}

const GroupList: FC<GroupListProps> = ({ path, groups }) => (
  <ul>
    {groups.map((group) => (
      <li key={group.fieldValue}>
        <Link to={`/${path}/${toKebabCase(group.fieldValue)}/`}>
          {group.fieldValue} ({group.totalCount})
        </Link>
      </li>
    ))}
  </ul>
);

export { GroupList };
