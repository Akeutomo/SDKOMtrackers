import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { TargetForm } from '@/components/sales/TargetForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Target, TrendingUp, Users, Calendar, Plus, Edit, Trash2 } from 'lucide-react';
import { formatRupiah } from '@/utils/currency';
import { useAuth } from '@/hooks/useAuth';
import { useSales } from '@/hooks/useSales';
import { useSalesTarget } from '@/hooks/useSalesTarget';
import { useProfile } from '@/hooks/useProfile';
import { SalesTarget } from '@/types';

const SalesReportListPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, isManager } = useProfile();
  const { sales } = useSales();
  const { targets, loading, addTarget, updateTarget, deleteTarget } = useSalesTarget();
  
  const [showTargetForm, setShowTargetForm] = useState(false);
  const [editTarget, setEditTarget] = useState<SalesTarget | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'monthly' | 'yearly'>('all');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  // Calculate current progress for each target
  const targetsWithProgress = useMemo(() => {
    return targets.map(target => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      
      // Get sales for this target period
      const periodSales = sales.filter(sale => {
        const saleDate = new Date(sale.date);
        
        if (target.period === 'monthly') {
          return saleDate.getFullYear() === target.year && 
                 saleDate.getMonth() === (target.month || 0) &&
                 sale.userId === target.userId;
        } else {
          return saleDate.getFullYear() === target.year &&
                 sale.userId === target.userId;
        }
      });

      const totalMargin = periodSales.reduce((sum, sale) => sum + sale.margin, 0);
      const progress = target.targetAmount > 0 ? (totalMargin / target.targetAmount) * 100 : 0;
      const remaining = Math.max(0, target.targetAmount - totalMargin);
      
      return {
        ...target,
        currentMargin: totalMargin,
        remainingTarget: remaining,
        progressPercentage: Math.min(100, progress),
        salesCount: periodSales.length,
      };
    });
  }, [targets, sales]);

  // Filter targets based on role and search
  const filteredTargets = useMemo(() => {
    let filtered = targetsWithProgress.filter(target => {
      const matchesSearch = target.userName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPeriod = filterPeriod === 'all' || target.period === filterPeriod;
      const matchesYear = target.year === filterYear;
      
      return matchesSearch && matchesPeriod && matchesYear;
    });

    // Manager can see all, sales can only see their own
    if (isManager) return filtered;
    return filtered.filter(target => target.userId === user?.id);
  }, [targetsWithProgress, searchQuery, filterPeriod, filterYear, isManager, user?.id]);

  const handleAddTarget = async (targetData: any) => {
    if (editTarget) {
      await updateTarget(editTarget.id, targetData);
      setEditTarget(null);
    } else {
      await addTarget(targetData);
    }
  };

  const handleEditTarget = (target: SalesTarget) => {
    setEditTarget(target);
    setShowTargetForm(true);
  };

  const handleDeleteTarget = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus target ini?')) {
      await deleteTarget(id);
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
          activeTab="sales-report-list" 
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

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="min-h-screen bg-background">
      <Header 
        activeTab="sales-report-list" 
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
              <h1 className="text-3xl font-bold text-foreground">Target Penjualan</h1>
              <p className="text-muted-foreground">
                {isManager ? 'Kelola target penjualan tim' : 'Kelola target penjualan Anda'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari sales..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-48"
                />
              </div>
              <Select value={filterPeriod} onValueChange={(value: any) => setFilterPeriod(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  <SelectItem value="monthly">Bulanan</SelectItem>
                  <SelectItem value="yearly">Tahunan</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterYear.toString()} onValueChange={(value) => setFilterYear(parseInt(value))}>
                <SelectTrigger className="w-24">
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
              <Button onClick={() => {
                setEditTarget(null);
                setShowTargetForm(true);
              }} className="gap-2">
                <Plus className="h-4 w-4" />
                Target Baru
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Target</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatRupiah(filteredTargets.reduce((sum, target) => sum + target.targetAmount, 0))}
                </div>
                <p className="text-xs text-muted-foreground">{filteredTargets.length} target</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Tercapai</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {formatRupiah(filteredTargets.reduce((sum, target) => sum + target.currentMargin, 0))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {filteredTargets.length > 0 
                    ? `${(filteredTargets.reduce((sum, target) => sum + target.progressPercentage, 0) / filteredTargets.length).toFixed(1)}% rata-rata`
                    : '0%'
                  }
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Sisa Target</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {formatRupiah(filteredTargets.reduce((sum, target) => sum + target.remainingTarget, 0))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Targets List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground mt-2">Memuat data...</p>
              </div>
            ) : filteredTargets.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Belum ada target penjualan</p>
                  <Button onClick={() => {
                    setEditTarget(null);
                    setShowTargetForm(true);
                  }} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Buat Target Pertama
                  </Button>
                </CardContent>
              </Card>
            ) : (
              filteredTargets.map((target) => (
                <Card key={target.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{target.userName}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {target.period === 'monthly' 
                            ? `Target ${new Date(target.year, target.month || 0).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`
                            : `Target Tahun ${target.year}`
                          }
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={target.progressPercentage >= 100 ? 'default' : 'secondary'}>
                          {target.progressPercentage >= 100 ? 'Tercapai' : `${target.progressPercentage.toFixed(1)}%`}
                        </Badge>
                        {(isManager || target.userId === user.id) && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditTarget(target)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteTarget(target.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Progress Bar */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Progress</span>
                          <span>{target.progressPercentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all ${
                              target.progressPercentage >= 100 
                                ? 'bg-green-500' 
                                : target.progressPercentage >= 75 
                                ? 'bg-yellow-500' 
                                : 'bg-blue-500'
                            }`}
                            style={{ width: `${Math.min(100, target.progressPercentage)}%` }}
                          />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Target:</span>
                          <p className="font-medium">{formatRupiah(target.targetAmount)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Tercapai:</span>
                          <p className="font-medium text-green-600">{formatRupiah(target.currentMargin)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Sisa:</span>
                          <p className="font-medium text-orange-600">{formatRupiah(target.remainingTarget)}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Transaksi:</span>
                          <p className="font-medium">{target.salesCount}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      <TargetForm
        open={showTargetForm}
        onClose={() => {
          setShowTargetForm(false);
          setEditTarget(null);
        }}
        onSubmit={handleAddTarget}
        userName={editTarget ? editTarget.userName : profile.name}
        userId={editTarget ? editTarget.userId : user.id}
        editTarget={editTarget}
      />
    </div>
  );
};

export default SalesReportListPage;
