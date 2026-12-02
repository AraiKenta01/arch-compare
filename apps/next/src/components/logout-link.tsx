"use client";

import { useTransition } from "react";
import { logout } from "@/actions/auth";

// GET ではログアウトしない。Server Action は POST で送られ、Next.js が Origin を検証する(CSRF対策)
export function LogoutLink({ username }: { username: string }) {
  const [, startTransition] = useTransition();
  return (
    <a
      className="nav-link"
      href="#"
      onClick={(event) => {
        event.preventDefault();
        startTransition(() => logout());
      }}
    >
      Sign out ({username})
    </a>
  );
}
