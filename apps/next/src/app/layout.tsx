import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Navbar, NavbarFallback } from "@/components/navbar";

export const metadata: Metadata = {
  title: "Conduit",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Lora:wght@400;700&family=Source+Sans+Pro:wght@300;400;600;700&display=swap"
        />
        <link rel="stylesheet" href="/conduit.css" />
      </head>
      <body>
        <Suspense fallback={<NavbarFallback />}>
          <Navbar />
        </Suspense>
        {children}
        <footer>
          <div className="container">
            <Link href="/" className="logo-font">
              conduit
            </Link>
            <span className="attribution">An interactive learning project. Code &amp; design licensed under MIT.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
