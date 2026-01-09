import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Calendar, TrendingUp, TrendingDown, Download, Filter } from 'lucide-react';
import { formatRupiah } from '@/utils/currency';
import { useAuth } from '@/hooks/useAuth';
import { useSales } from '@/hooks/useSales';
import { useProfile } from '@/hooks/useProfile';
import { SalesReportPeriod } from '@/types';

const SalesReportPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, isManager } = useProfile();
  const { sales, loading } = useSales();
  
  const [period, setPeriod] = useState<SalesReportPeriod>('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [searchQuery, setSearchQuery] = useState('');

  // Filter sales based on role and search
  const filteredSales = useMemo(() => {
    let filtered = sales.filter(sale => {
      const matchesSearch = sale.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sale.userName.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Manager can see all, sales can only see their own
      if (isManager) return matchesSearch;
      return matchesSearch && sale.userId === user?.id;
    });

    // Filter by period
    filtered = filtered.filter(sale => {
      const saleDate = new Date(sale.date);
      
      switch (period) {
        case 'weekly':
          const now = new Date();
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return saleDate >= weekAgo;
          
        case 'monthly':
          return saleDate.getFullYear() === year && saleDate.getMonth() === month;
          
        case 'yearly':
          return saleDate.getFullYear() === year;
          
        default:
          return true;
      }
    });

    return filtered;
  }, [sales, searchQuery, isManager, user?.id, period, year, month]);

  // Calculate statistics
  const stats = useMemo(() => {
    return {
      totalSales: filteredSales.reduce((sum, sale) => sum + sale.totalDPP, 0),
      totalModal: filteredSales.reduce((sum, sale) => sum + sale.totalModal, 0),
      totalOtherExpense: filteredSales.reduce((sum, sale) => sum + sale.otherExpense, 0),
      totalMargin: filteredSales.reduce((sum, sale) => sum + sale.margin, 0),
      transactionCount: filteredSales.length,
    };
  }, [filteredSales]);

  // Group sales by user for manager view
  const salesByUser = useMemo(() => {
    if (!isManager) return [];
    
    const grouped = filteredSales.reduce((acc, sale) => {
      if (!acc[sale.userId]) {
        acc[sale.userId] = {
          userName: sale.userName,
          totalSales: 0,
          totalMargin: 0,
          transactionCount: 0,
        };
      }
      acc[sale.userId].totalSales += sale.totalDPP;
      acc[sale.userId].totalMargin += sale.margin;
      acc[sale.userId].transactionCount += 1;
      return acc;
    }, {} as Record<string, any>);

    return Object.values(grouped);
  }, [filteredSales, isManager]);

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const handleExport = () => {
    // Simple CSV export
    const headers = ['Tanggal', 'Customer', 'Sales', 'Total DPP', 'Modal', 'Other Expense', 'Margin'];
    const rows = filteredSales.map(sale => [
      sale.date.toLocaleDateString('id-ID'),
      sale.customerName,
      sale.userName,
      sale.totalDPP,
      sale.totalModal,
      sale.otherExpense,
      sale.margin,
    ]);
    
    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${period}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user || !profile) {
    return null;
  }

  // Only allow sales and manager to access
  if (profile.division !== 'sales' && !isManager) {
    return (
      <div className="min-h-screen bg-background">
        <Header 
          activeTab="sales-report" 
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
        activeTab="sales-report" 
        onTabChange={(tab) => {
          if (tab === 'dashboard') navigate('/');
          if (tab === 'sales') navigate('/sales');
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
              <h1 className="text-3xl font-bold text-foreground">Report Penjualan</h1>
              <p className="text-muted-foreground">
                {isManager ? 'Laporan semua penjualan tim' : 'Laporan penjualan Anda'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari penjualan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Button onClick={handleExport} variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>

          {/* Period Filter */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filter Periode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Periode</label>
                  <Select value={period} onValueChange={(value: SalesReportPeriod) => setPeriod(value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Minggu Ini</SelectItem>
                      <SelectItem value="monthly">Bulanan</SelectItem>
                      <SelectItem value="yearly">Tahunan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {period === 'monthly' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Bulan</label>
                      <Select value={month.toString()} onValueChange={(value) => setMonth(parseInt(value))}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {months.map((month, index) => (
                            <SelectItem key={index} value={index.toString()}>
                              {month}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tahun</label>
                      <Select value={year.toString()} onValueChange={(value) => setYear(parseInt(value))}>
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {years.map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {period === 'yearly' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tahun</label>
                    <Select value={year.toString()} onValueChange={(value) => setYear(parseInt(value))}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {years.map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Penjualan</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(stats.totalSales)}</div>
                <p className="text-xs text-muted-foreground">{stats.transactionCount} transaksi</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Modal</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(stats.totalModal)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Other Expense</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatRupiah(stats.totalOtherExpense)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Margin</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${stats.totalMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatRupiah(stats.totalMargin)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.totalSales > 0 ? `${((stats.totalMargin / stats.totalSales) * 100).toFixed(1)}%` : '0%'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Manager: Sales by User */}
          {isManager && salesByUser.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Penjualan per Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {salesByUser.map((userStats, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{userStats.userName}</p>
                        <p className="text-sm text-muted-foreground">{userStats.transactionCount} transaksi</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatRupiah(userStats.totalSales)}</p>
                        <p className={`text-sm ${userStats.totalMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Margin: {formatRupiah(userStats.totalMargin)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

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
                  <p className="text-muted-foreground">Tidak ada data penjualan untuk periode ini</p>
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
                      <Badge variant={sale.margin >= 0 ? 'default' : 'destructive'}>
                        {sale.margin >= 0 ? 'Profit' : 'Loss'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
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
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SalesReportPage;
