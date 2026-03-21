import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Settings, 
  DollarSign, 
  Users, 
  XCircle, 
  CheckCircle2, 
  FileText, 
  CheckSquare, 
  Receipt, 
  MessageSquare,
  ShieldAlert, // using as logo placeholder
  Globe
} from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="bg-primary text-white p-1.5 rounded-lg">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl tracking-tight">School OS</span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Features</a>
              <a href="#why" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Why</a>
              <a href="#about" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">About</a>
              <Link to="/setup" className="bg-primary hover:bg-primary/90 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-16 md:pt-32 md:pb-24 overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl">
          <div className="absolute top-[20%] right-[10%] w-[500px] h-[500px] rounded-full bg-blue-50/50 blur-3xl pointer-events-none" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-semibold uppercase tracking-wider mb-6">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                Now available for Early Access
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
                The Operating System for <span className="text-primary">Modern Schools</span>
              </h1>
              <p className="text-lg text-slate-500 mb-8 leading-relaxed max-w-lg">
                Manage students, staff, academics, and finances in one unified platform. Designed for efficiency, built for impact.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <Link to="/setup" className="bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-xl text-base font-semibold shadow-lg shadow-primary/25 transition-all flex justify-center items-center">
                  Get Started
                </Link>
                <Link to="/login" className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-8 py-3.5 rounded-xl text-base font-semibold transition-all flex justify-center items-center gap-2">
                  <Globe className="w-5 h-5 text-slate-400" />
                  Sign In
                </Link>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <div className="flex -space-x-2">
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="https://i.pravatar.cc/100?img=1" alt="" />
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="https://i.pravatar.cc/100?img=2" alt="" />
                  <img className="w-8 h-8 rounded-full border-2 border-white" src="https://i.pravatar.cc/100?img=3" alt="" />
                </div>
                <p>Trusted by 500+ educators</p>
              </div>
            </div>

            {/* Hero Mockup Graphic */}
            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              <div className="rounded-2xl bg-white shadow-2xl shadow-slate-200 border border-slate-100 overflow-hidden transform rotate-2 hover:rotate-0 transition-transform duration-500">
                <div className="bg-slate-50 border-b border-slate-100 px-4 py-3 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-green-400" />
                </div>
                <div className="p-6 space-y-6 bg-slate-50">
                  <div className="h-8 bg-slate-200 rounded-lg w-1/3 mb-4" />
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                      <div className="h-4 bg-blue-100 rounded w-1/2 mb-2" />
                      <div className="h-8 bg-slate-100 rounded w-full" />
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                      <div className="h-4 bg-green-100 rounded w-1/2 mb-2" />
                      <div className="h-8 bg-slate-100 rounded w-full" />
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                      <div className="h-4 bg-purple-100 rounded w-1/2 mb-2" />
                      <div className="h-8 bg-slate-100 rounded w-full" />
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm mt-6">
                    <div className="h-4 bg-slate-100 rounded w-1/4 mb-6" />
                    <div className="flex items-end gap-2 h-32 mt-4">
                      <div className="w-full bg-slate-100 rounded-t-sm h-[40%]" />
                      <div className="w-full bg-blue-200 rounded-t-sm h-[60%]" />
                      <div className="w-full bg-slate-100 rounded-t-sm h-[30%]" />
                      <div className="w-full bg-blue-500 rounded-t-sm h-[80%]" />
                      <div className="w-full bg-slate-100 rounded-t-sm h-[50%]" />
                      <div className="w-full bg-slate-100 rounded-t-sm h-[20%]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted By Logos */}
      <section className="py-10 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-6">Trusted by innovative schools worldwide</p>
          <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-60 grayscale">
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700">
              <ShieldAlert className="w-6 h-6" /> EduCorp
            </div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700">
              <Globe className="w-6 h-6" /> ScholarPath
            </div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700">
              <FileText className="w-6 h-6" /> BrightMind
            </div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700">
              <ShieldCheck className="w-6 h-6" /> Heritage Acad
            </div>
          </div>
        </div>
      </section>

      {/* Why School OS */}
      <section className="py-24 bg-slate-50" id="why">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why School OS?</h2>
            <p className="text-lg text-slate-500">Designed for operational excellence and trust. We simplify the complex world of school administration.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 mb-6">
                <Settings className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Operational Efficiency</h3>
              <p className="text-slate-500 leading-relaxed">Streamline daily tasks and reduce administrative overhead. Automate attendance, scheduling, and staff management.</p>
            </div>
            
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center text-green-600 mb-6">
                <DollarSign className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Financial Transparency</h3>
              <p className="text-slate-500 leading-relaxed">Track every cent with automated fee management and reporting. Generate financial statements with a single click.</p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 mb-6">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Parent Trust</h3>
              <p className="text-slate-500 leading-relaxed">Build stronger relationships with real-time updates for parents. Share grades, events, and announcements instantly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section className="py-24" id="about">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-6">
                Move beyond spreadsheets and <span className="text-red-500 relative inline-block">
                  paper records
                  <svg className="absolute w-full h-3 -bottom-1 left-0 text-red-200" viewBox="0 0 100 10" preserveAspectRatio="none">
                    <path d="M0 5 Q 50 10 100 5" fill="none" stroke="currentColor" strokeWidth="3" />
                  </svg>
                </span>
              </h2>
              <p className="text-lg text-slate-500 mb-10">
                Replace chaos with clarity. School OS solves your biggest pain points by digitizing your entire workflow.
              </p>

              <div className="space-y-4">
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 flex items-start gap-4">
                  <XCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-slate-800">The Old Way: Paper Chaos</h4>
                    <p className="text-slate-500 text-sm mt-1">Lost records, manual errors, filing cabinets, and hours of searching.</p>
                  </div>
                </div>
                
                <div className="bg-blue-50 rounded-xl p-5 border border-blue-100 flex items-start gap-4">
                  <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-primary">The School OS Way: Digital Clarity</h4>
                    <p className="text-blue-700/80 text-sm mt-1">Secure digital profiles, automated grading, instant search, and cloud backups.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-100 to-emerald-50 rounded-3xl transform rotate-3 scale-105" />
              <div className="relative rounded-3xl overflow-hidden shadow-xl">
                <img 
                  src="https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=800" 
                  alt="Educator using laptop" 
                  className="w-full object-cover h-[500px]"
                />
                <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur rounded-xl p-4 shadow-lg border border-white/20">
                  <div className="flex items-center gap-3 mb-2">
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    <span className="font-semibold text-sm">System Online</span>
                  </div>
                  <p className="text-xs text-slate-500">"We saved 20 hours a week on administrative tasks."</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Features */}
      <section className="py-24 bg-slate-50" id="features">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold tracking-wider uppercase text-primary bg-blue-100 px-3 py-1 rounded-full mb-4 inline-block">Features</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to run a modern school</h2>
            <p className="text-lg text-slate-500">Powerful tools built specifically for educators, administrators, and staff.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex gap-6">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2">Student Records</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Comprehensive digital profiles for every student. Track medical history, attendance, and disciplinary records in one secure place.</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex gap-6">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                <CheckSquare className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2">Automated Grading</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Generate report cards and transcripts in seconds. Teachers can input marks easily, and the system calculates GPA automatically.</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex gap-6">
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center text-green-600 shrink-0">
                <Receipt className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2">Fee Management</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Automated invoicing, tracking, and receipt generation. Send reminders to parents and track outstanding payments effortlessly.</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex gap-6">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2">Parent Communication</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Instant SMS and app alerts to keep parents informed. Send emergency notifications or daily updates with a single click.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-primary rounded-3xl p-10 md:p-16 text-center text-white relative overflow-hidden shadow-2xl shadow-primary/30">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3" />
            
            <div className="relative z-10">
              <h2 className="text-3xl md:text-5xl font-bold mb-6">Ready to modernize your school?</h2>
              <p className="text-blue-100 text-lg md:text-xl mb-10 max-w-2xl mx-auto">
                Join hundreds of forward-thinking schools that have switched to School OS. Start your free trial today.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Link to="/setup" className="bg-white text-primary hover:bg-slate-50 px-8 py-4 rounded-xl text-base font-bold shadow-lg transition-colors">
                  Get Started Free
                </Link>
                <Link to="/login" className="bg-primary/50 text-white border border-white/20 hover:bg-white/10 px-8 py-4 rounded-xl text-base font-bold transition-colors">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12 md:py-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 lg:col-span-2">
              <div className="flex items-center gap-2 text-white mb-6">
                <div className="bg-primary text-white p-1 rounded-md">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="font-bold text-xl tracking-tight">School OS</span>
              </div>
              <p className="text-slate-400 text-sm max-w-xs mb-6">
                The complete operating system for modern education. Building the future of learning in emerging markets.
              </p>
              <div className="flex gap-4">
                <a href="#" className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-primary transition-colors hover:text-white">
                  <Globe className="w-4 h-4" />
                </a>
                <a href="#" className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-primary transition-colors hover:text-white">
                  <MessageSquare className="w-4 h-4" />
                </a>
                <a href="#" className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-primary transition-colors hover:text-white">
                  <Users className="w-4 h-4" />
                </a>
              </div>
            </div>
            
            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Integrations</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Changelog</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Resources</h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API Reference</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Community</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
            <p>&copy; {new Date().getFullYear()} School OS Inc. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
