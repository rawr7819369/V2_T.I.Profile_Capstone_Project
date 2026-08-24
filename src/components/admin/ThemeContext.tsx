import { createContext, useContext, type ReactNode } from 'react'

interface ThemeContextValue {
  isDark: boolean
}

const ThemeContext = createContext<ThemeContextValue>({ isDark: false })

export function ThemeProvider({ children, isDark }: { children: ReactNode; isDark: boolean }) {
  return <ThemeContext.Provider value={{ isDark }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
