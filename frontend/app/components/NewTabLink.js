"use client";

import { openWithProxy } from "../utils/openWithProxy";

export default function NewTabLink({
  href,
  children,
  style,
  title,
  onClick,
  ...rest
}) {
  // Render as <a> so it looks like a link, but handle click via openWithProxy
  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        if (e.defaultPrevented) return;
        openWithProxy(href);
      }}
      title={title}
      style={{
        textDecoration: "none",
        color: "inherit",
        cursor: "pointer",
        ...style
      }}
      {...rest}
    >
      {children}
    </a>
  );
}


