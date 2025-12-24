'use client';

import { AttendanceAlert } from '@/hooks/use-attendance-notifications';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Bell, 
  BellOff, 
  AlertTriangle, 
  AlertCircle, 
  Info,
  X,
  Clock,
  UserX,
  LogOut,
  Trash2 
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface Props {
  alerts: AttendanceAlert[];
  onDismiss: (alertId: string) => void;
  onClear: () => void;
}

const alertIcons = {
  late_arrival: Clock,
  missed_checkout: LogOut,
  absent: UserX,
  early_checkout: LogOut,
  approaching_checkout: Clock,
};

const severityConfig = {
  critical: {
    icon: AlertCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50 border-red-200',
    badgeVariant: 'destructive' as const,
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-200',
    badgeVariant: 'secondary' as const,
  },
  info: {
    icon: Info,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 border-blue-200',
    badgeVariant: 'outline' as const,
  },
};

export default function AttendanceAlerts({ alerts, onDismiss, onClear }: Props) {
  if (alerts.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex flex-col items-center justify-center text-muted-foreground">
            <BellOff className="h-12 w-12 mb-4 opacity-50" />
            <p className="font-medium">لا توجد تنبيهات</p>
            <p className="text-sm">ستظهر التنبيهات هنا عند وجود أحداث تحتاج انتباهك</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  const warningAlerts = alerts.filter(a => a.severity === 'warning');
  const infoAlerts = alerts.filter(a => a.severity === 'info');

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <div>
              <CardTitle className="text-lg">التنبيهات</CardTitle>
              <CardDescription>
                {alerts.length} تنبيه نشط
                {criticalAlerts.length > 0 && (
                  <span className="text-red-600 mr-2">• {criticalAlerts.length} حرج</span>
                )}
              </CardDescription>
            </div>
          </div>
          {alerts.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              <Trash2 className="h-4 w-4 ml-2" />
              مسح الكل
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-3">
            {/* التنبيهات الحرجة أولاً */}
            {criticalAlerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} onDismiss={onDismiss} />
            ))}
            
            {/* ثم التحذيرات */}
            {warningAlerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} onDismiss={onDismiss} />
            ))}
            
            {/* ثم المعلومات */}
            {infoAlerts.map(alert => (
              <AlertItem key={alert.id} alert={alert} onDismiss={onDismiss} />
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

function AlertItem({ 
  alert, 
  onDismiss 
}: { 
  alert: AttendanceAlert; 
  onDismiss: (id: string) => void;
}) {
  const config = severityConfig[alert.severity];
  const AlertIcon = alertIcons[alert.type] || Bell;
  const SeverityIcon = config.icon;

  return (
    <div className={cn(
      "relative p-4 rounded-lg border transition-all hover:shadow-sm",
      config.bgColor
    )}>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 left-2 h-6 w-6"
        onClick={() => onDismiss(alert.id)}
      >
        <X className="h-4 w-4" />
      </Button>
      
      <div className="flex gap-3">
        <div className={cn("p-2 rounded-full bg-white", config.color)}>
          <AlertIcon className="h-5 w-5" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold">{alert.title}</span>
            <Badge variant={config.badgeVariant} className="text-xs">
              {alert.severity === 'critical' ? 'حرج' : 
               alert.severity === 'warning' ? 'تحذير' : 'معلومة'}
            </Badge>
          </div>
          
          <p className="text-sm text-muted-foreground mb-2">
            {alert.message}
          </p>
          
          {alert.userName && (
            <p className="text-xs text-muted-foreground">
              الموظف: {alert.userName}
            </p>
          )}
          
          <p className="text-xs text-muted-foreground mt-1">
            {formatDistanceToNow(alert.timestamp, { addSuffix: true, locale: ar })}
          </p>
        </div>
      </div>
    </div>
  );
}

// مكون مصغر للعرض في الـ header
export function AlertsBadge({ count, criticalCount }: { count: number; criticalCount: number }) {
  if (count === 0) return null;

  return (
    <div className="relative">
      <Bell className={cn(
        "h-5 w-5",
        criticalCount > 0 ? "text-red-600 animate-pulse" : "text-muted-foreground"
      )} />
      <span className={cn(
        "absolute -top-2 -right-2 h-5 w-5 rounded-full text-xs flex items-center justify-center text-white",
        criticalCount > 0 ? "bg-red-600" : "bg-primary"
      )}>
        {count > 9 ? '9+' : count}
      </span>
    </div>
  );
}
