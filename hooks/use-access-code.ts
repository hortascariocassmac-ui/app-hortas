import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ACCESS_CODE = "HortasCariocas_1215";
const STORAGE_KEY = "@hortas_cariocas_auth";

interface UseAccessCodeReturn {
  isAuthenticated: boolean;
  loading: boolean;
  login: (code: string) => Promise<boolean>;
  logout: () => Promise<void>;
  error: string | null;
}

export function useAccessCode(): UseAccessCodeReturn {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is already authenticated on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedAuth = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedAuth === "true") {
          setIsAuthenticated(true);
        }
      } catch (e) {
        console.error("Error checking auth:", e);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = useCallback(async (code: string): Promise<boolean> => {
    setError(null);
    
    if (code.trim() === ACCESS_CODE) {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, "true");
        setIsAuthenticated(true);
        return true;
      } catch (e) {
        console.error("Error saving auth:", e);
        setError("Erro ao salvar autenticação");
        return false;
      }
    } else {
      setError("Código de acesso inválido");
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      setIsAuthenticated(false);
    } catch (e) {
      console.error("Error removing auth:", e);
    }
  }, []);

  return {
    isAuthenticated,
    loading,
    login,
    logout,
    error,
  };
}
