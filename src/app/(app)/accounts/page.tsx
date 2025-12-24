"use client";

import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Plus,
  Search,
  Filter,
  Grid3x3,
  List,
  Copy,
  Check,
  Pencil,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  TrendingUp,
  Building2,
  CreditCard,
  Users2,
  BarChart3,
  Download,
  Upload,
  Calendar,
  DollarSign
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSupabaseQuery } from "@/hooks/supabase/use-supabase-query";
import { useSupabaseMutation } from "@/hooks/supabase/use-supabase-mutation";
import { createClient } from "@/lib/supabase/client";
import { useFileUpload } from "@/hooks/supabase/use-file-upload";
import { useToast } from "@/hooks/use-toast";

const accountSchema = z.object({
  siteName: z.string().min(1, "Site name is required"),
  siteLink: z.string().url("Invalid URL"),
  siteEmail: z.string().email("Invalid email"),
  sitePassword: z.string().min(1, "Password is required"),
  subscriptionType: z.enum(["Paid", "Free"]),
  department: z.enum([
    "Follow-up",
    "Montage",
    "Content Writing",
    "Media Buyer",
    "Management",
    "Other",
  ]),
  siteImage: z.any().optional(),
  subscriptionPrice: z.number().optional(),
  subscriptionDuration: z.string().optional(),
  notes: z.string().optional(),
});

type AccountFormValues = z.infer<typeof accountSchema>;

interface Account {
  id: string;
  site_name: string;
  site_link: string;
  site_email: string;
  site_password: string;
  subscription_type: "Paid" | "Free";
  department: string;
  site_image_url?: string;
  subscription_price?: number;
  subscription_duration?: string;
  notes?: string;
  created_at: string;
}

export default function AccountsPage() {
  const [open, setOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const [filterSubscription, setFilterSubscription] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());

  const supabase = createClient();
  const { toast } = useToast();
  const { upload, isUploading } = useFileUpload({ bucket: 'account_site_images' });

  const { data: accounts, isLoading, error: queryError } = useSupabaseQuery<Account>({
    table: "accounts",
    select: "*",
    order: { column: "created_at", ascending: false },
  });

  const { mutate: addAccount } = useSupabaseMutation({
    queryKey: ["accounts"],
    mutationFn: async (newData: AccountFormValues) => {
      let imageUrl = "";
      if (newData.siteImage && newData.siteImage[0]) {
        const file = newData.siteImage[0];
        const result = await upload(file);
        if (result) {
          imageUrl = result.url;
        }
      }

      const { error } = await supabase.from("accounts").insert([
        {
          site_name: newData.siteName,
          site_link: newData.siteLink,
          site_email: newData.siteEmail,
          site_password: newData.sitePassword,
          subscription_type: newData.subscriptionType,
          department: newData.department,
          site_image_url: imageUrl,
          subscription_price: newData.subscriptionPrice,
          subscription_duration: newData.subscriptionDuration,
          notes: newData.notes,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      form.reset();
      toast({ title: "نجح!", description: "تم إضافة الحساب بنجاح" });
    },
    successMessage: "Account added successfully.",
  });

  const { mutate: updateAccount } = useSupabaseMutation({
    queryKey: ["accounts"],
    mutationFn: async (data: { id: string; updates: Partial<AccountFormValues> }) => {
      let imageUrl = data.updates.siteImage ? undefined : editingAccount?.site_image_url;

      if (data.updates.siteImage && data.updates.siteImage[0]) {
        const file = data.updates.siteImage[0];
        const result = await upload(file);
        if (result) {
          imageUrl = result.url;
        }
      }

      const { error } = await supabase
        .from("accounts")
        .update({
          site_name: data.updates.siteName,
          site_link: data.updates.siteLink,
          site_email: data.updates.siteEmail,
          site_password: data.updates.sitePassword,
          subscription_type: data.updates.subscriptionType,
          department: data.updates.department,
          site_image_url: imageUrl,
          subscription_price: data.updates.subscriptionPrice,
          subscription_duration: data.updates.subscriptionDuration,
          notes: data.updates.notes,
        })
        .eq("id", data.id);

      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      setEditingAccount(null);
      form.reset();
      toast({ title: "نجح!", description: "تم تحديث الحساب بنجاح" });
    },
  });

  const { mutate: deleteAccount } = useSupabaseMutation({
    queryKey: ["accounts"],
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("accounts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setDeleteDialogOpen(false);
      setAccountToDelete(null);
      toast({ title: "نجح!", description: "تم حذف الحساب بنجاح" });
    },
  });

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      siteName: "",
      siteLink: "",
      siteEmail: "",
      sitePassword: "",
      subscriptionType: "Free",
      department: "Other",
      siteImage: null,
      subscriptionPrice: 0,
      subscriptionDuration: "",
      notes: "",
    },
  });

  const onSubmit = (values: AccountFormValues) => {
    if (editingAccount) {
      updateAccount({ id: editingAccount.id, updates: values });
    } else {
      addAccount(values);
    }
  };

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    form.reset({
      siteName: account.site_name,
      siteLink: account.site_link,
      siteEmail: account.site_email,
      sitePassword: account.site_password,
      subscriptionType: account.subscription_type,
      department: account.department as any,
      subscriptionPrice: account.subscription_price || 0,
      subscriptionDuration: account.subscription_duration || "",
      notes: account.notes || "",
    });
    setOpen(true);
  };

  const handleDelete = (id: string) => {
    setAccountToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (accountToDelete) {
      deleteAccount(accountToDelete);
    }
  };

  const copyToClipboard = (text: string, id: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(`${id}-${type}`);
    toast({ title: "تم النسخ!", description: `تم نسخ ${type === 'password' ? 'كلمة المرور' : type === 'email' ? 'البريد الإلكتروني' : 'الرابط'}` });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // Statistics
  const stats = useMemo(() => {
    if (!accounts) return null;

    const total = accounts.length;
    const paid = accounts.filter(a => a.subscription_type === "Paid").length;
    const free = accounts.filter(a => a.subscription_type === "Free").length;
    const totalCost = accounts.reduce((sum, a) => sum + (a.subscription_price || 0), 0);

    const byDepartment = accounts.reduce((acc, account) => {
      acc[account.department] = (acc[account.department] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return { total, paid, free, totalCost, byDepartment };
  }, [accounts]);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    if (!accounts) return [];

    return accounts.filter(account => {
      const matchesSearch =
        account.site_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        account.site_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        account.department.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDepartment = filterDepartment === "all" || account.department === filterDepartment;
      const matchesSubscription = filterSubscription === "all" || account.subscription_type === filterSubscription;

      return matchesSearch && matchesDepartment && matchesSubscription;
    });
  }, [accounts, searchQuery, filterDepartment, filterSubscription]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4 md:p-6">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-pink-900/30 p-6 md:p-8 mb-6 backdrop-blur-sm"
      >
        <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />
        <div className="absolute top-0 right-0 h-64 w-64 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 h-64 w-64 bg-indigo-500/20 rounded-full blur-3xl" />

        <div className="relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="h-8 w-8 text-indigo-400" />
                <h1 className="text-3xl md:text-4xl font-bold text-white">إدارة الحسابات</h1>
              </div>
              <p className="text-slate-300 text-sm md:text-base">
                إدارة شاملة لجميع حسابات الاشتراكات والخدمات مع إحصائيات تفصيلية
              </p>
            </div>

            <Dialog open={open} onOpenChange={(isOpen) => {
              setOpen(isOpen);
              if (!isOpen) {
                setEditingAccount(null);
                form.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700">
                  <Plus className="mr-2 h-5 w-5" /> إضافة حساب جديد
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700">
                <DialogHeader>
                  <DialogTitle className="text-2xl text-white">
                    {editingAccount ? "تعديل الحساب" : "إضافة حساب جديد"}
                  </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="siteImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">شعار الموقع</FormLabel>
                          <FormControl>
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => field.onChange(e.target.files)}
                              className="bg-slate-800 border-slate-700 text-white"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="siteName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">اسم الموقع</FormLabel>
                            <FormControl>
                              <Input placeholder="مثال: Google Workspace" {...field} className="bg-slate-800 border-slate-700 text-white" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="siteLink"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">رابط الموقع</FormLabel>
                            <FormControl>
                              <Input placeholder="https://example.com" {...field} className="bg-slate-800 border-slate-700 text-white" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="siteEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">البريد الإلكتروني</FormLabel>
                            <FormControl>
                              <Input placeholder="user@example.com" {...field} className="bg-slate-800 border-slate-700 text-white" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="sitePassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">كلمة المرور</FormLabel>
                            <FormControl>
                              <Input type="text" {...field} className="bg-slate-800 border-slate-700 text-white" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="subscriptionType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">نوع الاشتراك</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                  <SelectValue placeholder="اختر نوع الاشتراك" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-slate-800 border-slate-700">
                                <SelectItem value="Paid">مدفوع</SelectItem>
                                <SelectItem value="Free">مجاني</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="department"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">القسم</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                  <SelectValue placeholder="اختر القسم" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-slate-800 border-slate-700">
                                <SelectItem value="Follow-up">المتابعة</SelectItem>
                                <SelectItem value="Montage">المونتاج</SelectItem>
                                <SelectItem value="Content Writing">كتابة المحتوى</SelectItem>
                                <SelectItem value="Media Buyer">الميديا باير</SelectItem>
                                <SelectItem value="Management">الإدارة</SelectItem>
                                <SelectItem value="Other">أخرى</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="subscriptionPrice"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">سعر الاشتراك (اختياري)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="0"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                className="bg-slate-800 border-slate-700 text-white"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="subscriptionDuration"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">مدة الاشتراك (اختياري)</FormLabel>
                            <FormControl>
                              <Input placeholder="مثال: سنوي، شهري" {...field} className="bg-slate-800 border-slate-700 text-white" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">ملاحظات (اختياري)</FormLabel>
                          <FormControl>
                            <Input placeholder="أي ملاحظات إضافية..." {...field} className="bg-slate-800 border-slate-700 text-white" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <DialogFooter>
                      <Button type="submit" disabled={isUploading} className="bg-gradient-to-r from-indigo-600 to-purple-600">
                        {isUploading ? "جاري الرفع..." : editingAccount ? "تحديث" : "حفظ"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      {stats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <Card className="bg-gradient-to-br from-indigo-900/40 to-indigo-800/40 border-indigo-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-indigo-100">إجمالي الحسابات</CardTitle>
              <Building2 className="h-4 w-4 text-indigo-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.total}</div>
              <p className="text-xs text-indigo-300 mt-1">جميع الحسابات المسجلة</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-900/40 to-emerald-800/40 border-emerald-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-emerald-100">اشتراكات مدفوعة</CardTitle>
              <CreditCard className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.paid}</div>
              <p className="text-xs text-emerald-300 mt-1">
                {stats.total > 0 ? Math.round((stats.paid / stats.total) * 100) : 0}% من الإجمالي
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-900/40 to-purple-800/40 border-purple-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-purple-100">اشتراكات مجانية</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.free}</div>
              <p className="text-xs text-purple-300 mt-1">
                {stats.total > 0 ? Math.round((stats.free / stats.total) * 100) : 0}% من الإجمالي
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-900/40 to-amber-800/40 border-amber-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-amber-100">التكلفة الإجمالية</CardTitle>
              <DollarSign className="h-4 w-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">${stats.totalCost.toLocaleString()}</div>
              <p className="text-xs text-amber-300 mt-1">إجمالي الاشتراكات المدفوعة</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Filters and Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-slate-900/50 backdrop-blur-sm border border-slate-700 rounded-2xl p-4 mb-6"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="ابحث عن حساب..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <Select value={filterDepartment} onValueChange={setFilterDepartment}>
            <SelectTrigger className="w-full md:w-48 bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="جميع الأقسام" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">جميع الأقسام</SelectItem>
              <SelectItem value="Follow-up">المتابعة</SelectItem>
              <SelectItem value="Montage">المونتاج</SelectItem>
              <SelectItem value="Content Writing">كتابة المحتوى</SelectItem>
              <SelectItem value="Media Buyer">الميديا باير</SelectItem>
              <SelectItem value="Management">الإدارة</SelectItem>
              <SelectItem value="Other">أخرى</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterSubscription} onValueChange={setFilterSubscription}>
            <SelectTrigger className="w-full md:w-48 bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="نوع الاشتراك" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">جميع الأنواع</SelectItem>
              <SelectItem value="Paid">مدفوع</SelectItem>
              <SelectItem value="Free">مجاني</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => setViewMode("grid")}
              className={viewMode === "grid" ? "bg-indigo-600" : "border-slate-700 text-slate-300"}
            >
              <Grid3x3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => setViewMode("list")}
              className={viewMode === "list" ? "bg-indigo-600" : "border-slate-700 text-slate-300"}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Accounts Display */}
      {queryError ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-6 max-w-md">
            <h3 className="text-xl font-semibold text-red-400 mb-2">حدث خطأ</h3>
            <p className="text-slate-300 text-sm">{queryError.message || 'فشل تحميل الحسابات'}</p>
            <Button
              onClick={() => window.location.reload()}
              className="mt-4 bg-red-600 hover:bg-red-700"
            >
              إعادة المحاولة
            </Button>
          </div>
        </motion.div>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
            <div className="text-white text-lg">جاري التحميل...</div>
          </div>
        </div>
      ) : !accounts || accounts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <Building2 className="h-16 w-16 text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">لا توجد حسابات بعد</h3>
          <p className="text-slate-400 mb-4">ابدأ بإضافة حساب جديد لإدارة اشتراكاتك</p>
          <p className="text-xs text-slate-500">إجمالي الحسابات: {accounts?.length || 0}</p>
        </motion.div>
      ) : filteredAccounts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <Search className="h-16 w-16 text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">لا توجد نتائج</h3>
          <p className="text-slate-400">جرب تغيير معايير البحث أو التصفية</p>
          <p className="text-xs text-slate-500 mt-2">إجمالي الحسابات: {accounts?.length || 0}</p>
        </motion.div>
      ) : viewMode === "grid" ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <AnimatePresence>
            {filteredAccounts.map((account, index) => (
              <motion.div
                key={account.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="bg-slate-900/50 border-slate-700 hover:border-indigo-500/50 transition-all duration-300 backdrop-blur-sm group">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {account.site_image_url ? (
                          <img
                            src={account.site_image_url}
                            alt={account.site_name}
                            className="w-12 h-12 object-cover rounded-lg border border-slate-700"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                            <Building2 className="h-6 w-6 text-white" />
                          </div>
                        )}
                        <div>
                          <CardTitle className="text-lg text-white">{account.site_name}</CardTitle>
                          <Badge variant={account.subscription_type === "Paid" ? "default" : "secondary"} className="mt-1">
                            {account.subscription_type === "Paid" ? "مدفوع" : "مجاني"}
                          </Badge>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400">
                              <path d="M3.625 7.5C3.625 8.12132 3.12132 8.625 2.5 8.625C1.87868 8.625 1.375 8.12132 1.375 7.5C1.375 6.87868 1.87868 6.375 2.5 6.375C3.12132 6.375 3.625 6.87868 3.625 7.5ZM8.625 7.5C8.625 8.12132 8.12132 8.625 7.5 8.625C6.87868 8.625 6.375 8.12132 6.375 7.5C6.375 6.87868 6.87868 6.375 7.5 6.375C8.12132 6.375 8.625 6.87868 8.625 7.5ZM12.5 8.625C13.1213 8.625 13.625 8.12132 13.625 7.5C13.625 6.87868 13.1213 6.375 12.5 6.375C11.8787 6.375 11.375 6.87868 11.375 7.5C11.375 8.12132 11.8787 8.625 12.5 8.625Z" fill="currentColor"/>
                            </svg>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-slate-800 border-slate-700">
                          <DropdownMenuItem onClick={() => handleEdit(account)} className="text-white cursor-pointer">
                            <Pencil className="mr-2 h-4 w-4" /> تعديل
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(account.id)} className="text-red-400 cursor-pointer">
                            <Trash2 className="mr-2 h-4 w-4" /> حذف
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">القسم:</span>
                        <Badge variant="outline" className="border-slate-600 text-slate-300">
                          {account.department}
                        </Badge>
                      </div>

                      <Separator className="bg-slate-800" />

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-xs">البريد:</span>
                          <div className="flex items-center gap-1">
                            <span className="text-white text-xs truncate max-w-[150px]">{account.site_email}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => copyToClipboard(account.site_email, account.id, 'email')}
                            >
                              {copiedId === `${account.id}-email` ? (
                                <Check className="h-3 w-3 text-green-400" />
                              ) : (
                                <Copy className="h-3 w-3 text-slate-400" />
                              )}
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-xs">كلمة المرور:</span>
                          <div className="flex items-center gap-1">
                            <span className="text-white text-xs font-mono">
                              {visiblePasswords.has(account.id) ? account.site_password : "••••••••"}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => togglePasswordVisibility(account.id)}
                            >
                              {visiblePasswords.has(account.id) ? (
                                <EyeOff className="h-3 w-3 text-slate-400" />
                              ) : (
                                <Eye className="h-3 w-3 text-slate-400" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => copyToClipboard(account.site_password, account.id, 'password')}
                            >
                              {copiedId === `${account.id}-password` ? (
                                <Check className="h-3 w-3 text-green-400" />
                              ) : (
                                <Copy className="h-3 w-3 text-slate-400" />
                              )}
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-xs">الرابط:</span>
                          <div className="flex items-center gap-1">
                            <a
                              href={account.site_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-400 hover:text-indigo-300 text-xs truncate max-w-[100px]"
                            >
                              {new URL(account.site_link).hostname}
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => copyToClipboard(account.site_link, account.id, 'link')}
                            >
                              {copiedId === `${account.id}-link` ? (
                                <Check className="h-3 w-3 text-green-400" />
                              ) : (
                                <Copy className="h-3 w-3 text-slate-400" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              asChild
                            >
                              <a href={account.site_link} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3 w-3 text-slate-400" />
                              </a>
                            </Button>
                          </div>
                        </div>
                      </div>

                      {account.subscription_price && account.subscription_price > 0 && (
                        <>
                          <Separator className="bg-slate-800" />
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">التكلفة:</span>
                            <span className="text-white font-semibold">${account.subscription_price}</span>
                          </div>
                        </>
                      )}

                      {account.subscription_duration && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">المدة:</span>
                          <span className="text-white">{account.subscription_duration}</span>
                        </div>
                      )}

                      {account.notes && (
                        <>
                          <Separator className="bg-slate-800" />
                          <div className="text-xs text-slate-400">
                            <p className="line-clamp-2">{account.notes}</p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-slate-900/50 border border-slate-700 rounded-2xl overflow-hidden backdrop-blur-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    الحساب
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    القسم
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    النوع
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    البيانات
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    التكلفة
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        {account.site_image_url ? (
                          <img
                            src={account.site_image_url}
                            alt={account.site_name}
                            className="w-10 h-10 object-cover rounded-lg border border-slate-700"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                            <Building2 className="h-5 w-5 text-white" />
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-medium text-white">{account.site_name}</div>
                          <a
                            href={account.site_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-indigo-400 hover:text-indigo-300"
                          >
                            {new URL(account.site_link).hostname}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant="outline" className="border-slate-600 text-slate-300">
                        {account.department}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={account.subscription_type === "Paid" ? "default" : "secondary"}>
                        {account.subscription_type === "Paid" ? "مدفوع" : "مجاني"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">Email:</span>
                          <span className="text-white">{account.site_email}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => copyToClipboard(account.site_email, account.id, 'email')}
                          >
                            {copiedId === `${account.id}-email` ? (
                              <Check className="h-3 w-3 text-green-400" />
                            ) : (
                              <Copy className="h-3 w-3 text-slate-400" />
                            )}
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">Pass:</span>
                          <span className="text-white font-mono">
                            {visiblePasswords.has(account.id) ? account.site_password : "••••••••"}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => togglePasswordVisibility(account.id)}
                          >
                            {visiblePasswords.has(account.id) ? (
                              <EyeOff className="h-3 w-3 text-slate-400" />
                            ) : (
                              <Eye className="h-3 w-3 text-slate-400" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => copyToClipboard(account.site_password, account.id, 'password')}
                          >
                            {copiedId === `${account.id}-password` ? (
                              <Check className="h-3 w-3 text-green-400" />
                            ) : (
                              <Copy className="h-3 w-3 text-slate-400" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {account.subscription_price && account.subscription_price > 0 ? (
                          <>
                            <div className="text-white font-semibold">${account.subscription_price}</div>
                            {account.subscription_duration && (
                              <div className="text-xs text-slate-400">{account.subscription_duration}</div>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEdit(account)}
                        >
                          <Pencil className="h-4 w-4 text-slate-400 hover:text-white" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleDelete(account.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-400 hover:text-red-300" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              سيتم حذف هذا الحساب نهائياً ولا يمكن استرجاعه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-slate-800 text-white border-slate-700">إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
