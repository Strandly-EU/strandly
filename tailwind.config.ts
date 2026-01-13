import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				// Strandly Brand Colors
				'warm-beige': 'hsl(var(--warm-beige))',
				'cocoa-brown': 'hsl(var(--cocoa-brown))',
				'warm-white': 'hsl(var(--warm-white))',
				'caramel-gold': 'hsl(var(--caramel-gold))',
				'soft-caramel': 'hsl(var(--soft-caramel))',
				'strandly-gold': 'hsl(var(--strandly-gold))',
				'strandly-brown': '#6B3F1D',
				'reddish-brown': '#8B4513',
				'brown-custom': '#8B4513',
				'beige-custom': '#F5F5DC',
				'timetable-brown': '#3E2723',
				'timetable-beige': '#E8DCC6'
			},
			fontFamily: {
				'display': ['var(--font-display)'],
				'accent': ['var(--font-accent)'],
				'body': ['var(--font-body)'],
				'handwriting': ['var(--font-handwriting)'],
				'sans': ['var(--font-body)'],
				'prata': ['Prata', 'serif']
			},
			backgroundImage: {
				'gradient-warm': 'var(--gradient-warm)',
				'gradient-subtle': 'var(--gradient-subtle)'
			},
			boxShadow: {
				'soft': 'var(--shadow-soft)',
				'elegant': 'var(--shadow-elegant)',
				'warm': 'var(--shadow-warm)'
			},
			transitionTimingFunction: {
				'smooth': 'var(--transition-smooth)',
				'elegant': 'var(--transition-elegant)'
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out'
			}
		}
	},
	plugins: [animate],
} satisfies Config;
