/**
 * Payout History Page
 * Displays all payouts for the stylist
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePayouts, type Payout } from '@/hooks/usePayouts';
import { useToastSimple } from '@/hooks/use-toast-simple';
import {
  ArrowLeft,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Filter,
} from 'lucide-react';
import { format } from 'date-fns';

const PayoutHistory: React.FC = () => {
  const navigate = useNavigate();
  const { showError } = useToastSimple();
  const { loading, error, payouts, getPayouts } = usePayouts();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    const fetchPayouts = async () => {
      try {
        await getPayouts({
          status: statusFilter !== 'all' ? statusFilter : undefined,
          limit: 100,
        });
      } catch (err) {
        console.error('Error fetching payouts:', err);
      }
    };

    fetchPayouts();
  }, [getPayouts, statusFilter]);

  const getStatusBadge = (status: Payout['status']) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-green-500">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Paid
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="bg-yellow-500">
            <Clock className="w-3 h-3 mr-1" />
            Processing
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      case 'canceled':
        return <Badge variant="outline">Canceled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number, currency: string = 'eur') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  const totalEarnings = payouts
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingAmount = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-4xl font-display text-foreground mb-2">
            Payout History
          </h1>
          <p className="text-lg text-foreground/70 font-body">
            View all your payouts and earnings
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader className="pb-2">
              <CardDescription className="font-body">Total Earnings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-display font-bold text-foreground">
                {formatCurrency(totalEarnings)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader className="pb-2">
              <CardDescription className="font-body">Pending</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-display font-bold text-foreground">
                {formatCurrency(pendingAmount)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader className="pb-2">
              <CardDescription className="font-body">Total Payouts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-display font-bold text-foreground">
                {payouts.length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6 bg-[#e7cfb1] border-[#6B3F1D]/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Filter className="w-5 h-5 text-foreground/70" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Payouts List */}
        {loading ? (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardContent className="py-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[#6B3F1D]" />
              <p className="text-foreground/70 font-body">Loading payouts...</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardContent className="py-12 text-center">
              <p className="text-red-600 font-body">{error}</p>
            </CardContent>
          </Card>
        ) : payouts.length === 0 ? (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardContent className="py-12 text-center">
              <DollarSign className="w-12 h-12 mx-auto mb-4 text-foreground/30" />
              <p className="text-foreground/70 font-body">No payouts yet</p>
              <p className="text-sm text-foreground/50 font-body mt-2">
                Payouts will appear here once you receive payments from bookings
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {payouts.map((payout) => (
              <Card key={payout.id} className="bg-[#e7cfb1] border-[#6B3F1D]/30">
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-display font-semibold text-lg">
                          Booking #{payout.booking_id}
                        </h3>
                        {getStatusBadge(payout.status)}
                      </div>
                      <div className="space-y-1 text-sm font-body text-foreground/70">
                        <p>
                          <strong>Amount:</strong> {formatCurrency(payout.amount, payout.currency)}
                        </p>
                        <p>
                          <strong>Commission:</strong>{' '}
                          {formatCurrency(payout.commission_amount, payout.currency)}
                        </p>
                        <p>
                          <strong>Total:</strong> {formatCurrency(payout.total_amount, payout.currency)}
                        </p>
                        {payout.transferred_at && (
                          <p>
                            <strong>Transferred:</strong>{' '}
                            {format(new Date(payout.transferred_at), 'PPp')}
                          </p>
                        )}
                        <p>
                          <strong>Created:</strong>{' '}
                          {format(new Date(payout.date_created), 'PPp')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-display font-bold text-foreground mb-2">
                        {formatCurrency(payout.amount, payout.currency)}
                      </div>
                      {payout.transfer_type === 'immediate' && (
                        <Badge variant="outline" className="text-xs">
                          Immediate
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PayoutHistory;

