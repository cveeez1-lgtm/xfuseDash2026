"use client";

import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Plus,
  Search,
  Grid3x3,
  List,
  Copy,
  Check,
  Pencil,
  Trash2,
  ExternalLink,
  BookOpen,
  GraduationCap,
  Users,
  Clock,
  DollarSign,
  TrendingUp,
  Play,
  CheckCircle2,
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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

const courseSchema = z.object({
  courseName: z.string().min(1, "اسم الكورس مطلوب"),
  courseLink: z.string().url("رابط غير صالح"),
  courseType: z.enum(["Paid", "Free"]),
  department: z.enum([
    "Follow-up",
    "Montage",
    "Content Writing",
    "Media Buyer",
    "Management",
    "Other",
  ]),
  courseImage: z.any().optional(),
  coursePrice: z.number().optional(),
  subscriptionDuration: z.string().optional(),
  totalDuration: z.string().optional(),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  category: z.string().optional(),
  notes: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

interface Course {
  id: string;
  course_name: string;
  course_link: string;
  course_type: "Paid" | "Free";
  department: string;
  course_image_url?: string;
  course_price?: number;
  subscription_duration?: string;
  total_duration?: string;
  level?: "beginner" | "intermediate" | "advanced";
  category?: string;
  notes?: string;
  created_at: string;
}

interface CourseEnrollment {
  id: string;
  course_id: string;
  user_id: string;
  status: "enrolled" | "started" | "completed";
  enrolled_at: string;
  started_at?: string;
  completed_at?: string;
  total_hours: number;
}

interface User {
  id: string;
  name: string;
  role: string;
}

export default function CoursesPage() {
  const [open, setOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const [filterCourseType, setFilterCourseType] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const supabase = createClient();
  const { toast } = useToast();
  const { upload, isUploading } = useFileUpload({ bucket: 'course_images' });

  // Get current user
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('id, name, role')
          .eq('uid', user.id)
          .single();

        if (data) {
          setCurrentUser(data);
          console.log('Current user role:', data.role); // للتحقق
        }
      }
    };
    fetchUser();
  }, []);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'moderator' || currentUser?.role === 'team_leader';

  // Get all courses
  const { data: courses, isLoading, error: queryError } = useSupabaseQuery<Course>({
    table: "courses",
    select: "*",
    order: { column: "created_at", ascending: false },
  });

  // Get enrollments for current user
  const { data: myEnrollments } = useSupabaseQuery<CourseEnrollment>({
    table: "course_enrollments",
    select: "*",
    filter: { user_id: currentUser?.id },
    enabled: !!currentUser?.id,
  });

  // Get all enrollments (for statistics)
  const { data: allEnrollments } = useSupabaseQuery<CourseEnrollment>({
    table: "course_enrollments",
    select: "*",
  });

  const { mutate: addCourse } = useSupabaseMutation({
    queryKey: ["courses"],
    mutationFn: async (newData: CourseFormValues) => {
      let imageUrl = "";
      if (newData.courseImage && newData.courseImage[0]) {
        const file = newData.courseImage[0];
        const result = await upload(file);
        if (result) {
          imageUrl = result.url;
        }
      }

      const { error } = await supabase.from("courses").insert([
        {
          course_name: newData.courseName,
          course_link: newData.courseLink,
          course_type: newData.courseType,
          department: newData.department,
          course_image_url: imageUrl,
          course_price: newData.coursePrice,
          subscription_duration: newData.subscriptionDuration,
          total_duration: newData.totalDuration,
          level: newData.level,
          category: newData.category,
          notes: newData.notes,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      form.reset();
      toast({ title: "نجح!", description: "تم إضافة الكورس بنجاح" });
    },
  });

  const { mutate: updateCourse } = useSupabaseMutation({
    queryKey: ["courses"],
    mutationFn: async (data: { id: string; updates: Partial<CourseFormValues> }) => {
      let imageUrl = data.updates.courseImage ? undefined : editingCourse?.course_image_url;

      if (data.updates.courseImage && data.updates.courseImage[0]) {
        const file = data.updates.courseImage[0];
        const result = await upload(file);
        if (result) {
          imageUrl = result.url;
        }
      }

      const { error } = await supabase
        .from("courses")
        .update({
          course_name: data.updates.courseName,
          course_link: data.updates.courseLink,
          course_type: data.updates.courseType,
          department: data.updates.department,
          course_image_url: imageUrl,
          course_price: data.updates.coursePrice,
          subscription_duration: data.updates.subscriptionDuration,
          total_duration: data.updates.totalDuration,
          level: data.updates.level,
          category: data.updates.category,
          notes: data.updates.notes,
        })
        .eq("id", data.id);

      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      setEditingCourse(null);
      form.reset();
      toast({ title: "نجح!", description: "تم تحديث الكورس بنجاح" });
    },
  });

  const { mutate: deleteCourse } = useSupabaseMutation({
    queryKey: ["courses"],
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setDeleteDialogOpen(false);
      setCourseToDelete(null);
      toast({ title: "نجح!", description: "تم حذف الكورس بنجاح" });
    },
  });

  // Start course
  const { mutate: startCourse } = useSupabaseMutation({
    queryKey: ["course_enrollments"],
    mutationFn: async (courseId: string) => {
      const { error } = await supabase.from("course_enrollments").insert([
        {
          course_id: courseId,
          user_id: currentUser?.id,
          status: "started",
          started_at: new Date().toISOString(),
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "بدأت الكورس!", description: "تم تسجيل بدء الكورس بنجاح" });
    },
  });

  // Complete course
  const { mutate: completeCourse } = useSupabaseMutation({
    queryKey: ["course_enrollments"],
    mutationFn: async (enrollmentId: string) => {
      const { error } = await supabase
        .from("course_enrollments")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", enrollmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "مبروك!", description: "تم إنهاء الكورس بنجاح! سيتم إرسال إشعار للمدير" });
    },
  });

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      courseName: "",
      courseLink: "",
      courseType: "Free",
      department: "Other",
      courseImage: null,
      coursePrice: 0,
      subscriptionDuration: "",
      totalDuration: "",
      level: "beginner",
      category: "",
      notes: "",
    },
  });

  const onSubmit = (values: CourseFormValues) => {
    if (editingCourse) {
      updateCourse({ id: editingCourse.id, updates: values });
    } else {
      addCourse(values);
    }
  };

  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    form.reset({
      courseName: course.course_name,
      courseLink: course.course_link,
      courseType: course.course_type,
      department: course.department as any,
      coursePrice: course.course_price || 0,
      subscriptionDuration: course.subscription_duration || "",
      totalDuration: course.total_duration || "",
      level: course.level || "beginner",
      category: course.category || "",
      notes: course.notes || "",
    });
    setOpen(true);
  };

  const handleDelete = (id: string) => {
    setCourseToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (courseToDelete) {
      deleteCourse(courseToDelete);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast({ title: "تم النسخ!", description: "تم نسخ الرابط" });
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Get enrollment status for a course
  const getEnrollmentStatus = (courseId: string) => {
    return myEnrollments?.find(e => e.course_id === courseId);
  };

  // Statistics
  const stats = useMemo(() => {
    if (!courses || !allEnrollments) return null;

    const total = courses.length;
    const paid = courses.filter(c => c.course_type === "Paid").length;
    const free = courses.filter(c => c.course_type === "Free").length;
    const totalCost = courses.reduce((sum, c) => sum + (c.course_price || 0), 0);
    const totalHours = allEnrollments
      .filter(e => e.status === "completed")
      .reduce((sum, e) => sum + (e.total_hours || 0), 0);

    return { total, paid, free, totalCost, totalHours };
  }, [courses, allEnrollments]);

  // Filtered courses
  const filteredCourses = useMemo(() => {
    if (!courses) return [];

    return courses.filter(course => {
      const matchesSearch =
        course.course_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (course.category?.toLowerCase() || "").includes(searchQuery.toLowerCase());

      const matchesDepartment = filterDepartment === "all" || course.department === filterDepartment;
      const matchesCourseType = filterCourseType === "all" || course.course_type === filterCourseType;

      return matchesSearch && matchesDepartment && matchesCourseType;
    });
  }, [courses, searchQuery, filterDepartment, filterCourseType]);

  const getLevelBadge = (level?: string) => {
    const levels = {
      beginner: { text: "مبتدئ", color: "bg-green-500/10 text-green-400 border-green-500/20" },
      intermediate: { text: "متوسط", color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" },
      advanced: { text: "متقدم", color: "bg-red-500/10 text-red-400 border-red-500/20" },
    };
    const levelInfo = levels[level as keyof typeof levels] || levels.beginner;
    return <Badge variant="outline" className={levelInfo.color}>{levelInfo.text}</Badge>;
  };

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
                <GraduationCap className="h-8 w-8 text-indigo-400" />
                <h1 className="text-3xl md:text-4xl font-bold text-white">إدارة الكورسات التدريبية</h1>
              </div>
              <p className="text-slate-300 text-sm md:text-base">
                إدارة شاملة لجميع الكورسات التدريبية مع تتبع التقدم والإحصائيات
              </p>
            </div>

            {isAdmin && (
              <Dialog open={open} onOpenChange={(isOpen) => {
                setOpen(isOpen);
                if (!isOpen) {
                  setEditingCourse(null);
                  form.reset();
                }
              }}>
                <DialogTrigger asChild>
                  <Button size="lg" className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700">
                    <Plus className="mr-2 h-5 w-5" /> إضافة كورس جديد
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700" aria-describedby="course-form-description">
                  <DialogHeader>
                    <DialogTitle className="text-2xl text-white">
                      {editingCourse ? "تعديل الكورس" : "إضافة كورس جديد"}
                    </DialogTitle>
                  </DialogHeader>
                  <p id="course-form-description" className="sr-only">
                    نموذج لإضافة أو تعديل كورس تدريبي
                  </p>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="courseImage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">صورة الكورس</FormLabel>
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
                          name="courseName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">اسم الكورس</FormLabel>
                              <FormControl>
                                <Input placeholder="مثال: التسويق الرقمي المتقدم" {...field} className="bg-slate-800 border-slate-700 text-white" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="courseLink"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">رابط الكورس</FormLabel>
                              <FormControl>
                                <Input placeholder="https://example.com/course" {...field} className="bg-slate-800 border-slate-700 text-white" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="courseType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">نوع الكورس</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                    <SelectValue placeholder="اختر نوع الكورس" />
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

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="level"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">المستوى</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                    <SelectValue placeholder="اختر المستوى" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-slate-800 border-slate-700">
                                  <SelectItem value="beginner">مبتدئ</SelectItem>
                                  <SelectItem value="intermediate">متوسط</SelectItem>
                                  <SelectItem value="advanced">متقدم</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="totalDuration"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">المدة الإجمالية</FormLabel>
                              <FormControl>
                                <Input placeholder="مثال: 12 ساعة" {...field} className="bg-slate-800 border-slate-700 text-white" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">الفئة</FormLabel>
                              <FormControl>
                                <Input placeholder="مثال: تسويق، تصميم" {...field} className="bg-slate-800 border-slate-700 text-white" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="coursePrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-white">سعر الكورس (اختياري)</FormLabel>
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
                          {isUploading ? "جاري الرفع..." : editingCourse ? "تحديث" : "حفظ"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      {stats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6"
        >
          <Card className="bg-gradient-to-br from-indigo-900/40 to-indigo-800/40 border-indigo-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-indigo-100">إجمالي الكورسات</CardTitle>
              <BookOpen className="h-4 w-4 text-indigo-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.total}</div>
              <p className="text-xs text-indigo-300 mt-1">جميع الكورسات المتاحة</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-900/40 to-emerald-800/40 border-emerald-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-emerald-100">كورسات مدفوعة</CardTitle>
              <DollarSign className="h-4 w-4 text-emerald-400" />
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
              <CardTitle className="text-sm font-medium text-purple-100">كورسات مجانية</CardTitle>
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
              <p className="text-xs text-amber-300 mt-1">إجمالي تكلفة الكورسات</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-cyan-900/40 to-cyan-800/40 border-cyan-700/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-cyan-100">ساعات التدريب</CardTitle>
              <Clock className="h-4 w-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{stats.totalHours.toFixed(1)}</div>
              <p className="text-xs text-cyan-300 mt-1">إجمالي الساعات المستهلكة</p>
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
              placeholder="ابحث عن كورس..."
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

          <Select value={filterCourseType} onValueChange={setFilterCourseType}>
            <SelectTrigger className="w-full md:w-48 bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="نوع الكورس" />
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

      {/* Courses Display */}
      {queryError ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-6 max-w-md">
            <h3 className="text-xl font-semibold text-red-400 mb-2">حدث خطأ</h3>
            <p className="text-slate-300 text-sm">{queryError.message || 'فشل تحميل الكورسات'}</p>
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
      ) : !courses || courses.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <GraduationCap className="h-16 w-16 text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">لا توجد كورسات بعد</h3>
          <p className="text-slate-400 mb-4">ابدأ بإضافة كورس جديد لإدارة التدريب</p>
        </motion.div>
      ) : filteredCourses.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <Search className="h-16 w-16 text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">لا توجد نتائج</h3>
          <p className="text-slate-400">جرب تغيير معايير البحث أو التصفية</p>
        </motion.div>
      ) : viewMode === "grid" ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <AnimatePresence>
            {filteredCourses.map((course, index) => {
              const enrollment = getEnrollmentStatus(course.id);

              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="bg-slate-900/50 border-slate-700 hover:border-indigo-500/50 transition-all duration-300 backdrop-blur-sm group">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          {course.course_image_url ? (
                            <img
                              src={course.course_image_url}
                              alt={course.course_name}
                              className="w-12 h-12 object-cover rounded-lg border border-slate-700"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                              <BookOpen className="h-6 w-6 text-white" />
                            </div>
                          )}
                          <div className="flex-1">
                            <CardTitle className="text-lg text-white line-clamp-2">{course.course_name}</CardTitle>
                            <div className="flex gap-2 mt-1 flex-wrap">
                              <Badge variant={course.course_type === "Paid" ? "default" : "secondary"} className="text-xs">
                                {course.course_type === "Paid" ? "مدفوع" : "مجاني"}
                              </Badge>
                              {course.level && getLevelBadge(course.level)}
                            </div>
                          </div>
                        </div>
                        {isAdmin && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400">
                                  <path d="M3.625 7.5C3.625 8.12132 3.12132 8.625 2.5 8.625C1.87868 8.625 1.375 8.12132 1.375 7.5C1.375 6.87868 1.87868 6.375 2.5 6.375C3.12132 6.375 3.625 6.87868 3.625 7.5ZM8.625 7.5C8.625 8.12132 8.12132 8.625 7.5 8.625C6.87868 8.625 6.375 8.12132 6.375 7.5C6.375 6.87868 6.87868 6.375 7.5 6.375C8.12132 6.375 8.625 6.87868 8.625 7.5ZM12.5 8.625C13.1213 8.625 13.625 8.12132 13.625 7.5C13.625 6.87868 13.1213 6.375 12.5 6.375C11.8787 6.375 11.375 6.87868 11.375 7.5C11.375 8.12132 11.8787 8.625 12.5 8.625Z" fill="currentColor"/>
                                </svg>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-slate-800 border-slate-700">
                              <DropdownMenuItem onClick={() => handleEdit(course)} className="text-white cursor-pointer">
                                <Pencil className="mr-2 h-4 w-4" /> تعديل
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(course.id)} className="text-red-400 cursor-pointer">
                                <Trash2 className="mr-2 h-4 w-4" /> حذف
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">القسم:</span>
                          <Badge variant="outline" className="border-slate-600 text-slate-300">
                            {course.department}
                          </Badge>
                        </div>

                        {course.category && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">الفئة:</span>
                            <span className="text-white text-xs">{course.category}</span>
                          </div>
                        )}

                        {course.total_duration && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">المدة:</span>
                            <span className="text-white text-xs flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {course.total_duration}
                            </span>
                          </div>
                        )}

                        <Separator className="bg-slate-800" />

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 text-xs">الرابط:</span>
                          <div className="flex items-center gap-1">
                            <a
                              href={course.course_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-400 hover:text-indigo-300 text-xs truncate max-w-[100px]"
                            >
                              {new URL(course.course_link).hostname}
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => copyToClipboard(course.course_link, course.id)}
                            >
                              {copiedId === course.id ? (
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
                              <a href={course.course_link} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3 w-3 text-slate-400" />
                              </a>
                            </Button>
                          </div>
                        </div>

                        {course.course_price && course.course_price > 0 && (
                          <>
                            <Separator className="bg-slate-800" />
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-400">التكلفة:</span>
                              <span className="text-white font-semibold">${course.course_price}</span>
                            </div>
                          </>
                        )}

                        {course.subscription_duration && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">مدة الاشتراك:</span>
                            <span className="text-white text-xs">{course.subscription_duration}</span>
                          </div>
                        )}

                        {enrollment && enrollment.status === "completed" && (
                          <>
                            <Separator className="bg-slate-800" />
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-400">الساعات المستغرقة:</span>
                              <span className="text-green-400 font-semibold flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {enrollment.total_hours.toFixed(1)} ساعة
                              </span>
                            </div>
                          </>
                        )}

                        {course.notes && (
                          <>
                            <Separator className="bg-slate-800" />
                            <div className="text-xs text-slate-400">
                              <p className="line-clamp-2">{course.notes}</p>
                            </div>
                          </>
                        )}

                        <Separator className="bg-slate-800" />

                        {/* Course Action Buttons */}
                        {!enrollment ? (
                          <Button
                            onClick={() => startCourse(course.id)}
                            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                            size="sm"
                          >
                            <Play className="mr-2 h-4 w-4" />
                            ابدأ الكورس
                          </Button>
                        ) : enrollment.status === "started" ? (
                          <Button
                            onClick={() => completeCourse(enrollment.id)}
                            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                            size="sm"
                          >
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            أنهيت الكورس
                          </Button>
                        ) : (
                          <div className="flex items-center justify-center gap-2 py-2 px-3 bg-green-900/20 border border-green-700/30 rounded-lg">
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                            <span className="text-green-400 text-sm font-medium">مكتمل</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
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
                    الكورس
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    القسم
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    النوع
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    المستوى
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    المدة
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-slate-300 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredCourses.map((course) => {
                  const enrollment = getEnrollmentStatus(course.id);

                  return (
                    <tr key={course.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {course.course_image_url ? (
                            <img
                              src={course.course_image_url}
                              alt={course.course_name}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-700"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                              <BookOpen className="h-5 w-5 text-white" />
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-white max-w-xs truncate">{course.course_name}</div>
                            <a
                              href={course.course_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-indigo-400 hover:text-indigo-300"
                            >
                              {new URL(course.course_link).hostname}
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant="outline" className="border-slate-600 text-slate-300">
                          {course.department}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={course.course_type === "Paid" ? "default" : "secondary"}>
                          {course.course_type === "Paid" ? "مدفوع" : "مجاني"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {course.level && getLevelBadge(course.level)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        {course.total_duration || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {!enrollment ? (
                          <Badge variant="outline" className="border-slate-600 text-slate-400">لم يبدأ</Badge>
                        ) : enrollment.status === "started" ? (
                          <Badge variant="outline" className="border-blue-600 text-blue-400">قيد التنفيذ</Badge>
                        ) : (
                          <Badge variant="outline" className="border-green-600 text-green-400">مكتمل</Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {!enrollment ? (
                            <Button
                              onClick={() => startCourse(course.id)}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Play className="h-4 w-4 mr-1" />
                              ابدأ
                            </Button>
                          ) : enrollment.status === "started" ? (
                            <Button
                              onClick={() => completeCourse(enrollment.id)}
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              أنهي
                            </Button>
                          ) : (
                            <span className="text-green-400 text-sm flex items-center gap-1">
                              <CheckCircle2 className="h-4 w-4" />
                              {enrollment.total_hours.toFixed(1)}h
                            </span>
                          )}
                          {isAdmin && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleEdit(course)}
                              >
                                <Pencil className="h-4 w-4 text-slate-400 hover:text-white" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleDelete(course.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-400 hover:text-red-300" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
              سيتم حذف هذا الكورس نهائياً ولا يمكن استرجاعه.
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
