'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Facebook, Check, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

interface FacebookAdAccount {
  id: string;
  name: string;
  account_id: string;
  status: 'Active' | 'Disabled';
  currency: string;
  timezone_name: string;
}

export function ConnectFacebookDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'auth' | 'select-accounts'>('auth');
  const [loading, setLoading] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [accounts, setAccounts] = useState<FacebookAdAccount[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);

  // Mock data - سيتم استبداله بـ OAuth حقيقي
  const mockAccounts: FacebookAdAccount[] = [
    {
      id: '1',
      name: 'xfuse khalifa 2',
      account_id: '323682374848396',
      status: 'Active',
      currency: 'USD',
      timezone_name: 'Africa/Cairo',
    },
    {
      id: '2',
      name: 'xfuse khalifa 2',
      account_id: '715124416837296',
      status: 'Active',
      currency: 'USD',
      timezone_name: 'Africa/Cairo',
    },
    {
      id: '3',
      name: 'الجديدة',
      account_id: '210860356621584',
      status: 'Active',
      currency: 'EGP',
      timezone_name: 'Africa/Cairo',
    },
  ];

  const handleFacebookAuth = async () => {
    setAuthenticating(true);

    // Simulate OAuth flow
    // في الإنتاج، سيتم فتح نافذة OAuth الخاصة بـ Facebook
    setTimeout(() => {
      setAccounts(mockAccounts);
      setStep('select-accounts');
      setAuthenticating(false);
    }, 2000);
  };

  const handleAccountToggle = (accountId: string) => {
    setSelectedAccounts((prev) =>
      prev.includes(accountId)
        ? prev.filter((id) => id !== accountId)
        : [...prev, accountId]
    );
  };

  const handleConnectAccounts = async () => {
    setLoading(true);

    // Simulate API call to save selected accounts
    setTimeout(() => {
      console.log('Connecting accounts:', selectedAccounts);
      setLoading(false);
      setOpen(false);
      setStep('auth');
      setSelectedAccounts([]);
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Facebook className="ml-2 h-4 w-4" />
          ربط حساب فيسبوك
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        {step === 'auth' ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-center">
                ربط حسابك الإعلاني على فيسبوك
              </DialogTitle>
              <DialogDescription className="text-center">
                قم بتسجيل الدخول باستخدام حساب فيسبوك الخاص بك لربط حساباتك
                الإعلانية وعرض الرؤى
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-center gap-6 py-8">
              <div className="rounded-full bg-blue-100 p-6">
                <Facebook className="h-12 w-12 text-blue-600" />
              </div>

              <div className="text-center space-y-2">
                <h3 className="font-semibold">
                  منح XFuse إذن للوصول إلى حساباتك الإعلانية
                </h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  سيطلب منك Facebook تسجيل الدخول ومنح الأذونات التالية:
                </p>
              </div>

              <div className="w-full space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span>قراءة بيانات الحملات الإعلانية</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span>الوصول إلى إحصائيات الأداء</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span>عرض معلومات الحساب الإعلاني</span>
                </div>
              </div>

              <Button
                onClick={handleFacebookAuth}
                disabled={authenticating}
                className="w-full bg-blue-600 hover:bg-blue-700"
                size="lg"
              >
                {authenticating ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري التحقق...
                  </>
                ) : (
                  <>
                    <Facebook className="ml-2 h-4 w-4" />
                    تسجيل الدخول باستخدام Facebook
                  </>
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                بالمتابعة، أنت توافق على{' '}
                <a href="#" className="text-blue-600 hover:underline">
                  سياسة الخصوصية
                </a>{' '}
                و
                <a href="#" className="text-blue-600 hover:underline">
                  شروط الاستخدام
                </a>
              </p>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>قم بالتأكيد على اتصالات حسابك الإعلاني</DialogTitle>
              <DialogDescription>
                راجع حساباتك الإعلانية وقم بإضافة رؤية الحسابات الخاصة أو
                المالية أو الحسابات الجديدة التي تريدين حتى الوصول إليها.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 max-h-[400px] overflow-y-auto py-4">
              {accounts.map((account) => (
                <Card
                  key={account.id}
                  className={`cursor-pointer transition-colors ${
                    selectedAccounts.includes(account.id)
                      ? 'border-blue-500 bg-blue-50'
                      : 'hover:border-gray-400'
                  }`}
                  onClick={() => handleAccountToggle(account.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={selectedAccounts.includes(account.id)}
                        onCheckedChange={() => handleAccountToggle(account.id)}
                        onClick={(e) => e.stopPropagation()}
                      />

                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100">
                        <Facebook className="h-5 w-5 text-blue-600" />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-sm">
                            {account.name}
                          </h4>
                          <Badge
                            variant={
                              account.status === 'Active'
                                ? 'default'
                                : 'secondary'
                            }
                            className="text-xs"
                          >
                            متصل
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          فيسبوك • {account.account_id}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setStep('auth');
                  setSelectedAccounts([]);
                }}
                className="flex-1"
              >
                الرجوع
              </Button>
              <Button
                onClick={handleConnectAccounts}
                disabled={selectedAccounts.length === 0 || loading}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري الربط...
                  </>
                ) : (
                  `إنهاء (${selectedAccounts.length})`
                )}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
