import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoutLink } from "@/components/logout-link";
import { NavLink } from "@/components/nav-link";

function NavbarFrame({ children }: { children?: React.ReactNode }) {
  return (
    <nav className="navbar navbar-light">
      <div className="container">
        <Link className="navbar-brand" href="/">
          conduit
        </Link>
        <ul className="nav navbar-nav pull-xs-right">{children}</ul>
      </div>
    </nav>
  );
}

export function NavbarFallback() {
  return <NavbarFrame />;
}

export async function Navbar() {
  const user = await getCurrentUser();
  return (
    <NavbarFrame>
      <li className="nav-item">
        <NavLink href="/">Home</NavLink>
      </li>
      {user ? (
        <>
          <li className="nav-item">
            <NavLink href="/editor">New Article</NavLink>
          </li>
          <li className="nav-item">
            <LogoutLink username={user.username} />
          </li>
        </>
      ) : (
        <li className="nav-item">
          <NavLink href="/login">Sign in</NavLink>
        </li>
      )}
    </NavbarFrame>
  );
}
