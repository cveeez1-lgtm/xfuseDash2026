# 📱 Mobile Responsiveness - Quick Reference

## For Developers: How to Keep the App Mobile-Friendly

### ✅ Quick Checklist for New Components

When creating new components, ensure:
- [ ] Mobile-first approach (start with smallest screen)
- [ ] Responsive breakpoints used (`sm:`, `md:`, `lg:`)
- [ ] Touch targets minimum 40px
- [ ] No horizontal overflow
- [ ] Text truncates properly
- [ ] Works in all 3 themes

---

## 📏 Responsive Patterns

### 1. Padding/Spacing
```tsx
// ✅ Good - Mobile first
className="p-3 sm:p-4 md:p-6 lg:p-8"

// ❌ Bad - Fixed padding
className="p-8"
```

### 2. Typography
```tsx
// ✅ Good - Scales with screen
className="text-xl sm:text-2xl md:text-3xl lg:text-4xl"

// ❌ Bad - Too large on mobile
className="text-4xl"
```

### 3. Grid Layouts
```tsx
// ✅ Good - Stacks on mobile
className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"

// ❌ Bad - Breaks on mobile
className="grid grid-cols-4 gap-6"
```

### 4. Buttons (Touch Targets)
```tsx
// ✅ Good - Finger-friendly
className="h-10 w-10 sm:h-9 sm:w-9 active:scale-95"

// ❌ Bad - Too small for touch
className="h-6 w-6"
```

### 5. Flexbox
```tsx
// ✅ Good - Stacks on mobile
className="flex flex-col lg:flex-row gap-4"

// ❌ Bad - Cramped on mobile
className="flex flex-row gap-2"
```

---

## 🎯 Breakpoint Reference

```tsx
/* Mobile First Approach */
className=""              // < 640px
className="sm:"           // >= 640px
className="md:"           // >= 768px
className="lg:"           // >= 1024px
className="xl:"           // >= 1280px
```

---

## 📐 Common Patterns

### Page Container
```tsx
<div className="space-y-4 sm:space-y-5 md:space-y-6 p-3 sm:p-4 md:p-6 lg:p-8">
  {/* Content */}
</div>
```

### Card
```tsx
<Card className="p-3 sm:p-4 md:p-6">
  <CardHeader>
    <CardTitle className="text-base sm:text-lg md:text-xl">
      Title
    </CardTitle>
  </CardHeader>
</Card>
```

### Button Grid
```tsx
<div className="grid grid-cols-2 gap-2 sm:gap-3">
  <Button className="h-10 sm:h-9 text-xs sm:text-sm">
    Action
  </Button>
</div>
```

### Text Truncation
```tsx
<div className="min-w-0 flex-1">
  <p className="truncate text-sm sm:text-base">
    Long text that will truncate
  </p>
</div>
```

---

## 🚫 Common Mistakes to Avoid

### ❌ Mistake 1: Fixed Widths
```tsx
// Bad
className="w-[400px]"

// Good
className="w-full max-w-sm"
```

### ❌ Mistake 2: Small Touch Targets
```tsx
// Bad - Only 32px
<button className="h-8 w-8">

// Good - 40px on mobile
<button className="h-10 w-10 sm:h-9 sm:w-9">
```

### ❌ Mistake 3: Fixed Typography
```tsx
// Bad
className="text-3xl"

// Good
className="text-xl sm:text-2xl md:text-3xl"
```

### ❌ Mistake 4: No Min-Width on Flex
```tsx
// Bad - Text won't truncate
<div className="flex">
  <p className="truncate">Long text</p>
</div>

// Good
<div className="flex min-w-0">
  <p className="truncate">Long text</p>
</div>
```

### ❌ Mistake 5: Horizontal Overflow
```tsx
// Bad
<div className="flex gap-4">
  {manyItems.map(...)}
</div>

// Good
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
  {manyItems.map(...)}
</div>
```

---

## 💡 Pro Tips

### 1. Use `min-w-0` for Flex Children
When you want text to truncate inside flexbox:
```tsx
<div className="flex items-center gap-2">
  <div className="min-w-0 flex-1">
    <p className="truncate">This will truncate properly</p>
  </div>
</div>
```

### 2. Active States for Touch
```tsx
<button className="active:scale-95 active:opacity-90">
  Touch me
</button>
```

### 3. Hide on Mobile, Show on Desktop
```tsx
<div className="hidden sm:block">
  Desktop only content
</div>

<div className="sm:hidden">
  Mobile only content
</div>
```

### 4. Responsive Icons
```tsx
<Icon className="h-4 w-4 sm:h-5 sm:w-5" />
```

### 5. Conditional Classes Based on Screen
```tsx
import { useIsMobile } from '@/hooks/use-mobile'

function Component() {
  const isMobile = useIsMobile()
  
  return (
    <div className={isMobile ? 'p-3' : 'p-8'}>
      Content
    </div>
  )
}
```

---

## 📱 Mobile-Specific CSS

Already added to `globals.css`:

```css
/* No tap highlight */
button, a {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

/* Prevent iOS zoom on input focus */
@media (max-width: 768px) {
  input, textarea, select {
    font-size: 16px !important;
  }
}

/* Smooth scrolling */
* {
  -webkit-overflow-scrolling: touch;
}
```

---

## 🎨 Theme-Aware + Responsive

Combine responsive and theme classes:

```tsx
className="
  bg-white dark:bg-slate-900 comfort:bg-[hsl(218,27%,94%)]
  p-3 sm:p-4 md:p-6
  text-sm sm:text-base
  rounded-lg sm:rounded-xl
"
```

---

## ✅ Before Committing Checklist

- [ ] Tested on mobile viewport (375px)
- [ ] Tested on tablet (768px)
- [ ] Tested on desktop (1280px)
- [ ] No horizontal scroll
- [ ] Touch targets >= 40px
- [ ] Text readable without zoom
- [ ] Works in Light/Dark/Comfort themes
- [ ] Active states on buttons
- [ ] Proper truncation of long text

---

## 🔧 Testing Commands

```bash
# Check if build passes
npm run build

# Run in development
npm run dev

# Test in browser at different widths:
# Chrome DevTools → Toggle Device Toolbar (Cmd+Shift+M)
```

---

## 📊 Recommended Sizes

| Element | Mobile | Desktop |
|---------|--------|---------|
| **Touch Target** | 40-44px | 32-36px |
| **Padding** | 12-16px | 24-32px |
| **Gap** | 12-16px | 16-24px |
| **Font (H1)** | 20-24px | 32-36px |
| **Font (Body)** | 14-16px | 16px |
| **Icon** | 16-20px | 20-24px |
| **Border Radius** | 8-12px | 12-16px |

---

## 🎯 Example Component

Here's a complete example following all best practices:

```tsx
export function MobileOptimizedCard() {
  return (
    <Card className="
      p-3 sm:p-4 md:p-6
      rounded-lg sm:rounded-xl
      border border-border
    ">
      <CardHeader className="p-0 mb-3 sm:mb-4">
        <CardTitle className="
          text-base sm:text-lg md:text-xl
          flex items-center gap-2
        ">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="truncate">Title</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
          <Button className="
            h-10 sm:h-9
            text-xs sm:text-sm
            active:scale-95
          ">
            Action 1
          </Button>
          <Button className="
            h-10 sm:h-9
            text-xs sm:text-sm
            active:scale-95
          ">
            Action 2
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
```

---

## 📚 Resources

- **Tailwind Docs**: https://tailwindcss.com/docs/responsive-design
- **Apple HIG**: Touch targets (44pt minimum)
- **Material Design**: Touch targets (48dp recommended)
- **WCAG 2.1**: Accessibility guidelines

---

**Remember**: Always start mobile-first, then enhance for larger screens! 📱✨
