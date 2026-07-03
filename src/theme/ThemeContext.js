import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from './colors';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState('dark');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadTheme() {
      try {
        const saved = await AsyncStorage.getItem('quitx_theme');
        if (saved) {
          setThemeState(saved);
        } else {
          setThemeState('dark');
        }
      } catch {
        setThemeState('dark');
      } finally {
        setLoaded(true);
      }
    }
    loadTheme();
  }, []);

  async function setTheme(newTheme) {
    setThemeState(newTheme);
    try {
      await AsyncStorage.setItem('quitx_theme', newTheme);
    } catch {
      console.error('Failed to save theme');
    }
  }

  function resolveColors() {
    if (theme === 'system') {
      return systemScheme === 'dark' ? darkColors : lightColors;
    }
    return theme === 'dark' ? darkColors : lightColors;
  }

  const colors = resolveColors();
  const isDark = theme === 'dark' || (theme === 'system' && systemScheme === 'dark');

  if (!loaded) return null;

  return (
    <ThemeContext.Provider value={{ theme, setTheme, colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}