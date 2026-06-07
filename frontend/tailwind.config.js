/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // New NOVA palette (Cyberpunk/Neon)
                nova: {
                    bg: '#0f172a', // Deep slate blue/black
                    card: '#1e293b', // Lighter slate
                    primary: '#8b5cf6', // Electric Violet
                    secondary: '#06b6d4', // Cyan
                    accent: '#f43f5e', // Rose (for likes/actions)
                    text: '#f8fafc', // Slate 50
                }
            },
            fontFamily: {
                sans: ['Outfit', 'sans-serif'], // Changing font for unique look
            },
        },
    },
    plugins: [],
}
