import { useState, useEffect } from 'react';
import { 
  BookOpen, CheckCircle, Calendar, Flame, Users, Target, ChevronLeft, ChevronRight, Trophy,
  UserPlus, Sparkles, ScrollText, Heart, ShieldCheck, LogOut, AlertTriangle, Lock, Mail,
  User as UserIcon, LogIn
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signOut, updateProfile
} from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, serverTimestamp } from 'firebase/firestore';

// --- CONFIGURAÇÕES ---
const apiKey = "AIzaSyAcYF4Uozq-Z3vB72AqOwudfAglCp6k4kU"; 
const firebaseConfig = {
  apiKey: "AIzaSyA9KJqAG2HE3we4mtufa9fctQNXy2v96f0",
  authDomain: "jornada90dias.firebaseapp.com",
  projectId: "jornada90dias",
  storageBucket: "jornada90dias.firebasestorage.app",
  messagingSenderId: "577447169048",
  appId: "1:577447169048:web:8a35e82cd707825e8dc76d"
};

// --- INICIALIZAÇÃO ---
let app: any;
let auth: any;
let db: any;
let firebaseError: any = null;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e: any) {
  console.error("Erro Firebase:", e);
  firebaseError = "Erro na conexão.";
}
const appId = "jornada90dias";

const rawPlanData = [
  { day: 1, ref: "Mateus 1-3", book: "Mateus", isBookEnd: false },
  { day: 2, ref: "Mateus 4-6", book: "Mateus", isBookEnd: false },
  { day: 3, ref: "Mateus 7-9", book: "Mateus", isBookEnd: false },
  // ... (O código funcionará com essa lista reduzida ou você pode colar a completa se tiver salva)
  { day: 90, ref: "Apocalipse 20-22", book: "Apocalipse", isBookEnd: true },
];

const getStaticReflection = () => "Deus está com você em cada detalhe.";

const ProgressBar = ({ current, total }: any) => {
  const percent = Math.min(100, Math.max(0, (current / total) * 100));
  return (
    <div className="w-full bg-slate-800 rounded-full h-2.5 mb-2 border border-slate-700 overflow-hidden">
      <div className="bg-amber-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${percent}%` }}></div>
    </div>
  );
};

const Modal = ({ isOpen, onClose, title, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 max-w-md w-full">
        <h3 className="text-xl font-bold text-amber-500 mb-4">{title}</h3>
        <div className="text-slate-300 mb-6">{children}</div>
        <button onClick={onClose} className="w-full bg-amber-700 text-white py-3 rounded font-bold">Entendido</button>
      </div>
    </div>
  );
};

export default function App() {
  if (firebaseError) return <div className="text-white p-10">Erro no Banco de Dados</div>;

  const [currentView, setCurrentView] = useState('dashboard');
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState({ title: "", body: "" });
  const [loading, setLoading] = useState(true);
  const [isLoginView, setIsLoginView] = useState(true);
  
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState<any>(null);
  
  // VARIÁVEIS RESTAURADAS E CORRIGIDAS
  const [tempName, setTempName] = useState(""); 
  const [inputName, setInputName] = useState("");
  const [inputEmail, setInputEmail] = useState("");
  const [inputPassword, setInputPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [completedDays, setCompletedDays] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [savedReflections, setSavedReflections] = useState<any>({});
  const [reflectionInput, setReflectionInput] = useState("");
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<any>(null);

  const activeDayNumber = 1; 
  const [viewDay, setViewDay] = useState(activeDayNumber);
  const activeDayData = rawPlanData.find(d => d.day === viewDay) || rawPlanData[0];
  const isCompleted = completedDays.includes(activeDayData.day);

  const handleAuth = async () => {
    if (!inputEmail || !inputPassword) return;
    setLoading(true); setAuthError("");
    try {
      if (isLoginView) {
        await signInWithEmailAndPassword(auth, inputEmail, inputPassword);
      } else {
        if (!inputName) { setAuthError("Nome obrigatório"); setLoading(false); return; }
        const cred = await createUserWithEmailAndPassword(auth, inputEmail, inputPassword);
        // @ts-ignore
        await updateProfile(cred.user, { displayName: inputName });
        await setDoc(doc(db, 'artifacts', appId, 'users', cred.user.uid, 'data', 'profile'), { name: inputName }, { merge: true });
        setUserName(inputName);
      }
    } catch (e: any) { setAuthError("Erro no login/cadastro"); }
    setLoading(false);
  };

  const handleLogout = async () => { await signOut(auth); setUserName(null); };

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // @ts-ignore
        setUserName(u.displayName || "Usuário");
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Carregando...</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-slate-900 border border-slate-700 p-8 rounded-xl w-full max-w-md">
          <BookOpen size={48} className="text-amber-500 mx-auto mb-6" />
          <h1 className="text-2xl font-bold text-white mb-2">Jornada 90 Dias</h1>
          
          <div className="flex border-b border-slate-700 mb-6">
            <button onClick={() => setIsLoginView(true)} className={`flex-1 pb-2 font-bold text-sm ${isLoginView ? 'text-amber-500 border-b-2 border-amber-500' : 'text-slate-500'}`}>LOGIN</button>
            <button onClick={() => setIsLoginView(false)} className={`flex-1 pb-2 font-bold text-sm ${!isLoginView ? 'text-amber-500 border-b-2 border-amber-500' : 'text-slate-500'}`}>CRIAR</button>
          </div>

          <div className="space-y-4">
            {!isLoginView && <input placeholder="Nome" className="w-full bg-slate-950 border-slate-700 text-white p-3 rounded" value={inputName} onChange={e => setInputName(e.target.value)} />}
            <input placeholder="E-mail" className="w-full bg-slate-950 border-slate-700 text-white p-3 rounded" value={inputEmail} onChange={e => setInputEmail(e.target.value)} />
            <input type="password" placeholder="Senha" className="w-full bg-slate-950 border-slate-700 text-white p-3 rounded" value={inputPassword} onChange={e => setInputPassword(e.target.value)} />
            {authError && <p className="text-red-400 text-xs">{authError}</p>}
            <button onClick={handleAuth} className="w-full bg-amber-700 text-white font-bold py-3 rounded">{isLoginView ? 'Entrar' : 'Cadastrar'}</button>
            <button onClick={() => signInAnonymously(auth)} className="text-xs text-slate-500 mt-4 underline">Entrar sem cadastro</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans pb-24">
      <header className="bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center">
        <h1 className="text-lg font-bold text-amber-500">JORNADA 90 DIAS</h1>
        <button onClick={handleLogout}><LogOut size={20} /></button>
      </header>

      <main className="p-4 space-y-6">
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-700">
          <h2 className="text-2xl font-bold text-white">Dia {activeDayData.day}</h2>
          <p className="text-amber-500 text-xl">{activeDayData.ref}</p>
          <button className="w-full mt-4 bg-amber-700 py-3 rounded font-bold text-white">Marcar como Lido</button>
        </div>
      </main>
    </div>
  );
}