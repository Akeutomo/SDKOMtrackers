import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Trash2, Calculator } from 'lucide-react';
import { formatRupiah, parseRupiah } from '@/utils/currency';
import { SalesLineItem, Sales } from '@/types';

interface SalesFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (sales: Omit<Sales, 'id' | 'createdAt'>) => Promise<void>;
  userName: string;
  userId: string;
  editSales?: Sales | null;
}

export const SalesForm = ({ open, onClose, onSubmit, userName, userId, editSales }: SalesFormProps) => {
  const [customerName, setCustomerName] = useState('');
  const [lineItems, setLineItems] = useState<SalesLineItem[]>([
    {
      id: '1',
      customerName: '',
      description: '',
      qty: 1,
      price: 0,
      total: 0,
    }
  ]);
  const [totalModal, setTotalModal] = useState('');
  const [otherExpense, setOtherExpense] = useState('');
  const [loading, setLoading] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (editSales) {
      setCustomerName(editSales.customerName);
      setLineItems(editSales.lineItems.length > 0 ? editSales.lineItems : [
        {
          id: '1',
          customerName: '',
          description: '',
          qty: 1,
          price: 0,
          total: 0,
        }
      ]);
      setTotalModal(editSales.totalModal.toString());
      setOtherExpense(editSales.otherExpense.toString());
    } else {
      // Reset form for new sales
      setCustomerName('');
      setLineItems([
        {
          id: '1',
          customerName: '',
          description: '',
          qty: 1,
          price: 0,
          total: 0,
        }
      ]);
      setTotalModal('');
      setOtherExpense('');
    }
  }, [editSales, open]);

  // Calculate totals
  const totalDPP = lineItems.reduce((sum, item) => sum + item.total, 0);
  const totalModalNum = parseRupiah(totalModal);
  const otherExpenseNum = parseRupiah(otherExpense);
  const margin = totalDPP - totalModalNum - otherExpenseNum;

  const addLineItem = () => {
    const newItem: SalesLineItem = {
      id: Date.now().toString(),
      customerName: '',
      description: '',
      qty: 1,
      price: 0,
      total: 0,
    };
    setLineItems([...lineItems, newItem]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter(item => item.id !== id));
    }
  };

  const updateLineItem = (id: string, field: keyof SalesLineItem, value: string | number) => {
    setLineItems(lineItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        
        // Recalculate total if qty or price changes
        if (field === 'qty' || field === 'price') {
          updated.total = updated.qty * updated.price;
        }
        
        return updated;
      }
      return item;
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerName.trim()) {
      alert('Nama customer harus diisi');
      return;
    }

    const validLineItems = lineItems.filter(item => 
      item.description.trim() && item.qty > 0 && item.price > 0
    );

    if (validLineItems.length === 0) {
      alert('Minimal harus ada satu item yang lengkap (deskripsi, qty, dan harga)');
      return;
    }

    setLoading(true);
    try {
      const salesData: Omit<Sales, 'id' | 'createdAt'> = {
        userId,
        userName,
        customerName,
        lineItems: validLineItems,
        totalDPP,
        totalModal: totalModalNum,
        otherExpense: otherExpenseNum,
        margin,
        date: new Date(),
      };

      await onSubmit(salesData);
      handleClose();
    } catch (error) {
      console.error('Error submitting sales:', error);
      alert('Gagal menyimpan penjualan');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setCustomerName('');
    setLineItems([{
      id: '1',
      customerName: '',
      description: '',
      qty: 1,
      price: 0,
      total: 0,
    }]);
    setTotalModal('');
    setOtherExpense('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editSales ? 'Edit Penjualan' : 'Form Penjualan'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Name */}
          <div className="space-y-2">
            <Label htmlFor="customerName">Nama Customer</Label>
            <Input
              id="customerName"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Masukkan nama customer"
              required
            />
          </div>

          {/* Line Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Detail Barang</Label>
              <Button type="button" onClick={addLineItem} size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Tambah Item
              </Button>
            </div>

            {lineItems.map((item, index) => (
              <Card key={item.id} className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
                  <div className="md:col-span-1">
                    <Label htmlFor={`description-${item.id}`}>Deskripsi Barang</Label>
                    <Input
                      id={`description-${item.id}`}
                      value={item.description}
                      onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                      placeholder="Nama barang"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor={`qty-${item.id}`}>Qty</Label>
                    <Input
                      id={`qty-${item.id}`}
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => updateLineItem(item.id, 'qty', parseInt(e.target.value) || 1)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor={`price-${item.id}`}>Harga</Label>
                    <Input
                      id={`price-${item.id}`}
                      type="number"
                      min="0"
                      value={item.price}
                      onChange={(e) => updateLineItem(item.id, 'price', parseInt(e.target.value) || 0)}
                    />
                  </div>
                  
                  <div>
                    <Label>Total</Label>
                    <div className="font-medium text-sm">
                      {formatRupiah(item.total)}
                    </div>
                  </div>
                  
                  <div className="flex items-end">
                    {lineItems.length > 1 && (
                      <Button
                        type="button"
                        onClick={() => removeLineItem(item.id)}
                        size="sm"
                        variant="destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Summary */}
          <Card className="p-4 bg-muted/50">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                <span className="font-medium">Total Harga DPP:</span>
                <span className="font-bold text-lg">{formatRupiah(totalDPP)}</span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="totalModal">Total Modal</Label>
                <Input
                  id="totalModal"
                  value={totalModal}
                  onChange={(e) => setTotalModal(e.target.value)}
                  placeholder="Masukkan total modal"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="otherExpense">Other Expense</Label>
                <Input
                  id="otherExpense"
                  value={otherExpense}
                  onChange={(e) => setOtherExpense(e.target.value)}
                  placeholder="Masukkan other expense"
                />
              </div>

              <div className="pt-3 border-t">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-lg">Margin:</span>
                  <span className={`font-bold text-xl ${margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatRupiah(margin)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Menyimpan...' : 'Simpan Penjualan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
