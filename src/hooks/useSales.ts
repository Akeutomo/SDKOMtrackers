import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { Sales, SalesLineItem } from '@/types';

export const useSales = () => {
  const { user } = useAuth();
  const [sales, setSales] = useState<Sales[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSales = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Using localStorage for demo - replace with Supabase later
      const storedSales = localStorage.getItem('sales');
      const allSales = storedSales ? JSON.parse(storedSales) : [];
      
      // Filter current user's sales or all if manager (for demo, using simple check)
      const userSales = allSales.filter((sale: any) => {
        // For demo: if user email contains 'manager' or 'admin', show all
        const isManager = user.email?.includes('manager') || user.email?.includes('admin');
        return isManager || sale.userId === user.id;
      });

      const formattedSales = userSales.map((item: any) => ({
        ...item,
        date: new Date(item.date),
        createdAt: new Date(item.createdAt),
      }));

      setSales(formattedSales);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const addSales = async (salesData: Omit<Sales, 'id' | 'createdAt'>) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const newSales: Sales = {
        ...salesData,
        id: Date.now().toString(),
        createdAt: new Date(),
      };

      // Save to localStorage for demo
      const storedSales = localStorage.getItem('sales');
      const allSales = storedSales ? JSON.parse(storedSales) : [];
      allSales.push(newSales);
      localStorage.setItem('sales', JSON.stringify(allSales));

      setSales(prev => [newSales, ...prev]);
      return newSales;
    } catch (error) {
      console.error('Error adding sales:', error);
      throw error;
    }
  };

  const updateSales = async (id: string, salesData: Partial<Sales>) => {
    try {
      const storedSales = localStorage.getItem('sales');
      const allSales = storedSales ? JSON.parse(storedSales) : [];
      
      const updatedSales = allSales.map((sale: any) => 
        sale.id === id ? { ...sale, ...salesData } : sale
      );
      
      localStorage.setItem('sales', JSON.stringify(updatedSales));
      setSales(prev => prev.map(sale => 
        sale.id === id ? { ...sale, ...salesData } : sale
      ));
    } catch (error) {
      console.error('Error updating sales:', error);
      throw error;
    }
  };

  const deleteSales = async (id: string) => {
    try {
      const storedSales = localStorage.getItem('sales');
      const allSales = storedSales ? JSON.parse(storedSales) : [];
      const filteredSales = allSales.filter((sale: any) => sale.id !== id);
      
      localStorage.setItem('sales', JSON.stringify(filteredSales));
      setSales(prev => prev.filter(sale => sale.id !== id));
    } catch (error) {
      console.error('Error deleting sales:', error);
      throw error;
    }
  };

  useEffect(() => {
    fetchSales();
  }, [user]);

  return {
    sales,
    loading,
    addSales,
    updateSales,
    deleteSales,
    refetch: fetchSales,
  };
};
