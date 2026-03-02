import { Suspense, useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PlayableRubik } from "./components/RubikCube/PlayableRubik";
import { NotationControls } from "./components/RubikCube/NotationControls";
import { OilRigViewer } from "./components/OilRig/OilRigViewer";
import type { MeshInfo } from "./components/OilRig/OilRigViewer";
import { MeshInfoPanel } from "./components/OilRig/MeshInfoPanel";

export default function App() {
  const initialPosition: [number, number, number] = [800, 800, 800];
  const oilRigPosition: [number, number, number] = [1000, 500, 3500];
  const [viewMode, setViewMode] = useState<'rubik' | 'oilrig'>('rubik');
  const [currentMove, setCurrentMove] = useState<string | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [moveQueue, setMoveQueue] = useState<string[]>([]);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  
  // Oil Rig mesh info state
  const [selectedMeshInfo, setSelectedMeshInfo] = useState<MeshInfo | null>(null);
  
  // Race mode states
  const [raceMode, setRaceMode] = useState<'idle' | 'showing' | 'ready' | 'racing' | 'finished'>('idle');
  const [raceSequence, setRaceSequence] = useState<string[]>([]);
  const [raceResult, setRaceResult] = useState<'win' | 'lose' | null>(null);
  
  const getInverseMove = (move: string): string => {
    if (move.includes("2")) {
      return move; // double moves are their own inverse
    }
    if (move.includes("'")) {
      return move.replace("'", ""); // R' → R
    }
    return move + "'"; // R → R'
  };

  const handleMove = (move: string) => {
    console.log('handleMove called:', move);
    setMoveQueue(prev => {
      console.log('Adding to queue:', move, 'current queue length:', prev.length);
      return [...prev, move];
    });
    // add to history
    setMoveHistory(prev => [...prev, move]);
  };

  const handleResolve = () => {
    if (moveHistory.length === 0) return;
    
    const inverseMoves = moveHistory
      .slice()
      .reverse()
      .map(move => getInverseMove(move));
    
    // Thêm tất cả inverse moves vào queue
    inverseMoves.forEach(move => {
      setMoveQueue(prev => [...prev, move]);
    });
    
    // Xóa history vì đã resolve
    setMoveHistory([]);
  };

  const handleReset = () => {
    setMoveQueue([]);
    setMoveHistory([]);
    setCurrentMove(null);
    setIsAnimating(false);
    // Force remount entire Canvas to reset everything
    setResetKey(prev => prev + 1);
    setRaceMode('idle');
    setRaceSequence([]);
    setRaceResult(null);
  };

  const handleStartRace = (length: number) => {
    // Reset first
    setMoveQueue([]);
    setMoveHistory([]);
    setCurrentMove(null);
    setIsAnimating(false);
    setResetKey(prev => prev + 1);
    
    // Generate random sequence
    const basicMoves = ['R', 'L', 'U', 'D', 'F', 'B'];
    const modifiers = ['', "'", '2'];
    const moves = basicMoves.flatMap(m => modifiers.map(mod => m + mod));
    
    const sequence = Array.from({ length }, () => 
      moves[Math.floor(Math.random() * moves.length)]
    );
    
    setRaceSequence(sequence);
    setRaceMode('showing');
    setRaceResult(null);
    
    // Execute sequence after a small delay to ensure reset is complete
    setTimeout(() => {
      sequence.forEach(move => handleMove(move));
    }, 100);
  };

  const handleMoveComplete = () => {
    console.log('handleMoveComplete called');
    setIsAnimating(false);
    setCurrentMove(null);
  };

  // move processor
  useEffect(() => {
    console.log('Queue effect:', { queueLength: moveQueue.length, currentMove, isAnimating });
    if (moveQueue.length > 0 && !currentMove && !isAnimating) {
      const [nextMove, ...rest] = moveQueue;
      console.log('Processing next move from queue:', nextMove);
      setMoveQueue(rest);
      setCurrentMove(nextMove);
      setIsAnimating(true);
    }
  }, [moveQueue, currentMove, isAnimating]);

  // Track window resize
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Race mode: Check when sequence animation completes
  useEffect(() => {
    if (raceMode === 'showing' && moveQueue.length === 0 && !currentMove && !isAnimating) {
      setRaceMode('ready');
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating]);

  // Race mode: Space key handler
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (raceMode === 'ready') {
          // Start race
          e.preventDefault();
          setRaceMode('racing');
          handleResolve(); // Start resolving
        } else if (raceMode === 'racing') {
          // User pressed space during race
          e.preventDefault();
          if (moveQueue.length > 0 || currentMove || isAnimating) {
            // User won - cube hasn't finished
            setRaceResult('win');
            setRaceMode('finished');
            // Clear queue and stop animation
            setMoveQueue([]);
            setCurrentMove(null);
            setIsAnimating(false);
          }
        }
      }
    };

    if (raceMode === 'ready' || raceMode === 'racing') {
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating]);

  // Race mode: Check if cube finished first
  useEffect(() => {
    if (raceMode === 'racing' && moveQueue.length === 0 && !currentMove && !isAnimating && moveHistory.length === 0) {
      // Cube finished resolving
      setRaceResult('lose');
      setRaceMode('finished');
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating, moveHistory.length]);

  // Race mode: Check when sequence animation completes
  useEffect(() => {
    if (raceMode === 'showing' && moveQueue.length === 0 && !currentMove && !isAnimating) {
      setRaceMode('ready');
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating]);

  // Race mode: Space key handler
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (raceMode === 'ready') {
          // Start race
          e.preventDefault();
          setRaceMode('racing');
          handleResolve(); // Start resolving
        } else if (raceMode === 'racing') {
          // User pressed space during race
          e.preventDefault();
          if (moveQueue.length > 0 || currentMove || isAnimating) {
            // User won - cube hasn't finished
            setRaceResult('win');
            setRaceMode('finished');
            // Clear queue and stop animation
            setMoveQueue([]);
            setCurrentMove(null);
            setIsAnimating(false);
          }
        }
      }
    };

    if (raceMode === 'ready' || raceMode === 'racing') {
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating]);

  // Race mode: Check if cube finished first
  useEffect(() => {
    if (raceMode === 'racing' && moveQueue.length === 0 && !currentMove && !isAnimating && moveHistory.length === 0) {
      // Cube finished resolving
      setRaceResult('lose');
      setRaceMode('finished');
    }
  }, [raceMode, moveQueue.length, currentMove, isAnimating, moveHistory.length]);

  // Show mobile warning
  if (windowWidth < 1368) {
    return (
      <div style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #1e3a8a 0%, #1e293b 100%)",
        color: "white",
        padding: "20px",
        textAlign: "center"
      }}>
        <div style={{
          backgroundColor: "rgba(255, 255, 255, 0.1)",
          borderRadius: "15px",
          padding: "40px",
          maxWidth: "500px",
          backdropFilter: "blur(10px)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)"
        }}>
          <h1 style={{ fontSize: "48px", marginBottom: "20px" }}>🖥️</h1>
          <h2 style={{ marginBottom: "15px", fontSize: "24px" }}>Desktop Only</h2>
          <p style={{ fontSize: "16px", lineHeight: "1.6", marginBottom: "20px" }}>
            Virtual Rubik 3D requires a minimum screen width of <strong>1368px</strong> for the best experience.
          </p>
          <p style={{ fontSize: "14px", color: "#cbd5e1" }}>
            Current width: <strong>{windowWidth}px</strong>
          </p>
          <p style={{ fontSize: "14px", color: "#cbd5e1", marginTop: "10px" }}>
            Please open this app on a desktop or laptop computer.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100vh", width: "100vw", position: "relative" }}>
      {/* View Switcher */}
      <div style={{
        position: "absolute",
        top: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        display: "flex",
        gap: "10px",
        backgroundColor: "rgba(30, 41, 59, 0.9)",
        padding: "10px 20px",
        borderRadius: "30px",
        backdropFilter: "blur(10px)",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)"
      }}>
        <button
          onClick={() => setViewMode('rubik')}
          style={{
            padding: "10px 24px",
            backgroundColor: viewMode === 'rubik' ? "#3b82f6" : "rgba(255, 255, 255, 0.1)",
            color: "white",
            border: "none",
            borderRadius: "20px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
            transition: "all 0.3s",
            boxShadow: viewMode === 'rubik' ? "0 2px 10px rgba(59, 130, 246, 0.5)" : "none"
          }}
        >
          🎮 Rubik's Cube
        </button>
        <button
          onClick={() => setViewMode('oilrig')}
          style={{
            padding: "10px 24px",
            backgroundColor: viewMode === 'oilrig' ? "#3b82f6" : "rgba(255, 255, 255, 0.1)",
            color: "white",
            border: "none",
            borderRadius: "20px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
            transition: "all 0.3s",
            boxShadow: viewMode === 'oilrig' ? "0 2px 10px rgba(59, 130, 246, 0.5)" : "none"
          }}
        >
          🛢️ Oil Rig
        </button>
      </div>

      <Canvas
        key={resetKey + viewMode}
        camera={{ 
          position: viewMode === 'oilrig' ? oilRigPosition : initialPosition, 
          fov: viewMode === 'oilrig' ? 75 : 50,
          near: 0.1,
          far: 10000
        }}
        style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #1e293b 100%)" }}
      >
        <ambientLight intensity={viewMode === 'oilrig' ? 5 : 0.6} />
        <directionalLight position={[5, 5, 5]} intensity={viewMode === 'oilrig' ? 3 : 1.2} castShadow />
        <directionalLight position={[-5, 5, -5]} intensity={viewMode === 'oilrig' ? 3 : 0.6} />
        <directionalLight position={[0, 10, 0]} intensity={viewMode === 'oilrig' ? 3 : 0.5} />
        <directionalLight position={[0, -10, 0]} intensity={viewMode === 'oilrig' ? 2 : 0} />
        <pointLight position={[10, 10, 10]} intensity={viewMode === 'oilrig' ? 4 : 1} />
        <pointLight position={[-10, 10, -10]} intensity={viewMode === 'oilrig' ? 3 : 0} />
        <pointLight position={[10, -10, 10]} intensity={viewMode === 'oilrig' ? 3 : 0} />
        <pointLight position={[-10, -10, -10]} intensity={viewMode === 'oilrig' ? 3 : 0} />
        <Suspense fallback={null}>
          {viewMode === 'rubik' ? (
            <PlayableRubik
              modelPath="/rubiks_cube_new.glb"
              scale={2}
              move={currentMove}
              onMoveComplete={handleMoveComplete}
            />
          ) : (
            <OilRigViewer
              modelPath="https://tbwhwuvqltgsynnmqvuh.supabase.co/storage/v1/object/public/model/oil-rig-compress.glb"
              scale={0.27}
              autoRotate={false}
              restrictInteraction={false}
              onMeshClick={(meshInfo) => setSelectedMeshInfo(meshInfo)}
            />
          )}
        </Suspense>
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          rotateSpeed={0.5}
          minDistance={viewMode === 'oilrig' ? 500 : 700}
          maxDistance={viewMode === 'oilrig' ? 3000 : 1800}
          target={viewMode === 'oilrig' ? [0, 0, 220] : [0, 0, 0]}
          enabled={viewMode === 'oilrig' || !isAnimating}
        />
      </Canvas>

      {viewMode === 'rubik' && (
        <NotationControls 
          onMove={handleMove}
          onResolve={handleResolve}
          onReset={handleReset}
          onStartRace={handleStartRace}
          moveHistory={moveHistory}
          disabled={isAnimating || raceMode !== 'idle'}
          raceMode={raceMode}
          raceSequence={raceSequence}
          raceResult={raceResult}
        />
      )}

      {viewMode === 'oilrig' && (
        <MeshInfoPanel 
          meshInfo={selectedMeshInfo}
          onClose={() => setSelectedMeshInfo(null)}
        />
      )}

    </div>
  );
}