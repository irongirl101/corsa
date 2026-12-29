import { useState, type ReactNode } from "react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltCard({ children, className = "", maxTilt = 7 }: TiltCardProps) {
  const [transform, setTransform] = useState("rotateX(0deg) rotateY(0deg)");

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - y) * maxTilt * 2;
    setTransform(`rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`);
  };

  const handleLeave = () => {
    setTransform("rotateX(0deg) rotateY(0deg)");
  };

  return (
    <div className="scene-3d h-full">
      <div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ transform }}
        className={`card-3d h-full ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
