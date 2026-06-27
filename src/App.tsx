import { useState, useEffect, useContext, createContext, useCallback, ReactNode } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────
type Role = "DIREKTOR" | "ADMIN" | "TEACHER";
type TolovHolati = "TOLANGAN" | "TOLANMAGAN" | "QISMAN";

interface User {
  id: number; name: string; username: string; password: string; role: Role;
  oqituvchiIsm?: string; oylik?: number; oylikSanasi?: string;
}
interface Guruh { id: number; nom: string; fan: string; oqituvchi: string; jadval: string; telegramChatId?: string; }
interface Oquvchi {
  id: number; ism: string; tel: string; guruhId: number;
  oylikTolov: number; tolanganSumma: number; tolovHolati: TolovHolati; tolovSanasi: string | null;
}
interface Tolov { id: number; oquvchiId: number; oquvchiIsm: string; summa: number; sana: string; vaqt: string; adminIsm: string; }
interface DavomatYozuv { oquvchiId: number; holat: "keldi"|"kelmadi"|"kech"; }
interface Davomat { id: number; guruhId: number; sana: string; yozuvlar: DavomatYozuv[]; }
interface Xarajat { id: number; sarlavha: string; summa: number; sana: string; kategoriya: string; izoh: string; }
interface Xabar { id: number; sarlavha: string; matn: string; sana: string; oqilgan: boolean; }
interface Xodim { id: number; ism: string; username: string; password: string; fan?: string; tel?: string; foiz: number; }
interface AppData {
  guruhlar: Guruh[]; oquvchilar: Oquvchi[]; tolovlar: Tolov[];
  davomatlar: Davomat[]; xarajatlar: Xarajat[]; xabarlar: Xabar[];
  xodimlar: Xodim[];
  foizlar: Record<string, number>; // key: teacher name -> foiz %
}

// ─── Static Users ────────────────────────────────────────────────────────
const STATIC_USERS: User[] = [
  { id:1, name:"Direktor", username:"director", password:"HayatLand2026", role:"DIREKTOR" },
  { id:2, name:"Administrator", username:"admin", password:"Admin2026", role:"ADMIN" },
  { id:3, name:"Aliyev Sardor", username:"sardor", password:"Teacher2026", role:"TEACHER", oqituvchiIsm:"Aliyev Sardor" },
  { id:4, name:"Karimova Nilufar", username:"nilufar", password:"Teacher2026", role:"TEACHER", oqituvchiIsm:"Karimova Nilufar" },
  { id:5, name:"Toshmatov Jasur", username:"jasur", password:"Teacher2026", role:"TEACHER", oqituvchiIsm:"Toshmatov Jasur" },
  { id:6, name:"Yusupova Dildora", username:"dildora", password:"Teacher2026", role:"TEACHER", oqituvchiIsm:"Yusupova Dildora" },
];

const SEED_GURUHLAR: Guruh[] = [
  { id:1, nom:"Ingliz tili Beginner", fan:"Ingliz tili", oqituvchi:"Aliyev Sardor", jadval:"Du,Cho,Ju 09:00-11:00" },
  { id:2, nom:"IELTS Tayyorlov", fan:"Ingliz tili", oqituvchi:"Karimova Nilufar", jadval:"Se,Pay,Sha 14:00-16:00" },
  { id:3, nom:"Matematika Advanced", fan:"Matematika", oqituvchi:"Toshmatov Jasur", jadval:"Du,Cho 15:00-17:00" },
  { id:4, nom:"Rus tili A1", fan:"Rus tili", oqituvchi:"Yusupova Dildora", jadval:"Se,Pay 10:00-12:00" },
];
const SEED_OQUVCHILAR: Oquvchi[] = [
  { id:1, ism:"Azizbek Rahimov", tel:"+998901234567", guruhId:1, oylikTolov:500000, tolanganSumma:500000, tolovHolati:"TOLANGAN", tolovSanasi:"2026-06-01" },
  { id:2, ism:"Malika Umarova", tel:"+998912345678", guruhId:1, oylikTolov:500000, tolanganSumma:0, tolovHolati:"TOLANMAGAN", tolovSanasi:null },
  { id:3, ism:"Sardor Nazarov", tel:"+998923456789", guruhId:2, oylikTolov:600000, tolanganSumma:600000, tolovHolati:"TOLANGAN", tolovSanasi:"2026-06-02" },
  { id:4, ism:"Zulfiya Mirzayeva", tel:"+998934567890", guruhId:2, oylikTolov:600000, tolanganSumma:0, tolovHolati:"TOLANMAGAN", tolovSanasi:null },
  { id:5, ism:"Bobur Khasanov", tel:"+998945678901", guruhId:3, oylikTolov:550000, tolanganSumma:550000, tolovHolati:"TOLANGAN", tolovSanasi:"2026-06-03" },
  { id:6, ism:"Nozima Fattoyeva", tel:"+998956789012", guruhId:3, oylikTolov:550000, tolanganSumma:0, tolovHolati:"TOLANMAGAN", tolovSanasi:null },
  { id:7, ism:"Otabek Yuldashev", tel:"+998967890123", guruhId:4, oylikTolov:450000, tolanganSumma:450000, tolovHolati:"TOLANGAN", tolovSanasi:"2026-06-01" },
  { id:8, ism:"Dilnoza Ergasheva", tel:"+998978901234", guruhId:4, oylikTolov:450000, tolanganSumma:0, tolovHolati:"TOLANMAGAN", tolovSanasi:null },
];
const SEED_TOLOVLAR: Tolov[] = [
  { id:1, oquvchiId:1, oquvchiIsm:"Azizbek Rahimov", summa:500000, sana:"2026-06-01", vaqt:"09:30", adminIsm:"Administrator" },
  { id:2, oquvchiId:3, oquvchiIsm:"Sardor Nazarov", summa:600000, sana:"2026-06-02", vaqt:"14:15", adminIsm:"Administrator" },
  { id:3, oquvchiId:5, oquvchiIsm:"Bobur Khasanov", summa:550000, sana:"2026-06-03", vaqt:"10:00", adminIsm:"Administrator" },
  { id:4, oquvchiId:7, oquvchiIsm:"Otabek Yuldashev", summa:450000, sana:"2026-06-01", vaqt:"11:20", adminIsm:"Administrator" },
];
const SEED_FOIZLAR: Record<string,number> = {
  "Aliyev Sardor": 40, "Karimova Nilufar": 40,
  "Toshmatov Jasur": 40, "Yusupova Dildora": 40,
};
const XARAJAT_KATEGORIYALARI = ["Ijara","Kommunal","Mebel va jihozlar","Reklama","Ish haqi","Kanchelyariya","Boshqa"];
const SEED_XABARLAR: Xabar[] = [
  { id:1, sarlavha:"Tizimga xush kelibsiz! 🌿", matn:"Hayat Land Academy boshqaruv tizimi ishga tushirildi.", sana:"2026-06-01", oqilgan:false },
  { id:2, sarlavha:"To'lov eslatmasi", matn:"Bu oy 4 ta o'quvchi hali to'lov qilmagan.", sana:"2026-06-05", oqilgan:false },
];

// ─── Storage ───────────────────────────────────────────────────────────────
const LS_KEY = "hayatland_v3";
function loadData(): AppData {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return {
        guruhlar: d.guruhlar ?? SEED_GURUHLAR,
        oquvchilar: d.oquvchilar ?? SEED_OQUVCHILAR,
        tolovlar: d.tolovlar ?? SEED_TOLOVLAR,
        davomatlar: d.davomatlar ?? [],
        xarajatlar: d.xarajatlar ?? [],
        xabarlar: d.xabarlar ?? SEED_XABARLAR,
        xodimlar: d.xodimlar ?? [],
        foizlar: d.foizlar ?? SEED_FOIZLAR,
      };
    }
  } catch {}
  return { guruhlar:SEED_GURUHLAR, oquvchilar:SEED_OQUVCHILAR, tolovlar:SEED_TOLOVLAR, davomatlar:[], xarajatlar:[], xabarlar:SEED_XABARLAR, xodimlar:[], foizlar:SEED_FOIZLAR };
}
function saveData(d: AppData) { localStorage.setItem(LS_KEY, JSON.stringify(d)); }

// ─── Contexts ──────────────────────────────────────────────────────────────
const AuthCtx = createContext<{ user: User|null; login:(u:string,p:string)=>boolean; logout:()=>void }>({ user:null, login:()=>false, logout:()=>{} });
const DataCtx = createContext<{
  data: AppData;
  setGuruhlar:(g:Guruh[])=>void; setOquvchilar:(o:Oquvchi[])=>void; setTolovlar:(t:Tolov[])=>void;
  setDavomatlar:(d:Davomat[])=>void; setXarajatlar:(x:Xarajat[])=>void; setXabarlar:(x:Xabar[])=>void;
  setXodimlar:(x:Xodim[])=>void; setFoizlar:(f:Record<string,number>)=>void;
  recordPayment:(oquvchi:Oquvchi, summa:number, sana:string, vaqt:string, adminIsm:string)=>void;
}>({
  data: { guruhlar:[], oquvchilar:[], tolovlar:[], davomatlar:[], xarajatlar:[], xabarlar:[], xodimlar:[], foizlar:{} },
  setGuruhlar:()=>{}, setOquvchilar:()=>{}, setTolovlar:()=>{}, setDavomatlar:()=>{},
  setXarajatlar:()=>{}, setXabarlar:()=>{}, setXodimlar:()=>{}, setFoizlar:()=>{},
  recordPayment:()=>{},
});

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User|null>(() => {
    try { const s = localStorage.getItem("hayatland_user"); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const login = useCallback((username: string, password: string) => {
    const found = STATIC_USERS.find(u => u.username === username && u.password === password);
    if (found) { setUser(found); localStorage.setItem("hayatland_user", JSON.stringify(found)); return true; }
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const xodim: Xodim | undefined = (d.xodimlar || []).find((x: Xodim) => x.username === username && x.password === password);
        if (xodim) {
          const u: User = { id: xodim.id + 1000, name: xodim.ism, username: xodim.username, password: xodim.password, role:"TEACHER", oqituvchiIsm: xodim.ism };
          setUser(u); localStorage.setItem("hayatland_user", JSON.stringify(u)); return true;
        }
      }
    } catch {}
    return false;
  }, []);
  const logout = useCallback(() => { setUser(null); localStorage.removeItem("hayatland_user"); }, []);
  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>;
}

function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData_] = useState<AppData>(loadData);
  // Functional update — always gets latest state, prevents stale closure overwrites
  const doUpdate = useCallback((updater: (prev: AppData) => AppData) => {
    setData_(prev => { const next = updater(prev); saveData(next); return next; });
  }, []);
  const setGuruhlar    = useCallback((g: Guruh[])            => doUpdate(p => ({ ...p, guruhlar:g })),    [doUpdate]);
  const setOquvchilar  = useCallback((o: Oquvchi[])          => doUpdate(p => ({ ...p, oquvchilar:o })),  [doUpdate]);
  const setTolovlar    = useCallback((t: Tolov[])            => doUpdate(p => ({ ...p, tolovlar:t })),    [doUpdate]);
  const setDavomatlar  = useCallback((d: Davomat[])          => doUpdate(p => ({ ...p, davomatlar:d })),  [doUpdate]);
  const setXarajatlar  = useCallback((x: Xarajat[])         => doUpdate(p => ({ ...p, xarajatlar:x })), [doUpdate]);
  const setXabarlar    = useCallback((x: Xabar[])            => doUpdate(p => ({ ...p, xabarlar:x })),   [doUpdate]);
  const setXodimlar    = useCallback((x: Xodim[])            => doUpdate(p => ({ ...p, xodimlar:x })),   [doUpdate]);
  const setFoizlar     = useCallback((f: Record<string,number>) => doUpdate(p => ({ ...p, foizlar:f })), [doUpdate]);

  // Single atomic operation: records payment + updates student status in one state write
  const recordPayment = useCallback((oquvchi: Oquvchi, summa: number, sana: string, vaqt: string, adminIsm: string) => {
    doUpdate(prev => {
      const newId = prev.tolovlar.length ? Math.max(...prev.tolovlar.map(t=>t.id))+1 : 1;
      const newTolov: Tolov = { id:newId, oquvchiId:oquvchi.id, oquvchiIsm:oquvchi.ism, summa, sana, vaqt, adminIsm };
      const yangi = oquvchi.tolanganSumma + summa;
      const holat: TolovHolati = yangi >= oquvchi.oylikTolov ? "TOLANGAN" : yangi > 0 ? "QISMAN" : "TOLANMAGAN";
      // Send Telegram notification (fire-and-forget)
      const guruhNom = prev.guruhlar.find(g => g.id === oquvchi.guruhId)?.nom || "";
      const oyAti = new Date(sana).toLocaleDateString("uz-UZ", { year:"numeric", month:"long" });
      const totalIncome = prev.tolovlar.reduce((s, t) => s + t.summa, 0) + summa;
      const todayPrev = prev.tolovlar.filter(t => t.sana === sana);
      const todayTotal = todayPrev.reduce((s, t) => s + t.summa, 0) + summa;
      const todayCount = todayPrev.length + 1;
      fetch("/api/telegram/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentName: oquvchi.ism, groupName: guruhNom, amount: summa, month: oyAti, paidBy: adminIsm, totalIncome, todayTotal, todayCount }),
      }).catch(() => {});
      return {
        ...prev,
        tolovlar: [...prev.tolovlar, newTolov],
        oquvchilar: prev.oquvchilar.map(o => o.id===oquvchi.id ? { ...o, tolanganSumma:yangi, tolovHolati:holat, tolovSanasi:sana } : o),
      };
    });
  }, [doUpdate]);

  return <DataCtx.Provider value={{ data, setGuruhlar, setOquvchilar, setTolovlar, setDavomatlar, setXarajatlar, setXabarlar, setXodimlar, setFoizlar, recordPayment }}>{children}</DataCtx.Provider>;
}

const useAuth = () => useContext(AuthCtx);
const useData = () => useContext(DataCtx);

// ─── Helpers ───────────────────────────────────────────────────────────────
const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n) + " so'm";
const today = () => new Date().toISOString().split("T")[0];
const nowTime = () => new Date().toTimeString().slice(0,5);
function nextId(arr: { id:number }[]) { return arr.length ? Math.max(...arr.map(x=>x.id))+1 : 1; }
const DAYS_SHORT = ["Du","Se","Cho","Pay","Ju","Sha"];
const DAYS_FULL = ["Dushanba","Seshanba","Chorshanba","Payshanba","Juma","Shanba"];
function parseJadval(jadval: string) {
  const parts = jadval.trim().split(" ");
  if (parts.length < 2) return [];
  const days = parts[0].split(",");
  const times = parts[1].split("-");
  return days.map(d => ({ dayIdx: DAYS_SHORT.indexOf(d.trim()), start: times[0]||"", end: times[1]||"" })).filter(x => x.dayIdx >= 0);
}

// ─── UI Primitives ─────────────────────────────────────────────────────────
function Card({ children, className="" }: { children:ReactNode; className?:string }) {
  return <div className={`bg-white rounded-2xl border border-border/60 p-4 card-glow ${className}`}>{children}</div>;
}
const BADGE_CLS = {
  green:"bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/20",
  red:"bg-red-500/12 text-red-700 ring-1 ring-red-500/20",
  yellow:"bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/20",
  blue:"bg-indigo-500/12 text-indigo-700 ring-1 ring-indigo-500/20",
  gray:"bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/15",
  purple:"bg-purple-500/12 text-purple-700 ring-1 ring-purple-500/20",
};
function Badge({ label, color }: { label:string; color:keyof typeof BADGE_CLS }) {
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${BADGE_CLS[color]}`}>{label}</span>;
}
function Btn({ children, onClick, variant="primary", size="md", className="", type="button", disabled=false }:
  { children:ReactNode; onClick?:()=>void; variant?:"primary"|"secondary"|"danger"|"ghost"|"success"|"teal"; size?:"sm"|"md"; className?:string; type?:"button"|"submit"; disabled?:boolean }) {
  const sz = size==="sm" ? "px-3.5 py-1.5 text-xs gap-1.5" : "px-5 py-2.5 text-sm gap-2";
  const v = {
    primary:"bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 btn-glow shadow-sm",
    secondary:"bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-sm",
    danger:"bg-gradient-to-r from-red-500 to-rose-500 text-white hover:from-red-400 hover:to-rose-400 shadow-sm",
    ghost:"bg-transparent hover:bg-accent text-foreground",
    success:"bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:from-emerald-400 hover:to-teal-400 shadow-sm",
    teal:"bg-gradient-to-r from-cyan-500 to-sky-500 text-white hover:from-cyan-400 hover:to-sky-400 shadow-sm",
  }[variant];
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${sz} ${v} ${className}`}>{children}</button>;
}
function Input({ label, ...props }: { label?:string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</label>}
      <input className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 bg-white transition-all placeholder:text-slate-300 shadow-sm" {...props} />
    </div>
  );
}
function Select({ label, children, ...props }: { label?:string } & React.SelectHTMLAttributes<HTMLSelectElement> & { children:ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</label>}
      <select className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 bg-white transition-all shadow-sm" {...props}>{children}</select>
    </div>
  );
}
function Modal({ open, onClose, title, children }: { open:boolean; onClose:()=>void; title:string; children:ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-white/60">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 rounded-t-2xl">
          <h2 className="font-bold text-base text-slate-800">{title}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/80 text-slate-400 hover:text-slate-700 text-lg leading-none transition-colors">&times;</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Login ─────────────────────────────────────────────────────────────────
function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<"user"|"pass"|null>(null);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setErr("");
    setTimeout(() => { if (!login(username, password)) { setErr("Username yoki parol noto'g'ri"); } setLoading(false); }, 500);
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{background:"linear-gradient(135deg, hsl(245,80%,14%) 0%, hsl(225,75%,22%) 40%, hsl(205,80%,30%) 70%, hsl(190,70%,36%) 100%)"}}>

      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <div className="cloud-drift-1 absolute rounded-full" style={{ width:"520px", height:"520px", top:"-120px", left:"-100px", background:"radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)" }} />
        <div className="cloud-drift-2 absolute rounded-full" style={{ width:"600px", height:"600px", top:"50px", right:"-150px", background:"radial-gradient(circle, rgba(96,165,250,0.14) 0%, transparent 70%)" }} />
        <div className="cloud-drift-3 absolute rounded-full" style={{ width:"400px", height:"400px", bottom:"-60px", left:"15%", background:"radial-gradient(circle, rgba(52,211,153,0.12) 0%, transparent 70%)" }} />
        <div className="cloud-drift-1 absolute rounded-full" style={{ width:"300px", height:"300px", bottom:"10%", right:"8%", background:"radial-gradient(circle, rgba(244,114,182,0.10) 0%, transparent 70%)" }} />
        {/* Subtle grid */}
        <div className="absolute inset-0" style={{ backgroundImage:"linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)", backgroundSize:"48px 48px" }} />
        {/* Bottom glow */}
        <div className="absolute bottom-0 left-0 right-0 h-48" style={{ background:"linear-gradient(to top, rgba(99,102,241,0.08), transparent)" }} />
      </div>

      <div className="w-full max-w-[380px] z-10" style={{animation:"loginEnter 0.6s cubic-bezier(0.34,1.56,0.64,1) both"}}>

        {/* Logo + Title */}
        <div className="text-center mb-8">
          <div className="relative inline-block mb-5">
            <div className="w-24 h-24 rounded-3xl flex items-center justify-center mx-auto shadow-2xl border border-white/20"
              style={{background:"linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%)", backdropFilter:"blur(16px)"}}>
              <span style={{fontSize:"42px", lineHeight:1}}>🏫</span>
            </div>
            {/* Glow ring */}
            <div className="absolute inset-0 rounded-3xl" style={{boxShadow:"0 0 40px rgba(139,92,246,0.35)", opacity:0.7}} />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight" style={{textShadow:"0 2px 20px rgba(0,0,0,0.3)"}}>Hayat Land</h1>
          <p className="text-lg font-semibold text-white/70 -mt-0.5">Academy</p>
          <div className="w-12 h-0.5 mx-auto mt-3 rounded-full" style={{background:"linear-gradient(90deg, transparent, rgba(139,92,246,0.8), transparent)"}} />
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-white/15 overflow-hidden"
          style={{background:"rgba(255,255,255,0.07)", backdropFilter:"blur(28px)", boxShadow:"0 30px 60px rgba(0,0,0,0.35), 0 1px 0 rgba(255,255,255,0.12) inset"}}>

          <div className="px-8 pt-7 pb-8">
            <p className="text-white/50 text-sm font-medium mb-6 text-center tracking-wide">Tizimga kiring</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Username */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-white/50 uppercase tracking-widest">Foydalanuvchi nomi</label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" style={{fontSize:"15px"}}>👤</div>
                  <input
                    className="w-full border rounded-2xl pl-10 pr-4 py-3 text-sm outline-none text-white placeholder:text-white/20"
                    style={{
                      background: focused==="user" ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.08)",
                      borderColor: focused==="user" ? "rgba(139,92,246,0.6)" : "rgba(255,255,255,0.15)",
                      boxShadow: focused==="user" ? "0 0 0 3px rgba(139,92,246,0.15)" : "none",
                      transition: "all 0.2s ease"
                    }}
                    value={username}
                    onChange={e=>{ setUsername(e.target.value); setErr(""); }}
                    onFocus={()=>setFocused("user")}
                    onBlur={()=>setFocused(null)}
                    placeholder="username"
                    autoComplete="username"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-white/50 uppercase tracking-widest">Parol</label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" style={{fontSize:"15px"}}>🔒</div>
                  <input
                    type={showPass ? "text" : "password"}
                    className="w-full border rounded-2xl pl-10 pr-11 py-3 text-sm outline-none text-white placeholder:text-white/20"
                    style={{
                      background: focused==="pass" ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.08)",
                      borderColor: focused==="pass" ? "rgba(139,92,246,0.6)" : "rgba(255,255,255,0.15)",
                      boxShadow: focused==="pass" ? "0 0 0 3px rgba(139,92,246,0.15)" : "none",
                      transition: "all 0.2s ease"
                    }}
                    value={password}
                    onChange={e=>{ setPassword(e.target.value); setErr(""); }}
                    onFocus={()=>setFocused("pass")}
                    onBlur={()=>setFocused(null)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button type="button" tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                    onClick={()=>setShowPass(v=>!v)}>
                    {showPass ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {/* Error */}
              {err && (
                <div className="flex items-center gap-2 bg-rose-500/15 border border-rose-400/25 rounded-2xl px-4 py-2.5" style={{animation:"shake 0.4s ease"}}>
                  <span>⚠️</span>
                  <p className="text-rose-300 text-sm">{err}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading||!username||!password}
                className="w-full mt-1 py-3.5 rounded-2xl font-bold text-sm text-white relative overflow-hidden disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background:"linear-gradient(135deg, #7c3aed, #6366f1, #4f86f7)",
                  backgroundSize:"200% 200%",
                  boxShadow:"0 6px 24px rgba(99,79,230,0.5)",
                  transition:"all 0.25s ease",
                  animation: (!loading && username && password) ? "gradientShift 3s ease infinite" : "none"
                }}>
                {loading
                  ? <span className="flex items-center justify-center gap-2"><span style={{animation:"spin 0.8s linear infinite", display:"inline-block"}}>⏳</span> Kirilmoqda...</span>
                  : "Kirish →"
                }
              </button>
            </form>
          </div>

          {/* Footer stripe */}
          <div className="px-8 py-3 border-t border-white/8 flex items-center justify-center">
            <p className="text-[11px] text-white/25">© 2026 Hayat Land Academy</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Quick Pay Modal (reusable) ─────────────────────────────────────────────
function QuickPayModal({ oquvchi, open, onClose }: { oquvchi: Oquvchi|null; open:boolean; onClose:()=>void }) {
  const { user } = useAuth();
  const { recordPayment } = useData();
  const [summa, setSumma] = useState("");
  const [sana, setSana] = useState(today());
  const [vaqt, setVaqt] = useState(nowTime());
  useEffect(() => { if (oquvchi) { setSumma(String(Math.max(0, oquvchi.oylikTolov - oquvchi.tolanganSumma))); setSana(today()); setVaqt(nowTime()); } }, [oquvchi]);
  if (!oquvchi) return null;
  const qoldi = Math.max(0, oquvchi.oylikTolov - oquvchi.tolanganSumma);
  const save = () => {
    if (!summa || Number(summa) <= 0) return;
    recordPayment(oquvchi, Number(summa), sana, vaqt, user?.name||"");
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={`💳 To'lov — ${oquvchi.ism}`}>
      <div className="flex flex-col gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm space-y-1">
          <div className="flex justify-between"><span className="text-muted-foreground">Oylik:</span><strong>{fmt(oquvchi.oylikTolov)}</strong></div>
          <div className="flex justify-between"><span className="text-muted-foreground">To'langan:</span><strong className="text-emerald-700">{fmt(oquvchi.tolanganSumma)}</strong></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Qoldi:</span><strong className="text-red-600">{fmt(qoldi)}</strong></div>
        </div>
        <Input label="Summa (so'm) *" type="number" value={summa} onChange={e=>setSumma(e.target.value)} placeholder="500000" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Sana" type="date" value={sana} onChange={e=>setSana(e.target.value)} />
          <Input label="Vaqt" type="time" value={vaqt} onChange={e=>setVaqt(e.target.value)} />
        </div>
        <div className="flex gap-3">
          <Btn variant="secondary" onClick={onClose} className="flex-1">Bekor</Btn>
          <Btn onClick={save} className="flex-1" disabled={!summa||Number(summa)<=0}>✅ Saqlash</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────
function Dashboard() {
  const { data } = useData();
  const { user } = useAuth();
  const { guruhlar, oquvchilar, tolovlar, foizlar } = data;
  const [tgSending, setTgSending] = useState(false);
  const [tgMsg, setTgMsg] = useState<{ok:boolean;text:string}|null>(null);
  const totalKirim = tolovlar.reduce((s,t)=>s+t.summa, 0);
  const bugunTolovlar = tolovlar.filter(t=>t.sana===today());
  const bugunKirim = bugunTolovlar.reduce((s,t)=>s+t.summa, 0);
  const myGuruhlar = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm) : guruhlar;

  const sendDailyReport = async () => {
    setTgSending(true); setTgMsg(null);
    const dateStr = new Date().toLocaleDateString("uz-UZ", { year:"numeric", month:"long", day:"numeric" });
    const byGroup = guruhlar.map(g => {
      const oqs = oquvchilar.filter(o=>o.guruhId===g.id);
      const pays = bugunTolovlar.filter(t=>oqs.some(o=>o.id===t.oquvchiId));
      return { name:g.nom, count:pays.length, amount:pays.reduce((s,t)=>s+t.summa,0) };
    });
    const payments = bugunTolovlar.map(t => {
      const guruh = guruhlar.find(g=>oquvchilar.find(o=>o.id===t.oquvchiId)?.guruhId===g.id);
      return { name:t.oquvchiIsm, group:guruh?.nom||"", amount:t.summa, time:t.vaqt };
    });
    try {
      const res = await fetch("/api/telegram/daily-report", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ date:dateStr, payments, todayTotal:bugunKirim, totalIncome:totalKirim, byGroup }),
      });
      const d = await res.json() as {ok:boolean};
      setTgMsg(d.ok ? {ok:true,text:"✅ Hisobot yuborildi!"} : {ok:false,text:"❌ Xatolik"});
    } catch { setTgMsg({ok:false,text:"❌ Server xatosi"}); }
    finally { setTgSending(false); setTimeout(()=>setTgMsg(null), 4000); }
  };

  const myFoiz = user?.oqituvchiIsm ? (foizlar[user.oqituvchiIsm] ?? 40) : 0;
  const myKirim = user?.role==="TEACHER" && user.oqituvchiIsm
    ? tolovlar.filter(t => { const o=oquvchilar.find(o=>o.id===t.oquvchiId); return o && myGuruhlar.some(g=>g.id===o.guruhId); }).reduce((s,t)=>s+t.summa, 0)
    : 0;
  const myOylik = Math.round(myKirim * myFoiz / 100);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-2xl shadow-sm">🏫</div>
          <div>
            <h1 className="text-xl font-bold">Xush kelibsiz, {user?.name}!</h1>
            <p className="text-muted-foreground text-sm">{new Date().toLocaleDateString("uz-UZ",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</p>
          </div>
        </div>
        {user?.role!=="TEACHER" && (
          <div className="flex items-center gap-2">
            {tgMsg && <span className={`text-sm font-medium ${tgMsg.ok?"text-emerald-600":"text-red-500"}`}>{tgMsg.text}</span>}
            <Btn size="sm" onClick={sendDailyReport} disabled={tgSending}>
              {tgSending ? "Yuborilmoqda..." : "📤 Bugungi hisobot"}
            </Btn>
          </div>
        )}
      </div>

      {user?.role!=="TEACHER" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { t:"O'quvchilar", v:oquvchilar.length, icon:"👥", c:"border-emerald-400" },
            { t:"To'lagan", v:`${oquvchilar.filter(o=>o.tolovHolati==="TOLANGAN").length} ta`, icon:"✅", c:"border-green-400" },
            { t:"To'lamagan", v:`${oquvchilar.filter(o=>o.tolovHolati==="TOLANMAGAN").length} ta`, icon:"⚠️", c:"border-red-400" },
            { t:"Jami kirim", v:fmt(totalKirim), icon:"💰", c:"border-amber-400" },
          ].map(s => (
            <Card key={s.t} className={`border-l-4 ${s.c}`}>
              <div className="flex items-start justify-between">
                <div><p className="text-xs text-muted-foreground uppercase font-medium tracking-wide">{s.t}</p><p className="text-lg font-bold mt-0.5 leading-tight">{s.v}</p></div>
                <span className="text-xl">{s.icon}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {user?.role==="TEACHER" && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-l-4 border-emerald-400">
            <p className="text-xs text-muted-foreground uppercase font-medium">Guruhlarim</p>
            <p className="text-2xl font-bold mt-1">{myGuruhlar.length}</p>
          </Card>
          <Card className="border-l-4 border-amber-400">
            <p className="text-xs text-muted-foreground uppercase font-medium">Hisoblangan oylik ({myFoiz}%)</p>
            <p className="text-xl font-bold mt-1 text-emerald-700">{fmt(myOylik)}</p>
          </Card>
        </div>
      )}

      {user?.role!=="TEACHER" && bugunTolovlar.length>0 && (
        <Card>
          <h2 className="font-semibold mb-3 flex items-center gap-2">📅 Bugungi to'lovlar <Badge label={`${bugunTolovlar.length} ta • ${fmt(bugunKirim)}`} color="green" /></h2>
          <div className="flex flex-col gap-2">
            {bugunTolovlar.map(t=>(
              <div key={t.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                <div><p className="font-medium text-sm">{t.oquvchiIsm}</p><p className="text-xs text-muted-foreground">{t.vaqt}</p></div>
                <Badge label={fmt(t.summa)} color="green" />
              </div>
            ))}
          </div>
        </Card>
      )}

      <div>
        <h2 className="font-semibold mb-3 flex items-center gap-2">📚 Guruhlar <Badge label={`${myGuruhlar.length} ta`} color="blue" /></h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {myGuruhlar.map(g=>{
            const cnt=oquvchilar.filter(o=>o.guruhId===g.id).length;
            const tol=oquvchilar.filter(o=>o.guruhId===g.id&&o.tolovHolati==="TOLANGAN").length;
            return (
              <Card key={g.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{g.nom}</p>
                    <p className="text-muted-foreground text-xs mt-0.5">{g.fan} • {g.jadval}</p>
                  </div>
                  <div className="text-right shrink-0"><p className="text-xl font-bold">{cnt}</p><p className="text-xs text-muted-foreground">o'quvchi</p></div>
                </div>
                {user?.role!=="TEACHER" && (
                  <div className="mt-2 flex gap-2 flex-wrap">
                    <Badge label={`${tol} to'lagan`} color="green" />
                    <Badge label={`${cnt-tol} to'lamagan`} color="red" />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Guruhlar ───────────────────────────────────────────────────────────────
function GuruhlarPage() {
  const { user } = useAuth();
  const { data, setGuruhlar, setOquvchilar } = useData();
  const { guruhlar, oquvchilar, xodimlar } = data;
  const [modal, setModal] = useState<"add"|"edit"|null>(null);
  const [sel, setSel] = useState<Guruh|null>(null);
  const [form, setForm] = useState({ nom:"", fan:"", oqituvchi:"", jadval:"", telegramChatId:"" });
  const [sendModal, setSendModal] = useState<Guruh|null>(null);
  const [xabarMatn, setXabarMatn] = useState("");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ok:boolean;text:string}|null>(null);
  const canEdit = user?.role!=="TEACHER";
  const allTeachers = [...STATIC_USERS.filter(u=>u.role==="TEACHER").map(u=>u.oqituvchiIsm||u.name), ...xodimlar.map(x=>x.ism)];
  const myGuruhlar = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm) : guruhlar;

  const save = () => {
    if (!form.nom||!form.fan||!form.oqituvchi) return;
    if (modal==="add") setGuruhlar([...guruhlar, { id:nextId(guruhlar), ...form }]);
    else if (sel) setGuruhlar(guruhlar.map(g=>g.id===sel.id ? { ...g, ...form } : g));
    setModal(null);
  };
  const del = (g:Guruh) => { if (!confirm(`"${g.nom}" guruhini o'chirasizmi?`)) return; setGuruhlar(guruhlar.filter(x=>x.id!==g.id)); setOquvchilar(oquvchilar.filter(o=>o.guruhId!==g.id)); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">📚 Guruhlar</h1>
        {canEdit && <Btn onClick={()=>{ setForm({nom:"",fan:"",oqituvchi:"",jadval:"",telegramChatId:""}); setSel(null); setModal("add"); }} size="sm">+ Guruh qo'shish</Btn>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {myGuruhlar.map(g=>{
          const cnt=oquvchilar.filter(o=>o.guruhId===g.id).length;
          return (
            <Card key={g.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{g.nom}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">📖 {g.fan}</p>
                  <p className="text-sm text-muted-foreground">👤 {g.oqituvchi}</p>
                  <p className="text-sm text-muted-foreground">🕐 {g.jadval}</p>
                  {g.telegramChatId && <p className="text-sm text-muted-foreground">🤖 Chat ID: <span className="font-mono text-xs">{g.telegramChatId}</span></p>}
                  <p className="text-sm font-medium mt-1">👥 {cnt} o'quvchi</p>
                </div>
                {canEdit && (
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <Btn variant="secondary" size="sm" onClick={()=>{ setForm({nom:g.nom,fan:g.fan,oqituvchi:g.oqituvchi,jadval:g.jadval,telegramChatId:g.telegramChatId||""}); setSel(g); setModal("edit"); }}>Tahrir</Btn>
                    {g.telegramChatId && <Btn variant="secondary" size="sm" onClick={()=>{ setSendModal(g); setXabarMatn(""); setSendResult(null); }}>📤 Xabar</Btn>}
                    <Btn variant="danger" size="sm" onClick={()=>del(g)}>O'chir</Btn>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
        {myGuruhlar.length===0 && <p className="text-center text-muted-foreground py-8">Guruhlar mavjud emas</p>}
      </div>
      <Modal open={!!modal} onClose={()=>setModal(null)} title={modal==="add"?"Guruh qo'shish":"Guruhni tahrirlash"}>
        <div className="flex flex-col gap-4">
          <Input label="Guruh nomi *" value={form.nom} onChange={e=>setForm({...form,nom:e.target.value})} placeholder="Ingliz tili Beginner" />
          <Input label="Fan *" value={form.fan} onChange={e=>setForm({...form,fan:e.target.value})} placeholder="Ingliz tili" />
          <Select label="O'qituvchi *" value={form.oqituvchi} onChange={e=>setForm({...form,oqituvchi:e.target.value})}>
            <option value="">Tanlang...</option>
            {allTeachers.map(t=><option key={t} value={t}>{t}</option>)}
          </Select>
          <Input label="Jadval" value={form.jadval} onChange={e=>setForm({...form,jadval:e.target.value})} placeholder="Du,Cho,Ju 09:00-11:00" />
          <Input label="🤖 Telegram Chat ID" value={form.telegramChatId} onChange={e=>setForm({...form,telegramChatId:e.target.value})} placeholder="-1001234567890" />
          <p className="text-xs text-muted-foreground -mt-2">Guruh Telegram chatining ID sini kiriting. Bot shu guruhga xabar yuboradi.</p>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(null)} className="flex-1">Bekor</Btn>
            <Btn onClick={save} className="flex-1" disabled={!form.nom||!form.fan||!form.oqituvchi}>Saqlash</Btn>
          </div>
        </div>
      </Modal>

      {/* ── Guruhga Telegram xabar yuborish modali ── */}
      <Modal open={!!sendModal} onClose={()=>{ setSendModal(null); setSendResult(null); }} title={`📤 Xabar yuborish — ${sendModal?.nom}`}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Chat ID: <span className="font-mono font-medium text-foreground">{sendModal?.telegramChatId}</span></p>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Xabar matni *</label>
            <textarea
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              rows={5}
              placeholder="Guruh a'zolariga yuboriladigan xabar..."
              value={xabarMatn}
              onChange={e=>setXabarMatn(e.target.value)}
            />
          </div>
          {sendResult && (
            <p className={`text-sm font-medium ${sendResult.ok ? "text-green-600" : "text-red-500"}`}>{sendResult.text}</p>
          )}
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>{ setSendModal(null); setSendResult(null); }} className="flex-1">Bekor</Btn>
            <Btn
              onClick={async ()=>{
                if (!xabarMatn.trim() || !sendModal?.telegramChatId) return;
                setSending(true); setSendResult(null);
                try {
                  const res = await fetch("/api/telegram/send-group-message", {
                    method:"POST",
                    headers:{"Content-Type":"application/json"},
                    body: JSON.stringify({ chatId: sendModal.telegramChatId, message: xabarMatn, groupName: sendModal.nom }),
                  });
                  const d = await res.json();
                  setSendResult(d.ok ? {ok:true,text:"✅ Xabar muvaffaqiyatli yuborildi!"} : {ok:false,text:`❌ Xatolik: ${d.error||"Noma'lum xato"}`});
                } catch { setSendResult({ok:false,text:"❌ Server bilan aloqa xatosi"}); }
                setSending(false);
              }}
              className="flex-1"
              disabled={!xabarMatn.trim()||sending}
            >{sending ? "Yuborilmoqda..." : "📤 Yuborish"}</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── O'quvchilar ────────────────────────────────────────────────────────────
function OquvchilarPage() {
  const { user } = useAuth();
  const { data, setOquvchilar, recordPayment } = useData();
  const { guruhlar, oquvchilar } = data;
  const [modal, setModal] = useState<"add"|"edit"|null>(null);
  const [payModal, setPayModal] = useState(false);
  const [selOquvchi, setSelOquvchi] = useState<Oquvchi|null>(null);
  const [sel, setSel] = useState<Oquvchi|null>(null);
  const [search, setSearch] = useState("");
  const [filterGuruh, setFilterGuruh] = useState<number|"">("");
  const [filterHolat, setFilterHolat] = useState<""|TolovHolati>("");
  const [form, setForm] = useState({ ism:"", tel:"", guruhId:"", oylikTolov:"" });
  const canEdit = user?.role!=="TEACHER";

  const myGuruhIds = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm).map(g=>g.id) : null;
  const filtered = oquvchilar.filter(o=>{
    if (myGuruhIds&&!myGuruhIds.includes(o.guruhId)) return false;
    if (filterGuruh!==""&&o.guruhId!==Number(filterGuruh)) return false;
    if (filterHolat&&o.tolovHolati!==filterHolat) return false;
    if (search&&!o.ism.toLowerCase().includes(search.toLowerCase())&&!o.tel.includes(search)) return false;
    return true;
  });
  const visibleGuruhlar = myGuruhIds ? guruhlar.filter(g=>myGuruhIds.includes(g.id)) : guruhlar;

  const save = () => {
    if (!form.ism||!form.guruhId) return;
    if (modal==="add") setOquvchilar([...oquvchilar,{ id:nextId(oquvchilar), ism:form.ism, tel:form.tel, guruhId:Number(form.guruhId), oylikTolov:Number(form.oylikTolov)||0, tolanganSumma:0, tolovHolati:"TOLANMAGAN", tolovSanasi:null }]);
    else if (sel) setOquvchilar(oquvchilar.map(o=>o.id===sel.id ? { ...o, ism:form.ism, tel:form.tel, guruhId:Number(form.guruhId), oylikTolov:Number(form.oylikTolov)||o.oylikTolov } : o));
    setModal(null);
  };
  const del = (o:Oquvchi) => { if (!confirm(`"${o.ism}"ni o'chirasizmi?`)) return; setOquvchilar(oquvchilar.filter(x=>x.id!==o.id)); };

  const holatColor = (h:TolovHolati) => h==="TOLANGAN" ? "green" : h==="QISMAN" ? "yellow" : "red";
  const holatLabel = (h:TolovHolati) => h==="TOLANGAN" ? "✅ To'lagan" : h==="QISMAN" ? "⚡ Qisman" : "❌ To'lamagan";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">👥 O'quvchilar ({filtered.length})</h1>
        {canEdit && <Btn onClick={()=>{ setForm({ism:"",tel:"",guruhId:"",oylikTolov:""}); setSel(null); setModal("add"); }} size="sm">+ O'quvchi qo'shish</Btn>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Input placeholder="Qidirish..." value={search} onChange={e=>setSearch(e.target.value)} />
        <Select value={filterGuruh} onChange={e=>setFilterGuruh(e.target.value===""?"":Number(e.target.value))}>
          <option value="">Barcha guruhlar</option>
          {visibleGuruhlar.map(g=><option key={g.id} value={g.id}>{g.nom}</option>)}
        </Select>
        <Select value={filterHolat} onChange={e=>setFilterHolat(e.target.value as TolovHolati|"")}>
          <option value="">Barcha holat</option>
          <option value="TOLANGAN">To'lagan</option>
          <option value="TOLANMAGAN">To'lamagan</option>
          <option value="QISMAN">Qisman</option>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        {filtered.map(o=>{
          const guruh=guruhlar.find(g=>g.id===o.guruhId);
          const qoldi=Math.max(0,o.oylikTolov-o.tolanganSumma);
          return (
            <Card key={o.id}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                  {o.ism.split(" ").map(w=>w[0]).join("").slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{o.ism}</p>
                    <Badge label={holatLabel(o.tolovHolati)} color={holatColor(o.tolovHolati)} />
                  </div>
                  <p className="text-muted-foreground text-xs">{o.tel} • {guruh?.nom||"—"}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5 max-w-32">
                      <div className="bg-primary h-1.5 rounded-full transition-all" style={{ width:`${o.oylikTolov?Math.min(100,o.tolanganSumma/o.oylikTolov*100):0}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground">{fmt(o.tolanganSumma)}/{fmt(o.oylikTolov)}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  {canEdit && qoldi>0 && (
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={()=>{ if(confirm(`${o.ism}\n${fmt(qoldi)} to'landi deb belgilansinmi?`)) recordPayment(o, qoldi, today(), nowTime(), user?.name||""); }}
                        className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-all shadow-sm">
                        ✅ To'landi
                      </button>
                      <button
                        onClick={()=>{ setSelOquvchi(o); setPayModal(true); }}
                        className="bg-white border border-emerald-400 text-emerald-700 hover:bg-emerald-50 text-xs font-medium px-3 py-1.5 rounded-xl transition-all">
                        💳 Boshqa summa
                      </button>
                    </div>
                  )}
                  {canEdit && (
                    <div className="flex gap-1">
                      <Btn variant="secondary" size="sm" onClick={()=>{ setForm({ism:o.ism,tel:o.tel,guruhId:String(o.guruhId),oylikTolov:String(o.oylikTolov)}); setSel(o); setModal("edit"); }}>✏️</Btn>
                      <Btn variant="danger" size="sm" onClick={()=>del(o)}>🗑</Btn>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
        {filtered.length===0 && <p className="text-center text-muted-foreground py-8">O'quvchilar topilmadi</p>}
      </div>

      <QuickPayModal oquvchi={selOquvchi} open={payModal} onClose={()=>setPayModal(false)} />

      <Modal open={!!modal} onClose={()=>setModal(null)} title={modal==="add"?"O'quvchi qo'shish":"O'quvchini tahrirlash"}>
        <div className="flex flex-col gap-4">
          <Input label="Ismi sharifi *" value={form.ism} onChange={e=>setForm({...form,ism:e.target.value})} placeholder="To'liq ism" />
          <Input label="Telefon" value={form.tel} onChange={e=>setForm({...form,tel:e.target.value})} placeholder="+998901234567" />
          <Select label="Guruh *" value={form.guruhId} onChange={e=>setForm({...form,guruhId:e.target.value})}>
            <option value="">Tanlang...</option>
            {visibleGuruhlar.map(g=><option key={g.id} value={g.id}>{g.nom}</option>)}
          </Select>
          <Input label="Oylik to'lov (so'm)" type="number" value={form.oylikTolov} onChange={e=>setForm({...form,oylikTolov:e.target.value})} placeholder="500000" />
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(null)} className="flex-1">Bekor</Btn>
            <Btn onClick={save} className="flex-1" disabled={!form.ism||!form.guruhId}>Saqlash</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── To'lovlar ──────────────────────────────────────────────────────────────
function TolovlarPage() {
  const { user } = useAuth();
  const { data, recordPayment } = useData();
  const { guruhlar, oquvchilar, tolovlar } = data;
  const [modal, setModal] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ oquvchiId:"", summa:"", sana:today(), vaqt:nowTime() });
  const canEdit = user?.role!=="TEACHER";
  const myGuruhIds = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm).map(g=>g.id) : null;
  const filteredTolovlar = tolovlar.filter(t=>{
    if (myGuruhIds) { const oq=oquvchilar.find(o=>o.id===t.oquvchiId); if (!oq||!myGuruhIds.includes(oq.guruhId)) return false; }
    if (search&&!t.oquvchiIsm.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const visibleOquvchilar = myGuruhIds ? oquvchilar.filter(o=>myGuruhIds.includes(o.guruhId)) : oquvchilar;
  const selOquvchi = visibleOquvchilar.find(o=>o.id===Number(form.oquvchiId));
  const saveTolov = () => {
    if (!form.oquvchiId||!form.summa) return;
    const oq=oquvchilar.find(o=>o.id===Number(form.oquvchiId)); if (!oq) return;
    recordPayment(oq, Number(form.summa), form.sana, form.vaqt, user?.name||"");
    setModal(false); setForm({ oquvchiId:"", summa:"", sana:today(), vaqt:nowTime() });
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold">💰 To'lovlar</h1><p className="text-sm text-muted-foreground">Jami: {fmt(filteredTolovlar.reduce((s,t)=>s+t.summa,0))}</p></div>
        {canEdit && <Btn onClick={()=>setModal(true)} size="sm">+ To'lov qabul qilish</Btn>}
      </div>
      <Input placeholder="O'quvchi nomi bo'yicha qidirish..." value={search} onChange={e=>setSearch(e.target.value)} />
      <div className="flex flex-col gap-2">
        {filteredTolovlar.slice().reverse().map(t=>(
          <Card key={t.id} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
              {t.oquvchiIsm.split(" ").map(w=>w[0]).join("").slice(0,2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{t.oquvchiIsm}</p>
              <p className="text-muted-foreground text-xs">{t.sana} {t.vaqt} • {t.adminIsm}</p>
            </div>
            <Badge label={fmt(t.summa)} color="green" />
          </Card>
        ))}
        {filteredTolovlar.length===0 && <p className="text-center text-muted-foreground py-8">To'lovlar topilmadi</p>}
      </div>
      <Modal open={modal} onClose={()=>setModal(false)} title="To'lov qabul qilish">
        <div className="flex flex-col gap-4">
          <Select label="O'quvchi *" value={form.oquvchiId} onChange={e=>setForm({...form,oquvchiId:e.target.value})}>
            <option value="">Tanlang...</option>
            {visibleOquvchilar.map(o=><option key={o.id} value={o.id}>{o.ism} ({guruhlar.find(g=>g.id===o.guruhId)?.nom})</option>)}
          </Select>
          {selOquvchi && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm space-y-1">
              <div className="flex justify-between"><span>Oylik:</span><strong>{fmt(selOquvchi.oylikTolov)}</strong></div>
              <div className="flex justify-between"><span>To'langan:</span><strong className="text-emerald-700">{fmt(selOquvchi.tolanganSumma)}</strong></div>
              <div className="flex justify-between"><span>Qoldi:</span><strong className="text-red-600">{fmt(Math.max(0,selOquvchi.oylikTolov-selOquvchi.tolanganSumma))}</strong></div>
            </div>
          )}
          <Input label="Summa (so'm) *" type="number" value={form.summa} onChange={e=>setForm({...form,summa:e.target.value})} placeholder="500000" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Sana" type="date" value={form.sana} onChange={e=>setForm({...form,sana:e.target.value})} />
            <Input label="Vaqt" type="time" value={form.vaqt} onChange={e=>setForm({...form,vaqt:e.target.value})} />
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(false)} className="flex-1">Bekor</Btn>
            <Btn onClick={saveTolov} className="flex-1" disabled={!form.oquvchiId||!form.summa}>Saqlash</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── O'qituvchilar (full management) ────────────────────────────────────────
function OqituvchilarPage() {
  const { data, setXodimlar, setFoizlar } = useData();
  const { guruhlar, oquvchilar, tolovlar, xodimlar, foizlar } = data;
  const [modal, setModal] = useState<"add"|"edit"|"foiz"|null>(null);
  const [sel, setSel] = useState<Xodim|null>(null);
  const [form, setForm] = useState({ ism:"", username:"", password:"", fan:"", tel:"", foiz:"40" });
  const [foizModal, setFoizModal] = useState<{name:string;foiz:number}|null>(null);

  const staticTeachers = STATIC_USERS.filter(u=>u.role==="TEACHER");

  const save = () => {
    if (!form.ism||!form.username||!form.password) return;
    if (modal==="add") setXodimlar([...xodimlar,{ id:nextId(xodimlar), ism:form.ism, username:form.username, password:form.password, fan:form.fan, tel:form.tel, foiz:Number(form.foiz)||40 }]);
    else if (sel) setXodimlar(xodimlar.map(x=>x.id===sel.id ? { ...x, ...form, foiz:Number(form.foiz)||40 } : x));
    setModal(null);
  };
  const del = (x:Xodim) => { if (!confirm(`"${x.ism}"ni o'chirasizmi?`)) return; setXodimlar(xodimlar.filter(i=>i.id!==x.id)); };

  const saveFoiz = (name:string, foiz:number) => {
    setFoizlar({ ...foizlar, [name]: foiz });
    setFoizModal(null);
  };

  const getTeacherStats = (teacherName: string) => {
    const myG = guruhlar.filter(g=>g.oqituvchi===teacherName);
    const myO = oquvchilar.filter(o=>myG.some(g=>g.id===o.guruhId));
    const myT = tolovlar.filter(t=>myO.some(o=>o.id===t.oquvchiId));
    const totalKirim = myT.reduce((s,t)=>s+t.summa, 0);
    const foiz = foizlar[teacherName] ?? 40;
    const oylik = Math.round(totalKirim * foiz / 100);
    return { guruhCount:myG.length, oquvchiCount:myO.length, totalKirim, foiz, oylik };
  };

  const COLORS = ["emerald","sky","violet","amber","rose","cyan"];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">👨‍🏫 O'qituvchilar</h1>
        <Btn onClick={()=>{ setForm({ism:"",username:"",password:"",fan:"",tel:"",foiz:"40"}); setSel(null); setModal("add"); }} size="sm">+ O'qituvchi qo'shish</Btn>
      </div>

      <div className="flex flex-col gap-3">
        {/* Static teachers */}
        {staticTeachers.map((t,i)=>{
          const stats = getTeacherStats(t.oqituvchiIsm||t.name);
          const color = COLORS[i%COLORS.length];
          return (
            <Card key={t.id}>
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-full bg-${color}-100 text-${color}-700 flex items-center justify-center font-bold text-lg shrink-0`}>
                  {(t.oqituvchiIsm||t.name).split(" ").map(w=>w[0]).join("").slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{t.oqituvchiIsm||t.name}</p>
                      <p className="text-xs text-muted-foreground">@{t.username} • Parol: <span className="font-mono bg-gray-100 px-1 rounded">Teacher2026</span></p>
                    </div>
                    <button onClick={()=>setFoizModal({name:t.oqituvchiIsm||t.name, foiz:stats.foiz})} className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-lg hover:bg-amber-200 transition-colors font-medium shrink-0">
                      🎯 {stats.foiz}% foiz
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-muted rounded-lg p-2 text-center"><p className="text-xs text-muted-foreground">Guruh</p><p className="font-bold">{stats.guruhCount}</p></div>
                    <div className="bg-muted rounded-lg p-2 text-center"><p className="text-xs text-muted-foreground">O'quvchi</p><p className="font-bold">{stats.oquvchiCount}</p></div>
                    <div className="bg-emerald-50 rounded-lg p-2 text-center col-span-2"><p className="text-xs text-muted-foreground">Hisoblangan oylik</p><p className="font-bold text-emerald-700">{fmt(stats.oylik)}</p></div>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}

        {/* Dynamic teachers */}
        {xodimlar.map((x,i)=>{
          const stats = getTeacherStats(x.ism);
          const color = COLORS[(staticTeachers.length+i)%COLORS.length];
          return (
            <Card key={x.id} className="border-l-4 border-primary/30">
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-full bg-${color}-100 text-${color}-700 flex items-center justify-center font-bold text-lg shrink-0`}>
                  {x.ism.split(" ").map(w=>w[0]).join("").slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{x.ism}</p>
                      <p className="text-xs text-muted-foreground">@{x.username} • Parol: <span className="font-mono bg-gray-100 px-1 rounded">{x.password}</span></p>
                      {x.fan && <p className="text-xs text-muted-foreground">Fan: {x.fan}</p>}
                    </div>
                    <div className="flex gap-1 shrink-0 flex-col items-end">
                      <button onClick={()=>setFoizModal({name:x.ism, foiz:stats.foiz})} className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-lg hover:bg-amber-200 transition-colors font-medium">🎯 {stats.foiz}%</button>
                      <div className="flex gap-1">
                        <Btn variant="secondary" size="sm" onClick={()=>{ setForm({ism:x.ism,username:x.username,password:x.password,fan:x.fan||"",tel:x.tel||"",foiz:String(x.foiz)}); setSel(x); setModal("edit"); }}>✏️</Btn>
                        <Btn variant="danger" size="sm" onClick={()=>del(x)}>🗑</Btn>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-muted rounded-lg p-2 text-center"><p className="text-xs text-muted-foreground">Guruh</p><p className="font-bold">{stats.guruhCount}</p></div>
                    <div className="bg-muted rounded-lg p-2 text-center"><p className="text-xs text-muted-foreground">O'quvchi</p><p className="font-bold">{stats.oquvchiCount}</p></div>
                    <div className="bg-emerald-50 rounded-lg p-2 text-center col-span-2"><p className="text-xs text-muted-foreground">Hisoblangan oylik</p><p className="font-bold text-emerald-700">{fmt(stats.oylik)}</p></div>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add/Edit modal */}
      <Modal open={modal==="add"||modal==="edit"} onClose={()=>setModal(null)} title={modal==="add"?"O'qituvchi qo'shish":"O'qituvchini tahrirlash"}>
        <div className="flex flex-col gap-4">
          <Input label="To'liq ismi *" value={form.ism} onChange={e=>setForm({...form,ism:e.target.value})} placeholder="Abdullayev Sarvar" />
          <Input label="Username *" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder="sarvar" />
          <Input label="Parol *" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Kamida 6 belgi" />
          <Input label="Fan (ixtiyoriy)" value={form.fan} onChange={e=>setForm({...form,fan:e.target.value})} placeholder="Matematik" />
          <Input label="Telefon (ixtiyoriy)" value={form.tel} onChange={e=>setForm({...form,tel:e.target.value})} placeholder="+998901234567" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">To'lov foizi: <strong className="text-primary">{form.foiz}%</strong></label>
            <input type="range" min="0" max="100" value={form.foiz} onChange={e=>setForm({...form,foiz:e.target.value})} className="accent-primary" />
            <p className="text-xs text-muted-foreground">O'quvchilar to'lovidan o'qituvchiga beriladigan foiz</p>
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(null)} className="flex-1">Bekor</Btn>
            <Btn onClick={save} className="flex-1" disabled={!form.ism||!form.username||!form.password}>Saqlash</Btn>
          </div>
        </div>
      </Modal>

      {/* Foiz modal */}
      {foizModal && (
        <Modal open={true} onClose={()=>setFoizModal(null)} title={`${foizModal.name} — foizni o'zgartirish`}>
          <div className="flex flex-col gap-4">
            <div className="text-center">
              <p className="text-4xl font-bold text-primary">{foizModal.foiz}%</p>
              <p className="text-muted-foreground text-sm mt-1">O'quvchilar to'lovidan olinadi</p>
            </div>
            <input type="range" min="0" max="100" value={foizModal.foiz} onChange={e=>setFoizModal({...foizModal,foiz:Number(e.target.value)})} className="accent-primary w-full" />
            <div className="flex justify-between text-xs text-muted-foreground"><span>0%</span><span>50%</span><span>100%</span></div>
            <div className="flex gap-3">
              <Btn variant="secondary" onClick={()=>setFoizModal(null)} className="flex-1">Bekor</Btn>
              <Btn onClick={()=>saveFoiz(foizModal.name, foizModal.foiz)} className="flex-1">Saqlash</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Dars Jadval ─────────────────────────────────────────────────────────────
const GROUP_COLORS = ["bg-emerald-100 text-emerald-800 border-emerald-300","bg-sky-100 text-sky-800 border-sky-300","bg-violet-100 text-violet-800 border-violet-300","bg-amber-100 text-amber-800 border-amber-300","bg-rose-100 text-rose-800 border-rose-300","bg-cyan-100 text-cyan-800 border-cyan-300"];

function JadvalPage() {
  const { user } = useAuth();
  const { data } = useData();
  const { guruhlar } = data;
  const myGuruhlar = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm) : guruhlar;

  const jadvalByDay: Record<number, { guruh:Guruh; start:string; end:string; colorIdx:number }[]> = { 0:[], 1:[], 2:[], 3:[], 4:[], 5:[] };
  myGuruhlar.forEach((g,gi)=>{
    const slots = parseJadval(g.jadval);
    slots.forEach(s=>{ if (s.dayIdx>=0&&s.dayIdx<6) jadvalByDay[s.dayIdx].push({ guruh:g, start:s.start, end:s.end, colorIdx:gi%GROUP_COLORS.length }); });
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">📅 Dars Jadvali</h1>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {myGuruhlar.map((g,i)=>(
          <div key={g.id} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${GROUP_COLORS[i%GROUP_COLORS.length]}`}>
            <span className="w-2 h-2 rounded-full bg-current opacity-60" />
            {g.nom}
          </div>
        ))}
      </div>

      {/* Weekly grid */}
      <div className="flex flex-col gap-3">
        {DAYS_FULL.map((dayName,di)=>{
          const slots = jadvalByDay[di];
          if (slots.length===0) return (
            <div key={di} className="flex gap-3 items-center">
              <div className="w-24 shrink-0 text-sm font-medium text-muted-foreground">{dayName.slice(0,3)}</div>
              <div className="flex-1 border-b border-dashed border-border py-2 text-xs text-muted-foreground italic">Dars yo'q</div>
            </div>
          );
          return (
            <Card key={di} className="p-3">
              <p className="font-semibold text-sm text-muted-foreground mb-2">{dayName}</p>
              <div className="flex flex-col gap-2">
                {slots.sort((a,b)=>a.start.localeCompare(b.start)).map((s,si)=>(
                  <div key={si} className={`flex items-center gap-3 p-2.5 rounded-xl border ${GROUP_COLORS[s.colorIdx]}`}>
                    <div className="text-center shrink-0">
                      <p className="text-xs font-bold">{s.start}</p>
                      <p className="text-[10px] opacity-70">—</p>
                      <p className="text-xs font-bold">{s.end}</p>
                    </div>
                    <div className="border-l border-current border-opacity-30 pl-3 flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{s.guruh.nom}</p>
                      <p className="text-xs opacity-70 truncate">👤 {s.guruh.oqituvchi}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Davomat ────────────────────────────────────────────────────────────────
function DavomatPage() {
  const { user } = useAuth();
  const { data, setDavomatlar } = useData();
  const { guruhlar, oquvchilar, davomatlar } = data;
  const [selGuruhId, setSelGuruhId] = useState<number>(0);
  const [selSana, setSelSana] = useState(today());
  const [tgSending, setTgSending] = useState(false);
  const [tgMsg, setTgMsg] = useState<{ok:boolean;text:string}|null>(null);
  const myGuruhlar = user?.role==="TEACHER" ? guruhlar.filter(g=>g.oqituvchi===user.oqituvchiIsm) : guruhlar;
  useEffect(()=>{ if (myGuruhlar.length&&!selGuruhId) setSelGuruhId(myGuruhlar[0].id); },[myGuruhlar.length]);
  const guruhOquvchilar = oquvchilar.filter(o=>o.guruhId===selGuruhId);
  const mavjudDavomat = davomatlar.find(d=>d.guruhId===selGuruhId&&d.sana===selSana);
  const selGuruh = guruhlar.find(g=>g.id===selGuruhId);
  const getHolat = (id:number): DavomatYozuv["holat"] => mavjudDavomat?.yozuvlar.find(y=>y.oquvchiId===id)?.holat||"keldi";
  const setHolat = (oquvchiId:number, holat:DavomatYozuv["holat"]) => {
    const yozuv: DavomatYozuv = { oquvchiId, holat };
    if (mavjudDavomat) {
      const yozuvlar = mavjudDavomat.yozuvlar.filter(y=>y.oquvchiId!==oquvchiId);
      setDavomatlar(davomatlar.map(d=>(d.guruhId===selGuruhId&&d.sana===selSana)?{ ...d, yozuvlar:[...yozuvlar,yozuv] }:d));
    } else {
      setDavomatlar([...davomatlar,{ id:nextId(davomatlar), guruhId:selGuruhId, sana:selSana, yozuvlar:[yozuv] }]);
    }
  };
  const stat = mavjudDavomat ? { keldi:mavjudDavomat.yozuvlar.filter(y=>y.holat==="keldi").length, kelmadi:mavjudDavomat.yozuvlar.filter(y=>y.holat==="kelmadi").length, kech:mavjudDavomat.yozuvlar.filter(y=>y.holat==="kech").length } : null;
  const HCLS = { keldi:"bg-emerald-500 text-white border-emerald-500", kech:"bg-amber-500 text-white border-amber-500", kelmadi:"bg-red-500 text-white border-red-500" };

  // Davomatni Telegramga yuborish
  const sendDavomatToTelegram = async () => {
    if (!mavjudDavomat || guruhOquvchilar.length===0) return;
    setTgSending(true);
    setTgMsg(null);
    try {
      const res = await fetch("/api/telegram/davomat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guruhId: selGuruhId,
          guruhNom: selGuruh?.nom || "",
          sana: selSana,
          oqituvchiIsm: selGuruh?.oqituvchi || user?.name || "",
          yozuvlar: mavjudDavomat.yozuvlar,
          oquvchilar: guruhOquvchilar,
        }),
      });
      const d = await res.json() as { ok:boolean; error?:string };
      setTgMsg(d.ok ? { ok:true, text:"✅ Davomat Telegramga yuborildi!" } : { ok:false, text: d.error || "❌ Yuborishda xatolik" });
    } catch {
      setTgMsg({ ok:false, text:"❌ Server bilan ulanishda xatolik" });
    } finally {
      setTgSending(false);
      setTimeout(()=>setTgMsg(null), 4000);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">📋 Davomat</h1>
        <div className="flex items-center gap-2">
          {tgMsg && <span className={`text-sm font-medium ${tgMsg.ok?"text-emerald-600":"text-red-500"}`}>{tgMsg.text}</span>}
          {mavjudDavomat && guruhOquvchilar.length > 0 && (
            <Btn size="sm" variant="teal" onClick={sendDavomatToTelegram} disabled={tgSending}>
              {tgSending ? "Yuborilmoqda..." : "📤 Telegramga yuborish"}
            </Btn>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Select label="Guruh" value={selGuruhId} onChange={e=>setSelGuruhId(Number(e.target.value))}>
          {myGuruhlar.map(g=><option key={g.id} value={g.id}>{g.nom}</option>)}
        </Select>
        <Input label="Sana" type="date" value={selSana} onChange={e=>setSelSana(e.target.value)} />
      </div>
      {stat && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="border-l-4 border-emerald-400 text-center p-3"><p className="text-2xl font-bold text-emerald-700">{stat.keldi}</p><p className="text-xs text-muted-foreground">Keldi</p></Card>
          <Card className="border-l-4 border-red-400 text-center p-3"><p className="text-2xl font-bold text-red-700">{stat.kelmadi}</p><p className="text-xs text-muted-foreground">Kelmadi</p></Card>
          <Card className="border-l-4 border-amber-400 text-center p-3"><p className="text-2xl font-bold text-amber-700">{stat.kech}</p><p className="text-xs text-muted-foreground">Kech</p></Card>
        </div>
      )}
      <div className="flex flex-col gap-2">
        {guruhOquvchilar.length===0 && <p className="text-center text-muted-foreground py-8">Bu guruhda o'quvchi yo'q</p>}
        {guruhOquvchilar.map(o=>{
          const holat=getHolat(o.id);
          return (
            <Card key={o.id} className="flex items-center gap-3 p-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                {o.ism.split(" ").map(w=>w[0]).join("").slice(0,2)}
              </div>
              <p className="font-medium flex-1">{o.ism}</p>
              <div className="flex gap-1 shrink-0">
                {(["keldi","kech","kelmadi"] as const).map(h=>(
                  <button key={h} onClick={()=>setHolat(o.id,h)} className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-all ${holat===h ? HCLS[h] : "bg-white border-border text-muted-foreground hover:bg-accent"}`}>
                    {h==="keldi"?"✅ Keldi":h==="kech"?"⏰ Kech":"❌ Kelmadi"}
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Hisobot ─────────────────────────────────────────────────────────────────
function HisobotPage() {
  const { data } = useData();
  const { guruhlar, oquvchilar, tolovlar, xarajatlar, foizlar, xodimlar } = data;
  const [tgSending, setTgSending] = useState(false);
  const [tgMsg, setTgMsg] = useState<{ok:boolean;text:string}|null>(null);
  const totalKirim = tolovlar.reduce((s,t)=>s+t.summa, 0);
  const totalXarajat = xarajatlar.reduce((s,x)=>s+x.summa, 0);
  const allTeachers = [...STATIC_USERS.filter(u=>u.role==="TEACHER").map(u=>({name:u.oqituvchiIsm||u.name})), ...xodimlar.map(x=>({name:x.ism}))];
  const teacherPayroll = allTeachers.reduce((sum,t)=>{
    const myG=guruhlar.filter(g=>g.oqituvchi===t.name);
    const myO=oquvchilar.filter(o=>myG.some(g=>g.id===o.guruhId));
    const kirim=tolovlar.filter(tv=>myO.some(o=>o.id===tv.oquvchiId)).reduce((s,tv)=>s+tv.summa,0);
    return sum+Math.round(kirim*(foizlar[t.name]??40)/100);
  }, 0);
  const tolagan=oquvchilar.filter(o=>o.tolovHolati==="TOLANGAN").length;
  const tolanmagan=oquvchilar.filter(o=>o.tolovHolati==="TOLANMAGAN").length;
  const guruhStatlar=guruhlar.map(g=>{ const oqs=oquvchilar.filter(o=>o.guruhId===g.id); const kirim=tolovlar.filter(t=>oqs.some(o=>o.id===t.oquvchiId)).reduce((s,t)=>s+t.summa,0); return { nom:g.nom, cnt:oqs.length, kirim }; });

  const sendMonthlyReport = async () => {
    setTgSending(true);
    setTgMsg(null);
    const month = new Date().toLocaleDateString("uz-UZ", { year:"numeric", month:"long" });
    try {
      const res = await fetch("/api/telegram/monthly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          totalPayments: tolovlar.length,
          totalAmount: totalKirim,
          groups: guruhStatlar.map(g=>({ name:g.nom, count:g.cnt, amount:g.kirim })),
        }),
      });
      const d = await res.json() as { ok: boolean };
      setTgMsg(d.ok ? { ok:true, text:"✅ Hisobot Telegramga yuborildi!" } : { ok:false, text:"❌ Yuborishda xatolik" });
    } catch {
      setTgMsg({ ok:false, text:"❌ Server bilan ulanishda xatolik" });
    } finally {
      setTgSending(false);
      setTimeout(() => setTgMsg(null), 4000);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">📊 Hisobot va Statistika</h1>
        <div className="flex items-center gap-2">
          {tgMsg && <span className={`text-sm font-medium ${tgMsg.ok?"text-emerald-600":"text-red-500"}`}>{tgMsg.text}</span>}
          <Btn size="sm" onClick={sendMonthlyReport} disabled={tgSending}>
            {tgSending ? "Yuborilmoqda..." : "📤 Telegramga yuborish"}
          </Btn>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-l-4 border-emerald-400"><p className="text-xs text-muted-foreground uppercase font-medium">Jami kirim</p><p className="text-xl font-bold text-emerald-700">{fmt(totalKirim)}</p></Card>
        <Card className="border-l-4 border-red-400"><p className="text-xs text-muted-foreground uppercase font-medium">Jami xarajat</p><p className="text-xl font-bold text-red-700">{fmt(totalXarajat)}</p></Card>
        <Card className="border-l-4 border-amber-400"><p className="text-xs text-muted-foreground uppercase font-medium">O'qituvchi ulushi</p><p className="text-xl font-bold text-amber-700">{fmt(teacherPayroll)}</p></Card>
        <Card className={`border-l-4 ${totalKirim-totalXarajat>=0?"border-green-500":"border-red-500"}`}><p className="text-xs text-muted-foreground uppercase font-medium">Sof foyda</p><p className={`text-xl font-bold ${totalKirim-totalXarajat>=0?"text-green-700":"text-red-700"}`}>{fmt(totalKirim-totalXarajat)}</p></Card>
      </div>
      <Card>
        <h2 className="font-semibold mb-3">To'lov holati</h2>
        {[{l:"To'lagan",v:tolagan,c:"bg-emerald-500"},{l:"To'lamagan",v:tolanmagan,c:"bg-red-500"}].map(s=>(
          <div key={s.l} className="flex items-center gap-3 mb-2">
            <div className="w-24 text-sm font-medium shrink-0">{s.l}</div>
            <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden"><div className={`${s.c} h-4 rounded-full transition-all`} style={{ width:`${oquvchilar.length?(s.v/oquvchilar.length*100):0}%` }} /></div>
            <span className="text-sm font-bold w-6 text-right">{s.v}</span>
          </div>
        ))}
      </Card>
      <Card>
        <h2 className="font-semibold mb-3">Guruh bo'yicha kirim</h2>
        {guruhStatlar.map(g=>(
          <div key={g.nom} className="mb-3">
            <div className="flex justify-between text-sm mb-1"><span className="font-medium truncate">{g.nom}</span><span className="text-muted-foreground shrink-0 ml-2">{fmt(g.kirim)}</span></div>
            <div className="bg-gray-100 rounded-full h-2"><div className="bg-primary h-2 rounded-full" style={{ width:`${totalKirim?(g.kirim/totalKirim*100):0}%` }} /></div>
          </div>
        ))}
      </Card>
      <Card>
        <h2 className="font-semibold mb-3">O'qituvchilar hisob-kitobi</h2>
        <div className="flex flex-col gap-2">
          {allTeachers.map(t=>{
            const myG=guruhlar.filter(g=>g.oqituvchi===t.name);
            const myO=oquvchilar.filter(o=>myG.some(g=>g.id===o.guruhId));
            const kirim=tolovlar.filter(tv=>myO.some(o=>o.id===tv.oquvchiId)).reduce((s,tv)=>s+tv.summa,0);
            const foiz=foizlar[t.name]??40;
            const oylik=Math.round(kirim*foiz/100);
            return (
              <div key={t.name} className="flex items-center justify-between py-2 border-b border-border last:border-0 gap-2">
                <div><p className="font-medium text-sm">{t.name}</p><p className="text-xs text-muted-foreground">{fmt(kirim)} × {foiz}%</p></div>
                <Badge label={fmt(oylik)} color="green" />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ─── Xarajatlar ──────────────────────────────────────────────────────────────
function XarajatlarPage() {
  const { data, setXarajatlar } = useData();
  const { xarajatlar } = data;
  const [modal, setModal] = useState<"add"|"edit"|null>(null);
  const [sel, setSel] = useState<Xarajat|null>(null);
  const [form, setForm] = useState({ sarlavha:"", summa:"", sana:today(), kategoriya:"Ijara", izoh:"" });
  const save = () => {
    if (!form.sarlavha||!form.summa) return;
    if (modal==="add") setXarajatlar([...xarajatlar,{ id:nextId(xarajatlar), ...form, summa:Number(form.summa) }]);
    else if (sel) setXarajatlar(xarajatlar.map(x=>x.id===sel.id?{ ...x, ...form, summa:Number(form.summa) }:x));
    setModal(null);
  };
  const del = (x:Xarajat) => { if (!confirm(`"${x.sarlavha}" o'chirasizmi?`)) return; setXarajatlar(xarajatlar.filter(i=>i.id!==x.id)); };
  const total = xarajatlar.reduce((s,x)=>s+x.summa, 0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold">💸 Xarajatlar</h1><p className="text-sm text-muted-foreground">Jami: {fmt(total)}</p></div>
        <Btn onClick={()=>{ setForm({sarlavha:"",summa:"",sana:today(),kategoriya:"Ijara",izoh:""}); setSel(null); setModal("add"); }} size="sm">+ Xarajat qo'shish</Btn>
      </div>
      <div className="flex flex-col gap-2">
        {xarajatlar.slice().reverse().map(x=>(
          <Card key={x.id} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-lg shrink-0">💸</div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{x.sarlavha}</p>
              <p className="text-xs text-muted-foreground">{x.sana} • {x.kategoriya}</p>
              {x.izoh && <p className="text-xs text-muted-foreground">{x.izoh}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge label={fmt(x.summa)} color="red" />
              <Btn variant="secondary" size="sm" onClick={()=>{ setForm({sarlavha:x.sarlavha,summa:String(x.summa),sana:x.sana,kategoriya:x.kategoriya,izoh:x.izoh}); setSel(x); setModal("edit"); }}>✏️</Btn>
              <Btn variant="danger" size="sm" onClick={()=>del(x)}>🗑</Btn>
            </div>
          </Card>
        ))}
        {xarajatlar.length===0 && <p className="text-center text-muted-foreground py-8">Xarajatlar mavjud emas</p>}
      </div>
      <Modal open={!!modal} onClose={()=>setModal(null)} title={modal==="add"?"Xarajat qo'shish":"Xarajatni tahrirlash"}>
        <div className="flex flex-col gap-4">
          <Input label="Sarlavha *" value={form.sarlavha} onChange={e=>setForm({...form,sarlavha:e.target.value})} placeholder="Ijara to'lovi" />
          <Input label="Summa (so'm) *" type="number" value={form.summa} onChange={e=>setForm({...form,summa:e.target.value})} placeholder="1000000" />
          <Select label="Kategoriya" value={form.kategoriya} onChange={e=>setForm({...form,kategoriya:e.target.value})}>
            {XARAJAT_KATEGORIYALARI.map(k=><option key={k} value={k}>{k}</option>)}
          </Select>
          <Input label="Sana" type="date" value={form.sana} onChange={e=>setForm({...form,sana:e.target.value})} />
          <Input label="Izoh" value={form.izoh} onChange={e=>setForm({...form,izoh:e.target.value})} placeholder="Qo'shimcha ma'lumot" />
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(null)} className="flex-1">Bekor</Btn>
            <Btn onClick={save} className="flex-1" disabled={!form.sarlavha||!form.summa}>Saqlash</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Xabarlar ────────────────────────────────────────────────────────────────
function XabarlarPage() {
  const { data, setXabarlar } = useData();
  const { xabarlar, oquvchilar } = data;
  const { user } = useAuth();
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ sarlavha:"", matn:"" });
  const tolanmaganlar = oquvchilar.filter(o=>o.tolovHolati==="TOLANMAGAN");
  const oqilmaganlar = xabarlar.filter(x=>!x.oqilgan);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold">📬 Xabarlar</h1>{oqilmaganlar.length>0&&<p className="text-sm text-primary font-medium">{oqilmaganlar.length} ta yangi</p>}</div>
        <div className="flex gap-2">
          {oqilmaganlar.length>0&&<Btn variant="secondary" size="sm" onClick={()=>setXabarlar(xabarlar.map(x=>({...x,oqilgan:true})))}>Barchasini o'qi</Btn>}
          {user?.role!=="TEACHER"&&<Btn size="sm" onClick={()=>setModal(true)}>+ Xabar</Btn>}
        </div>
      </div>
      {tolanmaganlar.length>0&&user?.role!=="TEACHER"&&(
        <Card className="border-l-4 border-amber-400 bg-amber-50">
          <p className="font-semibold text-amber-800">⚠️ To'lov eslatmasi</p>
          <p className="text-sm text-amber-700 mt-1">{tolanmaganlar.length} ta o'quvchi to'lov qilmagan:</p>
          <div className="mt-2 flex flex-wrap gap-1">{tolanmaganlar.map(o=><Badge key={o.id} label={o.ism} color="yellow" />)}</div>
        </Card>
      )}
      <div className="flex flex-col gap-2">
        {xabarlar.slice().reverse().map(x=>(
          <Card key={x.id} className={!x.oqilgan?"border-primary/40 bg-emerald-50/30":""}>
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0">{x.oqilgan?"📭":"📬"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className="font-semibold text-sm">{x.sarlavha}</p>{!x.oqilgan&&<Badge label="Yangi" color="blue" />}</div>
                <p className="text-sm text-muted-foreground mt-0.5">{x.matn}</p>
                <p className="text-xs text-muted-foreground mt-1">{x.sana}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                {!x.oqilgan&&<Btn variant="ghost" size="sm" onClick={()=>setXabarlar(xabarlar.map(i=>i.id===x.id?{...i,oqilgan:true}:i))}>✓</Btn>}
                {user?.role!=="TEACHER"&&<Btn variant="ghost" size="sm" onClick={()=>setXabarlar(xabarlar.filter(i=>i.id!==x.id))}>🗑</Btn>}
              </div>
            </div>
          </Card>
        ))}
        {xabarlar.length===0&&<p className="text-center text-muted-foreground py-8">Xabarlar mavjud emas</p>}
      </div>
      <Modal open={modal} onClose={()=>setModal(false)} title="Yangi xabar">
        <div className="flex flex-col gap-4">
          <Input label="Sarlavha *" value={form.sarlavha} onChange={e=>setForm({...form,sarlavha:e.target.value})} placeholder="Xabar sarlavhasi" />
          <div className="flex flex-col gap-1"><label className="text-sm font-medium">Matn *</label><textarea className="border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none bg-white" rows={4} value={form.matn} onChange={e=>setForm({...form,matn:e.target.value})} placeholder="Xabar matni..." /></div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={()=>setModal(false)} className="flex-1">Bekor</Btn>
            <Btn onClick={()=>{ if (!form.sarlavha||!form.matn) return; setXabarlar([...xabarlar,{ id:nextId(xabarlar), ...form, sana:today(), oqilgan:false }]); setForm({sarlavha:"",matn:""}); setModal(false); }} className="flex-1" disabled={!form.sarlavha||!form.matn}>Yuborish</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Sozlamalar ───────────────────────────────────────────────────────────────
function SozlamalarPage() {
  const { user } = useAuth();
  const [pf, setPf] = useState({ eski:"", yangi:"", qayta:"" });
  const [pm, setPm] = useState<{t:string;ok:boolean}|null>(null);
  const [af, setAf] = useState(()=>{ try { return JSON.parse(localStorage.getItem("hayatland_academy")||"{}"); } catch { return {}; } });
  const [am, setAm] = useState("");
  const changeP = () => {
    if (user?.password!==pf.eski) { setPm({t:"Eski parol noto'g'ri",ok:false}); return; }
    if (pf.yangi!==pf.qayta) { setPm({t:"Parollar mos emas",ok:false}); return; }
    if (pf.yangi.length<6) { setPm({t:"Kamida 6 belgi",ok:false}); return; }
    const idx=STATIC_USERS.findIndex(u=>u.id===user?.id); if (idx>=0) STATIC_USERS[idx].password=pf.yangi;
    setPm({t:"Parol o'zgartirildi! ✅",ok:true}); setPf({eski:"",yangi:"",qayta:""});
  };
  const saveA = () => { localStorage.setItem("hayatland_academy",JSON.stringify(af)); setAm("Saqlandi! ✅"); setTimeout(()=>setAm(""),2000); };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold">⚙️ Sozlamalar</h1>
      <Card>
        <h2 className="font-semibold mb-4">👤 Profilim</h2>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">{user?.name.split(" ").map(w=>w[0]).join("").slice(0,2)}</div>
          <div><p className="font-bold text-lg">{user?.name}</p><p className="text-muted-foreground text-sm">@{user?.username}</p><Badge label={user?.role==="DIREKTOR"?"Direktor":user?.role==="ADMIN"?"Admin":"O'qituvchi"} color={user?.role==="DIREKTOR"?"blue":user?.role==="ADMIN"?"green":"yellow"} /></div>
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold mb-4">🔒 Parolni o'zgartirish</h2>
        <div className="flex flex-col gap-3">
          <Input label="Eski parol" type="password" value={pf.eski} onChange={e=>setPf({...pf,eski:e.target.value})} placeholder="Joriy parol" />
          <Input label="Yangi parol" type="password" value={pf.yangi} onChange={e=>setPf({...pf,yangi:e.target.value})} placeholder="Kamida 6 belgi" />
          <Input label="Tasdiqlash" type="password" value={pf.qayta} onChange={e=>setPf({...pf,qayta:e.target.value})} placeholder="Qaytaring" />
          {pm&&<p className={`text-sm ${pm.ok?"text-emerald-600":"text-red-500"}`}>{pm.t}</p>}
          <Btn onClick={changeP} disabled={!pf.eski||!pf.yangi||!pf.qayta}>Parolni o'zgartirish</Btn>
        </div>
      </Card>
      {user?.role!=="TEACHER"&&(
        <Card>
          <h2 className="font-semibold mb-4">🏫 O'quv markazi ma'lumotlari</h2>
          <div className="flex flex-col gap-3">
            <Input label="Markaz nomi" value={af.nom||""} onChange={e=>setAf({...af,nom:e.target.value})} placeholder="Hayat Land Academy" />
            <Input label="Manzil" value={af.manzil||""} onChange={e=>setAf({...af,manzil:e.target.value})} placeholder="Toshkent, ..." />
            <Input label="Telefon" value={af.tel||""} onChange={e=>setAf({...af,tel:e.target.value})} placeholder="+998901234567" />
            {am&&<p className="text-emerald-600 text-sm">{am}</p>}
            <Btn onClick={saveA}>Saqlash</Btn>
          </div>
        </Card>
      )}
      {user?.role!=="TEACHER"&&(
        <Card>
          <h2 className="font-semibold mb-4">🤖 Telegram Bot sozlamalari</h2>
          <div className="flex flex-col gap-3">
            <Input
              label="Bot Token"
              type="password"
              value={af.botToken||""}
              onChange={e=>setAf({...af,botToken:e.target.value})}
              placeholder="123456789:AAFxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            />
            <p className="text-xs text-muted-foreground -mt-2">
              @BotFather dan olingan bot token. <strong>Guruhlar</strong> sahifasida har bir guruhga Chat ID kiritilgandan so'ng xabar yuborish ishlaydi.
            </p>
            <Input
              label="Admin Chat ID (hisobotlar uchun)"
              value={af.adminChatId||""}
              onChange={e=>setAf({...af,adminChatId:e.target.value})}
              placeholder="-1001234567890 yoki shaxsiy ID"
            />
            <p className="text-xs text-muted-foreground -mt-2">
              To'lov va kunlik hisobotlar shu Chat ID ga yuboriladi.
            </p>
            <div className="bg-muted/60 rounded-lg p-3 text-xs flex flex-col gap-1.5 border border-border">
              <p className="font-semibold">📖 Chat ID qanday topiladi?</p>
              <p>1. Botni guruhga qo'shing va uni admin qiling</p>
              <p>2. Guruhda istalgan xabar yuboring</p>
              <p>3. Brauzerda: <span className="font-mono bg-background px-1 rounded">https://api.telegram.org/bot{"{TOKEN}"}/getUpdates</span></p>
              <p>4. <span className="font-mono bg-background px-1 rounded">"chat":{"{"}"id": -100XXXXXXXXX{"}"}</span> — mana shu raqam Chat ID</p>
              <p className="mt-1">💡 Shaxsiy Chat ID uchun @userinfobot ga /start yuboring</p>
            </div>
            {am&&<p className="text-emerald-600 text-sm">{am}</p>}
            <Btn onClick={saveA}>💾 Saqlash</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── Nav ────────────────────────────────────────────────────────────────────
type Page = "dashboard"|"guruhlar"|"oquvchilar"|"tolovlar"|"davomat"|"jadval"|"hisobot"|"xarajatlar"|"oqituvchilar"|"xabarlar"|"sozlamalar";

const navItems: { page:Page; label:string; icon:string; roles:Role[] }[] = [
  { page:"dashboard",    label:"Bosh sahifa",    icon:"🏠",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"guruhlar",     label:"Guruhlar",        icon:"📚",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"oquvchilar",   label:"O'quvchilar",     icon:"👥",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"tolovlar",     label:"To'lovlar",       icon:"💰",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"davomat",      label:"Davomat",         icon:"📋",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"jadval",       label:"Dars jadvali",    icon:"📅",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"hisobot",      label:"Hisobot",         icon:"📊",  roles:["DIREKTOR","ADMIN"] },
  { page:"xarajatlar",   label:"Xarajatlar",      icon:"💸",  roles:["DIREKTOR","ADMIN"] },
  { page:"oqituvchilar", label:"O'qituvchilar",   icon:"👨‍🏫",  roles:["DIREKTOR","ADMIN"] },
  { page:"xabarlar",     label:"Xabarlar",        icon:"📬",  roles:["DIREKTOR","ADMIN","TEACHER"] },
  { page:"sozlamalar",   label:"Sozlamalar",      icon:"⚙️",  roles:["DIREKTOR","ADMIN","TEACHER"] },
];

function AppShell() {
  const { user, logout } = useAuth();
  const { data } = useData();
  const [page, setPage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const items = navItems.filter(n=>user&&n.roles.includes(user.role));
  const roleBadge = user?.role==="DIREKTOR"?{l:"Direktor",c:"blue" as const}:user?.role==="ADMIN"?{l:"Admin",c:"green" as const}:{l:"O'qituvchi",c:"yellow" as const};
  const unreadCount = data.xabarlar.filter(x=>!x.oqilgan).length;

  const renderPage = () => {
    switch(page) {
      case "dashboard":    return <Dashboard />;
      case "guruhlar":     return <GuruhlarPage />;
      case "oquvchilar":   return <OquvchilarPage />;
      case "tolovlar":     return <TolovlarPage />;
      case "davomat":      return <DavomatPage />;
      case "jadval":       return <JadvalPage />;
      case "hisobot":      return <HisobotPage />;
      case "xarajatlar":   return <XarajatlarPage />;
      case "oqituvchilar": return <OqituvchilarPage />;
      case "xabarlar":     return <XabarlarPage />;
      case "sozlamalar":   return <SozlamalarPage />;
    }
  };

  const nav = (p:Page) => { setPage(p); setSidebarOpen(false); };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <header className="header-bg h-14 flex items-center px-4 gap-3 sticky top-0 z-40" style={{boxShadow:"0 2px 16px rgba(60,40,120,0.25)"}}>
        <button onClick={()=>setSidebarOpen(!sidebarOpen)} className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80">☰</button>
        <div className="flex items-center gap-2.5 flex-1">
          <div className="w-8 h-8 bg-white/15 rounded-xl flex items-center justify-center shadow-inner border border-white/20"><span className="text-base">🏫</span></div>
          <span className="font-bold text-sm hidden sm:block text-white tracking-wide">Hayat Land Academy</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge label={roleBadge.l} color={roleBadge.c} />
          <span className="text-sm font-medium hidden sm:block text-white/90">{user?.name}</span>
          <button onClick={logout} className="text-xs text-white/60 hover:text-white px-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors border border-white/10">Chiqish</button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen&&<div className="fixed inset-0 bg-black/40 z-30 lg:hidden backdrop-blur-sm" onClick={()=>setSidebarOpen(false)} />}
        <aside className={`fixed lg:static top-14 bottom-0 left-0 z-30 w-60 sidebar-bg flex flex-col transition-transform lg:translate-x-0 ${sidebarOpen?"translate-x-0":"-translate-x-full"} shadow-2xl lg:shadow-none`}>
          <nav className="flex-1 p-3 flex flex-col gap-0.5 overflow-y-auto scrollbar-thin mt-1">
            {items.map(item=>(
              <button key={item.page} onClick={()=>nav(item.page)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all relative ${page===item.page
                  ? "bg-gradient-to-r from-indigo-500/90 to-violet-500/80 text-white shadow-md"
                  : "text-white/55 hover:text-white hover:bg-white/8"}`}>
                <span className={`text-base ${page===item.page?"":"opacity-70"}`}>{item.icon}</span>
                {item.label}
                {item.page==="xabarlar"&&unreadCount>0&&<span className="absolute right-3 top-2.5 w-4 h-4 bg-rose-500 rounded-full text-white text-[9px] flex items-center justify-center font-bold">{unreadCount}</span>}
              </button>
            ))}
          </nav>
          <div className="p-3 border-t border-white/8">
            <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/40 hover:bg-rose-500/15 hover:text-rose-300 transition-all">🚪 Tizimdan chiqish</button>
          </div>
        </aside>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 pb-24 lg:pb-6 bg-slate-50">
          <div className="max-w-4xl mx-auto">{renderPage()}</div>
        </main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav className="lg:hidden sticky bottom-0 z-20" style={{background:"hsl(240,45%,16%)", boxShadow:"0 -2px 16px rgba(40,30,90,0.25)"}}>
        <div className="flex">
          {[...items.slice(0,4), items.find(i=>i.page==="sozlamalar")||items[items.length-1]].filter(Boolean).map(item=>(
            <button key={item!.page} onClick={()=>nav(item!.page)}
              className={`flex-1 flex flex-col items-center py-2 gap-0.5 transition-all relative ${page===item!.page?"text-white":"text-white/35"}`}>
              {page===item!.page && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-gradient-to-r from-indigo-400 to-violet-400 rounded-full" />}
              <span className="text-lg relative">
                {item!.icon}
                {item!.page==="xabarlar"&&unreadCount>0&&<span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 rounded-full text-white text-[8px] flex items-center justify-center font-bold">{unreadCount}</span>}
              </span>
              <span className="text-[10px] leading-tight font-medium">{item!.label.split(" ")[0]}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ─── Root ──────────────────────────────────────────────────────────────────
function Inner() { const { user } = useAuth(); return user ? <AppShell /> : <LoginPage />; }
export default function App() {
  return <AuthProvider><DataProvider><Inner /></DataProvider></AuthProvider>;
}
