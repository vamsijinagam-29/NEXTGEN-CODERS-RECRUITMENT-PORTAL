import { startLogin } from "@/const";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { publicCycleMessage } from "@/../../shared/recruitment";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Code2,
  ExternalLink,
  GraduationCap,
  Menu,
  Network,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

const pillars = [
  { icon: Code2, label: "Programming & computer skills", body: "Build practical confidence through coding, web development, and technical problem solving." },
  { icon: BrainCircuit, label: "AI & emerging technologies", body: "Explore the technologies shaping tomorrow with curiosity, responsibility, and experimentation." },
  { icon: Target, label: "Projects & research", body: "Turn questions into projects, prototypes, investigations, and measurable learning." },
  { icon: Users, label: "Future-ready learners", body: "Grow the communication, leadership, and collaboration skills that make ideas move." },
];

const responsibilities = [
  "Planning and research",
  "Academic subject development",
  "Technology development",
  "Execution planning",
  "Team coordination",
  "Preparing initiatives before execution",
];

const academicAreas = ["Mathematics", "Physical Science", "Natural Science", "Social Science", "Computer Skills", "Programming Skills", "Artificial Intelligence"];
const technologyAreas = ["Website Development", "Technical Operations", "AI-related initiatives"];
const languageAreas = ["Telugu", "English", "Hindi"];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: cycle } = trpc.public.activeCycle.useQuery();
  const isOpen = cycle?.state === "OPEN";
  const stateCopy = cycle?.publicMessage || (cycle ? publicCycleMessage(cycle.state) : "Applications are currently closed. The next opening will be announced here.");

  return (
    <div className="min-h-screen bg-[#f7fbff] text-slate-900 selection:bg-orange-200">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="container flex h-20 items-center justify-between">
          <a href="#top" className="flex items-center gap-3" aria-label="NextGen Coders home">
            <div className="flex flex-col leading-none"><span className="text-sm font-black tracking-[0.2em] text-[#123f85]">NEXTGEN</span><span className="mt-1 text-xs font-semibold tracking-[0.3em] text-[#f26b21]">CODERS</span></div>
          </a>
          <nav className={`${menuOpen ? "absolute left-4 right-4 top-20 flex" : "hidden"} flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl md:static md:flex md:flex-row md:items-center md:gap-6 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}>
            <a href="#about" className="px-2 py-2 text-sm font-semibold text-slate-600 transition hover:text-[#123f85]">About</a>
            <a href="#core-team" className="px-2 py-2 text-sm font-semibold text-slate-600 transition hover:text-[#123f85]">Core Team</a>
            <a href="#eligibility" className="px-2 py-2 text-sm font-semibold text-slate-600 transition hover:text-[#123f85]">Eligibility</a>
            <Link href="/results" className="px-2 py-2 text-sm font-semibold text-slate-600 transition hover:text-[#123f85]">Results</Link>
            <Link href="/login" className="mt-2 flex items-center justify-center rounded-full border border-[#123f85] px-4 py-2 text-sm font-semibold text-[#123f85] md:mt-0">Role sign in <ExternalLink className="ml-2 size-4" /></Link>
          </nav>
          <button className="rounded-xl p-2 md:hidden" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      <main id="top">
        <section className="relative overflow-hidden border-b border-blue-100 bg-[#0d326c] text-white">
          <div className="absolute -right-40 -top-40 size-[34rem] rounded-full bg-[#f26b21]/20 blur-3xl" />
          <div className="absolute -bottom-48 left-1/3 size-[30rem] rounded-full bg-blue-400/20 blur-3xl" />
          <div className="container relative grid gap-14 py-20 md:grid-cols-[1.05fr_.95fr] md:items-center md:py-28">
            <div>
              <Badge className="mb-7 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-white hover:bg-white/10"><span className="mr-2 size-2 rounded-full bg-[#f26b21]" /> Core Team recruitment portal</Badge>
              <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-[-0.05em] md:text-7xl">Build what comes next<span className="text-[#ff9a62]">.</span></h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-blue-100">NextGen Coders empowers future-ready learners through academic development, programming, AI, research, innovation, and project-based learning.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Button asChild size="lg" className="rounded-full bg-[#f26b21] px-7 text-white shadow-xl shadow-orange-950/20 hover:bg-[#de5c17]"><Link href={isOpen ? "/apply" : "#recruitment"}>{isOpen ? "Start your application" : "Explore the opportunity"}<ArrowRight className="ml-2 size-5" /></Link></Button><Button asChild variant="ghost" size="lg" className="rounded-full text-white hover:bg-white/10 hover:text-white"><a href="#about">Discover our approach <ChevronRight className="ml-1 size-5" /></a></Button></div>
              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-blue-100"><span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#ff9a62]" /> Student-first</span><span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#ff9a62]" /> Project-led</span><span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#ff9a62]" /> Future-focused</span></div>
            </div>
            <div className="relative"><div className="rounded-[2rem] border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-sm"><div className="rounded-[1.5rem] bg-white p-7 text-slate-900"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">The Core Team</span><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#d85c19]">2026</span></div><div className="mt-10 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#eaf2ff] p-5"><Network className="size-7 text-[#123f85]" /><p className="mt-7 text-3xl font-black text-[#123f85]">01</p><p className="mt-1 text-sm font-semibold text-slate-500">shared vision</p></div><div className="rounded-2xl bg-[#fff1e9] p-5"><ShieldCheck className="size-7 text-[#f26b21]" /><p className="mt-7 text-3xl font-black text-[#d85c19]">04</p><p className="mt-1 text-sm font-semibold text-slate-500">independent voices</p></div></div><div className="mt-4 rounded-2xl bg-slate-50 p-5"><p className="text-sm font-semibold leading-6 text-slate-600">Plan. Create. Organize. Execute — with room for academic priorities.</p></div></div></div></div>
          </div>
        </section>

        <section id="about" className="container py-24"><div className="grid gap-14 md:grid-cols-[.75fr_1.25fr] md:items-start"><div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#f26b21]">Why NextGen Coders exists</p><h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-[#123f85] md:text-5xl">Learning should feel like a launchpad.</h2></div><div className="grid gap-7 md:grid-cols-2"><p className="text-lg leading-8 text-slate-600">NextGen Coders is building a practical learning environment where academic development meets the confidence to build, ask better questions, and contribute meaningfully.</p><p className="text-lg leading-8 text-slate-600">Our mission is to help learners move from consuming technology to understanding it, shaping it, and using it to solve real problems with others.</p></div></div><div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{pillars.map(({ icon: Icon, label, body }) => <Card key={label} className="border-0 bg-white shadow-[0_20px_60px_rgba(20,63,133,0.08)]"><CardContent className="p-6"><div className="grid size-12 place-items-center rounded-2xl bg-[#eaf2ff] text-[#123f85]"><Icon className="size-6" /></div><h3 className="mt-6 font-extrabold text-slate-900">{label}</h3><p className="mt-3 text-sm leading-6 text-slate-500">{body}</p></CardContent></Card>)}</div></section>

        <section id="core-team" className="bg-white py-24"><div className="container grid gap-12 md:grid-cols-[.9fr_1.1fr] md:items-start"><div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#f26b21]">Core Team purpose</p><h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-[#123f85] md:text-5xl">Turn a shared vision into a working plan.</h2><p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Core Team members prepare the thinking, coordination, and execution foundations that help NextGen Coders initiatives move from idea to action.</p></div><div className="grid gap-3 sm:grid-cols-2">{responsibilities.map(item => <div key={item} className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-[#f7fbff] p-5"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#f26b21]" /><span className="font-semibold leading-6 text-slate-700">{item}</span></div>)}</div></div></section>

        <section id="areas" className="container py-24"><div className="max-w-2xl"><p className="text-sm font-black uppercase tracking-[0.24em] text-[#f26b21]">Areas of work</p><h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-[#123f85] md:text-5xl">Many disciplines. One future-ready direction.</h2><p className="mt-6 text-lg leading-8 text-slate-600">The opportunity is not restricted to Computer Science. Roles and questions are shaped around the work a candidate wants to contribute to.</p></div><div className="mt-12 grid gap-5 md:grid-cols-3"><Card className="border-blue-100 bg-white"><CardContent className="p-7"><GraduationCap className="size-7 text-[#123f85]" /><h3 className="mt-5 text-xl font-black text-[#123f85]">Academic</h3><div className="mt-5 flex flex-wrap gap-2">{academicAreas.map(area => <span key={area} className="rounded-full bg-[#eaf2ff] px-3 py-2 text-xs font-bold text-[#123f85]">{area}</span>)}</div></CardContent></Card><Card className="border-orange-100 bg-white"><CardContent className="p-7"><Code2 className="size-7 text-[#f26b21]" /><h3 className="mt-5 text-xl font-black text-[#123f85]">Technology</h3><div className="mt-5 flex flex-wrap gap-2">{technologyAreas.map(area => <span key={area} className="rounded-full bg-[#fff1e9] px-3 py-2 text-xs font-bold text-[#d85c19]">{area}</span>)}</div></CardContent></Card><Card className="border-slate-200 bg-white"><CardContent className="p-7"><Network className="size-7 text-[#123f85]" /><h3 className="mt-5 text-xl font-black text-[#123f85]">Languages</h3><div className="mt-5 flex flex-wrap gap-2">{languageAreas.map(area => <span key={area} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">{area}</span>)}</div><p className="mt-5 text-sm leading-6 text-slate-500">These subjects are not in the active development scope and may be planned later.</p></CardContent></Card></div></section>

        <section id="working-model" className="bg-[#0d326c] py-24 text-white"><div className="container grid gap-12 md:grid-cols-[.85fr_1.15fr] md:items-start"><div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#ff9a62]">Working model</p><h2 className="mt-4 text-4xl font-black tracking-[-0.04em] md:text-5xl">Meaningful contribution, planned around student life.</h2><p className="mt-6 text-lg leading-8 text-blue-100">Roles are assigned thoughtfully. Academic examinations, internals, and important academic periods must be respected while maintaining a dependable weekend rhythm.</p></div><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-3xl bg-white/10 p-6"><Clock3 className="size-6 text-[#ff9a62]" /><p className="mt-6 text-2xl font-black">Saturday</p><p className="mt-2 text-sm leading-6 text-blue-100">Mandatory 8 PM–10 PM meeting/work window.</p></div><div className="rounded-3xl bg-white/10 p-6"><Clock3 className="size-6 text-[#ff9a62]" /><p className="mt-6 text-2xl font-black">Sunday</p><p className="mt-2 text-sm leading-6 text-blue-100">Minimum four-hour commitment.</p></div><div className="rounded-3xl bg-white/10 p-6"><Clock3 className="size-6 text-[#ff9a62]" /><p className="mt-6 text-2xl font-black">Weekdays</p><p className="mt-2 text-sm leading-6 text-blue-100">Approximately 1–3 hours, depending on role and workload.</p></div></div></div></section>

        <section id="eligibility" className="container py-24"><div className="grid gap-12 md:grid-cols-[1fr_.9fr] md:items-start"><div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#f26b21]">Eligibility</p><h2 className="mt-4 text-4xl font-black tracking-[-0.04em] text-[#123f85] md:text-5xl">Bring curiosity, commitment, and a willingness to learn.</h2><div className="mt-7 space-y-4 text-lg leading-8 text-slate-600"><p>Applicants must have passed Class 12 and may be studying up to the second year of B.E./B.Tech or an equivalent undergraduate program.</p><p>Students from any branch are welcome, including CSE, AI & DS, ECE, EEE, Mechanical, Civil, IT, and others. Previous professional experience is not required.</p><p>CGPA may be collected where relevant, but it is not an automatic selection criterion. Skills are considered in relation to the role applied for, while commitment and availability matter across roles.</p></div></div><Card className="border-0 bg-[#fff8f3] shadow-[0_20px_60px_rgba(242,107,33,0.1)]"><CardContent className="p-8"><ShieldCheck className="size-8 text-[#f26b21]" /><h3 className="mt-5 text-2xl font-black text-[#123f85]">A transparent opportunity</h3><p className="mt-4 leading-7 text-slate-600">There is no promise of salary, stipend, employment, a permanent position, or guaranteed future opportunities. Certificates may be provided after defined requirements are successfully completed. Any future continuation is considered separately and is not guaranteed employment.</p></CardContent></Card></div></section>

        <section id="recruitment" className="bg-white py-24"><div className="container grid gap-12 md:grid-cols-[1.1fr_.9fr] md:items-center"><div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#f26b21]">Core Team Recruitment</p><h2 className="mt-4 max-w-2xl text-4xl font-black tracking-[-0.04em] text-[#123f85] md:text-5xl">One complete application. A careful, independent review.</h2><p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">The integrated application combines your personal and academic context, role interests, availability, motivation, role-specific questions, assessment questions, and suggestions in one place.</p><div className="mt-8 grid gap-4 sm:grid-cols-2"><div className="flex gap-3"><div className="mt-1 size-2 shrink-0 rounded-full bg-[#f26b21]" /><p className="text-sm leading-6 text-slate-600">The public application link is controlled by the published recruitment cycle.</p></div><div className="flex gap-3"><div className="mt-1 size-2 shrink-0 rounded-full bg-[#f26b21]" /><p className="text-sm leading-6 text-slate-600">Four independent evaluator perspectives contribute equally to the final review.</p></div></div></div><div className="rounded-[2rem] bg-[#f7fbff] p-8 ring-1 ring-blue-100"><div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-500">Current application status</span><span className={`rounded-full px-3 py-1 text-xs font-black ${isOpen ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{cycle?.state || "CLOSED"}</span></div><h3 className="mt-8 text-2xl font-black text-[#123f85]">{isOpen ? "Your point of view belongs here." : "The next opportunity starts with staying curious."}</h3><p className="mt-3 leading-7 text-slate-600">{stateCopy}</p><Button asChild disabled={!isOpen} className="mt-7 w-full rounded-full bg-[#123f85] hover:bg-[#0d326c]"><Link href={isOpen ? "/apply" : "#recruitment"}>{isOpen ? "Open application" : "Applications not open"}<ArrowRight className="ml-2 size-4" /></Link></Button></div></div></section>
      </main>
      <footer id="contact" className="border-t border-blue-100 bg-white"><div className="container flex flex-col gap-5 py-10 md:flex-row md:items-center md:justify-between"><div><div className="font-black tracking-[0.16em] text-[#123f85]">NEXTGEN CODERS</div><p className="mt-2 text-sm text-slate-500">Empowering Future-Ready Learners.</p></div><div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-slate-500"><a href="mailto:hello@nextgencoders.org" className="hover:text-[#123f85]">hello@nextgencoders.org</a><span>© 2026 NextGen Coders</span></div></div></footer>
    </div>
  );
}
