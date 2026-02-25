import { useState, useEffect, useRef } from 'react';
import './App.css';

// ============================================
// TYPES
// ============================================

type GameScreen = 'welcome' | 'playerSetup' | 'turnOrder' | 'game' | 'win' | 'error';

interface Player {
  id: number;
  name: string;
  color: string;
  token: string;
  position: number;
  isCurrent: boolean;
  owesQuestion?: boolean;
}

interface Question {
  id: number;
  question: string;
  options: string[];
  answerIndex: number;
}


type TurnPhase = 'mustAnswer' | 'canRoll' | 'turnEnd';
type QuestionContext = 'debt' | 'postMove';

interface GameSettings {
  muted: boolean;
  quickMode: boolean;
}

// ============================================
// CONSTANTS
// ============================================

const TOKENS = ['♟️', '👑', '🚀', '🐪', '⭐', '🧠', '🐎', '🐯'];

const COLORS = [
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
];

// Snakes and Ladders positions
const SNAKES: Record<number, number> = {
  17: 4,
  52: 29,
  57: 40,
  88: 66,
  99: 78,
};

const LADDERS: Record<number, number> = {
  3: 22,
  8: 30,
  28: 55,
  58: 77,
  75: 96,
};

// ============================================
// SOUND SYSTEM
// ============================================

class SoundManager {
  private muted: boolean = false;
  private audioContext: AudioContext | null = null;

  constructor() {
    this.audioContext = null;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine') {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  playDiceRoll() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    for (let i = 0; i < 8; i++) {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      oscillator.frequency.value = 200 + Math.random() * 400;
      oscillator.type = 'square';
      gainNode.gain.setValueAtTime(0.1, now + i * 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.05 + 0.05);
      oscillator.start(now + i * 0.05);
      oscillator.stop(now + i * 0.05 + 0.05);
    }
  }

  playMoveStep() {
    this.playTone(400, 0.1, 'sine');
  }

  playLadderClimb() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    [400, 500, 600, 700, 800].forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.2, now + i * 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.1);
      oscillator.start(now + i * 0.1);
      oscillator.stop(now + i * 0.1 + 0.1);
    });
  }

  playSnakeSlide() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    [600, 500, 400, 300, 200].forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sawtooth';
      gainNode.gain.setValueAtTime(0.2, now + i * 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.1);
      oscillator.start(now + i * 0.1);
      oscillator.stop(now + i * 0.1 + 0.1);
    });
  }

  playCorrect() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.2, now + i * 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.2);
      oscillator.start(now + i * 0.1);
      oscillator.stop(now + i * 0.1 + 0.2);
    });
  }

  playWrong() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    [300, 250].forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sawtooth';
      gainNode.gain.setValueAtTime(0.2, now + i * 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.2);
      oscillator.start(now + i * 0.15);
      oscillator.stop(now + i * 0.15 + 0.2);
    });
  }

  playTimeUp() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    oscillator.frequency.value = 200;
    oscillator.type = 'sawtooth';
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    oscillator.start(now);
    oscillator.stop(now + 0.5);
  }

  playWin() {
    if (this.muted) return;
    this.initAudioContext();
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      oscillator.frequency.value = freq;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.2, now + i * 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.2);
      oscillator.start(now + i * 0.15);
      oscillator.stop(now + i * 0.15 + 0.2);
    });
  }
}

const soundManager = new SoundManager();

// ============================================
// CONFETTI COMPONENT
// ============================================

function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      size: number;
      rotation: number;
      rotationSpeed: number;
    }> = [];

    const colors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 3 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 8 + 4,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
      });
    }

    let animationId: number;

    function animate() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        if (p.y > canvas.height) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });

      animationId = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ width: '100%', height: '100%' }}
    />
  );
}

// ============================================
// WELCOME SCREEN
// ============================================

function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <div
      className="min-h-screen relative overflow-hidden fade-in"
      style={{
        backgroundImage: "url(/splash-bg.png)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-slate-950/55" />

      {/* Soft glow */}
      <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

      <div className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-2xl rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl shadow-2xl p-8 md:p-12">
          <h1
            className="text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow"
            style={{ fontFamily: "'Cairo', 'Tajawal', system-ui, sans-serif" }}
          >
            سلم المعرفة
          </h1>

          <p
            className="mt-4 text-base md:text-lg text-white/85"
            style={{ fontFamily: "'Tajawal', 'Cairo', system-ui, sans-serif" }}
          >
            اختبر معلوماتك… وتسلّق نحو القمة!
          </p>

          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              onClick={onStart}
              className="px-10 py-4 rounded-2xl text-xl md:text-2xl font-bold text-slate-900 bg-amber-300 hover:bg-amber-200 active:scale-[0.99] transition shadow-xl"
              style={{ fontFamily: "'Cairo', 'Tajawal', system-ui, sans-serif" }}
            >
              ابدأ اللعبة
            </button>

            <div className="text-xs md:text-sm text-white/60">
              مستوحاة من لعبة السلم والثعبان + أسئلة معرفية 🎲📚
            </div>
          </div>
        </div>

        <div className="mt-6 text-xs text-white/55">
          تمت بواسطة Yousef Gz
        </div>
      </div>
    </div>
  );
}

// ============================================
// PLAYER SETUP SCREEN
// ============================================

function PlayerSetupScreen({ onStart }: { onStart: (players: Player[]) => void }) {
  const [playerCount, setPlayerCount] = useState(2);
  const [players, setPlayers] = useState<Player[]>([
    { id: 1, name: '', color: COLORS[0], token: TOKENS[0], position: 1, isCurrent: false },
    { id: 2, name: '', color: COLORS[1], token: TOKENS[1], position: 1, isCurrent: false },
  ]);

  const updatePlayerCount = (count: number) => {
    setPlayerCount(count);
    const newPlayers: Player[] = [];
    for (let i = 0; i < count; i++) {
      newPlayers.push({
        id: i + 1,
        name: players[i]?.name || '',
        color: players[i]?.color || COLORS[i % COLORS.length],
        token: players[i]?.token || TOKENS[i % TOKENS.length],
        position: 1,
        isCurrent: false,
      });
    }
    setPlayers(newPlayers);
  };

  const updatePlayer = (index: number, field: keyof Player, value: string) => {
    const updated = [...players];
    updated[index] = { ...updated[index], [field]: value };
    setPlayers(updated);
  };

  const isValid = () => {
    const names = players.map((p) => p.name.trim());
    const colors = players.map((p) => p.color);
    return (
      names.every((n) => n.length > 0) &&
      new Set(colors).size === colors.length
    );
  };

  const getUsedColors = (currentIndex: number) => {
    return players
      .filter((_, i) => i !== currentIndex)
      .map((p) => p.color);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 fade-in">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold text-slate-800 text-center mb-8">
          إعداد اللاعبين
        </h2>

        <div className="mb-8">
          <label className="block text-slate-700 mb-2">عدد اللاعبين</label>
          <div className="flex gap-2">
            {[2, 3, 4, 5, 6, 7, 8].map((num) => (
              <button
                key={num}
                onClick={() => updatePlayerCount(num)}
                className={`w-10 h-10 rounded-lg font-bold transition-all ${
                  playerCount === num
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 mb-8">
          {players.map((player, index) => (
            <div
              key={player.id}
              className="bg-white rounded-lg p-4 shadow-md flex flex-wrap items-center gap-4"
            >
              <div className="text-lg font-bold text-slate-500 w-8">
                {player.id}
              </div>

              <div className="flex-1 min-w-[150px]">
                <input
                  type="text"
                  placeholder="اسم اللاعب"
                  value={player.name}
                  onChange={(e) => updatePlayer(index, 'name', e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <select
                  value={player.color}
                  onChange={(e) => updatePlayer(index, 'color', e.target.value)}
                  className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {COLORS.map((color) => (
                    <option
                      key={color}
                      value={color}
                      disabled={getUsedColors(index).includes(color)}
                    >
                      {getUsedColors(index).includes(color) ? '✓ ' : ''}
                      اللون
                    </option>
                  ))}
                </select>
                <span
                  className="inline-block w-6 h-6 rounded-full ml-2 align-middle"
                  style={{ backgroundColor: player.color }}
                />
              </div>

              <div>
                <select
                  value={player.token}
                  onChange={(e) => updatePlayer(index, 'token', e.target.value)}
                  className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {TOKENS.map((token) => (
                    <option key={token} value={token}>
                      {token}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="text-3xl"
                style={{ color: player.color }}
              >
                {player.token}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={() => onStart(players)}
            disabled={!isValid()}
            className={`px-8 py-3 text-xl font-bold rounded-lg transition-all ${
              isValid()
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed'
            }`}
          >
            ابدأ المباراة
          </button>
          {!isValid() && (
            <p className="text-red-500 mt-2 text-sm">
              يرجى ملء جميع الأسماء واختيار ألوان مختلفة
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// TURN ORDER SCREEN
// ============================================

function TurnOrderScreen({
  players,
  onStart,
}: {
  players: Player[];
  onStart: (players: Player[]) => void;
}) {
  const [orderedPlayers, setOrderedPlayers] = useState<Player[]>([]);
  const [isRandomizing, setIsRandomizing] = useState(true);

  useEffect(() => {
    // Shuffle players
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    setOrderedPlayers(shuffled);

    const timer = setTimeout(() => {
      setIsRandomizing(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [players]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 fade-in">
      <h2 className="text-3xl font-bold text-slate-800 mb-4">
        تم اختيار الترتيب عشوائيًا
      </h2>

      <div className="bg-white rounded-lg shadow-lg p-8 mb-8 min-w-[300px]">
        {isRandomizing ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : (
          <ol className="space-y-4">
            {orderedPlayers.map((player, index) => (
              <li
                key={player.id}
                className="flex items-center gap-4 text-xl"
              >
                <span className="font-bold text-slate-500 w-8">{index + 1}</span>
                <span
                  className="text-2xl"
                  style={{ color: player.color }}
                >
                  {player.token}
                </span>
                <span className="font-medium">{player.name}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {!isRandomizing && (
        <button
          onClick={() => onStart(orderedPlayers)}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xl font-bold rounded-lg transition-all"
        >
          ابدأ اللعب
        </button>
      )}
    </div>
  );
}

// ============================================
// QUESTION MODAL
// ============================================

function QuestionModal({
  question,
  onAnswer,
  muted,
}: {
  question: Question;
  onAnswer: (correct: boolean) => void;
  muted: boolean;
}) {
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState<'correct' | 'wrong' | 'timeout' | null>(null);

  useEffect(() => {
    if (timeLeft > 0 && !showResult) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !showResult) {
      setShowResult('timeout');
      if (!muted) soundManager.playTimeUp();
      setTimeout(() => onAnswer(false), 1000);
    }
  }, [timeLeft, showResult, onAnswer, muted]);

  const handleAnswer = (index: number) => {
    if (showResult) return;

    setSelectedAnswer(index);
    const correct = index === question.answerIndex;
    setShowResult(correct ? 'correct' : 'wrong');

    if (!muted) {
      if (correct) soundManager.playCorrect();
      else soundManager.playWrong();
    }

    setTimeout(() => onAnswer(correct), 1000);
  };

  const getTimerColor = () => {
    if (timeLeft <= 3) return 'text-red-600';
    return 'text-blue-600';
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg p-6 md:p-8 max-w-lg w-full shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800">سؤال</h3>
          <div
            className={`w-16 h-16 rounded-full border-4 flex items-center justify-center text-2xl font-bold ${
              timeLeft <= 3 ? 'border-red-600' : 'border-blue-600'
            } ${getTimerColor()}`}
          >
            {timeLeft}
          </div>
        </div>

        <p className="text-lg text-slate-800 mb-6">{question.question}</p>

        <div className="grid grid-cols-1 gap-3">
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              disabled={showResult !== null}
              className={`p-4 text-right rounded-lg border-2 transition-all ${
                showResult !== null && index === question.answerIndex
                  ? 'bg-green-100 border-green-500'
                  : showResult !== null && index === selectedAnswer && index !== question.answerIndex
                  ? 'bg-red-100 border-red-500'
                  : 'bg-slate-50 border-slate-200 hover:border-blue-400'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        {showResult && (
          <div
            className={`mt-4 text-center text-xl font-bold ${
              showResult === 'correct'
                ? 'text-green-600'
                : showResult === 'wrong'
                ? 'text-red-600'
                : 'text-orange-600'
            }`}
          >
            {showResult === 'correct' && 'إجابة صحيحة +1'}
            {showResult === 'wrong' && 'إجابة خاطئة'}
            {showResult === 'timeout' && 'انتهى الوقت'}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// SETTINGS PANEL
// ============================================

function SettingsPanel({
  settings,
  onUpdateSettings,
  onRestart,
  onClose,
}: {
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  onRestart: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800">الإعدادات</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-700">كتم الصوت</span>
            <button
              onClick={() =>
                onUpdateSettings({ ...settings, muted: !settings.muted })
              }
              className={`w-14 h-8 rounded-full transition-all ${
                settings.muted ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-6 h-6 bg-white rounded-full transition-all transform ${
                  settings.muted ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-700">الوضع السريع</span>
            <button
              onClick={() =>
                onUpdateSettings({ ...settings, quickMode: !settings.quickMode })
              }
              className={`w-14 h-8 rounded-full transition-all ${
                settings.quickMode ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-6 h-6 bg-white rounded-full transition-all transform ${
                  settings.quickMode ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <hr className="border-slate-200" />

          <button
            onClick={onRestart}
            className="w-full py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg transition-all"
          >
            إعادة تشغيل
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// GAME BOARD SCREEN
// ============================================

function GameBoardScreen({
  players,
  settings,
  onUpdateSettings,
  onRestart,
  onWin,
  questions,
}: {
  players: Player[];
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  onRestart: () => void;
  onWin: (winner: Player) => void;
  questions: Question[];
}) {
  const [gamePlayers, setGamePlayers] = useState<Player[]>(
    players.map((p) => ({ ...p, owesQuestion: (p as any).owesQuestion ?? false }))
  );
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [phase, setPhase] = useState<TurnPhase>('canRoll');
  const [showQuestion, setShowQuestion] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [questionContext, setQuestionContext] = useState<QuestionContext>('postMove');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);

  // Shuffle questions on mount
  useEffect(() => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    setShuffledQuestions(shuffled);
  }, [questions]);

  const getCurrentPlayer = () => gamePlayers[currentPlayerIndex];

  const setPlayerDebt = (playerId: number, owesQuestion: boolean) => {
    setGamePlayers((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, owesQuestion } : p))
    );
  };

  // Start-of-turn state machine:
  // - إذا اللاعب عليه "دين" سؤال: لازم يجاوب أولًا قبل ما يرمي.
  useEffect(() => {
    const player = gamePlayers[currentPlayerIndex];
    if (!player) return;

    if (player.owesQuestion) {
      setPhase('mustAnswer');

      // افتح سؤال الدين تلقائيًا (مرّة واحدة)
      if (!showQuestion && !isMoving && !isRolling && shuffledQuestions.length > 0) {
        const q = shuffledQuestions[questionIndex % shuffledQuestions.length];
        setCurrentQuestion(q);
        setQuestionContext('debt');
        setShowQuestion(true);
      }
    } else {
      setPhase('canRoll');
    }
  }, [currentPlayerIndex, gamePlayers, questionIndex, shuffledQuestions, showQuestion, isMoving, isRolling]);

  const rollDice = () => {
    if (phase !== 'canRoll' || isRolling || isMoving || showQuestion) return;

    if (!settings.muted) soundManager.playDiceRoll();
    setIsRolling(true);

    let rolls = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      rolls++;
      if (rolls >= 10) {
        clearInterval(interval);
        const finalValue = Math.floor(Math.random() * 6) + 1;
        setDiceValue(finalValue);
        setIsRolling(false);
        movePlayer(finalValue);
      }
    }, 100);
  };

  const movePlayer = async (steps: number) => {
    setIsMoving(true);
    const player = getCurrentPlayer();
    let newPosition = player.position;

    // Move step by step
    for (let i = 0; i < steps; i++) {
      newPosition = Math.min(newPosition + 1, 100);
      updatePlayerPosition(player.id, newPosition);
      if (!settings.muted) soundManager.playMoveStep();
      await new Promise((resolve) => setTimeout(resolve, settings.quickMode ? 200 : 400));
    }

    // Check for snake or ladder
    if (LADDERS[newPosition]) {
      if (!settings.muted) soundManager.playLadderClimb();
      await new Promise((resolve) => setTimeout(resolve, 500));
      updatePlayerPosition(player.id, LADDERS[newPosition]);
      newPosition = LADDERS[newPosition];
    } else if (SNAKES[newPosition]) {
      if (!settings.muted) soundManager.playSnakeSlide();
      await new Promise((resolve) => setTimeout(resolve, 500));
      updatePlayerPosition(player.id, SNAKES[newPosition]);
      newPosition = SNAKES[newPosition];
    }

    // Check win condition
    if (newPosition >= 100) {
      const winner = { ...player, position: 100 };
      if (!settings.muted) soundManager.playWin();
      onWin(winner);
      return;
    }

    // Show post-move question (normal)
    if (shuffledQuestions.length > 0) {
      const question = shuffledQuestions[questionIndex % shuffledQuestions.length];
      setCurrentQuestion(question);
      setQuestionContext('postMove');
      setShowQuestion(true);
      setPhase('turnEnd'); // الدور لا يرجع للرمي حتى يتم إغلاق السؤال
    } else {
      // بدون أسئلة: ننهي الدور مباشرة
      setCurrentPlayerIndex((prev) => (prev + 1) % gamePlayers.length);
    }

    setIsMoving(false);
  };

  const updatePlayerPosition = (playerId: number, position: number) => {
    setGamePlayers((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, position } : p))
    );
  };

  const handleAnswer = async (correct: boolean) => {
    const player = getCurrentPlayer();

    setShowQuestion(false);
    setQuestionIndex((prev) => prev + 1);

    // ===========================
    // 1) Debt question (mustAnswer)
    // ===========================
    if (questionContext === 'debt') {
      if (correct) {
        // سدد الدين: الآن يقدر يرمي
        setPlayerDebt(player.id, false);
        setPhase('canRoll');
      } else {
        // ما سدد: يظل عليه دين، وينتقل الدور للي بعده
        setPlayerDebt(player.id, true);
        setCurrentPlayerIndex((prev) => (prev + 1) % gamePlayers.length);
      }
      return;
    }

    // ===========================
    // 2) Normal post-move question
    // ===========================
    if (correct) {
      // مكافأة +1
      let bonusPos = Math.min(player.position + 1, 100);
      updatePlayerPosition(player.id, bonusPos);
      if (!settings.muted) soundManager.playMoveStep();

      // Check for snake/ladder after bonus move
      await new Promise((resolve) => setTimeout(resolve, 300));

      if (LADDERS[bonusPos]) {
        if (!settings.muted) soundManager.playLadderClimb();
        bonusPos = LADDERS[bonusPos];
        updatePlayerPosition(player.id, bonusPos);
      } else if (SNAKES[bonusPos]) {
        if (!settings.muted) soundManager.playSnakeSlide();
        bonusPos = SNAKES[bonusPos];
        updatePlayerPosition(player.id, bonusPos);
      }

      if (bonusPos >= 100) {
        if (!settings.muted) soundManager.playWin();
        onWin({ ...player, position: 100, owesQuestion: player.owesQuestion });
        return;
      }
    } else {
      // خطأ/وقت: يتحول لسؤال دين في الدور القادم لنفس اللاعب
      setPlayerDebt(player.id, true);
    }

    // Move to next player
    setCurrentPlayerIndex((prev) => (prev + 1) % gamePlayers.length);
  };

  // Generate board cells (zigzag pattern)
  const generateBoardCells = () => {
    const cells = [];
    for (let row = 9; row >= 0; row--) {
      const rowCells = [];
      for (let col = 0; col < 10; col++) {
        const cellNumber = row % 2 === 0
          ? row * 10 + col + 1
          : row * 10 + (9 - col) + 1;
        rowCells.push(cellNumber);
      }
      cells.push(...rowCells);
    }
    return cells;
  };

  const boardCells = generateBoardCells();

  const getCellPlayers = (cellNumber: number) => {
    return gamePlayers.filter((p) => p.position === cellNumber);
  };

  const getCellType = (cellNumber: number) => {
    if (LADDERS[cellNumber]) return 'ladder-start';
    if (SNAKES[cellNumber]) return 'snake-start';
    if (Object.values(LADDERS).includes(cellNumber)) return 'ladder-end';
    if (Object.values(SNAKES).includes(cellNumber)) return 'snake-end';
    return 'normal';
  };

  return (
    <div className="min-h-screen p-2 md:p-4 fade-in">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-slate-800">لعبة سلم المعرفة</h2>
        <button
          onClick={() => setShowSettings(true)}
          className="p-2 bg-white rounded-lg shadow hover:bg-slate-50"
        >
          ⚙️
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel - Players */}
        <div className="lg:w-64 bg-white rounded-lg shadow-lg p-4">
          <h3 className="text-lg font-bold text-slate-800 mb-4">اللاعبون</h3>
          <div className="space-y-3">
            {gamePlayers.map((player, index) => (
              <div
                key={player.id}
                className={`p-3 rounded-lg transition-all ${
                  index === currentPlayerIndex
                    ? 'ring-2 ring-blue-500 bg-blue-50'
                    : 'bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: player.color }}
                  />
                  <span className="text-xl">{player.token}</span>
                  <span className="font-medium flex-1">{player.name}</span>
                  {index === currentPlayerIndex && (
                    <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded">
                      الدور الآن
                    </span>
                  )}
                </div>
                <div className="text-sm text-slate-500">
                  المربع: {player.position}
                </div>
                <div className="mt-2 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${player.position}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Dice Area */}
          <div className="mt-6 text-center">
            <div
              className={`w-20 h-20 mx-auto mb-4 bg-white rounded-lg shadow-lg flex items-center justify-center text-4xl font-bold transition-all ${
                isRolling ? 'animate-bounce' : ''
              }`}
            >
              {diceValue}
            </div>
            <button
              onClick={rollDice}
              disabled={phase !== 'canRoll' || isRolling || isMoving || showQuestion}
              className={`w-full py-3 rounded-lg font-bold transition-all ${
                phase !== 'canRoll' || isRolling || isMoving || showQuestion
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              رمي النرد
            </button>
          </div>
        </div>

        {/* Board */}
        <div className="flex-1">
          <div className="grid grid-cols-10 gap-0.5 md:gap-1 bg-slate-300 p-2 md:p-4 rounded-lg shadow-lg">
            {boardCells.map((cellNumber) => {
              const cellType = getCellType(cellNumber);
              const cellPlayers = getCellPlayers(cellNumber);

              return (
                <div
                  key={cellNumber}
                  className={`aspect-square flex flex-col items-center justify-center text-xs md:text-sm font-medium relative ${
                    cellType === 'ladder-start'
                      ? 'bg-gradient-to-br from-green-300 to-green-500'
                      : cellType === 'snake-start'
                      ? 'bg-gradient-to-br from-red-300 to-red-500'
                      : cellType === 'ladder-end'
                      ? 'bg-green-100'
                      : cellType === 'snake-end'
                      ? 'bg-red-100'
                      : (Math.floor((cellNumber - 1) / 10) + (cellNumber - 1) % 10) % 2 === 0
                      ? 'bg-white'
                      : 'bg-blue-50'
                  }`}
                >
                  <span className="absolute top-0.5 left-0.5 text-[8px] md:text-xs text-slate-400">
                    {cellNumber}
                  </span>

                  {LADDERS[cellNumber] && (
                    <span className="text-[8px] md:text-xs text-green-700 absolute bottom-0.5 right-0.5">
                      ↑{LADDERS[cellNumber]}
                    </span>
                  )}
                  {SNAKES[cellNumber] && (
                    <span className="text-[8px] md:text-xs text-red-700 absolute bottom-0.5 right-0.5">
                      ↓{SNAKES[cellNumber]}
                    </span>
                  )}

                  {cellPlayers.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-0.5 mt-2">
                      {cellPlayers.map((player) => (
                        <span
                          key={player.id}
                          className="text-sm md:text-xl"
                          style={{ color: player.color }}
                          title={player.name}
                        >
                          {player.token}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Question Modal */}
      {showQuestion && currentQuestion && (
        <QuestionModal
          question={currentQuestion}
          onAnswer={handleAnswer}
          muted={settings.muted}
        />
      )}

      {/* Settings Panel */}
      {showSettings && (
        <SettingsPanel
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onRestart={() => {
            setShowSettings(false);
            onRestart();
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

// ============================================
// WIN SCREEN
// ============================================

function WinScreen({
  winner,
  onSameGame,
  onNewGame,
}: {
  winner: Player;
  onSameGame: () => void;
  onNewGame: () => void;
}) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 fade-in"
      style={{ backgroundColor: `${winner.color}20` }}
    >
      <Confetti />

      <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12 text-center max-w-md w-full z-10">
        <div className="text-8xl mb-6" style={{ color: winner.color }}>
          {winner.token}
        </div>

        <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
          مبروك!
        </h2>

        <p className="text-xl text-slate-600 mb-8">
          فاز <span className="font-bold" style={{ color: winner.color }}>{winner.name}</span> باللعبة!
        </p>

        <div className="space-y-3">
          <button
            onClick={onSameGame}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all"
          >
            إعادة نفس المباراة
          </button>

          <button
            onClick={onNewGame}
            className="w-full py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg transition-all"
          >
            مباراة جديدة
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// ERROR SCREEN
// ============================================

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center max-w-md">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-red-600 mb-4">خطأ</h2>
        <p className="text-slate-700">{message}</p>
      </div>
    </div>
  );
}

// ============================================
// FOOTER
// ============================================

function Footer() {
  return (
    <footer className="fixed bottom-2 left-0 right-0 text-center z-30 pointer-events-none">
      <p className="text-[10px] text-slate-400 opacity-60">
        تمت بواسطة Yousef Gz
      </p>
    </footer>
  );
}

// ============================================
// MAIN APP
// ============================================

function App() {
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('welcome');
  const [players, setPlayers] = useState<Player[]>([]);
  const [winner, setWinner] = useState<Player | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [error, setError] = useState<string>('');
  const [settings, setSettings] = useState<GameSettings>({
    muted: false,
    quickMode: true,
  });

  // Load questions on mount
  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const response = await fetch('/questions.json');
        if (!response.ok) {
          throw new Error('فشل في تحميل ملف الأسئلة');
        }
        const data = await response.json();

        // Validate questions
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('ملف الأسئلة فارغ أو غير صالح');
        }

        for (const q of data) {
          if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
            throw new Error('تنسيق الأسئلة غير صالح');
          }
          if (typeof q.answerIndex !== 'number' || q.answerIndex < 0 || q.answerIndex > 3) {
            throw new Error('مؤشر الإجابة غير صالح');
          }
        }

        setQuestions(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خطأ غير معروف');
        setCurrentScreen('error');
      }
    };

    loadQuestions();
  }, []);

  // Update sound manager when settings change
  useEffect(() => {
    soundManager.setMuted(settings.muted);
  }, [settings.muted]);

  const handleStartGame = (newPlayers: Player[]) => {
    setPlayers(newPlayers);
    setCurrentScreen('turnOrder');
  };

  const handleTurnOrderStart = (orderedPlayers: Player[]) => {
    setPlayers(orderedPlayers);
    setCurrentScreen('game');
  };

  const handleWin = (winningPlayer: Player) => {
    setWinner(winningPlayer);
    setCurrentScreen('win');
  };

  const handleSameGame = () => {
    // Reset positions but keep players
    const resetPlayers = players.map((p) => ({ ...p, position: 1, isCurrent: false }));
    setPlayers(resetPlayers);
    setWinner(null);
    setCurrentScreen('turnOrder');
  };

  const handleNewGame = () => {
    setPlayers([]);
    setWinner(null);
    setCurrentScreen('welcome');
  };

  const handleRestart = () => {
    handleNewGame();
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background: 'linear-gradient(135deg, #F8FAFC 0%, #E0F2FE 100%)',
      }}
    >
      {currentScreen === 'welcome' && (
        <WelcomeScreen onStart={() => setCurrentScreen('playerSetup')} />
      )}

      {currentScreen === 'playerSetup' && (
        <PlayerSetupScreen onStart={handleStartGame} />
      )}

      {currentScreen === 'turnOrder' && (
        <TurnOrderScreen players={players} onStart={handleTurnOrderStart} />
      )}

      {currentScreen === 'game' && (
        <GameBoardScreen
          players={players}
          settings={settings}
          onUpdateSettings={setSettings}
          onRestart={handleRestart}
          onWin={handleWin}
          questions={questions}
        />
      )}

      {currentScreen === 'win' && winner && (
        <WinScreen
          winner={winner}
          onSameGame={handleSameGame}
          onNewGame={handleNewGame}
        />
      )}

      {currentScreen === 'error' && <ErrorScreen message={error} />}

      <Footer />
    </div>
  );
}

export default App;
