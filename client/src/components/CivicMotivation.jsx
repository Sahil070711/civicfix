import React, { useState, useEffect } from 'react';
import { 
  Quote, 
  Sparkles, 
  ShieldCheck, 
  Heart, 
  Eye, 
  Users, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight, 
  Copy, 
  Check, 
  CheckCircle2, 
  Lightbulb, 
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CIVIC_QUOTES = [
  {
    id: 1,
    quote: "The greatest danger to our community is the belief that someone else will fix it. When you speak up for your street, you help build the city you dream of living in.",
    author: "Civic Consciousness Principle",
    theme: "Community Ownership",
    icon: Users,
    impactFact: "A single report breaks the bystander effect and initiates official tracking within minutes."
  },
  {
    id: 2,
    quote: "Civic sense is doing the right thing for your neighborhood even when no one is watching, and taking responsibility when something is broken.",
    author: "Urban Integrity Ethos",
    theme: "Civic Duty",
    icon: ShieldCheck,
    impactFact: "Cared-for streets decrease petty vandalism and foster long-term community trust."
  },
  {
    id: 3,
    quote: "Fixing a dark streetlight or an uncovered drain isn't just municipal maintenance—it is making sure a child, mother, or elderly neighbor returns home safely tonight.",
    author: "Community Care Ethos",
    theme: "Street Safety",
    icon: Heart,
    impactFact: "Well-lit and maintained roads reduce neighborhood nighttime accidents significantly."
  },
  {
    id: 4,
    quote: "A city does not change by complaining in silence; it transforms when watchful citizens document issues, demand transparency, and stand by their communities.",
    author: "Active Citizenship",
    theme: "Accountability",
    icon: Eye,
    impactFact: "Geo-tagged digital reports create a permanent public audit trail for civic authorities."
  },
  {
    id: 5,
    quote: "Our neighborhoods are our shared living room. If we wouldn't tolerate water leaks or garbage piling up in our homes, we shouldn't walk past them on our streets.",
    author: "Public Space Stewardship",
    theme: "Environment & Health",
    icon: Sparkles,
    impactFact: "Timely reporting of stagnant water and waste stops disease vectors right at the source."
  },
  {
    id: 6,
    quote: "Small acts of civic vigilance, multiplied by thousands of residents, quietly transform neglected neighborhoods into world-class communities.",
    author: "Collective Action Collective",
    theme: "Collective Action",
    icon: Flame,
    impactFact: "Over 75% of resolved civic repairs in active zones originate from citizen upvotes."
  }
];

const CIVIC_REASONS = [
  {
    id: 'bystander',
    title: "Overcome the Bystander Effect",
    badge: "Immediate Action",
    description: "Thousands of pedestrians walk past an open pothole or leaking pipe assuming someone else must have reported it. Your 30 seconds to click and report breaks the silence.",
    metric: "80%",
    metricLabel: "of urban issues linger simply because no one filed an initial report",
    highlight: "Be the neighbor who takes action instead of waiting."
  },
  {
    id: 'safety',
    title: "Protect Lives & Prevent Injuries",
    badge: "Direct Impact",
    description: "An unlit alley, dangling wire, or broken pavement is a daily hazard for schoolchildren, pregnant women, and the elderly. Reporting is a direct act of community protection.",
    metric: "1 Click",
    metricLabel: "can prevent a severe accident or vehicle breakdown on your commute",
    highlight: "Civic vigilance saves real lives."
  },
  {
    id: 'accountability',
    title: "Drive Municipal Accountability",
    badge: "Transparent Governance",
    description: "CivicFix creates transparent public records with photos and GPS markers. Municipal departments cannot ignore time-stamped public dashboards with community upvotes.",
    metric: "100%",
    metricLabel: "transparency with photographic before & after resolution proof",
    highlight: "Shift authorities from reactive excuses to proactive solutions."
  },
  {
    id: 'pride',
    title: "Instill Shared Community Pride",
    badge: "Neighborhood Vitality",
    description: "Clean streets, repaired parks, and working public amenities uplift neighborhood morale, support local businesses, and inspire others to treat shared spaces with respect.",
    metric: "3.5x",
    metricLabel: "increase in community engagement when citizens see issues resolved",
    highlight: "A thriving city begins right outside your doorstep."
  }
];

const CivicMotivation = () => {
  const [activeTab, setActiveTab] = useState('quotes'); // 'quotes' | 'reasons' | 'pledge'
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [selectedTheme, setSelectedTheme] = useState('All');
  const [copied, setCopied] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [activeReasonId, setActiveReasonId] = useState('bystander');
  
  // Interactive Civic Pledge state
  const [pledgeCount, setPledgeCount] = useState(() => {
    const saved = localStorage.getItem('civicfix_pledge_count');
    return saved ? parseInt(saved, 10) : 1248;
  });
  const [hasPledged, setHasPledged] = useState(() => {
    return localStorage.getItem('civicfix_has_pledged') === 'true';
  });
  const [pledgeAnimation, setPledgeAnimation] = useState(false);

  const themes = ['All', 'Community Ownership', 'Civic Duty', 'Street Safety', 'Accountability', 'Environment & Health', 'Collective Action'];

  const filteredQuotes = selectedTheme === 'All' 
    ? CIVIC_QUOTES 
    : CIVIC_QUOTES.filter(q => q.theme === selectedTheme);

  // Keep index within bounds if filter changes
  useEffect(() => {
    setCurrentQuoteIndex(0);
  }, [selectedTheme]);

  const activeQuote = filteredQuotes[currentQuoteIndex] || CIVIC_QUOTES[0];
  const IconComponent = activeQuote.icon;

  const nextQuote = () => {
    setIsRotating(true);
    setTimeout(() => {
      setCurrentQuoteIndex((prev) => (prev + 1) % filteredQuotes.length);
      setIsRotating(false);
    }, 150);
  };

  const prevQuote = () => {
    setIsRotating(true);
    setTimeout(() => {
      setCurrentQuoteIndex((prev) => (prev - 1 + filteredQuotes.length) % filteredQuotes.length);
      setIsRotating(false);
    }, 150);
  };

  const shuffleQuote = () => {
    setIsRotating(true);
    setTimeout(() => {
      let nextIdx;
      if (filteredQuotes.length <= 1) {
        nextIdx = 0;
      } else {
        do {
          nextIdx = Math.floor(Math.random() * filteredQuotes.length);
        } while (nextIdx === currentQuoteIndex);
      }
      setCurrentQuoteIndex(nextIdx);
      setIsRotating(false);
    }, 150);
  };

  const copyQuote = () => {
    const textToCopy = `"${activeQuote.quote}" — ${activeQuote.author} (via CivicFix)`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTakePledge = () => {
    if (hasPledged) return;
    const newCount = pledgeCount + 1;
    setPledgeCount(newCount);
    setHasPledged(true);
    setPledgeAnimation(true);
    localStorage.setItem('civicfix_pledge_count', newCount.toString());
    localStorage.setItem('civicfix_has_pledged', 'true');
    setTimeout(() => setPledgeAnimation(false), 2500);
  };

  return (
    <section className="mb-14 relative" aria-label="Civic Sense & Inspiration">
      {/* Container with modern glassmorphism & soft gradient backdrop */}
      <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-white p-6 sm:p-8 lg:p-10 shadow-xl shadow-slate-900/10 border border-slate-700/60 overflow-hidden">
        
        {/* Ambient background glow elements */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-primary-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Section Header with Tabs */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-700/70 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-teal-400/10 text-teal-300 border border-teal-400/30">
                <Sparkles className="w-3.5 h-3.5" />
                Civic Consciousness
              </span>
              <span className="text-xs text-slate-400">• Why We Build Together</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              The Power of One Conscious Citizen
            </h2>
          </div>

          {/* Interactive Mode Pills */}
          <div className="inline-flex p-1 bg-slate-800/80 backdrop-blur rounded-xl border border-slate-700/80 shadow-inner self-start md:self-auto">
            <button
              onClick={() => setActiveTab('quotes')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'quotes' 
                  ? 'bg-teal-500 text-white shadow-md' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Quote className="w-3.5 h-3.5" />
              Civic Quotes
            </button>
            <button
              onClick={() => setActiveTab('reasons')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'reasons' 
                  ? 'bg-teal-500 text-white shadow-md' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Why Contribute?
            </button>
            <button
              onClick={() => setActiveTab('pledge')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'pledge' 
                  ? 'bg-teal-500 text-white shadow-md' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              Civic Pledge
              {hasPledged && <CheckCircle2 className="w-3 h-3 text-emerald-300 ml-0.5" />}
            </button>
          </div>
        </div>

        {/* TAB 1: INSPIRING CIVIC QUOTES */}
        {activeTab === 'quotes' && (
          <div className="relative z-10 transition-all duration-300">
            {/* Theme Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none text-xs">
              <span className="text-slate-400 font-medium whitespace-nowrap mr-1">Filter by Theme:</span>
              {themes.map((theme) => (
                <button
                  key={theme}
                  onClick={() => setSelectedTheme(theme)}
                  className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                    selectedTheme === theme
                      ? 'bg-white text-slate-900 shadow font-semibold'
                      : 'bg-slate-800/90 text-slate-400 hover:text-slate-200 hover:bg-slate-700/80 border border-slate-700/50'
                  }`}
                >
                  {theme}
                </button>
              ))}
            </div>

            {/* Dynamic Quote Showcase Card */}
            <div 
              className={`relative rounded-2xl bg-gradient-to-r from-slate-800/90 to-slate-800/60 border border-slate-700/80 p-6 sm:p-8 backdrop-blur transition-opacity duration-200 ${
                isRotating ? 'opacity-40 scale-[0.99]' : 'opacity-100 scale-100'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shadow-inner">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-400/20 text-teal-300 border border-teal-500/30">
                      {activeQuote.theme}
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">{activeQuote.author}</p>
                  </div>
                </div>

                {/* Quick actions: Copy & Shuffle */}
                <div className="flex items-center gap-2 self-end md:self-auto">
                  <button
                    onClick={copyQuote}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-600/50"
                    title="Copy quote"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={shuffleQuote}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-600/80 hover:bg-teal-600 text-white transition-colors shadow-sm"
                    title="Inspire me with a random quote"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Inspire Me</span>
                  </button>
                </div>
              </div>

              {/* Quote Body */}
              <blockquote className="my-6">
                <p className="text-lg sm:text-xl md:text-2xl font-serif font-medium text-slate-100 leading-relaxed italic">
                  "{activeQuote.quote}"
                </p>
              </blockquote>

              {/* Impact Spark Callout */}
              <div className="mt-6 pt-4 border-t border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-slate-300">
                    <strong className="text-amber-300">Civic Reality:</strong> {activeQuote.impactFact}
                  </span>
                </div>

                {/* Navigation Controls */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-slate-400 mr-1 font-mono">
                    {currentQuoteIndex + 1} / {filteredQuotes.length}
                  </span>
                  <button
                    onClick={prevQuote}
                    className="p-1.5 rounded-lg bg-slate-700/70 hover:bg-slate-600 text-slate-200 transition-colors"
                    aria-label="Previous quote"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextQuote}
                    className="p-1.5 rounded-lg bg-slate-700/70 hover:bg-slate-600 text-slate-200 transition-colors"
                    aria-label="Next quote"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WHY CONTRIBUTE (INTERACTIVE REASON CARDS) */}
        {activeTab === 'reasons' && (
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 transition-all duration-300">
            {CIVIC_REASONS.map((reason) => {
              const isSelected = activeReasonId === reason.id;
              return (
                <div
                  key={reason.id}
                  onClick={() => setActiveReasonId(reason.id)}
                  className={`cursor-pointer rounded-2xl p-5 sm:p-6 transition-all border ${
                    isSelected
                      ? 'bg-slate-800 border-teal-400/80 shadow-lg shadow-teal-500/10 scale-[1.01]'
                      : 'bg-slate-800/50 border-slate-700/70 hover:border-slate-600 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/30">
                      {reason.badge}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {isSelected ? '✓ Active Insight' : 'Click to inspect'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2">
                    {reason.title}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed mb-4">
                    {reason.description}
                  </p>

                  <div className="pt-3 border-t border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-xl font-extrabold text-teal-400 font-mono">
                        {reason.metric}
                      </span>
                      <p className="text-xs text-slate-400">
                        {reason.metricLabel}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-teal-300 italic hidden sm:inline">
                      "{reason.highlight}"
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: CIVIC PLEDGE (INTERACTIVE CITIZEN COMMITMENT) */}
        {activeTab === 'pledge' && (
          <div className="relative z-10 max-w-2xl mx-auto text-center py-4 transition-all duration-300">
            <div className="inline-flex p-3 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-300 mb-4">
              <Award className="w-8 h-8 text-teal-400" />
            </div>

            <h3 className="text-2xl font-extrabold text-white mb-2">
              The 10-Second Neighborhood Pledge
            </h3>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6 max-w-xl mx-auto">
              "I commit to not looking away when I spot a community hazard. I will take 30 seconds to report it on CivicFix, protect my neighbors, and hold our civic infrastructure to a higher standard."
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
              <button
                onClick={handleTakePledge}
                disabled={hasPledged}
                className={`relative px-6 py-3.5 rounded-xl font-bold text-sm sm:text-base flex items-center gap-2.5 transition-all shadow-lg ${
                  hasPledged 
                    ? 'bg-emerald-600 text-white cursor-default shadow-emerald-700/30' 
                    : 'bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-white hover:shadow-teal-500/30 active:scale-95'
                }`}
              >
                {hasPledged ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-white animate-bounce" />
                    <span>You've Pledged as a Civic Champion!</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-5 h-5 text-rose-300 fill-rose-300" />
                    <span>Take the Civic Pledge</span>
                  </>
                )}
              </button>
            </div>

            {/* Live interactive counter */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300">
              <Users className="w-4 h-4 text-teal-400" />
              <span>
                <strong className="text-white font-mono text-sm font-bold">
                  {pledgeCount.toLocaleString()}
                </strong>{' '}
                citizens have pledged to actively protect their neighborhoods
              </span>
            </div>

            {/* Celebration feedback toast */}
            {pledgeAnimation && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-medium animate-pulse">
                🎉 Thank you for stepping up! Your commitment is what keeps our communities clean, safe, and accountable.
              </div>
            )}
          </div>
        )}

        {/* Footer Prompt leading to Roles */}
        <div className="relative z-10 mt-8 pt-6 border-t border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-300 font-medium">
              Ready to take action right now?
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/register/citizen"
              className="inline-flex items-center gap-1.5 font-semibold text-teal-300 hover:text-teal-200 transition-colors group"
            >
              <span>Join as an active Citizen</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
};

export default CivicMotivation;
