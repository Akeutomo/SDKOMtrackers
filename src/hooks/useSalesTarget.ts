import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { SalesTarget } from '@/types';

export const useSalesTarget = () => {
  const { user } = useAuth();
  const [targets, setTargets] = useState<SalesTarget[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTargets = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Using localStorage for demo - replace with Supabase later
      const storedTargets = localStorage.getItem('salesTargets');
      const allTargets = storedTargets ? JSON.parse(storedTargets) : [];
      
      // Filter current user's targets or all if manager
      const userTargets = allTargets.filter((target: any) => {
        // For demo: if user email contains 'manager' or 'admin', show all
        const isManager = user.email?.includes('manager') || user.email?.includes('admin');
        return isManager || target.userId === user.id;
      });

      const formattedTargets = userTargets.map((item: any) => ({
        ...item,
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt),
      }));

      setTargets(formattedTargets);
    } catch (error) {
      console.error('Error fetching targets:', error);
    } finally {
      setLoading(false);
    }
  };

  const addTarget = async (targetData: Omit<SalesTarget, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const newTarget: SalesTarget = {
        ...targetData,
        id: Date.now().toString(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save to localStorage for demo
      const storedTargets = localStorage.getItem('salesTargets');
      const allTargets = storedTargets ? JSON.parse(storedTargets) : [];
      allTargets.push(newTarget);
      localStorage.setItem('salesTargets', JSON.stringify(allTargets));

      setTargets(prev => [newTarget, ...prev]);
      return newTarget;
    } catch (error) {
      console.error('Error adding target:', error);
      throw error;
    }
  };

  const updateTarget = async (id: string, targetData: Partial<SalesTarget>) => {
    try {
      const storedTargets = localStorage.getItem('salesTargets');
      const allTargets = storedTargets ? JSON.parse(storedTargets) : [];
      
      const updatedTargets = allTargets.map((target: any) => 
        target.id === id ? { ...target, ...targetData, updatedAt: new Date() } : target
      );
      
      localStorage.setItem('salesTargets', JSON.stringify(updatedTargets));
      setTargets(prev => prev.map(target => 
        target.id === id ? { ...target, ...targetData, updatedAt: new Date() } : target
      ));
    } catch (error) {
      console.error('Error updating target:', error);
      throw error;
    }
  };

  const deleteTarget = async (id: string) => {
    try {
      const storedTargets = localStorage.getItem('salesTargets');
      const allTargets = storedTargets ? JSON.parse(storedTargets) : [];
      const filteredTargets = allTargets.filter((target: any) => target.id !== id);
      
      localStorage.setItem('salesTargets', JSON.stringify(filteredTargets));
      setTargets(prev => prev.filter(target => target.id !== id));
    } catch (error) {
      console.error('Error deleting target:', error);
      throw error;
    }
  };

  const updateTargetProgress = async (userId: string, margin: number) => {
    try {
      const storedTargets = localStorage.getItem('salesTargets');
      const allTargets = storedTargets ? JSON.parse(storedTargets) : [];
      
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      
      const updatedTargets = allTargets.map((target: any) => {
        if (target.userId === userId) {
          let shouldUpdate = false;
          
          if (target.period === 'monthly' && target.year === currentYear && target.month === currentMonth) {
            shouldUpdate = true;
          } else if (target.period === 'yearly' && target.year === currentYear) {
            shouldUpdate = true;
          }
          
          if (shouldUpdate) {
            const newCurrentMargin = (target.currentMargin || 0) + margin;
            const newRemainingTarget = Math.max(0, target.targetAmount - newCurrentMargin);
            
            return {
              ...target,
              currentMargin: newCurrentMargin,
              remainingTarget: newRemainingTarget,
              updatedAt: new Date(),
            };
          }
        }
        return target;
      });
      
      localStorage.setItem('salesTargets', JSON.stringify(updatedTargets));
      setTargets(prev => prev.map(target => {
        if (target.userId === userId) {
          const now = new Date();
          const currentYear = now.getFullYear();
          const currentMonth = now.getMonth();
          
          let shouldUpdate = false;
          if (target.period === 'monthly' && target.year === currentYear && target.month === currentMonth) {
            shouldUpdate = true;
          } else if (target.period === 'yearly' && target.year === currentYear) {
            shouldUpdate = true;
          }
          
          if (shouldUpdate) {
            const newCurrentMargin = (target.currentMargin || 0) + margin;
            const newRemainingTarget = Math.max(0, target.targetAmount - newCurrentMargin);
            
            return {
              ...target,
              currentMargin: newCurrentMargin,
              remainingTarget: newRemainingTarget,
              updatedAt: new Date(),
            };
          }
        }
        return target;
      }));
    } catch (error) {
      console.error('Error updating target progress:', error);
    }
  };

  useEffect(() => {
    fetchTargets();
  }, [user]);

  return {
    targets,
    loading,
    addTarget,
    updateTarget,
    deleteTarget,
    updateTargetProgress,
    refetch: fetchTargets,
  };
};
