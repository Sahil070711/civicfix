import { Link } from 'react-router-dom';
import CivicMotivation from '../components/CivicMotivation';

const LandingPage = () => {
  const roles = [
    {
      id: 'citizen',
      title: 'Citizen',
      badge: 'Public Portal',
      description: 'Report civic issues in your neighborhood, track real-time resolution, and upvote local community problems.',
      allowPublicSignup: true,
      theme: {
        border: 'border-blue-200 hover:border-blue-400',
        bg: 'bg-white',
        badgeBg: 'bg-blue-50 text-blue-700',
        loginBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
        registerBtn: 'border border-blue-600 text-blue-600 hover:bg-blue-50',
      },
    },
    {
      id: 'authority',
      title: 'Authority',
      badge: 'Department Portal',
      description: 'Municipal officials access department complaints, assign tasks, update progress, and upload resolution proof.',
      allowPublicSignup: false,
      theme: {
        border: 'border-amber-200 hover:border-amber-400',
        bg: 'bg-white',
        badgeBg: 'bg-amber-50 text-amber-700',
        loginBtn: 'bg-amber-600 hover:bg-amber-700 text-white',
      },
    },
    {
      id: 'admin',
      title: 'Administrator',
      badge: 'System Governance',
      description: 'Supervisors and admins manage departments, oversee user accounts, inspect global analytics, and ensure quality.',
      allowPublicSignup: false,
      theme: {
        border: 'border-purple-200 hover:border-purple-400',
        bg: 'bg-white',
        badgeBg: 'bg-purple-50 text-purple-700',
        loginBtn: 'bg-purple-600 hover:bg-purple-700 text-white',
      },
    },
  ];

  return (
    <div className="max-w-6xl mx-auto py-8 sm:py-12 px-2 sm:px-4">
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-xs uppercase tracking-widest font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-full border border-primary-100">
          Civic Engagement Platform
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 mt-4 mb-4 tracking-tight">
          Welcome to <span className="text-primary-600">CivicFix</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          CivicFix bridges the gap between active citizens and municipal authorities to report, track, and resolve neighborhood hazards in real time. We empower residents to take collective ownership and make our shared streets safer, cleaner, and better for everyone.
        </p>
      </div>

      <CivicMotivation />

      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Access Your Dedicated Workspace
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Sign in to your portal below. Public registration is open to citizens only.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        {roles.map((role) => (
          <div
            key={role.id}
            className={`rounded-2xl border p-6 sm:p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${role.theme.border} ${role.theme.bg}`}
          >
            <div>
              <div className="flex justify-between items-center mb-4">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${role.theme.badgeBg}`}>
                  {role.badge}
                </span>
                <span aria-hidden="true" className="text-2xl">
                  {role.id === 'citizen' ? '👤' : role.id === 'authority' ? '🛡️' : '⚙️'}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                {role.title}
              </h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                {role.description}
              </p>
            </div>

            <div className="space-y-3 pt-6 border-t border-slate-100">
              <Link
                to={`/login/${role.id}`}
                className={`w-full block text-center py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors ${role.theme.loginBtn}`}
              >
                Login as {role.title}
              </Link>
              {role.allowPublicSignup ? (
                <Link
                  to={`/register/${role.id}`}
                  className={`w-full block text-center py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors ${role.theme.registerBtn}`}
                >
                  Register as {role.title}
                </Link>
              ) : (
                <p className="text-center text-xs text-slate-500 py-2">
                  Provisioned by System Administrator
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LandingPage;
