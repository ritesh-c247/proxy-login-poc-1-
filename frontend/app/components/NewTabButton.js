"use client";

import { openWithProxy } from "../utils/openWithProxy";

export default function NewTabButton({
  href,
  children,
  style,
  title,
  onClick,
  ...rest
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        openWithProxy(href);
      }}
      title={title}
      style={{
        cursor: "pointer",
        ...style
      }}
      {...rest}
    >
      {children}
    </button>
  );
}


