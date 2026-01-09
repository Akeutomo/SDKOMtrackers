import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target } from 'lucide-react';
import { formatRupiah } from '@/utils/currency';
import { SalesTarget } from '@/types';

interface TargetFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (target: Omit<SalesTarget, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  userName: string;
  userId: string;
  editTarget?: SalesTarget | null;
}

export const TargetForm = ({ open, onClose, onSubmit, userName, userId, editTarget }: TargetFormProps) => {
  const [targetAmount, setTargetAmount] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [loading, setLoading] = useState(false);

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() + i);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      alert('Target penjualan harus diisi dengan angka yang valid');
      return;
    }

    setLoading(true);
    try {
      const targetData: Omit<SalesTarget, 'id' | 'createdAt' | 'updatedAt'> = {
        userId,
        userName,
        targetAmount: parseFloat(targetAmount),
        currentMargin: 0,
        remainingTarget: parseFloat(targetAmount),
        period,
        year,
        month: period === 'monthly' ? month : undefined,
      };

      await onSubmit(targetData);
      handleClose();
    } catch (error) {
      console.error('Error submitting target:', error);
      alert('Gagal menyimpan target penjualan');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setTargetAmount('');
    setPeriod('monthly');
    setYear(new Date().getFullYear());
    setMonth(new Date().getMonth());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            {editTarget ? 'Edit Target Penjualan' : 'Set Target Penjualan'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="userName">Sales</Label>
            <Input
              id="userName"
              value={userName}
              disabled
              className="bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetAmount">Target Penjualan</Label>
            <Input
              id="targetAmount"
              type="number"
              placeholder="Masukkan target penjualan"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
              min="0"
              step="1000000"
            />
            <p className="text-xs text-muted-foreground">
              Contoh: 100000000 untuk Rp. 100.000.000
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="period">Periode</Label>
            <Select value={period} onValueChange={(value: 'monthly' | 'yearly') => setPeriod(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Bulanan</SelectItem>
                <SelectItem value="yearly">Tahunan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="year">Tahun</Label>
            <Select value={year.toString()} onValueChange={(value) => setYear(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y.toString()}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {period === 'monthly' && (
            <div className="space-y-2">
              <Label htmlFor="month">Bulan</Label>
              <Select value={month.toString()} onValueChange={(value) => setMonth(parseInt(value))}>
                <SelectTrigger>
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
          )}

          {targetAmount && (
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Target Penjualan</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatRupiah(parseFloat(targetAmount))}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {period === 'monthly' 
                      ? `Per ${months[month]} ${year}`
                      : `Per Tahun ${year}`
                    }
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Menyimpan...' : 'Simpan Target'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
