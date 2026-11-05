"use client";

import styles from './TypingIndicator.module.css';

export default function TypingIndicator() {
  return (
    <div className="mb-3 flex items-start gap-2 animate-fade-in-up" role="status" aria-label="Sahil's AI twin is typing">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-serif text-xs text-primary">S</span>
      <div className={`${styles.typingIndicator} rounded-xl border border-border/60 bg-secondary/90 px-3.5 py-2.5`}>
        <div className={styles.dot}></div>
        <div className={styles.dot}></div>
        <div className={styles.dot}></div>
      </div>
    </div>
  );
}
