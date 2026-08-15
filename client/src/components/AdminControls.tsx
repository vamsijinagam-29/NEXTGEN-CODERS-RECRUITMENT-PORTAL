import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Edit3, LockKeyhole, Plus, Power, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Cycle = { id: number; name: string; year: number; state: string; publicMessage?: string | null };
type Question = { id: number; sectionId: number; text: string; type: string; marks: number; weightage: number; isRequired: boolean; aiEligible: boolean; rubric?: string | null; options?: unknown; status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" };

type QuestionDraft = {
  sectionId: string;
  text: string;
  type: "short_answer" | "long_answer" | "paragraph" | "multiple_choice" | "multiple_select" | "yes_no" | "rating" | "numeric" | "date" | "dropdown";
  marks: string;
  weightage: string;
  isRequired: boolean;
  aiEligible: boolean;
  rubric: string;
  options: string;
};

const initialDraft: QuestionDraft = { sectionId: "", text: "", type: "long_answer", marks: "10", weightage: "0", isRequired: false, aiEligible: false, rubric: "", options: "" };
const states = ["CLOSED", "PREVIEW", "OPEN", "PAUSED", "ARCHIVED"] as const;

export default function AdminControls({ cycle, onChanged }: { cycle?: Cycle | null; onChanged: () => void }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  const [cycleName, setCycleName] = useState("NextGen Coders Core Team Recruitment");
  const [cycleYear, setCycleYear] = useState(String(new Date().getFullYear()));
  const [draft, setDraft] = useState<QuestionDraft>(initialDraft);
  const cycleId = cycle?.id;
  const sections = trpc.admin.listSections.useQuery({ cycleId: cycleId! }, { enabled: !!cycleId });
  const questions = trpc.admin.listQuestions.useQuery({ cycleId: cycleId! }, { enabled: !!cycleId });
  const refresh = () => { void questions.refetch(); onChanged(); };
  const stateMutation = trpc.admin.setCycleState.useMutation({ onSuccess: () => { toast.success("Application availability updated"); refresh(); }, onError: error => toast.error(error.message) });
  const createCycleMutation = trpc.admin.createCycle.useMutation({ onSuccess: () => { toast.success("Recruitment cycle created"); onChanged(); }, onError: error => toast.error(error.message) });
  const createMutation = trpc.admin.createQuestion.useMutation({ onSuccess: () => { toast.success("Question added"); setDialogOpen(false); refresh(); }, onError: error => toast.error(error.message) });
  const updateMutation = trpc.admin.updateQuestion.useMutation({ onSuccess: () => { toast.success("Question updated"); setDialogOpen(false); refresh(); }, onError: error => toast.error(error.message) });
  const statusMutation = trpc.admin.setQuestionStatus.useMutation({ onSuccess: () => { toast.success("Question visibility updated"); refresh(); }, onError: error => toast.error(error.message) });
  const deleteMutation = trpc.admin.deleteQuestion.useMutation({ onSuccess: () => { toast.success("Question removed"); refresh(); }, onError: error => toast.error(error.message) });

  useEffect(() => {
    if (!draft.sectionId && sections.data?.[0]) setDraft(value => ({ ...value, sectionId: String(sections.data[0].id) }));
  }, [draft.sectionId, sections.data]);

  const openCreate = () => { setEditing(null); setDraft({ ...initialDraft, sectionId: sections.data?.[0] ? String(sections.data[0].id) : "" }); setDialogOpen(true); };
  const openEdit = (question: Question) => {
    const optionValues = Array.isArray(question.options) ? question.options.join("\n") : "";
    setEditing(question);
    setDraft({ sectionId: String(question.sectionId), text: question.text, type: question.type as QuestionDraft["type"], marks: String(question.marks), weightage: String(question.weightage), isRequired: question.isRequired, aiEligible: question.aiEligible, rubric: question.rubric || "", options: optionValues });
    setDialogOpen(true);
  };
  const saveQuestion = () => {
    const input = { sectionId: Number(draft.sectionId), text: draft.text.trim(), type: draft.type, marks: Number(draft.marks) || 0, weightage: Number(draft.weightage) || 0, isRequired: draft.isRequired, aiEligible: draft.aiEligible, rubric: draft.rubric.trim() || undefined, options: draft.options.split("\n").map(option => option.trim()).filter(Boolean) };
    if (!cycleId || !input.sectionId || input.text.length < 5) { toast.error("Select a section and enter at least five characters for the question."); return; }
    if (editing) updateMutation.mutate({ id: editing.id, ...input });
    else createMutation.mutate({ cycleId, ...input });
  };
  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (!cycle) return <Card className="mt-6 border-0 shadow-[0_16px_50px_rgba(20,63,133,0.08)]"><CardHeader><CardTitle className="text-[#123f85]">Start a recruitment cycle</CardTitle><p className="text-sm text-slate-500">Create the cycle first. It starts locked, so you can prepare questions before opening applications.</p></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-[1fr_140px_auto] sm:items-end"><div className="grid gap-2"><Label>Cycle name</Label><Input value={cycleName} onChange={event => setCycleName(event.target.value)} /></div><div className="grid gap-2"><Label>Year</Label><Input type="number" min="2026" value={cycleYear} onChange={event => setCycleYear(event.target.value)} /></div><Button className="rounded-xl bg-[#123f85]" disabled={createCycleMutation.isPending || cycleName.trim().length < 2} onClick={() => createCycleMutation.mutate({ name: cycleName.trim(), year: Number(cycleYear) || new Date().getFullYear() })}>{createCycleMutation.isPending ? "Creating…" : "Create cycle"}</Button></div></CardContent></Card>;

  return <div className="mt-6 grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
    <Card className="border-0 shadow-[0_16px_50px_rgba(20,63,133,0.08)]">
      <CardHeader><CardTitle className="flex items-center gap-2 text-[#123f85]"><Power className="size-5 text-[#f26b21]" /> Application availability</CardTitle><p className="text-sm text-slate-500">Open the public application only when the question set is ready. Closing or pausing immediately prevents new submissions.</p></CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-2xl bg-[#f7fbff] p-5"><div className="text-xs font-bold uppercase tracking-wider text-slate-400">Current cycle</div><div className="mt-1 text-lg font-black text-[#123f85]">{cycle.name} · {cycle.year}</div><div className="mt-3 inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-black text-[#123f85]">{cycle.state}</div></div>
        <div className="grid gap-2 sm:grid-cols-2">{states.map(state => <Button key={state} variant={state === cycle.state ? "default" : "outline"} className={state === cycle.state ? "rounded-xl bg-[#123f85]" : "rounded-xl border-blue-200 text-[#123f85]"} disabled={stateMutation.isPending || state === cycle.state} onClick={() => stateMutation.mutate({ cycleId: cycle.id, state, publicMessage: undefined })}>{state === "OPEN" ? "Open / publish" : state === "CLOSED" ? "Close / lock" : state === "PAUSED" ? "Pause intake" : state}</Button>)}</div>
        <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm leading-6 text-orange-900"><LockKeyhole className="mt-0.5 size-4 shrink-0" /><span>Locking the cycle changes the public application gate. Existing submitted applications remain available to authorized reviewers.</span></div>
      </CardContent>
    </Card>

    <Card className="border-0 shadow-[0_16px_50px_rgba(20,63,133,0.08)]">
      <CardHeader className="flex flex-col gap-3 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-[#123f85]">Application question manager</CardTitle><p className="text-sm text-slate-500">Add, edit, publish, disable, or remove questions for this cycle.</p></div><Button onClick={openCreate} className="rounded-full bg-[#f26b21] hover:bg-[#de5c17]"><Plus className="mr-2 size-4" /> Add question</Button></CardHeader>
      <CardContent className="p-0">{questions.isLoading ? <div className="p-7 text-slate-500">Loading questions…</div> : questions.data?.length ? <div className="divide-y divide-slate-100">{(questions.data as Question[]).map(question => <div key={question.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#123f85]">{question.status}</span><span className="text-xs font-semibold text-slate-400">{question.type.replaceAll("_", " ")}</span></div><p className="mt-3 font-bold leading-6 text-slate-800">{question.text}</p><p className="mt-1 text-xs text-slate-500">{question.marks} marks · {question.isRequired ? "Required" : "Optional"} · Section {question.sectionId}</p></div><div className="flex shrink-0 flex-wrap gap-2"><Button variant="outline" size="sm" className="rounded-full border-blue-200 text-[#123f85]" onClick={() => openEdit(question)}><Edit3 className="mr-1.5 size-3.5" /> Edit</Button><Button variant="outline" size="sm" className="rounded-full border-blue-200 text-[#123f85]" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: question.id, status: question.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED" })}>{question.status === "PUBLISHED" ? "Disable" : "Publish"}</Button><Button variant="outline" size="sm" className="rounded-full border-red-200 text-red-600 hover:bg-red-50" disabled={deleteMutation.isPending} onClick={() => { if (window.confirm("Remove this application question? This cannot be undone.")) deleteMutation.mutate({ id: question.id }); }}><Trash2 className="mr-1.5 size-3.5" /> Remove</Button></div></div>)}</div> : <div className="p-10 text-center"><p className="font-bold text-[#123f85]">No questions yet.</p><p className="mt-2 text-sm text-slate-500">Add the first question for this recruitment cycle.</p></div>}</CardContent>
    </Card>

    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle className="text-[#123f85]">{editing ? "Edit application question" : "Add application question"}</DialogTitle></DialogHeader><div className="grid gap-5 py-3"><div className="grid gap-2"><Label>Question text</Label><Textarea value={draft.text} onChange={event => setDraft({ ...draft, text: event.target.value })} placeholder="What would you like to contribute to the Core Team?" rows={4} /></div><div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label>Application section</Label><Select value={draft.sectionId} onValueChange={sectionId => setDraft({ ...draft, sectionId })}><SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger><SelectContent>{sections.data?.map(section => <SelectItem key={section.id} value={String(section.id)}>{section.name}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-2"><Label>Question type</Label><Select value={draft.type} onValueChange={type => setDraft({ ...draft, type: type as QuestionDraft["type"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["short_answer", "long_answer", "paragraph", "multiple_choice", "multiple_select", "yes_no", "rating", "numeric", "date", "dropdown"].map(type => <SelectItem key={type} value={type}>{type.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div></div><div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label>Marks</Label><Input type="number" min="0" value={draft.marks} onChange={event => setDraft({ ...draft, marks: event.target.value })} /></div><div className="grid gap-2"><Label>Weightage</Label><Input type="number" min="0" value={draft.weightage} onChange={event => setDraft({ ...draft, weightage: event.target.value })} /></div></div><div className="grid gap-2"><Label>Options <span className="font-normal text-slate-400">(one per line, if applicable)</span></Label><Textarea value={draft.options} onChange={event => setDraft({ ...draft, options: event.target.value })} rows={3} /></div><div className="grid gap-2"><Label>Scoring rubric</Label><Textarea value={draft.rubric} onChange={event => setDraft({ ...draft, rubric: event.target.value })} rows={3} placeholder="Describe what a strong response demonstrates." /></div><div className="grid gap-4 sm:grid-cols-2"><label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-700">Required question<Switch checked={draft.isRequired} onCheckedChange={isRequired => setDraft({ ...draft, isRequired })} /></label><label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-700">AI analysis eligible<Switch checked={draft.aiEligible} onCheckedChange={aiEligible => setDraft({ ...draft, aiEligible })} /></label></div></div><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button disabled={isSaving} onClick={saveQuestion} className="bg-[#123f85]">{isSaving ? "Saving…" : editing ? "Save changes" : "Add question"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
