import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";

type Role = "Founder" | "FPTM" | "FPTM-RamyaSree" | "FPTM-Akash" | "Super Admin";
const roles: Array<{ value: Role; label: string; subtitle: string }> = [
  { value: "Founder", label: "Founder", subtitle: "Vamsi Jinagam" },
  { value: "FPTM", label: "FPTM", subtitle: "Team Members" },
  { value: "FPTM-RamyaSree", label: "FPTM · Ramya Sree", subtitle: "Ramya Sree" },
  { value: "FPTM-Akash", label: "FPTM · Akash", subtitle: "Akash" },
  { value: "Super Admin", label: "Super Admin", subtitle: "" },
];

export default function RoleLogin() {
  const [, setLocation] = useLocation();
  const [role, setRole] = useState<Role>("Founder");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const login = trpc.auth.roleLogin.useMutation({ onSuccess: result => { toast.success(`Signed in as ${result.role}`); setLocation(result.redirect); }, onError: error => toast.error(error.message) });
  const selected = roles.find(option => option.value === role) ?? roles[0];
  return <div className="min-h-screen bg-[#f7fbff] px-4 py-12 text-slate-900"><div className="mx-auto max-w-md"><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#123f85]"><ArrowLeft className="size-4" /> Back to NextGen Coders</Link><Card className="mt-8 border-0 shadow-[0_20px_60px_rgba(20,63,133,0.12)]"><CardHeader className="border-b border-blue-50 bg-white p-8"><div className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-2xl bg-[#123f85] text-white"><LockKeyhole className="size-5" /></div><div><p className="text-xs font-black uppercase tracking-[0.2em] text-[#f26b21]">Secure role access</p><CardTitle className="mt-1 text-2xl text-[#123f85]">NextGen Coders sign in</CardTitle><p className="mt-1 text-sm text-slate-500">One secure login for every internal workspace.</p></div></div></CardHeader><CardContent className="space-y-5 p-8"><div className="rounded-2xl border border-blue-100 bg-[#f7fbff] p-4 text-sm leading-6 text-slate-600"><ShieldCheck className="mr-2 inline size-4 text-emerald-600" /> Select your assigned workspace, then use its credentials. Access is restricted to the selected role.</div><div className="space-y-2"><Label htmlFor="role">Workspace role</Label><select id="role" value={role} onChange={event => setRole(event.target.value as Role)} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#123f85] focus:ring-2 focus:ring-blue-100">{roles.map(option => <option key={option.value} value={option.value}>{option.label}{option.subtitle ? ` · ${option.subtitle}` : ""}</option>)}</select></div><div className="rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-900">Signing in to: {selected.label}{selected.subtitle ? ` · ${selected.subtitle}` : ""}</div><div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></div><Button disabled={login.isPending} onClick={() => login.mutate({ role, username, password })} className="w-full rounded-full bg-[#123f85]">{login.isPending ? "Signing in…" : "Sign in securely"}</Button><p className="text-center text-xs text-slate-400">You will be redirected to the selected workspace after successful authentication.</p></CardContent></Card></div></div>;
}
