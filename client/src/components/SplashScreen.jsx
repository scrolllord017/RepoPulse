import { motion } from "framer-motion";

const letters = "RepoPulse".split("");

function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#09090f]"
    >
      <div className="flex flex-col items-center px-4">

        {/* Logo and Wordmark */}
        <div className="flex items-center justify-center gap-3 sm:gap-5">

          {/* Actual RepoPulse logo emblem */}
          <motion.img
            src="/repopulse-icon.png"
            alt="RepoPulse logo"
            initial={{ opacity: 0, scale: 0.5, x: -25 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{
              delay: 1.25,
              duration: 0.65,
              ease: "backOut",
            }}
            className="w-16 h-16 sm:w-24 sm:h-24 object-contain"
          />

          {/* Animated RepoPulse text */}
          <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight flex">
            {letters.map((letter, index) => (
              <motion.span
                key={index}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: index * 0.09,
                  duration: 0.35,
                  ease: "easeOut",
                }}
                className={
                  index < 4
                    ? "text-white"
                    : "bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"
                }
              >
                {letter}
              </motion.span>
            ))}
          </h1>
        </div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2, duration: 0.7 }}
          className="mt-5 text-xs sm:text-sm tracking-[0.2em] text-gray-400 text-center uppercase"
        >
          GitHub Repository Health & Analytics Dashboard
        </motion.p>

        {/* Small loading line */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: 110 }}
          transition={{ delay: 2.2, duration: 0.8 }}
          className="h-[2px] mt-8 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500"
        />
      </div>
    </motion.div>
  );
}

export default SplashScreen;