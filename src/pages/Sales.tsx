import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { SalesForm } from '@/components/sales/SalesForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, Search, ArrowLeft, Calendar, TrendingUp, TrendingDown, Edit } from 'lucide-react';
import { formatRupiah } from '@/utils/currency';
import { useAuth } from '@/hooks/useAuth';
import { useSales } from '@/hooks/useSales';
import { useSalesTarget } from '@/hooks/useSalesTarget';
import { useProfile } from '@/hooks/useProfile';
import { Sales } from '@/types';

const SalesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, isManager } = useProfile();
  const { sales, loading, addSales, deleteSales, updateSales } = useSales();
  const { updateTargetProgress } = useSalesTarget();
  
  const [showSalesForm, setShowSalesForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editSales, setEditSales] = useState<Sales | null>(null);

  // Filter sales based on role and search
  const filteredSales = sales.filter(sale => {
    const matchesSearch = sale.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sale.userName.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Manager can see all, sales can only see their own
    if (isManager) return matchesSearch;
    return matchesSearch && sale.userId === user?.id;
  });

  const handleAddSales = async (salesData: any) => {
    try {
      if (editSales) {
        await updateSales(editSales.id, salesData);
        // Update target progress with margin difference
        const marginDiff = salesData.margin - editSales.margin;
        if (marginDiff !== 0) {
          await updateTargetProgress(salesData.userId, marginDiff);
        }
        setEditSales(null);
      } else {
        await addSales(salesData);
        // Update target progress with new margin
        await updateTargetProgress(salesData.userId, salesData.margin);
      }
    } catch (error) {
      console.error('Error saving sales:', error);
      alert('Gagal menyimpan penjualan. Silakan coba lagi.');
    }
  };

  const handleEditSales = (sale: Sales) => {
    setEditSales(sale);
    setShowSalesForm(true);
  };

  const handleDeleteSales = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus penjualan ini?')) {
      try {
        // Find the sales to be deleted to subtract margin from target
        const salesToDelete = sales.find(sale => sale.id === id);
        if (salesToDelete) {
          await deleteSales(id);
          // Subtract margin from target progress
          await updateTargetProgress(salesToDelete.userId, -salesToDelete.margin);
        }
      } catch (error) {
        console.error('Error deleting sales:', error);
        alert('Gagal menghapus penjualan. Silakan coba lagi.');
      }
    }
  };

  if (!user || !profile) {
    return null;
  }

  // Only allow sales and manager to access
  if (profile.division !== 'sales' && !isManager) {
    return (
      <div className="min-h-screen bg-background">
        <Header 
          activeTab="sales" 
          onTabChange={() => {}} 
          onAddActivity={() => {}}
          isManager={isManager} 
          userDivision={profile.division} 
        />
        <main className="container mx-auto px-4 py-6">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-muted-foreground">Akses Ditolak</h2>
            <p className="text-muted-foreground mt-2">Halaman ini hanya untuk akun Sales dan Manager</p>
            <Button onClick={() => navigate('/')} className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Kembali ke Dashboard
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        activeTab="sales" 
        onTabChange={(tab) => {
          if (tab === 'dashboard') navigate('/');
        }}
        onAddActivity={() => {}}
        isManager={isManager}
        userDivision={profile.division}
      />

      <main className="container mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Penjualan</h1>
              <p className="text-muted-foreground">
                {isManager ? 'Kelola semua penjualan tim' : 'Kelola penjualan Anda'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari penjualan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Button onClick={() => {
                setEditSales(null);
                setShowSalesForm(true);
              }} className="gap-2">
                <Plus className="h-4 w-4" />
                Penjualan Baru
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Penjualan</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatRupiah(filteredSales.reduce((sum, sale) => sum + sale.totalDPP, 0))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {filteredSales.length} transaksi
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Modal</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatRupiah(filteredSales.reduce((sum, sale) => sum + sale.totalModal, 0))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Margin</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${
                  filteredSales.reduce((sum, sale) => sum + sale.margin, 0) >= 0 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {formatRupiah(filteredSales.reduce((sum, sale) => sum + sale.margin, 0))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sales List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground mt-2">Memuat data...</p>
              </div>
            ) : filteredSales.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">Belum ada data penjualan</p>
                  <Button onClick={() => setShowSalesForm(true)} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Buat Penjualan Pertama
                  </Button>
                </CardContent>
              </Card>
            ) : (
              filteredSales.map((sale) => (
                <Card key={sale.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{sale.customerName}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Oleh: {sale.userName} • {sale.date.toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={sale.margin >= 0 ? 'default' : 'destructive'}>
                          {sale.margin >= 0 ? 'Profit' : 'Loss'}
                        </Badge>
                        {(isManager || sale.userId === user.id) && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditSales(sale)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteSales(sale.id)}
                            >
                              Hapus
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Total DPP:</span>
                          <p className="font-medium">{formatRupiah(sale.totalDPP)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Modal:</span>
                          <p className="font-medium">{formatRupiah(sale.totalModal)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Other Expense:</span>
                          <p className="font-medium">{formatRupiah(sale.otherExpense)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Margin:</span>
                          <p className={`font-medium ${sale.margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatRupiah(sale.margin)}
                          </p>
                        </div>
                      </div>
                      
                      {sale.lineItems.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium mb-2">Detail Barang:</p>
                          <div className="space-y-1">
                            {sale.lineItems.map((item, index) => (
                              <div key={index} className="text-sm text-muted-foreground">
                                {item.qty}x {item.description} = {formatRupiah(item.total)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      <SalesForm
        open={showSalesForm}
        onClose={() => {
          setShowSalesForm(false);
          setEditSales(null);
        }}
        onSubmit={handleAddSales}
        userName={profile.name}
        userId={user.id}
        editSales={editSales}
      />
    </div>
  );
};

export default SalesPage;
