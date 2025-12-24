import { FileQuestion, Home, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] p-6">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-full bg-amber-100 dark:bg-amber-900/20">
              <FileQuestion className="h-12 w-12 text-amber-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">404</CardTitle>
          <CardDescription className="text-lg">
            الصفحة غير موجودة
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-muted-foreground">
            عذراً، الصفحة التي تبحث عنها غير موجودة أو تم نقلها
          </p>
          
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Button asChild>
              <Link href="/dashboard" className="gap-2">
                <Home className="h-4 w-4" />
                الصفحة الرئيسية
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/clients" className="gap-2">
                العملاء
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
