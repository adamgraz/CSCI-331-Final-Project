import { Suspense } from "react";
import "./globals.css";
import Navigation from "./components/Navigation";
import UserMenu from "./components/UserMenu";

export const metadata = {
  title: "Application and Project Tracker",
  description: "Track job applications, projects, and the skills that connect them",
};

// Shared layout and navigation (Section C).
// Pages read the database on every request, so they render inside Suspense, which
// shows the fallback while their data loads.
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navigation
          userMenu={
            <span className="user-menu">
              <Suspense fallback={null}>
                <UserMenu />
              </Suspense>
            </span>
          }
        />
        <main>
          <Suspense fallback={<p>Loading...</p>}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
