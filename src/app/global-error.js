'use client';

export default function GlobalError({ error, reset }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '20px', 
          textAlign: 'center',
          fontFamily: 'system-ui, sans-serif',
          backgroundColor: '#f8fafc',
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '40px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            maxWidth: '400px',
          }}>
            <div style={{ 
              fontSize: '48px', 
              marginBottom: '16px' 
            }}>
              ⚠️
            </div>
            <h2 style={{ 
              fontSize: '24px', 
              fontWeight: '600',
              color: '#dc2626',
              marginBottom: '12px',
            }}>
              حدث خطأ غير متوقع
            </h2>
            <p style={{ 
              color: '#64748b', 
              marginBottom: '24px',
              fontSize: '14px',
            }}>
              {error?.message || 'نعتذر، حدث خطأ أثناء تحميل الصفحة'}
            </p>
            <button 
              onClick={() => reset()}
              style={{
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              🔄 إعادة المحاولة
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
