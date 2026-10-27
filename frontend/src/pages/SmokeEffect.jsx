import { useEffect, useRef, useState } from 'react';

function SmokeEffect() {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const particlesRef = useRef([]);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const prevMousePosRef = useRef({ x: 0, y: 0 });
  const isPausedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);

  // Particle class
  class Particle {
    constructor(x, y, speed) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 0.5; // Random horizontal velocity
      this.vy = -Math.random() * 0.5 - 0.3; // Upward velocity
      this.life = 1.0; // Life starts at 1.0 and decreases
      this.decay = Math.random() * 0.02 + 0.01; // Random decay rate
      this.size = Math.random() * 30 + 20; // Random size
      this.hue = Math.random() * 60 + 180; // Blue-purple range (180-240)
      this.saturation = Math.random() * 30 + 50; // 50-80% saturation
      this.lightness = Math.random() * 20 + 60; // 60-80% lightness
      this.speed = speed || 1; // Cursor speed multiplier
    }

    update() {
      // Update position
      this.x += this.vx * this.speed;
      this.y += this.vy * this.speed;
      
      // Add slight random horizontal drift
      this.vx += (Math.random() - 0.5) * 0.1;
      this.vx *= 0.98; // Damping
      
      // Decrease life
      this.life -= this.decay;
      
      // Update size as it fades
      this.size *= 0.995;
    }

    draw(ctx) {
      if (this.life <= 0) return;

      const alpha = this.life;
      const radius = this.size * alpha;

      // Create radial gradient for soft circular effect
      const gradient = ctx.createRadialGradient(
        this.x, this.y, 0,
        this.x, this.y, radius
      );

      // Multi-color gradient with glow
      const color1 = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, ${alpha * 0.8})`;
      const color2 = `hsla(${this.hue + 20}, ${this.saturation * 0.8}%, ${this.lightness + 10}%, ${alpha * 0.4})`;
      const color3 = `hsla(${this.hue + 40}, ${this.saturation * 0.6}%, ${this.lightness + 20}%, 0)`;

      gradient.addColorStop(0, color1);
      gradient.addColorStop(0.5, color2);
      gradient.addColorStop(1, color3);

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Add subtle glow effect
      ctx.shadowBlur = 20 * alpha;
      ctx.shadowColor = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, ${alpha * 0.5})`;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    isDead() {
      return this.life <= 0 || this.size < 1;
    }
  }

  // Calculate cursor speed
  const calculateSpeed = (x, y, prevX, prevY) => {
    const dx = x - prevX;
    const dy = y - prevY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    // Normalize speed (0-5 range)
    return Math.min(distance / 10, 5);
  };

  // Create particles based on cursor position and speed
  const createParticles = (x, y, speed) => {
    const particleCount = Math.floor(speed * 2 + 1); // More particles when moving faster
    
    for (let i = 0; i < particleCount; i++) {
      const offsetX = (Math.random() - 0.5) * 10;
      const offsetY = (Math.random() - 0.5) * 10;
      particlesRef.current.push(
        new Particle(x + offsetX, y + offsetY, speed)
      );
    }
  };

  // Animation loop
  const animate = () => {
    if (isPausedRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Clear with fade effect for trailing
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Update and draw particles
    particlesRef.current = particlesRef.current.filter(particle => {
      particle.update();
      particle.draw(ctx);
      return !particle.isDead();
    });

    // Limit particle count for performance
    if (particlesRef.current.length > 500) {
      particlesRef.current = particlesRef.current.slice(-500);
    }

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  // Handle mouse move
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const speed = calculateSpeed(
      x, y,
      mousePosRef.current.x,
      mousePosRef.current.y
    );

    prevMousePosRef.current = { ...mousePosRef.current };
    mousePosRef.current = { x, y };

    createParticles(x, y, speed);
  };

  // Handle touch move
  const handleTouchMove = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const speed = calculateSpeed(
      x, y,
      mousePosRef.current.x,
      mousePosRef.current.y
    );

    prevMousePosRef.current = { ...mousePosRef.current };
    mousePosRef.current = { x, y };

    createParticles(x, y, speed);
  };

  // Handle window resize
  const handleResize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Start animation
    animate();

    // Event listeners
    window.addEventListener('resize', handleResize);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('touchmove', handleTouchMove);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Handle pause/resume
  useEffect(() => {
    isPausedRef.current = isPaused;
    if (!isPaused && canvasRef.current && !animationFrameRef.current) {
      animate();
    }
  }, [isPaused]);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      background: 'radial-gradient(ellipse at center, #0a0a0a 0%, #000000 100%)',
      cursor: 'none'
    }}>
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          touchAction: 'none'
        }}
      />
      
      {/* Instructions overlay */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        color: 'rgba(255, 255, 255, 0.6)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
        fontSize: '1.5rem',
        fontWeight: 300,
        pointerEvents: 'none',
        zIndex: 10,
        animation: 'fadeOut 3s ease-out forwards'
      }}>
        Move your cursor or finger to create smoke
      </div>

      {/* Control button */}
      <button
        onClick={() => {
          setIsPaused(!isPaused);
          if (!isPaused && canvasRef.current) {
            animate();
          }
        }}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          padding: '10px 20px',
          background: 'rgba(255, 255, 255, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          borderRadius: '8px',
          color: 'rgba(255, 255, 255, 0.8)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
          fontSize: '0.9rem',
          cursor: 'pointer',
          zIndex: 10,
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.target.style.background = 'rgba(255, 255, 255, 0.2)';
        }}
        onMouseLeave={(e) => {
          e.target.style.background = 'rgba(255, 255, 255, 0.1)';
        }}
      >
        {isPaused ? 'Resume' : 'Pause'}
      </button>

      <style>{`
        @keyframes fadeOut {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

export default SmokeEffect;

