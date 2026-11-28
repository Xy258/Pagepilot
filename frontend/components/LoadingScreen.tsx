/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import Logo from './Logo';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white dark:bg-stone-950 z-50" role="status" aria-label="Loading your workspace">
      <div className="flex flex-col items-center gap-6">
        <Logo size={96} animated={true} showText={true} />

        <div className="flex flex-col items-center gap-3">
          <div className="w-44 h-1 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <p className="text-stone-500 dark:text-stone-400 font-sans text-xs font-medium tracking-wide">
            Preparing your workspace
          </p>
        </div>
      </div>
    </div>
  );
}
