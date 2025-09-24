import { useHybridAuth } from "@/contexts/HybridAuthContext";

// Hook that uses the hybrid auth context
export const useAppAuth = () => {
  return useHybridAuth();
};

// Export individual hooks for specific use cases
export { useHybridAuth as useSupabaseAuth } from "@/contexts/HybridAuthContext";
