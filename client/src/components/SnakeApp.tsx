import { useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

export type SnakeDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface GridPoint {
  x: number;
  y: number;
}

export interface SnakeGameState {
  snake: GridPoint[];
  direction: SnakeDirection;
  food: GridPoint;
  score: number;
  speed: number;
  tickCount: number;
  rngSeed: number;
  paused: boolean;
  gameOver: boolean;
}

const GRID_SIZE = 18;

export const INITIAL_SNAKE_STATE: SnakeGameState = {
  snake: [
    { x: 9, y: 9 },
    { x: 8, y: 9 },
    { x: 7, y: 9 },
  ],
  direction: 'RIGHT',
  food: { x: 13, y: 9 },
  score: 0,
  speed: 165,
  tickCount: 0,
  rngSeed: 133742,
  paused: true,
  gameOver: false,
};

/**
 * Deterministic PRNG (Mulberry32) so food placement is reproducible from (rngSeed, tickCount).
 */
function nextRandom(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed: (seed + 1) | 0 };
}

function spawnFood(snake: GridPoint[], seed: number): { food: GridPoint; nextSeed: number } {
  let currentSeed = seed;
  for (let attempt = 0; attempt < 64; attempt++) {
    const rx = nextRandom(currentSeed);
    const ry = nextRandom(rx.nextSeed);
    currentSeed = ry.nextSeed;
    const candidate = {
      x: Math.floor(rx.value * GRID_SIZE),
      y: Math.floor(ry.value * GRID_SIZE),
    };
    if (!snake.some((seg) => seg.x === candidate.x && seg.y === candidate.y)) {
      return { food: candidate, nextSeed: currentSeed };
    }
  }
  return { food: { x: 0, y: 0 }, nextSeed: currentSeed };
}

const OPPOSITE: Record<SnakeDirection, SnakeDirection> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

interface Props {
  state: SnakeGameState;
  onChangeState: (next: SnakeGameState) => void;
  compact?: boolean;
}

export function SnakeApp({ state, onChangeState, compact = false }: Props) {
  const stateRef = useRef(state);
  stateRef.current = state;

  const setDirection = (dir: SnakeDirection) => {
    const cur = stateRef.current;
    if (cur.gameOver) return;
    if (OPPOSITE[cur.direction] === dir) return;
    onChangeState({ ...cur, direction: dir, paused: false });
  };

  // Keyboard controls (Arrow keys + WASD + Space to pause/resume)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.closest('.cm-editor')) {
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setDirection('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setDirection('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setDirection('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDirection('RIGHT');
      } else if (e.key === ' ') {
        e.preventDefault();
        const cur = stateRef.current;
        if (!cur.gameOver) {
          onChangeState({ ...cur, paused: !cur.paused });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Game tick loop
  useEffect(() => {
    if (state.paused || state.gameOver) return;

    const timer = setInterval(() => {
      const cur = stateRef.current;
      if (cur.paused || cur.gameOver) return;

      const head = cur.snake[0] ?? { x: 9, y: 9 };
      const nextHead: GridPoint = {
        x:
          cur.direction === 'LEFT'
            ? head.x - 1
            : cur.direction === 'RIGHT'
              ? head.x + 1
              : head.x,
        y:
          cur.direction === 'UP'
            ? head.y - 1
            : cur.direction === 'DOWN'
              ? head.y + 1
              : head.y,
      };

      const hitWall =
        nextHead.x < 0 ||
        nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 ||
        nextHead.y >= GRID_SIZE;
      const hitSelf = cur.snake.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

      if (hitWall || hitSelf) {
        onChangeState({ ...cur, gameOver: true, paused: true });
        return;
      }

      const ateFood = nextHead.x === cur.food.x && nextHead.y === cur.food.y;
      const nextSnake = ateFood
        ? [nextHead, ...cur.snake]
        : [nextHead, ...cur.snake.slice(0, -1)];

      let nextFood = cur.food;
      let nextSeed = cur.rngSeed;
      let nextScore = cur.score;
      let nextSpeed = cur.speed;

      if (ateFood) {
        const spawned = spawnFood(nextSnake, cur.rngSeed + cur.tickCount);
        nextFood = spawned.food;
        nextSeed = spawned.nextSeed;
        nextScore += 10;
        nextSpeed = Math.max(85, cur.speed - 3);
      }

      onChangeState({
        ...cur,
        snake: nextSnake,
        food: nextFood,
        score: nextScore,
        speed: nextSpeed,
        tickCount: cur.tickCount + 1,
        rngSeed: nextSeed,
      });
    }, state.speed);

    return () => clearInterval(timer);
  }, [state.paused, state.gameOver, state.speed, onChangeState]);

  const handleReset = () => {
    onChangeState({
      ...INITIAL_SNAKE_STATE,
      rngSeed: Math.floor(Date.now() % 1000000),
      paused: false,
    });
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 gap-4 overflow-auto bg-app">
      {/* Score & Status Header */}
      <div className="w-full max-w-md flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-surface border border-line">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
              Score
            </div>
            <div className="text-xl font-bold font-mono text-accent tabular-nums">
              {state.score}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
              Moves
            </div>
            <div className="text-sm font-mono text-ink-muted tabular-nums">{state.tickCount}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={state.gameOver}
            onClick={() => onChangeState({ ...state, paused: !state.paused })}
            className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-40 text-ink-inv text-xs font-semibold flex items-center gap-1.5"
          >
            {state.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {state.paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-lg bg-elevated border border-line text-ink text-xs font-medium flex items-center gap-1 hover:border-line-strong"
            title="New Game"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* 18x18 Snake Board */}
      <div className="relative p-2 rounded-xl bg-surface border border-line shadow-lg">
        <div
          className="grid gap-[1px] bg-line/40 rounded-lg overflow-hidden"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            width: compact ? '260px' : '340px',
            height: compact ? '260px' : '340px',
          }}
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
            const x = idx % GRID_SIZE;
            const y = Math.floor(idx / GRID_SIZE);
            const snakeIdx = state.snake.findIndex((s) => s.x === x && s.y === y);
            const isHead = snakeIdx === 0;
            const isBody = snakeIdx > 0;
            const isFood = state.food.x === x && state.food.y === y;

            return (
              <div
                key={idx}
                className={
                  isHead
                    ? 'bg-accent rounded-[3px]'
                    : isBody
                      ? 'bg-accent/65 rounded-[2px]'
                      : isFood
                        ? 'bg-ok rounded-full scale-75'
                        : 'bg-app'
                }
              />
            );
          })}
        </div>

        {(state.paused || state.gameOver) && (
          <div className="absolute inset-0 bg-app/75 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="text-sm font-bold text-ink">
              {state.gameOver ? `Game Over — Score ${state.score}` : 'Paused (State Saved)'}
            </span>
            <p className="text-xs text-ink-muted">
              {state.gameOver
                ? 'Click Reset to play again.'
                : 'Press Arrow Keys / WASD or click Resume to continue.'}
            </p>
            {!state.gameOver && (
              <button
                type="button"
                onClick={() => onChangeState({ ...state, paused: false })}
                className="mt-1 px-4 py-1.5 rounded-lg bg-accent text-ink-inv text-xs font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                Play
              </button>
            )}
          </div>
        )}
      </div>

      {/* Touch / Click D-Pad */}
      <div className="grid grid-cols-3 gap-1.5 w-32">
        <div />
        <button
          type="button"
          onClick={() => setDirection('UP')}
          className="p-2 rounded-lg bg-surface border border-line hover:border-accent flex items-center justify-center"
        >
          <ArrowUp className="w-4 h-4 text-ink" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => setDirection('LEFT')}
          className="p-2 rounded-lg bg-surface border border-line hover:border-accent flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4 text-ink" />
        </button>
        <button
          type="button"
          onClick={() => setDirection('DOWN')}
          className="p-2 rounded-lg bg-surface border border-line hover:border-accent flex items-center justify-center"
        >
          <ArrowDown className="w-4 h-4 text-ink" />
        </button>
        <button
          type="button"
          onClick={() => setDirection('RIGHT')}
          className="p-2 rounded-lg bg-surface border border-line hover:border-accent flex items-center justify-center"
        >
          <ArrowRight className="w-4 h-4 text-ink" />
        </button>
      </div>
    </div>
  );
}
