import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeContextType = {
  darkMode: boolean;
  toggleDarkMode: (val: boolean) => void;
  colors: typeof lightColors;
};

const lightColors = {
  background: '#F0F4FF',
  card: '#ffffff',
  text: '#0B1C30',
  subText: '#737686',
  border: '#C3C6D7',
  primary: '#004AC6',
  inputBg: '#F8F9FF',
  navBg: '#ffffff',
  headerBg: '#004AC6',
  sectionBg: '#F0F4FF',
};

const darkColors = {
  background: '#0B1C30',
  card: '#1A2E45',
  text: '#FFFFFF',
  subText: '#A0AEC0',
  border: '#2D4A6A',
  primary: '#4A8EFF',
  inputBg: '#1A2E45',
  navBg: '#0B1C30',
  headerBg: '#0B1C30',
  sectionBg: '#0F2235',
};

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  toggleDarkMode: () => {},
  colors: lightColors,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('app_preferences').then(prefs => {
      if (prefs) {
        const p = JSON.parse(prefs);
        setDarkMode(p.darkMode ?? false);
      }
    });
  }, []);

  const toggleDarkMode = async (val: boolean) => {
    setDarkMode(val);
    const prefs = await AsyncStorage.getItem('app_preferences');
    const current = prefs ? JSON.parse(prefs) : {};
    await AsyncStorage.setItem('app_preferences', JSON.stringify({ ...current, darkMode: val }));
  };

  return (
    <ThemeContext.Provider value={{
      darkMode,
      toggleDarkMode,
      colors: darkMode ? darkColors : lightColors,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}