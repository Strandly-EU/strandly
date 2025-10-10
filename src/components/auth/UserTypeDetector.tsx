import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';

interface UserTypeDetectorProps {
  children: React.ReactNode;
}

export const UserTypeDetector: React.FC<UserTypeDetectorProps> = ({ children }) => {
  const { user, isLoading } = useUnifiedAuth();
  const navigate = useNavigate();

  // Temporarily disabled to prevent conflicts with useUserNavigation
  // useEffect(() => {
  //   if (isLoading) return;
  //   // ... navigation logic disabled
  // }, [user, isLoading, navigate]);

  return <>{children}</>;
};
