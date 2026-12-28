/**
 * ==========================================================
 * components/PortalLayout.jsx
 * ----------------------------------------------------------
 * Shared layout for the sign-in screens (student + admin).
 * The backdrop matches the landing page hero: the same warm
 * "sand" background (dark navy in dark mode), a soft brand
 * circle, and the same playful starburst / diamond / dot.
 * ==========================================================
 */

import ThemeToggle from "../learn/components/ThemeToggle";

const PortalLayout = ({ children }) => {

  return (

    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-sand px-5 py-6 sm:px-8">

      {/* Landing-page style backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">

        {/* big soft brand circle, like the hero artwork */}
        <div className="absolute -bottom-40 -right-32 h-[30rem] w-[30rem] rounded-full bg-gradient-to-br from-accent via-brand to-info opacity-[.14] sm:-right-20 sm:h-[38rem] sm:w-[38rem]" />

        {/* playful shapes (same as the landing hero) */}
        <svg
          className="spin-slow absolute left-[7%] top-[12%] w-10 text-pop sm:w-14"
          viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"
        >
          <path d="M24 3v11M24 34v11M3 24h11M34 24h11M9 9l8 8M31 31l8 8M39 9l-8 8M17 31l-8 8" />
        </svg>
        <span className="float-b absolute right-[9%] top-[20%] h-5 w-5 rotate-45 rounded-[4px] border-[3px] border-warm" style={{ "--r": "3deg" }} />
        <span className="float-c absolute bottom-[16%] left-[9%] h-4 w-4 rounded-full bg-violet" style={{ "--r": "-3deg" }} />

      </div>

      <div className="flex justify-end">
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center py-6">

        <div className="route-fade flex w-full flex-1 items-center justify-center">
          {children}
        </div>

      </main>

      <footer className="mt-4 text-center text-sm text-faint">

        © 2026 Lumenre

      </footer>

    </div>

  );

};

export default PortalLayout;