"use client";

import FrogAvatar from "./FrogAvatar";
import styles from './TypingIndicator.module.css';

export default function TypingIndicator() {
  return (
    <div className="mb-3 flex items-start gap-2 animate-fade-in-up" role="status" aria-label="Sahil's AI twin is typing">
      <FrogAvatar className="mt-0.5 size-7" />
      <div className={`${styles.typingIndicator} rounded-xl border border-border/60 bg-secondary/90 px-3.5 py-2.5`}>
        <div className={styles.dot}></div>
        <div className={styles.dot}></div>
        <div className={styles.dot}></div>
      </div>
    </div>
  );
}
