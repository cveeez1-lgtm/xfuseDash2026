'use client';

import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, Plus } from 'lucide-react';

interface ReviewsSectionProps {
  client: Client;
  currentUser: User;
}

export function ReviewsSection({ client, currentUser }: ReviewsSectionProps) {
  const reviews = client.reviews || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>المراجعات</CardTitle>
        <CardDescription>تقييمات وملاحظات الفريق</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button size="sm">
          <Plus className="ml-2 h-4 w-4" />
          إضافة مراجعة
        </Button>

        {reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Star className="h-8 w-8 mx-auto mb-2 opacity-20" />
            <p className="text-sm">لا توجد مراجعات بعد</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((review: any) => (
              <div key={review.id} className="p-4 border rounded-lg">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString('ar-EG')}
                  </span>
                </div>
                <p className="text-sm">{review.notes}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
