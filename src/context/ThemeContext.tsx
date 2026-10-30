import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react'

/* =========================================================
   TYPES
   ========================================================= */

interface ThemeContextType {
  isDark: boolean
  toggleTheme: () => void
  setTheme: (dark: boolean) => void
}

/* =========================================================
   CONSTANTS
   ========================================================= */

const THEME_STORAGE_KEY = 'theme-mode'

/* =========================================================
   INITIAL THEME
   ========================================================= */

function getInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(
      THEME_STORAGE_KEY
    )

    if (saved === 'dark') {
      return true
    }

    if (saved === 'light') {
      return false
    }

    /*
     * Legacy compatibility.
     */
    if (saved === 'true') {
      return true
    }

    if (saved === 'false') {
      return false
    }

    /*
     * Legacy JSON boolean compatibility.
     */
    if (saved) {
      try {
        const parsed = JSON.parse(saved)

        if (typeof parsed === 'boolean') {
          return parsed
        }
      } catch {
        // Ignore invalid legacy values.
      }
    }
  } catch {
    // Ignore localStorage errors.
  }

  return false
}

/* =========================================================
   APPLY THEME
   ========================================================= */

function applyTheme(dark: boolean) {
  const root = document.documentElement

  root.classList.toggle('dark', dark)

  root.style.colorScheme = dark
    ? 'dark'
    : 'light'
}

/* =========================================================
   CONTEXT
   ========================================================= */

const ThemeContext =
  createContext<ThemeContextType | undefined>(
    undefined
  )

/* =========================================================
   PROVIDER
   ========================================================= */

export function ThemeProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isDark, setIsDark] =
    useState<boolean>(getInitialTheme)

  /*
   * IMPORTANT:
   *
   * useLayoutEffect applies the theme before the browser
   * paints the next frame. This prevents the visible delay
   * that can happen when using a normal useEffect.
   */
  useLayoutEffect(() => {
    applyTheme(isDark)
  }, [isDark])

  /*
   * Persist the selected theme.
   */
  useEffect(() => {
    const mode = isDark
      ? 'dark'
      : 'light'

    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        mode
      )
    } catch {
      // Ignore storage errors.
    }
  }, [isDark])

  /*
   * Synchronize the theme when another browser tab/window
   * changes theme-mode.
   */
  useEffect(() => {
    const handleStorage = (
      event: StorageEvent
    ) => {
      if (
        event.key !==
        THEME_STORAGE_KEY
      ) {
        return
      }

      if (event.newValue === 'dark') {
        setIsDark(true)
        return
      }

      if (event.newValue === 'light') {
        setIsDark(false)
      }
    }

    window.addEventListener(
      'storage',
      handleStorage
    )

    return () => {
      window.removeEventListener(
        'storage',
        handleStorage
      )
    }
  }, [])

  /*
   * Theme toggle.
   */
  const toggleTheme =
    useCallback(() => {
      setIsDark(
        current => !current
      )
    }, [])

  /*
   * Explicit theme setter.
   */
  const setTheme =
    useCallback(
      (dark: boolean) => {
        setIsDark(dark)
      },
      []
    )

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

/* =========================================================
   HOOK
   ========================================================= */

export function useTheme() {
  const context =
    useContext(ThemeContext)

  if (!context) {
    throw new Error(
      'useTheme must be used within a ThemeProvider'
    )
  }

  return context
}