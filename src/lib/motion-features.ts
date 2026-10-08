// framer-motion's feature bundle (animation, gestures, drag, layout/layoutId), split into its
// own chunk and loaded by <LazyMotion> in src/components/Providers.tsx after first paint.
// domMax rather than domAnimation because drag (SwipeCards, theme cord) and layoutId
// (header underline, segmented pill) are used.
import { domMax } from "framer-motion";

export default domMax;
