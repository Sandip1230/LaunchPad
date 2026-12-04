import { motion, useReducedMotion } from 'framer-motion';

const EASE_OUT = [0.23, 1, 0.32, 1];

export function PageTransition({ children, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        transform: 'translateX(22px) scale(0.985)',
        clipPath: 'inset(0% 0% 0% 6% round 12px)',
      }}
      animate={{
        transform: 'translateX(0px) scale(1)',
        clipPath: 'inset(0% 0% 0% 0% round 0px)',
      }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PanelReveal({ children, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        transform: 'translateY(-10px) scale(0.975)',
        clipPath: 'inset(0% 0% 100% 0% round 16px)',
      }}
      animate={{
        transform: 'translateY(0px) scale(1)',
        clipPath: 'inset(0% 0% 0% 0% round 16px)',
      }}
      exit={{
        transform: 'translateY(-8px) scale(0.98)',
        clipPath: 'inset(0% 0% 100% 0% round 16px)',
      }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
