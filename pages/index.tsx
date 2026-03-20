import { useState, useRef } from "react";
import * as mammoth from "mammoth";
import {
  ChevronRight, Loader2, CheckCircle, Sparkles,
  FileDown, RotateCcw, AlertCircle, Eye, X,
  ClipboardList, Upload, FileText, Layers, LayoutTemplate,
} from "lucide-react";
import { callClaude, getText } from "../lib/claude";
import { TEMPLATES } from "../lib/templates";

// ─── MD → HTML ────────────────────────────────────────────────────────────────
function fmt(s: string) {
  return s
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function mdToHtml(md: string): string {
  if (!md) return "";
  const lines = md.split("\n");
  const out: string[] = [];
  let inUl = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { if (inUl) { out.push("</ul>"); inUl = false; } continue; }
    if (line.startsWith("#### ")) { if (inUl) { out.push("</ul>"); inUl = false; } out.push(`<h4>${fmt(line.slice(5))}</h4>`); }
    else if (line.startsWith("### ")) { if (inUl) { out.push("</ul>"); inUl = false; } out.push(`<h3>${fmt(line.slice(4))}</h3>`); }
    else if (line.startsWith("## ")) { if (inUl) { out.push("</ul>"); inUl = false; } out.push(`<h2>${fmt(line.slice(3))}</h2>`); }
    else if (line.startsWith("# ")) { if (inUl) { out.push("</ul>"); inUl = false; } out.push(`<h1>${fmt(line.slice(2))}</h1>`); }
    else if (line.startsWith("- ") || line.startsWith("* ")) { if (!inUl) { out.push("<ul>"); inUl = true; } out.push(`<li>${fmt(line.slice(2))}</li>`); }
    else { if (inUl) { out.push("</ul>"); inUl = false; } out.push(`<p>${fmt(line)}</p>`); }
  }
  if (inUl) out.push("</ul>");
  return out.join("\n");
}

const LANG_CONFIG: Record<string, any> = {
  pt: {
    loadMsg: "A IA está adaptando seu currículo...",
    system: "Gere currículos profissionais e impactantes em português brasileiro.",
    instruction: "Você é especialista em recrutamento e carreiras em português brasileiro.",
    rules: "Use linguagem profissional e objetiva em PORTUGUÊS BRASILEIRO.",
    sections: ["# Nome Completo", "Título Profissional", "email | linkedin | telefone",
      "## Resumo Profissional", "## Experiência Profissional",
      "## Formação Acadêmica", "## Habilidades Técnicas", "## Competências"],
  },
  en: {
    loadMsg: "AI is tailoring your resume...",
    system: "Generate professional and impactful resumes in English.",
    instruction: "You are an expert recruiter and career coach writing in English.",
    rules: "Use professional, concise language in ENGLISH. Adapt Brazilian job titles and company names to their English equivalents where applicable.",
    sections: ["# Full Name", "Professional Title", "email | linkedin | phone",
      "## Professional Summary", "## Work Experience",
      "## Education", "## Technical Skills", "## Core Competencies"],
  },
  es: {
    loadMsg: "La IA está adaptando tu currículum...",
    system: "Genera currículums profesionales e impactantes en español.",
    instruction: "Eres un experto en reclutamiento y carreras profesionales escribiendo en español.",
    rules: "Usa lenguaje profesional y objetivo en ESPAÑOL.",
    sections: ["# Nombre Completo", "Título Profesional", "email | linkedin | teléfono",
      "## Resumen Profesional", "## Experiencia Profesional",
      "## Formación Académica", "## Habilidades Técnicas", "## Competencias"],
  },
};

const STEPS = ["URL da Vaga", "Meu Currículo", "Resultado"];
const ICONS = [Layers, FileText, LayoutTemplate];

export default function Home() {
  const [step, setStep]             = useState(0);
  const [jobUrl, setJobUrl]         = useState("");
  const [jobDesc, setJobDesc]       = useState("");
  const [manualJob, setManualJob]   = useState("");
  const [showManual, setShowManual] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName]     = useState("");
  const [tailored, setTailored]     = useState("");
  const [loading, setLoading]       = useState(false);
  const [loadMsg, setLoadMsg]       = useState("");
  const [error, setError]           = useState("");
  const [dragging, setDragging]     = useState(false);
  const [template, setTemplate]     = useState(1);
  const [preview, setPreview]       = useState(false);
  const [lang, setLang]             = useState("pt");
  const fileRef = useRef<HTMLInputElement>(null);

  const effectiveJob = jobDesc || manualJob;

  async function extractJob() {
    if (!jobUrl.trim()) return;
    setLoading(true); setError(""); setShowManual(false);
    setLoadMsg("Buscando descrição da vaga...");
    try {
      const data = await callClaude(
        [{ role: "user", content: `Acesse a URL ${jobUrl} e extraia a descrição completa da vaga. Retorne: título, empresa, localização, responsabilidades, requisitos e diferenciais em detalhes.` }],
        [{ type: "web_search_20250305", name: "web_search" }],
        "Extraia informações de vagas com precisão. Responda em português."
      );
      const txt = getText(data).trim();
      if (!txt) throw new Error("vazio");
      setJobDesc(txt);
      setStep(1);
    } catch {
      setError("Não foi possível extrair automaticamente. Cole a descrição da vaga no campo abaixo.");
      setShowManual(true);
    } finally { setLoading(false); }
  }

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(""); setFileName(file.name);
    const ext = file.name.split(".").pop()?.toLowerCase();
    try {
      if (ext === "docx") {
        const buf = await file.arrayBuffer();
        const r = await mammoth.extractRawText({ arrayBuffer: buf });
        setResumeText(r.value);
      } else if (ext === "txt" || ext === "md") {
        setResumeText(await file.text());
      } else if (ext === "pdf") {
        setLoading(true); setLoadMsg("Lendo PDF...");
        const b64 = await new Promise<string>((res) => {
          const fr = new FileReader();
          fr.onload = () => res((fr.result as string).split(",")[1]);
          fr.readAsDataURL(file);
        });
        const data = await callClaude([{
          role: "user",
          content: [
            { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } },
            { type: "text", text: "Extraia todo o conteúdo deste currículo mantendo a estrutura." }
          ]
        }]);
        setResumeText(getText(data));
        setLoading(false);
      } else {
        setError("Use .docx, .pdf ou .txt");
      }
    } catch (e: any) {
      setError("Erro ao ler: " + e.message);
      setLoading(false);
    }
  }

  async function generate() {
    if (!resumeText || !effectiveJob) return;
    const cfg = LANG_CONFIG[lang];
    setLoading(true); setError(""); setLoadMsg(cfg.loadMsg);
    try {
      const data = await callClaude([{
        role: "user",
        content: `${cfg.instruction}

Adapt the resume below for the job description. Rules:
- Keep ONLY true information from the original resume
- Reorganize to highlight what is most relevant for this job
- ${cfg.rules}
- Format EXACTLY in Markdown with these sections in order:
${cfg.sections.join("\n")}

JOB DESCRIPTION:
${effectiveJob}

RESUME:
${resumeText}`
      }], [], cfg.system);
      setTailored(getText(data));
      setStep(2);
    } catch (e: any) {
      setError(e.message || "Erro ao gerar.");
    } finally { setLoading(false); }
  }

  function downloadPDF() {
    const tpl = TEMPLATES.find(t => t.id === template)!;
    const w = window.open("", "_blank")!;
    w.document.write(tpl.build(mdToHtml(tailored)));
    w.document.close();
    setTimeout(() => w.print(), 700);
  }

  function downloadDOC() {
    const tpl = TEMPLATES.find(t => t.id === template)!;
    const blob = new Blob(["\ufeff" + tpl.build(mdToHtml(tailored))], { type: "application/msword" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "curriculo.doc";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function reset() {
    setStep(0); setJobUrl(""); setJobDesc(""); setManualJob("");
    setShowManual(false); setResumeText(""); setFileName("");
    setTailored(""); setError("");
  }

  const currentTpl = TEMPLATES.find(t => t.id === template)!;
  const previewDoc = tailored ? currentTpl.build(mdToHtml(tailored)) : "";

  // ─── STYLES ──────────────────────────────────────────────────────────────────
  const cardStyle: React.CSSProperties = {
    width: "100%", maxWidth: 640, background: "#0d1120",
    border: "1px solid rgba(255,255,255,.08)", borderRadius: 20,
    padding: "36px 40px", boxShadow: "0 24px 64px rgba(0,0,0,.5)",
  };

  function btn(v = "primary"): React.CSSProperties {
    const base: React.CSSProperties = {
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      gap: 7, borderRadius: 11, fontSize: 14, fontWeight: 600, cursor: "pointer",
      border: "none", fontFamily: "inherit", transition: "all .18s",
    };
    if (v === "primary")   return { ...base, padding: "13px 22px", background: "linear-gradient(135deg,#e8a030,#f0c060)", color: "#1a0e00", boxShadow: "0 4px 18px rgba(232,160,48,.22)" };
    if (v === "secondary") return { ...base, padding: "13px 22px", background: "rgba(255,255,255,.06)", color: "#e8e5df", border: "1px solid rgba(255,255,255,.1)" };
    if (v === "outline")   return { ...base, padding: "13px 22px", background: "transparent", color: "#9ca3af", border: "1px solid rgba(255,255,255,.14)" };
    if (v === "ghost")     return { ...base, padding: "8px 12px", background: "transparent", color: "#6b7280" };
    if (v === "disabled")  return { ...base, padding: "13px 22px", background: "rgba(255,255,255,.03)", color: "#374151", cursor: "not-allowed" };
    return base;
  }

  const inp: React.CSSProperties = {
    width: "100%", background: "rgba(255,255,255,.04)", border: "1.5px solid rgba(255,255,255,.1)",
    borderRadius: 12, padding: "12px 16px", fontSize: 14, color: "#f0ede8", outline: "none",
    boxSizing: "border-box", fontFamily: "inherit",
  };
  const lbl: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: ".09em", textTransform: "uppercase", marginBottom: 7, display: "block" };
  const errBox: React.CSSProperties = { display: "flex", alignItems: "flex-start", gap: 8, background: "rgba(239,68,68,.1)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 10, padding: "11px 15px", fontSize: 13, color: "#f87171", marginTop: 14, lineHeight: 1.5 };

  return (
    <div style={{ minHeight: "100vh", background: "#07090f", fontFamily: "'DM Sans',system-ui,sans-serif", color: "#e8e5df", display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 16px 80px" }}>
      <style>{`
        input:focus,textarea:focus{border-color:#e8a030!important;box-shadow:0 0 0 3px rgba(232,160,48,.12)!important}
        button:not([disabled]):hover{opacity:.88;transform:translateY(-1px)}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.14);border-radius:3px}
        @keyframes spin{to{transform:rotate(360deg)}}
        .rp h1{font-size:18px;font-weight:700;color:#f0ede8;margin:0 0 2px}
        .rp h2{font-size:11px;font-weight:700;color:#e8a030;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid rgba(232,160,48,.2);padding-bottom:4px;margin:16px 0 8px}
        .rp h3{font-size:13px;font-weight:600;color:#d1cec8;margin:9px 0 2px}
        .rp h4{font-size:12px;color:#6b7280;margin:0 0 5px}
        .rp p{font-size:13px;line-height:1.7;color:#9ca3af;margin:0 0 5px}
        .rp ul{padding-left:16px;margin:0 0 8px}
        .rp li{font-size:13px;color:#9ca3af;margin:0 0 3px}
        .rp strong{color:#d1cec8;font-weight:600}
      `}</style>

      {/* LOGO */}
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, justifyContent: "center", marginBottom: 7 }}>
          <div style={{ width: 33, height: 33, background: "linear-gradient(135deg,#e8a030,#f0c060)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Sparkles size={15} color="#1a0e00" />
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, color: "#f0ede8", letterSpacing: "-.3px" }}>ResuméIA</span>
        </div>
        <p style={{ fontSize: 13, color: "#4b5563", margin: 0 }}>Currículo adaptado para cada vaga, em segundos</p>
      </div>

      {/* STEPS */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: 28, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 14, padding: "7px 16px" }}>
        {STEPS.map((label, i) => {
          const done = step > i, active = step === i;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 8, background: active ? "rgba(232,160,48,.1)" : "transparent" }}>
                <div style={{ width: 21, height: 21, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, background: done ? "#e8a030" : active ? "rgba(232,160,48,.2)" : "rgba(255,255,255,.07)", color: done ? "#1a0e00" : active ? "#e8a030" : "#4b5563", border: active && !done ? "1.5px solid #e8a030" : "none" }}>
                  {done ? "✓" : i + 1}
                </div>
                <span style={{ fontSize: 13, fontWeight: active ? 600 : 400, color: active ? "#e8a030" : done ? "#6b7280" : "#4b5563" }}>{label}</span>
              </div>
              {i < 2 && <div style={{ width: 24, height: 1, background: "rgba(255,255,255,.07)", margin: "0 3px" }} />}
            </div>
          );
        })}
      </div>

      {/* CARD */}
      <div style={cardStyle}>

        {/* ── STEP 0: URL ── */}
        {step === 0 && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f0ede8", margin: "0 0 5px" }}>URL da vaga</h2>
            <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 22px" }}>Cole o link da vaga. A IA extrai a descrição automaticamente.</p>
            <label style={lbl}>Link da vaga</label>
            <input style={inp} placeholder="https://linkedin.com/jobs/view/..." value={jobUrl}
              onChange={e => setJobUrl(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !loading && extractJob()} />
            {error && <div style={errBox}><AlertCircle size={14} style={{ marginTop: 1, flexShrink: 0 }} /><span>{error}</span></div>}
            {showManual && (
              <div style={{ marginTop: 20 }}>
                <label style={{ ...lbl, color: "#e8a030" }}>Cole a descrição da vaga aqui</label>
                <textarea style={{ ...inp, minHeight: 200, resize: "vertical" as any, lineHeight: 1.6, fontSize: 13, color: "#d1cec8" }}
                  placeholder={"Copie e cole o texto completo da vaga...\n\nEx: Buscamos um Engenheiro de Software com experiência em..."}
                  value={manualJob} onChange={e => setManualJob(e.target.value)} />
                {manualJob.trim().split(/\s+/).length > 20 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 7 }}>
                    <CheckCircle size={12} color="#4ade80" />
                    <span style={{ fontSize: 12, color: "#4ade80" }}>{manualJob.trim().split(/\s+/).length} palavras</span>
                  </div>
                )}
              </div>
            )}
            <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" as any, gap: 10 }}>
              {!showManual && (
                <button style={btn("ghost")} onClick={() => { setShowManual(true); setError(""); }}>
                  <ClipboardList size={14} /> Colar manualmente
                </button>
              )}
              <div style={{ marginLeft: "auto" }}>
                {!showManual ? (
                  <button style={loading || !jobUrl.trim() ? btn("disabled") : btn()} onClick={extractJob} disabled={loading || !jobUrl.trim()}>
                    {loading ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> {loadMsg}</> : <><span>Extrair descrição</span><ChevronRight size={15} /></>}
                  </button>
                ) : (
                  <button style={!manualJob.trim() ? btn("disabled") : btn()} onClick={() => { setError(""); setStep(1); }} disabled={!manualJob.trim()}>
                    Continuar <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 1: UPLOAD ── */}
        {step === 1 && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f0ede8", margin: "0 0 5px" }}>Seu currículo</h2>
            <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 18px" }}>
              Envie seu currículo atual.{" "}
              {[".docx", ".pdf", ".txt"].map(f => (
                <span key={f} style={{ background: "rgba(232,160,48,.1)", color: "#e8a030", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700, marginRight: 4 }}>{f}</span>
              ))}
            </p>
            {effectiveJob && (
              <div style={{ marginBottom: 16, background: "rgba(74,222,128,.05)", border: "1px solid rgba(74,222,128,.14)", borderRadius: 10, padding: "9px 14px", display: "flex", gap: 8, alignItems: "center" }}>
                <CheckCircle size={13} color="#4ade80" />
                <span style={{ fontSize: 13, color: "#4ade80" }}>Vaga carregada · {effectiveJob.split(/\s+/).length} palavras</span>
              </div>
            )}
            <input ref={fileRef} type="file" accept=".docx,.pdf,.txt,.md" style={{ display: "none" }} onChange={e => handleFile(e.target.files?.[0] ?? null)} />
            <div style={{ border: `2px dashed ${dragging ? "#e8a030" : "rgba(255,255,255,.1)"}`, borderRadius: 16, padding: "34px 24px", textAlign: "center", cursor: "pointer", background: dragging ? "rgba(232,160,48,.06)" : "rgba(255,255,255,.02)", transition: "all .2s" }}
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}>
              {fileName
                ? <><CheckCircle size={26} color="#e8a030" style={{ marginBottom: 8 }} /><p style={{ fontSize: 14, fontWeight: 600, color: "#f0ede8", margin: "0 0 3px" }}>{fileName}</p><p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>{resumeText ? `${resumeText.split(/\s+/).length} palavras` : "Lendo..."} · clique para trocar</p></>
                : <><Upload size={26} color="#4b5563" style={{ marginBottom: 8 }} /><p style={{ fontSize: 14, fontWeight: 600, color: "#6b7280", margin: "0 0 4px" }}>Arraste ou clique para enviar</p><p style={{ fontSize: 12, color: "#4b5563", margin: 0 }}>Formatos: .docx, .pdf, .txt</p></>}
            </div>
            {error && <div style={errBox}><AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} /><span>{error}</span></div>}

            {/* Language selector */}
            <div style={{ marginTop: 20 }}>
              <label style={lbl}>Idioma do currículo gerado</label>
              <div style={{ display: "flex", gap: 8 }}>
                {[{ id: "pt", flag: "🇧🇷", label: "Português" }, { id: "en", flag: "🇺🇸", label: "English" }, { id: "es", flag: "🇪🇸", label: "Español" }].map(l => (
                  <button key={l.id} style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "10px 12px", borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all .18s", border: "none", background: lang === l.id ? "rgba(232,160,48,.12)" : "rgba(255,255,255,.04)", color: lang === l.id ? "#e8a030" : "#6b7280", outline: lang === l.id ? "1.5px solid #e8a030" : "1px solid rgba(255,255,255,.08)" }} onClick={() => setLang(l.id)}>
                    <span style={{ fontSize: 16 }}>{l.flag}</span>{l.label}
                    {lang === l.id && <CheckCircle size={12} color="#e8a030" />}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 22, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button style={btn("ghost")} onClick={() => setStep(0)}><ChevronRight size={14} style={{ transform: "rotate(180deg)" }} /> Voltar</button>
              <button style={loading || !resumeText ? btn("disabled") : btn()} onClick={generate} disabled={loading || !resumeText}>
                {loading ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> {loadMsg}</> : <><Sparkles size={15} /> Gerar currículo adaptado</>}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: RESULT ── */}
        {step === 2 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f0ede8", margin: "0 0 3px" }}>Currículo pronto!</h2>
                <p style={{ fontSize: 13, color: "#6b7280", margin: 0 }}>
                  Escolha o template e baixe · <span style={{ color: "#e8a030" }}>{{ pt: "🇧🇷 PT-BR", en: "🇺🇸 English", es: "🇪🇸 Español" }[lang]}</span>
                </p>
              </div>
              <button style={btn("ghost")} onClick={reset}><RotateCcw size={14} /> <span style={{ fontSize: 12 }}>Reiniciar</span></button>
            </div>

            <label style={lbl}>Template</label>
            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" as any }}>
              {TEMPLATES.map(t => {
                const Icon = ICONS[t.id - 1];
                const sel = template === t.id;
                return (
                  <div key={t.id} style={{ border: `1.5px solid ${sel ? "#e8a030" : "rgba(255,255,255,.1)"}`, borderRadius: 12, padding: "12px 14px", cursor: "pointer", background: sel ? "rgba(232,160,48,.07)" : "rgba(255,255,255,.025)", flex: "1 1 140px", minWidth: 0, transition: "all .18s" }} onClick={() => setTemplate(t.id)}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                      <div style={{ width: 24, height: 24, borderRadius: 6, background: sel ? "rgba(232,160,48,.15)" : "rgba(255,255,255,.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon size={12} color={sel ? "#e8a030" : "#6b7280"} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: sel ? "#e8a030" : "#d1cec8" }}>{t.name}</span>
                      {sel && <CheckCircle size={12} color="#e8a030" style={{ marginLeft: "auto" }} />}
                    </div>
                    <p style={{ fontSize: 11, color: "#6b7280", margin: "0 0 8px", lineHeight: 1.4 }}>{t.desc}</p>
                    <div style={{ height: 3, borderRadius: 2, background: t.accent, opacity: .6 }} />
                  </div>
                );
              })}
            </div>

            <label style={lbl}>Conteúdo gerado</label>
            <div className="rp" style={{ background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 12, padding: "18px 22px", maxHeight: 290, overflowY: "auto", marginBottom: 20 }}>
              <div dangerouslySetInnerHTML={{ __html: mdToHtml(tailored) }} />
            </div>

            {error && <div style={errBox}><AlertCircle size={14} style={{ flexShrink: 0 }} /><span>{error}</span></div>}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" as any }}>
              <button style={{ ...btn("outline"), flexShrink: 0 }} onClick={() => setPreview(true)}><Eye size={14} /> Visualizar</button>
              <button style={{ ...btn(), flex: 1, minWidth: 120 }} onClick={downloadPDF}><FileDown size={14} /> Baixar PDF</button>
              <button style={{ ...btn("secondary"), flex: 1, minWidth: 120 }} onClick={downloadDOC}><FileDown size={14} /> Baixar DOCX</button>
            </div>
            <p style={{ fontSize: 11, color: "#374151", textAlign: "center", margin: "9px 0 0" }}>PDF → diálogo de impressão · DOCX → abre no Word/Google Docs</p>
          </div>
        )}
      </div>

      {/* PREVIEW MODAL */}
      {preview && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.85)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          onClick={e => e.target === e.currentTarget && setPreview(false)}>
          <div style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: 820, height: "88vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 40px 100px rgba(0,0,0,.7)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "#111827", borderBottom: "1px solid rgba(255,255,255,.08)", flexShrink: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Eye size={13} color="#9ca3af" />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#f0ede8" }}>Preview — {currentTpl.name}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button style={{ ...btn(), padding: "7px 14px", fontSize: 13 }} onClick={downloadPDF}><FileDown size={13} /> PDF</button>
                <button style={{ ...btn("secondary"), padding: "7px 14px", fontSize: 13 }} onClick={downloadDOC}><FileDown size={13} /> DOCX</button>
                <button style={{ ...btn("ghost"), padding: "7px 9px" }} onClick={() => setPreview(false)}><X size={15} /></button>
              </div>
            </div>
            <iframe srcDoc={previewDoc} style={{ flex: 1, border: "none", background: "#e0e0e0" }} title="preview" />
          </div>
        </div>
      )}
    </div>
  );
}
