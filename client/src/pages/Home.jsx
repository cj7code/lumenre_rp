/**
 * ==========================================================
 * pages/Home.jsx
 * ----------------------------------------------------------
 * Public landing page. One welcome for results, quizzes and
 * notes. Signed-in users are sent straight to their area.
 * Administrator login is intentionally not linked here.
 * ==========================================================
 */

import { useContext } from "react";
import { Link, Navigate } from "react-router-dom";

import PortalLayout from "../components/PortalLayout";
import Logo from "../learn/components/Logo";
import Icon from "../learn/components/Icon";
import { StudentAuthContext } from "../context/StudentAuthContext";
import { AdminAuthContext } from "../context/AdminAuthContext";

const FEATURES = [
  { icon: "medal", tone: "bg-good-soft text-good", title: "Results", text: "View your released result slips securely." },
  { icon: "quiz", tone: "bg-brand-soft text-brand-strong", title: "Practice quizzes", text: "Test yourself, build streaks and climb the leaderboard." },
  { icon: "note", tone: "bg-violet-soft text-violet", title: "Study notes", text: "Read notes, slides and handouts from your instructors." },
];

const Home = () => {

  const { student } = useContext(StudentAuthContext);
  const { adminToken } = useContext(AdminAuthContext);

  if (student) return <Navigate to="/student" replace />;
  if (adminToken) return <Navigate to="/admin" replace />;

  return (

    <PortalLayout>

      <div className="grid w-full max-w-6xl items-center gap-12 md:grid-cols-2">

        {/* Branding */}
        <div className="text-center md:text-left">

          <Logo size={44} />

          <h1 className="mt-8 font-display text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl">
            Your results, quizzes and notes in one place.
          </h1>

          <p className="mt-4 max-w-lg text-lg text-muted md:mx-0 mx-auto">
            Sign in with your student details to see your results, keep practising and catch up on notes.
          </p>

          <ul className="mt-8 space-y-3 stagger">
            {FEATURES.map((f) => (
              <li key={f.title} className="card flex items-center gap-4 p-4 text-left">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${f.tone}`}>
                  <Icon name={f.icon} size={22} />
                </span>
                <div>
                  <p className="font-semibold text-ink">{f.title}</p>
                  <p className="text-sm text-muted">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>

        </div>

        {/* Sign in */}
        <div className="flex items-center justify-center">

          <div className="card w-full max-w-md p-8 sm:p-10 shadow-lift">

            <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <Icon name="user" size={28} />
            </span>

            <h2 className="text-center font-display text-3xl font-bold text-ink">
              Student Portal
            </h2>

            <p className="mt-2 text-center text-muted">
              Sign in using your student details.
            </p>

            <Link to="/student/login" className="btn-primary mt-8 w-full !py-3">
              Student Login
            </Link>

            <p className="mt-5 text-center text-sm text-muted">
              Curious first?{" "}
              <Link to="/learn/welcome" className="font-semibold text-brand-strong hover:underline">
                Explore quizzes
              </Link>
            </p>

          </div>

        </div>

      </div>

    </PortalLayout>

  );

};

export default Home;