# 🔄 Theme Migration Guide

## For Future Component Development

When creating new components or updating existing ones, follow this guide to ensure they support both Light and Dark modes.

---

## ✅ Quick Checklist

Before considering a component "theme-ready":

- [ ] No hardcoded color hex values (e.g., `#000000`, `#ffffff`)
- [ ] All backgrounds use theme-aware classes
- [ ] All text colors use theme-aware classes
- [ ] All borders use theme-aware classes
- [ ] All icons are visible in both themes
- [ ] Component tested in Light Mode
- [ ] Component tested in Dark Mode
- [ ] Hover states work in both themes
- [ ] Active states work in both themes

---

## 🎨 Color Class Conversion Guide

### Backgrounds

#### ❌ Don't Use:
```tsx
className="bg-black"
className="bg-white"
className="bg-[#0a0a0a]"
className="bg-[#111111]"
```

#### ✅ Do Use:
```tsx
// Semantic (recommended)
className="bg-background"
className="bg-card"
className="bg-muted"
className="bg-popover"

// Manual dark mode
className="bg-white dark:bg-slate-900"
className="bg-slate-50 dark:bg-slate-950"
className="bg-slate-100 dark:bg-[#0a0a0a]"
```

---

### Text Colors

#### ❌ Don't Use:
```tsx
className="text-white"
className="text-black"
className="text-gray-400"
className="text-gray-800"
```

#### ✅ Do Use:
```tsx
// Semantic (recommended)
className="text-foreground"
className="text-muted-foreground"
className="text-card-foreground"

// Manual dark mode
className="text-slate-900 dark:text-white"
className="text-slate-600 dark:text-gray-400"
className="text-slate-700 dark:text-slate-300"
```

---

### Borders

#### ❌ Don't Use:
```tsx
className="border-white"
className="border-black"
className="border-gray-800"
className="border-[#e5e7eb]"
```

#### ✅ Do Use:
```tsx
// Semantic (recommended)
className="border-border"
className="border-input"

// Manual dark mode
className="border-slate-200 dark:border-gray-800"
className="border-slate-300 dark:border-white/10"
```

---

### Shadows

#### ❌ Don't Use:
```tsx
className="shadow-[0_0_80px_rgba(15,23,42,0.9)]"
```

#### ✅ Do Use:
```tsx
// Light shadow + dramatic dark shadow
className="shadow-lg dark:shadow-[0_0_80px_rgba(15,23,42,0.9)]"

// Or simple approach
className="shadow-md dark:shadow-2xl"
```

---

## 📋 Common Patterns

### Pattern 1: Page Containers
```tsx
<div className="min-h-screen bg-background text-foreground">
  {/* Your content */}
</div>
```

### Pattern 2: Cards
```tsx
<div className="rounded-lg border border-border bg-card p-4 shadow-sm">
  <h3 className="text-card-foreground font-semibold">Title</h3>
  <p className="text-muted-foreground">Description</p>
</div>
```

### Pattern 3: Buttons
```tsx
<button className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90">
  Click Me
</button>
```

### Pattern 4: Form Inputs
```tsx
<input 
  className="rounded-md border border-input bg-background px-3 py-2 text-foreground ring-offset-background focus:ring-2 focus:ring-ring"
  placeholder="Enter text..."
/>
```

### Pattern 5: Lists with Hover
```tsx
<li className="rounded-md border-b border-border px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
  List Item
</li>
```

### Pattern 6: Selected States
```tsx
<button 
  className={cn(
    "rounded-md px-4 py-2",
    isSelected 
      ? "bg-slate-200 dark:bg-slate-700" 
      : "hover:bg-slate-100 dark:hover:bg-slate-800"
  )}
>
  Toggle
</button>
```

---

## 🎯 Component Migration Examples

### Before (Dark Only):
```tsx
export function OldComponent() {
  return (
    <div className="bg-[#0a0a0a] border-gray-800 p-4">
      <h2 className="text-white text-xl">Title</h2>
      <p className="text-gray-400">Description text here</p>
      <button className="bg-[#111111] text-white border-gray-700 hover:bg-gray-800">
        Click Me
      </button>
    </div>
  );
}
```

### After (Theme-Aware):
```tsx
export function NewComponent() {
  return (
    <div className="bg-white dark:bg-[#0a0a0a] border-slate-200 dark:border-gray-800 p-4">
      <h2 className="text-slate-900 dark:text-white text-xl">Title</h2>
      <p className="text-slate-600 dark:text-gray-400">Description text here</p>
      <button className="bg-slate-100 dark:bg-[#111111] text-slate-900 dark:text-white border-slate-300 dark:border-gray-700 hover:bg-slate-200 dark:hover:bg-gray-800">
        Click Me
      </button>
    </div>
  );
}
```

### Best (Using Semantic Classes):
```tsx
export function BestComponent() {
  return (
    <div className="bg-card border-border p-4">
      <h2 className="text-card-foreground text-xl">Title</h2>
      <p className="text-muted-foreground">Description text here</p>
      <button className="bg-secondary text-secondary-foreground border-border hover:bg-secondary/80">
        Click Me
      </button>
    </div>
  );
}
```

---

## 🔍 Special Cases

### Gradients
Gradients often work in both themes - keep them as-is:
```tsx
// These are brand colors - keep them
className="bg-gradient-to-r from-purple-600 to-pink-600"
className="bg-gradient-to-br from-indigo-500 to-fuchsia-500"
```

### Opacity Effects
Adjust opacity for light mode:
```tsx
// Dark mode uses stronger opacity
className="bg-white/5 dark:bg-white/10"
className="bg-slate-200/60 dark:bg-black/30"
```

### Icons
Ensure icons are visible:
```tsx
<Sun className="text-slate-600 dark:text-gray-400" />
<Moon className="text-slate-700 dark:text-slate-300" />
```

### Images
Add border or shadow for visibility:
```tsx
<img 
  src={avatar} 
  className="rounded-full border-2 border-slate-300 dark:border-gray-700"
  alt="Avatar"
/>
```

---

## 🧪 Testing Workflow

1. **Build Component in Current Theme**
   ```bash
   npm run dev
   ```

2. **Test in Light Mode**
   - Click theme toggle to switch to light
   - Check all text is readable
   - Check all borders are visible
   - Check hover states
   - Check active states

3. **Test in Dark Mode**
   - Click theme toggle to switch to dark
   - Verify everything still works
   - Compare with light mode

4. **Test Theme Switching**
   - Toggle back and forth several times
   - Ensure smooth transitions
   - No flash of wrong colors

---

## 📚 Reference Tables

### Semantic Class Mapping

| Use Case | Semantic Class | Light Mode | Dark Mode |
|----------|---------------|------------|-----------|
| Page background | `bg-background` | White | Very dark slate |
| Card background | `bg-card` | White | Dark slate |
| Muted background | `bg-muted` | Light gray | Dark gray |
| Text | `text-foreground` | Dark | Light |
| Muted text | `text-muted-foreground` | Gray | Light gray |
| Border | `border-border` | Light gray | Dark gray |

### Gray Scale Guide

| Light Mode | Dark Mode |
|-----------|-----------|
| `slate-50` | `slate-950` |
| `slate-100` | `slate-900` |
| `slate-200` | `slate-800` |
| `slate-300` | `slate-700` |
| `slate-400` | `slate-600` |
| `slate-500` | `slate-500` |

---

## 💡 Best Practices

1. **Prefer Semantic Classes**
   - Use `bg-background` over manual colors
   - Easier to maintain
   - Automatic theming

2. **Test Both Themes**
   - Always test in both modes
   - Don't assume colors work

3. **Use Consistent Patterns**
   - Follow existing component patterns
   - Maintain visual consistency

4. **Think Contrast**
   - Ensure text is readable
   - Check border visibility
   - Test hover states

5. **Document Decisions**
   - If you use hardcoded colors, explain why
   - Example: Brand gradients need specific colors

---

## 🚨 Common Mistakes to Avoid

### ❌ Mistake 1: Only Testing in One Theme
```tsx
// This looks fine in dark mode but breaks in light
<div className="bg-white">
  <p className="text-white">Hidden text!</p>
</div>
```

### ✅ Solution:
```tsx
<div className="bg-white dark:bg-slate-900">
  <p className="text-slate-900 dark:text-white">Visible in both!</p>
</div>
```

### ❌ Mistake 2: Hardcoded Grays
```tsx
// gray-400 might not work in both themes
<p className="text-gray-400">Text</p>
```

### ✅ Solution:
```tsx
<p className="text-slate-600 dark:text-gray-400">Text</p>
```

### ❌ Mistake 3: Forgetting Hover States
```tsx
// Hover only works in dark mode
<button className="hover:bg-gray-800">Click</button>
```

### ✅ Solution:
```tsx
<button className="hover:bg-slate-100 dark:hover:bg-gray-800">Click</button>
```

---

## ⚙️ Developer Tools

### Browser DevTools
```javascript
// Toggle theme via console
localStorage.setItem('xfuse-theme', 'light')
localStorage.setItem('xfuse-theme', 'dark')
window.location.reload()
```

### React DevTools
```javascript
// Access theme context
import { useTheme } from 'next-themes'

function Debug() {
  const { theme, setTheme } = useTheme()
  console.log('Current theme:', theme)
}
```

---

## 📖 Summary

**Key Takeaway**: Always think in terms of **light first, then dark variant**

**Pattern to Follow**:
```tsx
className="[light-mode-class] dark:[dark-mode-class]"
```

**When in Doubt**:
1. Use semantic classes (`bg-background`, `text-foreground`)
2. Test in both themes
3. Follow existing patterns in the codebase

---

**Happy Theming!** 🎨
